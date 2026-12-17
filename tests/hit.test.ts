// Telling a person is on a page, and what the page sends for its visit and
// its searches (src/lib/hit.ts), with stand-ins for the browser and Node's
// mocked clock.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import {
	ENGAGED_MS, SEARCH_SEEN_MS, createVisit, pageCounter, searchReporter, visitStart, watchEngagement,
	type EngagementScope, type Hit
} from '../src/lib/hit.ts';

function fakeScope(visible = true) {
	const listeners = new Map<string, Set<() => void>>();
	const target = {
		addEventListener: (name: string, fn: () => void) => {
			if (!listeners.has(name)) listeners.set(name, new Set());
			listeners.get(name)!.add(fn);
		},
		removeEventListener: (name: string, fn: () => void) => listeners.get(name)?.delete(fn)
	};
	const document = { ...target, visibilityState: (visible ? 'visible' : 'hidden') as DocumentVisibilityState };
	const scope = { window: target, document } as unknown as EngagementScope;
	const emit = (name: string) => [...(listeners.get(name) ?? [])].forEach((fn) => fn());
	const count = () => [...listeners.values()].reduce((sum, set) => sum + set.size, 0);
	return { scope, document, emit, count };
}

test('the first input counts once, and every listener is removed', () => {
	mock.timers.enable({ apis: ['setTimeout', 'Date'] });
	try {
		const { scope, emit, count } = fakeScope();
		let calls = 0;
		watchEngagement(() => calls++, scope);
		emit('scroll');
		emit('keydown');
		mock.timers.tick(ENGAGED_MS);
		assert.equal(calls, 1);
		assert.equal(count(), 0);
	} finally {
		mock.timers.reset();
	}
});

test('ten seconds in view count, but time in a hidden tab does not', () => {
	mock.timers.enable({ apis: ['setTimeout', 'Date'] });
	try {
		const { scope, document, emit } = fakeScope();
		let calls = 0;
		watchEngagement(() => calls++, scope);
		mock.timers.tick(6000);
		document.visibilityState = 'hidden';
		emit('visibilitychange');
		mock.timers.tick(60_000);
		assert.equal(calls, 0);
		document.visibilityState = 'visible';
		emit('visibilitychange');
		mock.timers.tick(3999);
		assert.equal(calls, 0);
		mock.timers.tick(1);
		assert.equal(calls, 1);
	} finally {
		mock.timers.reset();
	}
});

test('a page opened in a background tab waits until it is shown', () => {
	mock.timers.enable({ apis: ['setTimeout', 'Date'] });
	try {
		const { scope, document, emit } = fakeScope(false);
		let calls = 0;
		watchEngagement(() => calls++, scope);
		mock.timers.tick(ENGAGED_MS * 2);
		assert.equal(calls, 0);
		document.visibilityState = 'visible';
		emit('visibilitychange');
		mock.timers.tick(ENGAGED_MS);
		assert.equal(calls, 1);
	} finally {
		mock.timers.reset();
	}
});

test('stopping before anything happens never calls back', () => {
	mock.timers.enable({ apis: ['setTimeout', 'Date'] });
	try {
		const { scope, emit, count } = fakeScope();
		let calls = 0;
		const stop = watchEngagement(() => calls++, scope);
		stop();
		emit('pointerdown');
		mock.timers.tick(ENGAGED_MS);
		assert.equal(calls, 0);
		assert.equal(count(), 0);
	} finally {
		mock.timers.reset();
	}
});

test('a page loaded in full is a later page only when another of the site’s pages opened it', () => {
	const here = 'nebokrai.app';
	assert.deepEqual(visitStart('', here, 'navigate'), { later: false, referrer: '' });
	assert.deepEqual(visitStart('https://www.google.com/search?q=вода', here, 'navigate'),
		{ later: false, referrer: 'www.google.com' });
	// A link opened in a new tab, or Back to a page loaded in full: the visit goes on
	assert.deepEqual(visitStart('https://nebokrai.app/word/voda', here, 'navigate'), { later: true });
	assert.deepEqual(visitStart('https://nebokrai.app/', here, 'back_forward'), { later: true });
	// A reload is the same page again; a browser that does not say is taken at its first page
	assert.deepEqual(visitStart('https://nebokrai.app/', here, 'reload'), { later: false });
	assert.deepEqual(visitStart('https://nebokrai.app/', here, undefined), { later: false });
	// Reloading the page a search engine sent: still from there
	assert.deepEqual(visitStart('https://www.google.com/', here, 'reload'), { later: false, referrer: 'www.google.com' });
});

/** A page counter with a stand-in browser: what it sent, and a way to make the page used. */
function fakePages(start: { later: boolean; referrer?: string }) {
	const sent: Hit[] = [];
	const visit = createVisit();
	let use = () => {};
	const countPage = pageCounter({
		send: (hit) => sent.push(hit),
		visit,
		start: () => start,
		// Like watchEngagement: calls back once at most
		watch: (engaged) => {
			use = () => {
				use = () => {};
				engaged();
			};
			return () => (use = () => {});
		}
	});
	return { sent, visit, countPage, use: () => use() };
}

