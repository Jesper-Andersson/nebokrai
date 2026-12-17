// The tips over a new rule's first question (src/lib/practice/tips.ts). The tests that draw sentences need nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { SHORT, wordsOf } from '../src/lib/practice/ease.ts';
import { drawGaps, drawRound } from '../src/lib/practice/gaps.ts';
import { markedParts, parts, seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { pointOf } from '../src/lib/practice/points.ts';
import { EASY_MARK, TIPS, TIP_LESSONS, askEasy, spoken, tipFor } from '../src/lib/practice/tips.ts';
import { WHERE } from '../src/lib/practice/where.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

test('every rule of a lesson on trial has a tip, and no other rule', () => {
	const trial = LESSONS.filter((lesson) => TIP_LESSONS.includes(lesson.id)).flatMap((lesson) => [...lesson.points]);
	assert.equal(trial.length, 12);
	assert.deepEqual(Object.keys(TIPS).sort(), [...trial].sort());
	for (const id of trial) assert.ok(pointOf(id), id);
});

test('the sentence shown is never about the noun asked for', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		const [one, two] = tip.examples;
		assert.notEqual(one.word, two.word, id);
		for (const asked of [one.word, two.word, 'хліб']) assert.notEqual(tipFor(id, asked)!.example.word, asked, `${id}: ${asked}`);
	}
	assert.equal(tipFor('z-ins', 'хліб'), undefined);
	// A headword with its stress mark is the same noun
	assert.equal(tipFor('na-loc', 'ро' + 'бо' + String.fromCharCode(0x301) + 'та')!.example.word, 'диван');
});

test('a tip is short: one marked ending, few words, one line of rule', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		for (const { uk, en } of tip.examples) {
			assert.equal(markedParts(uk).filter((part) => part.mark).length, 1, uk);
			assert.ok(spoken(uk).split(' ').length <= 5, uk);
			assert.match(spoken(uk), /^[А-ЯІЇЄҐа-яіїєґ’ ]+\.$/, uk);
			assert.ok(en.endsWith('.'), en);
		}
		const said = parts(tip.rule).map((part) => part.text).join('');
		assert.doesNotMatch(said, /[{}[\]]/, id);
		assert.ok(said.split(/\s+/).length <= 24, `${id}: ${said}`);
	}
});

test('only a rule with a tip and no card yet is asked easy', () => {
	assert.deepEqual(askEasy(['u-loc', 'na-loc', 'z-ins', 'u-loc'], (point) => point === 'na-loc'), ['u-loc:easy', 'na-loc', 'z-ins', 'u-loc:easy']);
	assert.deepEqual(askEasy(['u-loc:where'], () => false), ['u-loc:where']);
});

test('a rule just met is asked in short sentences, none twice', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	for (const ids of LESSONS.filter((lesson) => TIP_LESSONS.includes(lesson.id)).map((lesson) => lesson.points)) {
		const asked = Array.from({ length: 10 }, (_, i) => ids[i % ids.length]);
		for (const seed of ['a', 'b', 'c']) {
			const gaps = await drawRound(db, asked.map((point) => point + EASY_MARK), seededRandom(seed));
			assert.deepEqual(gaps.map((gap) => gap.point), asked);
			assert.equal(new Set(gaps.map((gap) => gap.uk)).size, gaps.length);
			for (const gap of gaps) assert.ok(wordsOf(gap.uk).length <= SHORT, gap.uk);
			// The first of each rule is as its tip says: one noun, its ending changed
			for (const gap of gaps.slice(0, ids.length)) {
				assert.equal(gap.number, 'singular', gap.uk);
				assert.notEqual(plain(gap.answer), plain(gap.word), gap.uk);
			}
		}
	}
});

test('points not marked easy are drawn as before, in the order asked', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const points = ['bez-gen', 'one-nom', 'u-acc:where', 'who-acc', 'bez-gen'];
	const [before, now] = [await drawGaps(db, points, seededRandom('x')), await drawRound(db, points, seededRandom('x'))];
	assert.deepEqual(now, before);
	const mixed = await drawRound(db, ['z-ins', 'u-loc:easy', 'z-ins'], seededRandom('y'));
	assert.deepEqual(mixed.map((gap) => gap.point), ['z-ins', 'u-loc', 'z-ins']);
});

test('a rule of where something is begins with sentences about places', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	for (const point of ['u-loc', 'na-loc']) {
		const gaps = await drawRound(db, Array<string>(5).fill(point + EASY_MARK), seededRandom(point));
		assert.equal(gaps.length, 5);
		for (const gap of gaps) {
			assert.ok(WHERE[point].includes(gap.tatoeba_id), gap.uk);
			assert.equal(gap.kind, undefined);
		}
	}
});
