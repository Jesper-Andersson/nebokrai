// The phone's Back in a round and over an open panel (src/lib/back.ts), with a
// window that only knows what that file asks of it. That a real page is shut
// and left as it should be is seen in the browser (scripts/smoke.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { takeBack } from '../src/lib/back.ts';

function phone({ touch = true, watches = true } = {}) {
	const open: Watcher[] = [];
	class Watcher {
		onclose: (() => void) | null = null;
		constructor() {
			open.push(this);
		}
		destroy() {
			if (open.includes(this)) open.splice(open.indexOf(this), 1);
		}
	}
	const keys = new Set<(event: KeyboardEvent) => void>();
	return {
		/** What Back or Escape does: true when a watcher took it, false when the page is left. */
		request() {
			const top = open.pop();
			top?.onclose?.();
			return !!top;
		},
		key: (key: string, isTrusted = true) => keys.forEach((hear) => hear({ key, isTrusted } as KeyboardEvent)),
		listeners: () => keys.size,
		CloseWatcher: watches ? Watcher : undefined,
		matchMedia: () => ({ matches: touch }),
		addEventListener: (_: string, hear: (event: KeyboardEvent) => void) => void keys.add(hear),
		removeEventListener: (_: string, hear: (event: KeyboardEvent) => void) => void keys.delete(hear)
	};
}

test('Back does what was asked once, and the next one leaves the page', () => {
	const around = phone();
	let backs = 0;
	takeBack(() => backs++, around);
	assert.equal(around.request(), true);
	assert.equal(backs, 1);
	assert.equal(around.request(), false);
});

test('given up, Back is the page before again', () => {
	const around = phone();
	let backs = 0;
	takeBack(() => backs++, around)();
	assert.equal(around.request(), false);
	assert.equal(backs, 0);
	assert.equal(around.listeners(), 0);
});

test('Escape on a tablet with a keyboard does not end a round, and Back still does', () => {
	const around = phone();
	let backs = 0;
	takeBack(() => backs++, around);
	around.key('Escape');
	around.request();
	assert.equal(backs, 0);
	around.key('a');
	// The Escape this site sends itself, to shut a panel over the round
	around.key('Escape', false);
	around.request();
	assert.equal(backs, 1);
});

test('with a mouse, or a browser without it, nothing is changed', () => {
	for (const around of [phone({ touch: false }), phone({ watches: false })]) {
		takeBack(() => assert.fail(), around)();
		assert.equal(around.request(), false);
	}
});
