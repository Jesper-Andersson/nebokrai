// Tells the site that a page was shown, a search made or a round finished,
// for the visit counts (POST /api/hit, src/lib/server/stats.ts). sendBeacon goes out even
// while the page is being left, sets no cookie of its own and is never waited for.
import type { CountedError } from './client-errors.ts';
import type { Finished } from './stats-sections.ts';

// `engaged` (a view) and kind 'engaged' say a person is there (countPage
// below); they carry `referrer`, the site the visit came from, when this
// page knows it, and `noMeaning` when the page is a word's that has no
// meaning, only forms (a word only VESUM knows). `suggested` is how many "did you mean" guesses stood under
// the answer: a search with no results but a guess is not counted as one
// that found nothing. A search says whether the visit was engaged by then.
export type Hit =
	| { kind: 'view'; path: string; engaged?: true; referrer?: string; noMeaning?: true }
	| { kind: 'engaged'; path: string; referrer?: string; noMeaning?: true }
	| { kind: 'search'; query: string; results: number; suggested: number; engaged: boolean }
	| { kind: 'finished'; what: Finished }
	| ({ kind: 'error' } & CountedError);

/**
 * Count a round finished (FINISHED in stats-sections.ts): a total for the
 * day, with nothing about who finished it.
 */
export function sendFinished(what: Finished): void {
	sendHit({ kind: 'finished', what });
}

/** How the browser says this document was loaded (PerformanceNavigationTiming.type). */
export type LoadType = 'navigate' | 'reload' | 'back_forward' | 'prerender' | undefined;

/**
 * Where a page loaded in full stands in its visit. `later`: it is a later
 * page of a visit already under way, opened from another of this site's
 * pages: a link opened in a new tab, or a link the site does not handle
 * itself. `referrer`: the site the visit came from, as a host name
 * (`www.google.com` from `https://www.google.com/search?q=…`; the rest of
 * that address never leaves the browser), '' for none, and undefined when
 * this page cannot know it because another of the site's pages opened it.
 *
 * A reload is not a later page, even of a page opened from the site: it is
 * the same page again. A browser that does not say how the page was loaded
 * is taken to be at the first page, which then has to be used to count.
 * Nothing is kept in the browser to tell a visit apart: a page reached by
 * the site's own links runs in the same document (countPage), and one opened
 * from it says so in document.referrer.
 */
export function visitStart(referrer: string, here: string, type: LoadType): { later: boolean; referrer?: string } {
	let host = '';
	try {
		host = new URL(referrer).hostname;
	} catch {
		return { later: false, referrer: '' }; // no referrer at all: a typed address, a bookmark
	}
	if (host !== here) return { later: false, referrer: host };
	return { later: type === 'navigate' || type === 'back_forward' };
}

export function sendHit(hit: Hit): void {
	if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
	// A browser driven by a program (a test, a screenshot run) is not a visitor
	if (navigator.webdriver) return;
	try {
		navigator.sendBeacon('/api/hit', JSON.stringify(hit));
	} catch {
		// A browser may refuse a beacon (too many queued): the count is not worth an error.
	}
}

/**
 * How long a page must be on screen before the visit counts as a person's
 * without any input: Google Analytics' "engaged session" is ten seconds too.
 *
 * Why a visit has to earn it: on 26 to 28 Nov 2026 a scraper drove a real
 * browser through residential addresses in many countries, one page from
 * each, and was counted as about 98,000 visitors. It hid navigator.webdriver
 * and sent a browser's user agent, so neither check above saw it; it never
 * clicked, scrolled or stayed. The plain view is still counted beside this.
 */
export const ENGAGED_MS = 10_000;

const INPUT = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

/** What watchEngagement needs of `window` and `document`, so a test can stand in for them. */
export interface EngagementScope {
	window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
	document: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>;
}

/**
 * Calls `engaged` once, on the first click, tap, key or scroll, or after
 * ENGAGED_MS with the tab visible (time in a hidden tab does not count).
 * Returns a function that stops watching without calling it.
 */
