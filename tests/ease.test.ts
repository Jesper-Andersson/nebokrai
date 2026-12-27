// Run with: npm test
//
// How easy an example sentence is (src/lib/practice/ease.ts), and the
// examples a lesson's page picks with it (intros.ts examplesOf, gaps.ts
// drawExamples). The tests that read words and sentences need nebokrai.db in
// the repo root; see data/README.md to build it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { commonKin } from '../src/lib/browse.ts';
import { SHORT, byKey, easeKey, easeOf, textEase, wordsOf, type Ease } from '../src/lib/practice/ease.ts';
import { drawExamples, drawRound } from '../src/lib/practice/gaps.ts';
import { MOST_EXAMPLES, examplesOf, seededRandom, type Example } from '../src/lib/practice/intros.ts';
import { isAgreementPoint } from '../src/lib/practice/agreement-rules.ts';
import { LESSONS, isChosen } from '../src/lib/practice/lessons.ts';
import { openLocal } from './local-db.ts';

test('words are counted as read: a dash is none, an apostrophe and a hyphen join, a number is one', () => {
	assert.deepEqual(wordsOf("Я п'ю каву — по-моєму, 2 чашки.").map((word) => word.text), [
		'Я', "п'ю", 'каву', 'по-моєму', '2', 'чашки'
	]);
	assert.equal(wordsOf('Я на канікулах.')[2].start, 5);
	assert.equal(textEase('Ти помітила подібність у вимові між польською та португальською мовами?').words, 10);
});

test('short first, then present, then real, then common words, then fewer words', () => {
	const ease = (words: number, rarest = 100, tense: Ease['tense'] = 'present'): Ease => ({ words, rarest, tense });
	const order = [
		easeKey(ease(4), false),
		easeKey(ease(6), false),
		easeKey(ease(3, 2000), false),
		easeKey(ease(3, 50), true),
		easeKey(ease(3, 50, 'past'), false),
		easeKey(ease(3, 50, 'future'), false),
		easeKey(ease(SHORT + 1), false)
	];
	assert.deepEqual([...order].reverse().sort(byKey), order);
	// A word the dictionary does not have is as rare as can be
	assert.equal(byKey(easeKey(ease(3, Infinity), false), easeKey(ease(3, 20000), false)), 0);
});

const example = (point: string, uk: string, word: string, tatoeba_id = 1): Example => ({
	point, uk, en: '', start: 0, length: 1, word, tatoeba_id
});

test('a page shows every rule before any rule twice, and another noun for the second', () => {
	const points = ['a', 'b', 'c', 'd', 'e', 'f'];
	const drawn = points.flatMap((point) => [
		example(point, `${point} один`, 'дім'),
		example(point, `${point} два`, 'дім'),
		example(point, `${point} три`, 'кіт')
	]);
	const out = examplesOf(drawn);
	assert.equal(out.length, MOST_EXAMPLES);
	assert.deepEqual([...new Set(out.map((each) => each.point))], points);
	// The two second sentences go to the first rules, each about another noun
	assert.deepEqual(out.slice(0, 2).map((each) => each.uk), ['a один', 'a три']);
});

test('a page shows the easiest sentences drawn, not the first', () => {
	const long = example('u-loc', 'Ти помітила подібність у вимові між польською та португальською мовами?', 'вимова');
	const past = example('u-loc', 'Я був у школі.', 'школа');
	const rare = example('u-loc', 'Тигр у джунглях.', 'джунглі');
	const easy = example('u-loc', 'Кава в чашці.', 'чашка');
	const eases = new Map<string, Ease>([
		[past.uk, { words: 4, rarest: 10, tense: 'past' }],
		[rare.uk, { words: 3, rarest: 9000, tense: 'present' }],
		[easy.uk, { words: 3, rarest: 900, tense: 'present' }]
	]);
	assert.deepEqual(examplesOf([long, past, rare, easy], eases).map((each) => each.word), ['чашка', 'джунглі']);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('the dictionary tells the tense and how common the words are', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const sentences = [
		'Я на канікулах.',
		'Ти помітила подібність у вимові між польською та португальською мовами?',
		'Тома завтра не буде на заняттях.',
		// буду is бути's future before it is буда's accusative; встав the past before the imperative
		'Я буду там через хвилину.',
		'Том встав серед ночі.',
		'Я сумую за Бостоном.'
	];
	const eases = await easeOf(db, [...sentences.map((uk) => ({ uk })), { uk: 'Я наглядаю за собакою.', cue_start: 2, cue_length: 8 }]);
	const tense = (uk: string) => eases.get(uk)?.tense;
	assert.equal(tense('Я на канікулах.'), 'present');
	assert.equal(tense(sentences[1]), 'past');
	assert.equal(tense(sentences[2]), 'future');
	assert.equal(tense(sentences[3]), 'future');
	assert.equal(tense(sentences[4]), 'past');
	assert.equal(eases.get(sentences[1])?.words, 10);
	// Бостон is a name, and a name is not counted as a rare word
	assert.ok(eases.get('Я сумую за Бостоном.')!.rarest < 10000);
	// наглядаю, the verb of the pattern, is in every sentence of it and ranks none: собакою does
	const cued = eases.get('Я наглядаю за собакою.')!;
	const uncued = (await easeOf(db, [{ uk: 'Я наглядаю за собакою.' }])).get('Я наглядаю за собакою.')!;
	assert.ok(cued.rarest < uncued.rarest, `${cued.rarest} < ${uncued.rarest}`);
});

test('every lesson page shows each of its rules, short and present first, the same each time', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	// Those of the past tense are picked by hand (agreement.ts), and cannot be in the present; nor are those of a choice (choiceExamples) drawn
	for (const lesson of LESSONS.filter(({ points, group }) => !points.every(isAgreementPoint) && !isChosen(group))) {
		const shown = await drawExamples(db, lesson.points, seededRandom(lesson.id));
		assert.deepEqual(
			[...new Set(shown.map((each) => each.point))],
			lesson.points.slice(0, MOST_EXAMPLES),
			`${lesson.id} leaves out a rule`
		);
		const eases = await easeOf(db, shown);
		const first = eases.get(shown[0].uk)!;
		assert.ok(first.words <= SHORT && first.tense === 'present', `${lesson.id} opens with ${shown[0].uk}`);
		for (const each of shown) assert.ok(eases.get(each.uk)!.words <= SHORT, `${lesson.id}: ${each.uk}`);
	}
	const where = LESSONS[0];
	assert.deepEqual(
		await drawExamples(db, where.points, seededRandom(where.id)),
		await drawExamples(db, where.points, seededRandom(where.id))
	);
});

test('no lesson, round or list of look-alikes reads every form in the dictionary', { skip: !existsSync('nebokrai.db') }, async () => {
	const db = openLocal('nebokrai.db');
	const whole: string[] = [];
	const watched = {
		...db,
		all: async <Row>(sql: string, params: unknown[] = []): Promise<Row[]> => {
			const plan = await db.all<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, params);
			// A big table read through, by its name or its letter in the query
			whole.push(...plan.map((step) => step.detail).filter((step) => /^SCAN (forms|f|entries|e|search_keys|cloze|c)\b/.test(step)));
			return db.all<Row>(sql, params);
		}
	};
	await drawExamples(watched, ['pered-ins', 'cherez-acc'], seededRandom('plan'));
	await drawRound(watched, ['bez-gen:easy', 'do-gen'], seededRandom('plan'));
	await commonKin(watched, 500);
	assert.deepEqual(whole, []);
});
