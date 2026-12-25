// The arrow keys on the on-screen keyboard (src/lib/keyboard-keys.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { keyTo } from '../src/lib/keyboard-keys.ts';

// й ц у / ф і, half a key in / a wide key and a narrow one
const ROWS = [
	[{ id: 'й', col: 1, span: 2 }, { id: 'ц', col: 3, span: 2 }, { id: 'у', col: 5, span: 2 }],
	[{ id: 'ф', col: 2, span: 2 }, { id: 'і', col: 4, span: 2 }],
	[{ id: 'space', col: 1, span: 4 }, { id: 'ґ', col: 5, span: 2 }]
];

test('left and right reach every key, on from one row to the next', () => {
	const all = ROWS.flat().map(({ id }) => id);
	const reached = [all[0]];
	for (let at: string | undefined = all[0]; (at = keyTo('ArrowRight', at, ROWS)); ) reached.push(at);
	assert.deepEqual(reached, all);
	assert.equal(keyTo('ArrowLeft', 'ф', ROWS), 'у');
	assert.equal(keyTo('ArrowLeft', 'й', ROWS), undefined);
	assert.equal(keyTo('ArrowRight', 'ґ', ROWS), undefined);
});

test('up and down take the key that lies most under or over this one', () => {
	assert.equal(keyTo('ArrowDown', 'й', ROWS), 'ф');
	assert.equal(keyTo('ArrowDown', 'ф', ROWS), 'space');
	assert.equal(keyTo('ArrowUp', 'ґ', ROWS), 'і');
	// ц and у lie over it alike: the first
	assert.equal(keyTo('ArrowUp', 'і', ROWS), 'ц');
	assert.equal(keyTo('ArrowUp', 'й', ROWS), undefined);
	assert.equal(keyTo('ArrowDown', 'ґ', ROWS), undefined);
});

test('Home and End go to the ends of the row, and other keys go nowhere', () => {
	assert.equal(keyTo('Home', 'у', ROWS), 'й');
	assert.equal(keyTo('End', 'й', ROWS), 'у');
	for (const key of ['Enter', ' ', 'Tab', 'a']) assert.equal(keyTo(key, 'ц', ROWS), undefined, key);
	assert.equal(keyTo('ArrowRight', 'gone', ROWS), undefined);
});