export function watchEngagement(engaged: () => void, scope?: EngagementScope, ms = ENGAGED_MS): () => void {
	const env = scope ?? (typeof window === 'undefined' ? null : { window, document });
	if (!env) return () => {};
	let left = ms;
	let since = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	// Capture, so a scroll inside a list or a table counts too: scroll does not bubble
	const options = { capture: true, passive: true };
	const run = () => {
		since = Date.now();
		timer = setTimeout(fire, left);
	};
	const pause = () => {
		clearTimeout(timer);
		timer = undefined;
		left = Math.max(0, left - (Date.now() - since));
	};
	const visibility = () => {
		if (env.document.visibilityState === 'visible') {
			if (timer === undefined) run();
		} else if (timer !== undefined) pause();
	};
	const stop = () => {
		clearTimeout(timer);
		for (const name of INPUT) env.window.removeEventListener(name, fire, options);
		env.document.removeEventListener('visibilitychange', visibility);
	};
	function fire() {
		stop();
		engaged();
	}
	for (const name of INPUT) env.window.addEventListener(name, fire, options);
	env.document.addEventListener('visibilitychange', visibility);
	if (env.document.visibilityState === 'visible') run();
	return stop;
}

/**
 * Whether a person has shown themselves in this visit, as far as this
 * document knows, and who waits for that (searches seen before it). Once
 * engaged, a visit stays so: every later page is a person's at once.
 */
export function createVisit() {
	const waiting = new Set<() => void>();
	return {
		engaged: false,
		markEngaged() {
			if (this.engaged) return;
			this.engaged = true;
			for (const fn of [...waiting]) fn();
			waiting.clear();
		},
		/** Call `fn` once the visit is engaged; returns a function that stops waiting. */
		whenEngaged(fn: () => void): () => void {
			waiting.add(fn);
			return () => waiting.delete(fn);
		}
	};
}
export type VisitState = ReturnType<typeof createVisit>;

/** This document's visit. */
export const visit = createVisit();

/** What countPage needs of the browser, so a test can stand in for it. */
export interface PageCounterScope {
	send: (hit: Hit) => void;
	visit: VisitState;
	/** visitStart() for this document, asked on its first page only. */
	start: () => { later: boolean; referrer?: string };
	/** watchEngagement() on the page now shown. */
	watch: (engaged: () => void) => () => void;
}

function browserScope(): PageCounterScope {
	return {
		send: sendHit,
		visit,
		start: () => {
			const [entry] = performance.getEntriesByType?.('navigation') ?? [];
			const type = (entry as PerformanceNavigationTiming | undefined)?.type as LoadType;
			return visitStart(document.referrer, location.hostname, type);
		},
		watch: (engaged) => watchEngagement(engaged)
	};
}

/**
 * Count the pages of a visit (+layout.svelte calls it after each page shown).
 *
 * A page is a person's at once when it is a later page of the visit: reached
 * by the site's own links in this document (`entered` false), or opened from
 * another of its pages (visitStart). Google Analytics counts a second page
 * the same way, so a short visit of two quick lookups is a person's. The
 * first page is not: a program that opens one page and goes must not count.
 * It becomes a person's on the first input or after ENGAGED_MS on screen,
 * and the input that opens a second page (a click, a key) does that first.
 *
 * The visit's referring site goes with the engaged hits, not the plain view:
 * the server counts it at the visitor's first engaged hit of the day. So
 * does `noMeaning` (a word page with no meaning), so that only people's
 * opens of such a word are counted.
 * `path` null stops watching and counts nothing (a page that is not counted).
 */
export function pageCounter(scope?: PageCounterScope) {
	let arrival: string | undefined;
	let stopWatching = () => {};
	return function countPage(path: string | null, entered: boolean, noMeaning = false): void {
		const env = scope ?? browserScope();
		stopWatching();
		stopWatching = () => {};
		let later = !entered;
		if (entered) {
			const start = env.start();
			arrival = start.referrer;
			later = start.later;
		}
		if (path === null) return;
		const from = {
			...(arrival === undefined ? {} : { referrer: arrival }),
			...(noMeaning ? { noMeaning: true as const } : {})
		};
		if (later) {
			env.visit.markEngaged();
			env.send({ kind: 'view', path, engaged: true, ...from });
			return;
		}
		env.send({ kind: 'view', path });
		stopWatching = env.watch(() => {
			env.visit.markEngaged();
			env.send({ kind: 'engaged', path, ...from });
		});
	};
}

