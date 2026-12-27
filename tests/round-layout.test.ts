// What a round of practice scrolls to (src/lib/round-layout.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pressOnce, scrollToShow } from '../src/lib/round-layout.ts';

test('what is in view stays where it is', () => {
	assert.equal(scrollToShow(60, 500, 55, 560), 0);
	assert.equal(scrollToShow(55, 560, 55, 560), 0);
});

test('what the header hides comes down to just under it', () => {
	assert.equal(scrollToShow(-20, 300, 55, 560), -75);
});

test('what the button hides comes up to just over it, and no further', () => {
	assert.equal(scrollToShow(400, 620, 55, 560), 60);
});

test('what is taller than the room left is shown from its beginning', () => {
	assert.equal(scrollToShow(200, 900, 55, 560), 145);
	assert.equal(scrollToShow(55, 900, 55, 560), 0);
});

test('Enter held down on a button is one press, and typing is left alone', (t) => {
	class Element {
		inButton: boolean;
		constructor(inButton: boolean) {
			this.inButton = inButton;
		}
		closest() {
			return this.inButton ? this : null;
		}
	}
	const was = globalThis.Element;
	globalThis.Element = Element as unknown as typeof was;
	t.after(() => void (globalThis.Element = was));
	const stopped = (repeat: boolean, key: string, inButton: boolean) => {
		let prevented = false;
		pressOnce({ repeat, key, target: new Element(inButton), preventDefault: () => (prevented = true) } as unknown as KeyboardEvent);
		return prevented;
	};
	assert.equal(stopped(true, 'Enter', true), true);
	assert.equal(stopped(false, 'Enter', true), false);
	assert.equal(stopped(true, 'a', true), false);
	assert.equal(stopped(true, 'Enter', false), false);
});
