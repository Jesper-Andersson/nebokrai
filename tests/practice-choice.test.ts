// Choosing between verbs (src/lib/practice/choice.ts, aspect.ts). The tests of the verbs' forms need nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { ASPECT_PICKS } from '../src/lib/practice/aspect.ts';
import {
	choiceExamples, choiceGap, drawChoice, isChoicePoint, picksOf, readPick, type ChoiceAsked
} from '../src/lib/practice/choice.ts';
import { choiceRules } from '../src/lib/practice/choice-rules.ts';
import { drawGaps, pointCounts } from '../src/lib/practice/gaps.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS, isChosen } from '../src/lib/practice/lessons.ts';
import { POINTS, pointOf } from '../src/lib/practice/points.ts';
import { ROUND } from '../src/lib/practice/round.ts';
import { TIPS } from '../src/lib/practice/tips.ts';
import type { Db } from '../src/lib/search/db.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';
const points = POINTS.filter((point) => point.kind === 'choice').map((point) => point.id);
const STRESS = '\u0301';

test('every choice of verb has sentences, and rules to show', () => {
	assert.ok(points.length);
	for (const point of points) {
		assert.ok(isChoicePoint(point), point);
		assert.ok(picksOf(point).length >= 2 * ROUND, `${point}: a round and another without repeating`);
	}
	assert.ok(!isChoicePoint('u-loc'));
});

test('a sentence is read into its text, its clues and the verb left out', () => {
	assert.deepEqual(readPick('{Щодня} він [чита́в] газету {вранці}.'), {
		text: 'Щодня він читав газету вранці.', start: 10, answer: 'чита́в', clues: [[0, 5], [23, 6]]
	});
});

test('every sentence is complete: one verb, a clue, partners for each choice and a reason in both languages', () => {
	const seen = new Set<string>();
	for (const point of points) {
		for (const pick of picksOf(point)) {
			assert.equal(pick.uk.match(/\[/g)?.length, 1, pick.uk);
			assert.equal(pick.uk.match(/\]/g)?.length, 1, pick.uk);
			const gap = choiceGap(point, pick, () => 0);
			assert.ok(gap.clues!.length >= 1, pick.uk);
			assert.doesNotMatch(gap.uk, /[{}[\]\u0301]/, pick.uk);
			assert.match(gap.uk, /^[А-ЯІЇЄҐа-яіїєґ’,\- ]+[.?!]$/, pick.uk);
			// Through plain on both sides: п’яти is compared with the dictionary's kind of apostrophe
			assert.equal(plain(gap.uk.slice(gap.start, gap.start + gap.length)), plain(gap.answer));
			assert.match(pick.en, /[.?!]$/, pick.en);
			assert.ok(gap.choices.length >= 2 && gap.choices.length <= 4, pick.uk);
			assert.equal(new Set(gap.choices).size, gap.choices.length, pick.uk);
			assert.equal(pick.words.length, gap.choices.length, pick.uk);
			// The dictionary form goes with its own choice, however they are shuffled
			assert.equal(gap.words![gap.choices.indexOf(gap.answer)], pick.words[0]);
			for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).practice.verb.why[pick.why], `${lang}: ${pick.why}`);
			assert.ok(!seen.has(gap.uk), `twice: ${gap.uk}`);
			seen.add(gap.uk);
		}
		for (const { when, example } of choiceRules(point)) {
			for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).practice.verb.when[when], `${lang}: ${when}`);
			assert.match(example, /\[.+\]/);
		}
	}
});