/** This document's page counter. */
export const countPage = pageCounter();

/**
 * Report a search once its answer has been looked at: on screen for
 * SEARCH_SEEN_MS, or a result opened before that. Not per letter typed.
 * Call `shown` with each new answer (null when the box is emptied, which
 * drops one not yet looked at) and `leaving` before a result is opened.
 *
 * Each search is sent once, saying whether the visit was engaged. One looked
 * at before anyone showed themselves (a page opened at /?q=… and left
 * alone) waits: if the visit becomes engaged, by input, ten seconds or a
 * second page, it is sent as engaged and its words are kept; if the page is
 * put away or closed first, it is sent as not engaged, counted without its
 * words. So a scraper opening /?q=… for every word adds to the count only.
 */
export const SEARCH_SEEN_MS = 1500;
/** Most searches waiting for the visit to be engaged; an older one is sent as not engaged. */
const MAX_WAITING = 20;

type Answer = { query: string; results: number; suggested: number };

// Misspelled English put right and sentences close to a whole one are guesses
// too, and so is the line about a Polish word or a first name: a search that
// showed them did not find nothing
const suggestedIn = (a: { suggestions: unknown[]; corrected?: { results: unknown[] }; sentences?: unknown[]; alike?: unknown; named?: unknown }) =>
	a.suggestions.length + (a.corrected?.results.length ?? 0) + (a.sentences?.length ?? 0) + (a.alike ? 1 : 0) + (a.named ? 1 : 0);

/** What searchReporter needs of the page, so a test can stand in for it. */
export interface SearchScope {
	send: (hit: Hit) => void;
	visit: VisitState;
	/** Listen for the page being put away (hidden) or closed; returns a function that stops. */
	onGone: (gone: () => void) => () => void;
}

function pageGone(gone: () => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const hidden = () => {
		if (document.visibilityState === 'hidden') gone();
	};
	window.addEventListener('pagehide', gone);
	document.addEventListener('visibilitychange', hidden);
	return () => {
		window.removeEventListener('pagehide', gone);
		document.removeEventListener('visibilitychange', hidden);
	};
}

export function searchReporter(scope: SearchScope = { send: sendHit, visit, onGone: pageGone }) {
	// The last answer looked at, so the same answer shown again is not a second search
	let last = '';
	let pending: Answer | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const waiting: Answer[] = [];
	// Listening only while an answer waits, so a reporter that is done holds nothing
	let stopListening: (() => void) | null = null;
	const listen = () => {
		if (stopListening || (!pending && !waiting.length)) return;
		const stopGone = scope.onGone(gone);
		const stopEngaged = scope.visit.whenEngaged(() => release(true));
		stopListening = () => {
			stopGone();
			stopEngaged();
		};
	};
	const quiet = () => {
		if (pending || waiting.length) return;
		stopListening?.();
		stopListening = null;
	};
	const send = (answer: Answer, engaged: boolean) => scope.send({ kind: 'search', ...answer, engaged });
	const release = (engaged: boolean) => {
		for (const answer of waiting.splice(0)) send(answer, engaged);
		quiet();
	};
	// The pending answer has been looked at: sent now, or kept waiting for the visit to be engaged
	const seen = () => {
		clearTimeout(timer);
		const answer = pending;
		pending = null;
		if (answer && answer.query !== last) {
			last = answer.query;
			if (scope.visit.engaged) send(answer, true);
			else {
				if (waiting.length >= MAX_WAITING) send(waiting.shift()!, false);
				waiting.push(answer);
			}
		}
		quiet();
	};
	// Put away or closed: what was on screen was read, and nothing more will come of it
	function gone() {
		seen();
		release(false);
	}
	return {
		shown(answer: {
			query: string; results: unknown[]; suggestions: unknown[];
			corrected?: { results: unknown[] }; sentences?: unknown[]; alike?: unknown; named?: unknown;
		} | null) {
			clearTimeout(timer);
			pending = answer && answer.query.trim()
				? { query: answer.query.trim(), results: answer.results.length, suggested: suggestedIn(answer) }
				: null;
			if (pending) {
				listen();
				timer = setTimeout(seen, SEARCH_SEEN_MS);
			} else quiet();
		},
		leaving: seen
	};
}
