// The tips over a new rule's first question (src/lib/practice/tips.ts). The tests that draw sentences need nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { SHORT, wordsOf } from '../src/lib/practice/ease.ts';
import { drawGaps, drawRound } from '../src/lib/practice/gaps.ts';
import { markedParts, parts, seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { isAgreementPoint } from '../src/lib/practice/agreement-rules.ts';
import { isChoicePoint } from '../src/lib/practice/choice.ts';
import { endingRows, isEndingsPoint } from '../src/lib/practice/endings.ts';
import { pointOf } from '../src/lib/practice/points.ts';
import { EASY_MARK, TIPS, askEasy, asksEasy, spoken, tipFor } from '../src/lib/practice/tips.ts';
import { WHERE } from '../src/lib/practice/where.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

test('every rule of every lesson has a tip, and nothing else has one', () => {
	const all = LESSONS.flatMap((lesson) => [...lesson.points]);
	assert.deepEqual(Object.keys(TIPS).sort(), [...all].sort());
	for (const id of all) assert.ok(pointOf(id), id);
});

/** What a tip's marked word must be: the point's case, in the singular but where the rule asks for many. */
const PLURAL = new Set(['few-nom', 'many-gen', 'sered-gen']);

test('the word marked in a tip is its noun in the case the rule asks for', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	for (const [id, tip] of Object.entries(TIPS)) {
		if (isEndingsPoint(id) || isChoicePoint(id) || isAgreementPoint(id)) continue;
		const point = pointOf(id)!;
		const number = PLURAL.has(id) ? 'plural' : 'singular';
		for (const { uk, word } of tip.examples) {
			const marked = plain(uk.split(' ').find((token) => token.includes('['))!.replace(/[[\].,]/g, ''));
			const rows = await db.all<{ tags: string }>(
				`SELECT f.tags FROM forms f JOIN entries e ON e.id = f.entry_id
				 WHERE e.pos IN ('noun', 'name') AND e.word = ? AND f.plain = ?`,
				[word, marked]
			);
			const tags = rows.map((row) => JSON.parse(row.tags) as string[]);
			assert.ok(tags.some((t) => t.includes(point.case!) && t.includes(number)), `${id}: ${uk} (${word} ${point.case} ${number})`);
		}
	}
});

/** The tags of the form a pronoun asks for, in the order of endingRows. */
const PERSON: Readonly<Record<string, [row: number, tags: string[]]>> = {
	Я: [0, ['first-person', 'singular']],
	Він: [2, ['third-person', 'singular']],
	Вона: [2, ['third-person', 'singular']]
};

test('the verb marked in a tip is in the form its subject asks for', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const ids = Object.keys(TIPS).filter(isEndingsPoint);
	assert.equal(ids.length, 3);
	for (const id of ids) {
		for (const { uk, word } of TIPS[id].examples) {
			const [subject, verb] = uk.split(' ');
			const [row, wanted] = PERSON[subject];
			assert.equal(/\[(.+)\]/.exec(verb)![1], endingRows(id)[row].ending, uk);
			const rows = await db.all<{ tags: string }>(
				"SELECT f.tags FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.pos = 'verb' AND e.word = ? AND f.plain = ?",
				[word, plain(verb.replace(/[[\]]/g, ''))]
			);
			const tags = rows.map((found) => JSON.parse(found.tags) as string[]);
			assert.ok(tags.some((t) => ['present', ...wanted].every((tag) => t.includes(tag))), `${id}: ${uk}`);
		}
		// The line of rule has all six
		for (const { ending } of endingRows(id)) assert.ok(TIPS[id].rule.includes(`[-${ending}]`), `${id}: -${ending}`);
	}
});

test('the sentence shown is never about the noun asked for', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		const [one, two] = tip.examples;
		// буду, їхній: one word, asked in all its sentences
		if (['future-budu', 'poss-their'].includes(id)) continue;
		assert.notEqual(one.word, two.word, id);
		for (const asked of [one.word, two.word, 'хліб']) assert.notEqual(tipFor(id, asked)!.example.word, asked, `${id}: ${asked}`);
	}
	assert.equal(tipFor('no-such-rule', 'хліб'), undefined);
	// A headword with its stress mark is the same noun
	assert.equal(tipFor('na-loc', 'ро' + 'бо' + String.fromCharCode(0x301) + 'та')!.example.word, 'диван');
});

test('a tip is short: one marked ending, few words, one line of rule', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		for (const { uk, en } of tip.examples) {
			assert.equal(markedParts(uk).filter((part) => part.mark).length, 1, uk);
			assert.ok(spoken(uk).split(' ').length <= 5, uk);
			assert.match(spoken(uk), /^[А-ЯІЇЄҐа-яіїєґ’0-9 ,]+[.!?]$/, uk);
			assert.match(en, /[.!?]$/, en);
		}
		const said = parts(tip.rule).map((part) => part.text).join('');
		assert.doesNotMatch(said, /[{}[\]]/, id);
		assert.ok(said.split(/\s+/).length <= 24, `${id}: ${said}`);
	}
});

test('only a rule with a tip and no card yet is asked easy', () => {
	assert.deepEqual(askEasy(['u-loc', 'na-loc', 'z-ins', 'u-loc'], (point) => point === 'na-loc'), ['u-loc:easy', 'na-loc', 'z-ins:easy', 'u-loc:easy']);
	// Made sentences are short already
	assert.deepEqual(askEasy(['few-nom', 'who-acc'], () => false), ['few-nom', 'who-acc']);
	assert.deepEqual(askEasy(['u-loc:where'], () => false), ['u-loc:where']);
});

/**
 * Rules whose short sentences are almost all about a word that does not
 * change, so the first may be one: відповідати на дзвінок, грати у футбол.
 * Checked 2026-12-17 over five seeds; every other rule's first changed.
 */
const UNCHANGED = new Set(['vidpovidaty-na-acc', 'hraty-u-acc']);

test('a rule just met is asked in short sentences, none twice', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	for (const ids of LESSONS.filter((lesson) => lesson.points.every(asksEasy)).map((lesson) => lesson.points)) {
		const asked = Array.from({ length: 10 }, (_, i) => ids[i % ids.length]);
		for (const seed of ['a', 'b', 'c']) {
			const gaps = await drawRound(db, asked.map((point) => point + EASY_MARK), seededRandom(seed));
			assert.deepEqual(gaps.map((gap) => gap.point), asked);
			assert.equal(new Set(gaps.map((gap) => gap.uk)).size, gaps.length);
			for (const gap of gaps) assert.ok(wordsOf(gap.uk).length <= SHORT, gap.uk);
			// The first of each rule is as its tip says: one noun, its ending changed
			for (const gap of gaps.slice(0, ids.length).filter((gap) => !UNCHANGED.has(gap.point))) {
				if (!PLURAL.has(gap.point)) assert.equal(gap.number, 'singular', gap.uk);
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
