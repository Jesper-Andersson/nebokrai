// Homework (src/lib/practice/homework.ts): the same sentences for everyone
// with the link, and a result a teacher can read.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { drawSet } from '../src/lib/practice/gaps.ts';
import { homeworkPath, lineOf, newSet, parseSet, resultText, seeded } from '../src/lib/practice/homework.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { planRound, type Gap } from '../src/lib/practice/round.ts';
import { askEasy } from '../src/lib/practice/tips.ts';
import { openLocal } from './local-db.ts';

test('a set made is a set read, and anything else is none', () => {
	for (let i = 0; i < 50; i++) {
		const set = newSet(Math.random);
		assert.equal(parseSet(set), set);
	}
	for (const bad of [null, '', 'abc', 'ABCDEF', 'a b c d', 'абвгд', "x'; --"]) assert.equal(parseSet(bad), null);
});

test('a link names its lesson or its rule, and how to answer', () => {
	assert.equal(homeworkPath({ lesson: 'where', set: 'abc234', typing: false }), '/practice?lesson=where&set=abc234');
	assert.equal(homeworkPath({ lesson: 'where', rule: 'u-loc', set: 'abc234', typing: true }), '/practice?rule=u-loc&set=abc234&answer=type');
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('every lesson gives two students the same ten sentences, and another set gives others', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { id, points } of LESSONS) {
		const draw = (set: string) => drawSet(db, askEasy(planRound(points, new Map(), 0, seeded(set), points), () => false), set);
		const [one, two, other] = await Promise.all([draw('abc234'), draw('abc234'), draw('zyx987')]);
		assert.equal(one.length, 10, id);
		assert.deepEqual(one, two, id);
		assert.notDeepEqual(one.map((gap) => gap.uk), other.map((gap) => gap.uk), id);
	}
});

const GAP: Gap = {
	point: 'bez-gen', uk: 'Кава без цукру.', en: 'Coffee without sugar.', start: 9, length: 5, answer: 'цу́кру', also: [],
	number: 'singular', word: 'цукор', headword: 'цу́кор', choices: [], forms: ['цукор', 'цукру'], tatoeba_id: 0
};

test('the result says what was answered and what was right, with no stress marks', () => {
	const lines = [lineOf(GAP, 'missed', 'цу́кор'), lineOf(GAP, 'helped', 'цу́кру'), lineOf(GAP, 'missed', '')];
	assert.equal(
		resultText({ title: 'T', score: '1 of 3', helped: 'with a hint', link: 'L', lines }),
		'T\n1 of 3\n\n1. ✗ Кава без ___. цукор → цукру\n2. ✓ Кава без ___. цукру (with a hint)\n3. ✗ Кава без ___. – → цукру\n\nL'
	);
	const where = { ...GAP, point: 'u-acc', kind: 'where' as const };
	assert.deepEqual(lineOf(where, 'missed', 'where'), { sentence: GAP.uk, given: 'де?', right: 'куди?', outcome: 'missed' });
});
