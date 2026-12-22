// Answers put aside when an account's cards leave the browser unsent
// (review/waiting.ts), and joined with it again when the same person returns.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAY, GOOD, answer, newCard } from '../src/lib/review/fsrs.ts';
import { isSent, parseRoom, rejoin, type Waiting } from '../src/lib/review/waiting.ts';

const T0 = Date.UTC(2026, 11, 22, 12);
const card = (word: string, ms: number) => answer(newCard(word, ms), GOOD, ms);
const waiting: Waiting = {
	cards: [card('кава', T0 - 2 * DAY), card('книга', T0 - 2 * DAY)],
	device: 'this-browser',
	days: { '2026-12-19': 5, '2026-12-20': 2 },
	unsentDays: ['2026-12-20'],
	imported: {},
	progress: null
};

test('what is put aside comes back from storage as it was, and damage is left out', () => {
	assert.deepEqual(parseRoom(JSON.parse(JSON.stringify({ a: waiting })), T0), { a: waiting });
	for (const damaged of [null, 'x', [], 3]) assert.deepEqual(parseRoom(damaged, T0), {});
	const mended = parseRoom({ a: null, b: { cards: 'x', days: 4, unsentDays: [1, 'd'] } }, T0);
	assert.deepEqual(mended, { b: { cards: [], device: null, days: {}, unsentDays: ['d'], imported: {}, progress: null } });
});

test('nothing is put aside once the account has it all', () => {
	assert.ok(!isSent(waiting));
	assert.ok(isSent({ ...waiting, cards: [], unsentDays: [] }));
});

test('practice since then is added, and no day is counted twice', () => {
	const later = card('кава', T0);
	const all = rejoin(waiting, {
		cards: new Map([['кава', later], ['дім', card('дім', T0)]]),
		days: { '2026-12-20': 1, '2026-12-22': 2 },
		imported: {},
		progress: {}
	});
	assert.deepEqual([...all.cards.keys()].sort(), ['дім', 'кава', 'книга']);
	assert.equal(all.cards.get('кава'), later);
	assert.deepEqual(all.days, { '2026-12-19': 5, '2026-12-20': 3, '2026-12-22': 2 });
	assert.deepEqual(all.unsentDays.sort(), ['2026-12-20', '2026-12-22']);
});