test('a round of one rule asks each reason alike, and no sentence twice', () => {
	for (const point of points) {
		for (const seed of ['a', 'b', 'c']) {
			const asked: ChoiceAsked = new Map();
			const random = seededRandom(seed);
			const gaps = Array.from({ length: ROUND }, () => drawChoice(point, random, asked)!);
			assert.equal(new Set(gaps.map((gap) => gap.uk)).size, ROUND);
			const counts = [...new Set(picksOf(point).map(({ why }) => why))].map((why) => gaps.filter((gap) => gap.why === why).length);
			assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${point}: ${counts}`);
		}
	}
	assert.equal(drawChoice('u-loc', () => 0, new Map()), null);
});

test('the sentences are drawn in the order asked, without the dictionary', async () => {
	const none = { all: () => assert.fail('the dictionary was asked') } as unknown as Db;
	const empty = { all: async () => [] } as unknown as Db;
	const asked = Array.from({ length: ROUND }, (_, i) => points[i % points.length]);
	const gaps = await drawGaps(empty, asked, seededRandom('x'));
	assert.deepEqual(gaps.map((gap) => gap.point), asked);
	assert.ok(gaps.every((gap) => gap.kind === 'verb'));
	assert.throws(() => none.all(''));
	const counts = await pointCounts(empty);
	for (const point of points) assert.equal(counts[point], picksOf(point).length);
});

test("a lesson's page shows an example of every reason", () => {
	for (const lesson of LESSONS.filter((each) => isChosen(each.group))) {
		const whys = lesson.points.flatMap((point) => [...new Set(picksOf(point).map(({ why }) => why))]);
		assert.equal(choiceExamples(lesson.points).length, whys.length);
	}
});

test('half the sentences of each aspect rule want the perfective', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const [point, picks] of Object.entries(ASPECT_PICKS)) {
		const aspects: string[] = [];
		for (const { words, uk } of picks) {
			const pair: string[] = [];
			for (const word of words) {
				const rows = await db.all<{ headword: string; tags: string }>(
					"SELECT e.headword, f.tags FROM entries e JOIN forms f ON f.entry_id = e.id WHERE e.pos = 'verb' AND e.word = ? AND f.plain = ?",
					[plain(word), plain(word)]
				);
				const row = rows.find((each) => each.headword === word);
				assert.ok(row, `${uk}: no verb ${word}`);
				const tags = JSON.parse(row.tags) as string[];
				pair.push(tags.includes('perfective') ? 'perfective' : 'imperfective');
			}
			assert.notEqual(pair[0], pair[1], uk);
			aspects.push(pair[0]);
		}
		assert.equal(aspects.filter((aspect) => aspect === 'perfective').length * 2, picks.length, point);
	}
});

test('every verb offered is a form of its dictionary form, stress and all', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const wrong: string[] = [];
	// Verbs whose forms the small dictionary of CI lacks; checked against the whole one on 2026-12-22
	const lacks = new Set(['заї́хати']);
	// What is chosen is not always a verb's own form: the longer sentences have a test of their own, below
	for (const point of points.filter((id) => !pointOf(id)!.words)) {
		for (const pick of picksOf(point).filter(({ words }) => !words.some((word) => lacks.has(word)))) {
			// буду читати: the form of its own is читати
			const forms = [readPick(pick.uk).answer, ...pick.choices].map((form) => form.replace(/^бу́д\S+ /, ''));
			for (const [i, form] of forms.entries()) {
				const rows = await db.all<{ form: string }>(
					"SELECT f.form FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.pos = 'verb' AND e.word = ? AND f.plain = ?",
					[plain(pick.words[i]), plain(form)]
				);
				// A word of one syllable has no mark: пив, вчив
				const bare = (text: string) => ((text.match(/[аеєиіїоуюя]/gi) ?? []).length === 1 ? text.replaceAll(STRESS, '') : text);
				if (!rows.some((row) => bare(row.form).replaceAll("'", '’') === bare(form.toLowerCase()))) wrong.push(`${pick.words[i]}: ${form} (${rows.map((row) => row.form)})`);
			}
		}
	}
	assert.deepEqual(wrong, []);
});

test('every word offered for a longer sentence is stressed as the dictionary has it', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const bare = (text: string) => ((text.match(/[аеєиіїоуюя]/gi) ?? []).length === 1 ? text.replaceAll(STRESS, '') : text).replaceAll("'", '’');
	const wrong: string[] = [];
	const checked = new Set<string>();
	const missing = new Set<string>();
	for (const point of points.filter((id) => pointOf(id)!.words)) {
		for (const pick of picksOf(point)) {
			const words = [readPick(pick.uk).answer, ...pick.choices].flatMap((form) => form.toLowerCase().split(' '));
			for (const word of words.filter((each) => !['б', 'би'].includes(each))) {
				if (checked.has(word) || missing.has(word)) continue;
				const rows = await db.all<{ form: string }>(
					'SELECT form FROM forms WHERE plain = ? UNION SELECT headword AS form FROM entries WHERE word = ?', [plain(word), plain(word)]
				);
				// Wiktionary has few participles by their endings: those were checked by hand
				if (!rows.length) missing.add(word);
				else if (rows.some((row) => bare(row.form.toLowerCase()) === bare(word))) checked.add(word);
				else wrong.push(`${word} (${rows.map((row) => row.form)})`);
			}
		}
	}
	assert.deepEqual(wrong, []);
	assert.ok(checked.size > missing.size, `${checked.size} checked, ${missing.size} not in the dictionary`);
});

test('a tip marks a verb of its rule, and its line has both sides', () => {
	for (const point of points) {
		assert.ok((TIPS[point].rule.match(/\[/g) ?? []).length >= 2, point);
		for (const { uk } of TIPS[point].examples) assert.match(uk, / \[[^\]]+\] /, uk);
	}
});