test('the first page counts as a person’s once used, and sends where the visit came from then', () => {
	const { sent, visit, countPage, use } = fakePages({ later: false, referrer: 'www.google.com' });
	countPage('/word/voda', true);
	assert.deepEqual(sent, [{ kind: 'view', path: '/word/voda' }]);
	assert.equal(visit.engaged, false);
	use();
	use(); // the watch is over
	assert.deepEqual(sent.slice(1), [{ kind: 'engaged', path: '/word/voda', referrer: 'www.google.com' }]);
	assert.equal(visit.engaged, true);
});

test('a later page of a visit is a person’s at once, and still names the site the visit came from', () => {
	const { sent, countPage, use } = fakePages({ later: false, referrer: 'www.google.com' });
	countPage('/', true);
	countPage('/word/voda', false); // reached by a link, the first page never used
	use(); // the first page's watch was stopped: nothing more for it
	assert.deepEqual(sent, [
		{ kind: 'view', path: '/' },
		{ kind: 'view', path: '/word/voda', engaged: true, referrer: 'www.google.com' }
	]);
});

test('a page opened from another of the site’s pages is a person’s at once, without a referring site', () => {
	const { sent, visit, countPage } = fakePages({ later: true });
	countPage('/word/voda', true);
	assert.deepEqual(sent, [{ kind: 'view', path: '/word/voda', engaged: true }]);
	assert.equal(visit.engaged, true);
});

test('a page that is not counted sends nothing, and stops watching the last one', () => {
	const { sent, countPage, use } = fakePages({ later: false, referrer: '' });
	countPage('/', true);
	countPage(null, false);
	use();
	assert.deepEqual(sent, [{ kind: 'view', path: '/' }]);
});

test('a word page without a meaning says so with its engaged hit, not its plain view', () => {
	const { sent, countPage, use } = fakePages({ later: false, referrer: '' });
	countPage('/word/x', true, true);
	use();
	countPage('/word/y', false, true);
	assert.deepEqual(sent, [
		{ kind: 'view', path: '/word/x' },
		{ kind: 'engaged', path: '/word/x', referrer: '', noMeaning: true },
		{ kind: 'view', path: '/word/y', engaged: true, referrer: '', noMeaning: true }
	]);
});

/** A search reporter with a stand-in page: what it sent, the visit, and the page put away. */
function fakeSearch() {
	const sent: Hit[] = [];
	const visit = createVisit();
	const gone = new Set<() => void>();
	const searches = searchReporter({
		send: (hit) => sent.push(hit),
		visit,
		onGone: (fn) => {
			gone.add(fn);
			return () => gone.delete(fn);
		}
	});
	const answer = (query: string, results = 1) => ({ query, results: Array(results).fill(0), suggestions: [] });
	return { sent, visit, searches, answer, goAway: () => [...gone].forEach((fn) => fn()), listening: () => gone.size };
}

const search = (query: string, engaged: boolean, results = 1): Hit =>
	({ kind: 'search', query, results, suggested: 0, engaged });

test('a search in an engaged visit is sent once, when it has been on screen long enough', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	try {
		const { sent, visit, searches, answer, listening } = fakeSearch();
		visit.markEngaged();
		searches.shown(answer('вод'));
		mock.timers.tick(SEARCH_SEEN_MS - 1);
		searches.shown(answer('вода')); // typed on: the last answer was not looked at
		mock.timers.tick(SEARCH_SEEN_MS);
		searches.shown(answer('вода')); // the same answer again
		mock.timers.tick(SEARCH_SEEN_MS);
		searches.leaving();
		assert.deepEqual(sent, [search('вода', true)]);
		assert.equal(listening(), 0);
	} finally {
		mock.timers.reset();
	}
});

test('a search seen before anyone showed themselves keeps its words once they do, and is sent once', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	try {
		const { sent, visit, searches, answer, goAway, listening } = fakeSearch();
		searches.shown(answer('вода'));
		mock.timers.tick(SEARCH_SEEN_MS);
		assert.deepEqual(sent, []); // waiting
		visit.markEngaged(); // ten seconds, a click, or a second page
		assert.deepEqual(sent, [search('вода', true)]);
		goAway();
		visit.markEngaged();
		assert.equal(sent.length, 1);
		assert.equal(listening(), 0);
	} finally {
		mock.timers.reset();
	}
});

test('a search left before anyone showed themselves is counted without its words, and only once', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	try {
		const { sent, visit, searches, answer, goAway } = fakeSearch();
		searches.shown(answer('вода', 0));
		mock.timers.tick(SEARCH_SEEN_MS);
		searches.shown(answer('кава'));
		goAway(); // closed with кава on screen, before it was there long enough: read and gone
		visit.markEngaged();
		mock.timers.tick(SEARCH_SEEN_MS);
		assert.deepEqual(sent, [search('вода', false, 0), search('кава', false)]);
	} finally {
		mock.timers.reset();
	}
});

test('opening a result before the answer was on screen long enough counts it', () => {
	mock.timers.enable({ apis: ['setTimeout'] });
	try {
		const { sent, visit, searches, answer } = fakeSearch();
		searches.shown(answer('вода'));
		mock.timers.tick(200);
		searches.leaving(); // a result opened: the next page makes the visit engaged
		visit.markEngaged();
		mock.timers.tick(SEARCH_SEEN_MS);
		assert.deepEqual(sent, [search('вода', true)]);
	} finally {
		mock.timers.reset();
	}
});
