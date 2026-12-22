// What a round of practice scrolls to (src/lib/round-layout.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { scrollToShow } from '../src/lib/round-layout.ts';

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
