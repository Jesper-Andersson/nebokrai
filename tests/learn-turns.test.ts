// The exercise whose turn it is in today's list (src/lib/learn/turns.ts). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import { turnOf } from '../src/lib/learn/turns.ts';
import { DAY } from '../src/lib/review/fsrs.ts';
import { mergeRecords, parseRecords, type ProgressRecords } from '../src/lib/review/progress.ts';

const sets = (marks: Record<string, number>) => ({
	sets: Object.fromEntries(Object.entries(marks).map(([id, day]) => [id, { times: 1, day }])), updated_at: 1
});
const TODAY = 20_800;

test('a week brings seven different exercises, and the same one all day', () => {
	const week = Array.from({ length: 7 }, (_, i) => turnOf({}, TODAY + i, true).turn.id);
	assert.equal(new Set(week).size, 7);
	assert.deepEqual(turnOf({}, TODAY, true), turnOf({}, TODAY, true));
	assert.ok(!Array.from({ length: 7 }, (_, i) => turnOf({}, TODAY + i, false).turn.id).includes('reading'));
});

test('what was done today stands as done, whichever it was', () => {
	assert.deepEqual(turnOf({ lately: sets({ build: TODAY }) }, TODAY, true), { turn: { id: 'build' }, done: true });
	assert.deepEqual(turnOf({ dialogues: sets({ shop: TODAY }) }, TODAY, true), { turn: { id: 'dialogues', set: 'shop' }, done: true });
	assert.equal(turnOf({ lately: sets({ build: TODAY - 1 }) }, TODAY, true).done, false);
});

test('sets are offered in order, and a kind with none left is passed over', () => {
	const offered = (records: ProgressRecords) => Array.from({ length: 7 }, (_, i) => turnOf(records, TODAY + i, true).turn);
	const first = offered({ dialogues: sets({ cafe: TODAY - 9 }) }).find(({ id }) => id === 'dialogues');
	assert.deepEqual(first, { id: 'dialogues', set: 'shop' });
	const all = sets(Object.fromEntries(DIALOGUE_IDS.map((id) => [id, TODAY - 9])));
	assert.ok(offered({ dialogues: all }).every(({ id }) => id !== 'dialogues'));
});

test('the day of an exercise is kept and joined, the later day winning', () => {
	const now = TODAY * DAY;
	const read = parseRecords({ lately: sets({ listening: TODAY }) }, now);
	assert.deepEqual(read.lately?.sets, { listening: { times: 1, day: TODAY } });
	assert.equal(mergeRecords(read, { lately: sets({ listening: TODAY - 3 }) }).lately?.sets.listening.day, TODAY);
});
