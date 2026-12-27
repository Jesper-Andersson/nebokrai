// Answers put aside when an account's cards leave the browser unsent
// (review/waiting.ts), and joined with it again when the same person returns.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAY, GOOD, answer, newCard } from '../src/lib/review/fsrs.ts';
import { addWaiting, isSent, parseRoom, rejoin, type Waiting } from '../src/lib/review/waiting.ts';

const T0 = Date.UTC(2026, 11, 22, 12);
const card = (word: string, ms: number) => answer(newCard(word, ms), GOOD, ms);
const waiting: Waiting = {
	cards: [card('кава', T0 - 2 * DAY), card('книга', T0 - 2 * DAY)],
	device: 'this-browser',
	days: { '2026-12-19': 5, '2026-12-20': 2 },
	unsentDays: ['2026-12-20'],
	imported: {},
	progress: null,
	settings: null
};

test('what is put aside comes back from storage as it was, and damage is left out', () => {
	assert.deepEqual(parseRoom(JSON.parse(JSON.stringify({ a: waiting })), T0), { a: waiting });
	for (const damaged of [null, 'x', [], 3]) assert.deepEqual(parseRoom(damaged, T0), {});
	const mended = parseRoom({ a: null, b: { cards: 'x', days: 4, unsentDays: [1, 'd'] } }, T0);
	assert.deepEqual(mended, { b: { cards: [], device: null, days: {}, unsentDays: ['d'], imported: {}, progress: null, settings: null } });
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

test('two pages left open put their answers aside together', () => {
	const settings = { new_per_day: 5, decks: ['saved'], paused: [], goal_days: 3, plan: '', updated_at: T0 };
	const later = card('кава', T0);
	const all = addWaiting(
		{ ...waiting, settings },
		{ ...waiting, cards: [later, card('дім', T0)], days: { '2026-12-20': 1, '2026-12-22': 4 }, unsentDays: ['2026-12-22'] }
	);
	assert.deepEqual(all.cards.map((c) => c.word).sort(), ['дім', 'кава', 'книга']);
	assert.equal(all.cards.find((c) => c.word === 'кава'), later);
	assert.deepEqual(all.days, { '2026-12-19': 5, '2026-12-20': 2, '2026-12-22': 4 });
	assert.deepEqual(all.unsentDays.sort(), ['2026-12-20', '2026-12-22']);
	assert.deepEqual(all.settings, settings);
	assert.ok(!isSent({ ...waiting, cards: [], unsentDays: [], settings }));
});
