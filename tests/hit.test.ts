// Telling a person is on a page (watchEngagement in src/lib/hit.ts), with a
// stand-in window and document and Node's mocked clock.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import { ENGAGED_MS, watchEngagement, type EngagementScope } from '../src/lib/hit.ts';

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
