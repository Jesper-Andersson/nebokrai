// Typing into a one-word answer (src/lib/type-at-caret.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { erased, typedOver } from '../src/lib/type-at-caret.ts';

test('a letter goes where the caret is', () => {
	assert.deepEqual(typedOver('рк', 1, 1, 'о'), ['рок', 2]);
	assert.deepEqual(typedOver('ро', 2, 2, 'к'), ['рок', 3]);
});

test('a letter takes the place of what is selected, as in any other field', () => {
	assert.deepEqual(typedOver('Пога', 0, 4, 'р'), ['р', 1]);
	assert.deepEqual(typedOver('погода', 2, 4, 'к'), ['покда', 3]);
});

test('erasing takes what is selected, or the letter before the caret', () => {
	assert.deepEqual(erased('Пога', 0, 4), ['', 0]);
	assert.deepEqual(erased('рок', 2, 2), ['рк', 1]);
	assert.deepEqual(erased('рок', 0, 0), ['рок', 0]);
	assert.deepEqual(erased('а😀', 3, 3), ['а', 1], 'an emoji goes whole');
});
