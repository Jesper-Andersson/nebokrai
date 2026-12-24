// The ways to practise picked out on /learn (src/lib/learn/picks.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PICKS, picksOf } from '../src/lib/learn/picks.ts';
import type { ProgressRecords } from '../src/lib/review/progress.ts';

const SETS = { topics: ['cafe', 'cooking'], dialogues: ['cafe', 'shop'], numbers: ['to-20', 'days'] };
const sets = (marks: Record<string, number>) => ({
	sets: Object.fromEntries(Object.entries(marks).map(([id, day]) => [id, { times: 1, day }])), updated_at: 1
});
const picked = (records: ProgressRecords, today: Parameters<typeof picksOf>[1] = [], stories = true) =>
	picksOf(records, today, SETS, stories).map((pick) => (pick.why === 'next' ? `${pick.id}/${pick.set}` : pick.id));

test('one who has tried nothing is offered the first three', () => {
	assert.deepEqual(picked({}), ['phrases', 'topics', 'dialogues']);
});

test('the next of what was practised last comes first, and is not offered as new', () => {
	assert.deepEqual(picked({ topics: sets({ cafe: 5 }), numbers: sets({ 'to-20': 9 }) }), ['numbers/days', 'phrases', 'dialogues']);
});

test('what is finished has no next', () => {
	assert.deepEqual(picked({ topics: sets({ cafe: 5, cooking: 6 }) }), ['phrases', 'dialogues', 'stories']);
});

test('what today’s list names is left out', () => {
	const today = [{ kind: 'phrases', done: false, due: [], next: null }, { kind: 'story', done: false, level: 1 }, { kind: 'numbers', done: false, due: ['days'] }] as const;
	assert.deepEqual(picked({ numbers: sets({ 'to-20': 9 }) }, today), ['topics', 'dialogues', 'stress']);
});

test('no stories are offered where there are none, and nothing when all was tried', () => {
	const all: ProgressRecords = {
		phrases: sets({ hello: 1 }), topics: sets({ cafe: 1, cooking: 1 }), dialogues: sets({ cafe: 1, shop: 1 }), numbers: sets({ 'to-20': 1, days: 1 }),
		stress: { asked: { 'word:вода': { at: 1, right: true } }, updated_at: 1 }, build: sets({ a: 1 })
	};
	assert.deepEqual(picked(all, [], false), ['check']);
	assert.ok(picksOf({}, [], SETS, true).length <= PICKS);
});
