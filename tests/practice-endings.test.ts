// The present tense's endings in the grammar practice
// (src/lib/practice/endings.ts): the sentences made, what is offered and how
// a typed ending is marked. The dictionary's own forms are checked where
// nebokrai.db is in the repo root.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { messagesFor } from '../src/lib/i18n.ts';
import {
	PHRASES, conjugationOf, drawEndings, endingRows, endingsCount, endingsGap, isEndingsPoint, type EndingsAsked
} from '../src/lib/practice/endings.ts';
import { drawGaps, pointCounts } from '../src/lib/practice/gaps.ts';
import { PRESENT_TENSE, lessonHref, seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS, lessonRows } from '../src/lib/practice/lessons.ts';
import { POINTS, pointOf } from '../src/lib/practice/points.ts';
import { checkAnswer, climb, endingOf, isMistaken, noteKey, split, struckEnding, type Gap } from '../src/lib/practice/round.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const points = POINTS.filter((point) => point.id.startsWith('present-')).map((point) => point.id);
const phrase = (verb: string) => PHRASES.find((each) => each.verb === verb)!;

/** A verb's forms as the dictionary has them, built from its table: enough for a sentence without the database. */
function forms(verb: string) {
	const { cut, endings } = conjugationOf(phrase(verb).point)!;
	const stem = verb.slice(0, -cut.length);
	const present = [...endings, endings[3].slice(0, -1)].map((ending) => stem + ending);
	return [
		{ form: verb, plain: verb, tags: '["infinitive"]' },
		{ form: verb.replace(/ти$/, 'в'), plain: verb.replace(/ти$/, 'в'), tags: '["past"]' },
		...present.map((form) => ({ form, plain: form, tags: '["present"]' }))
	];
}

/** The sentence of one verb and one subject. */
function made(verb: string, subject: string): Gap {
	const random = seededRandom(verb + subject);
	for (let tries = 0; tries < 2000; tries++) {
		const draw = drawEndings(phrase(verb).point, random, new Map())!;
		if (draw.phrase.verb !== verb || draw.subject.uk !== subject) continue;
		return endingsGap(draw, { word: verb, headword: verb }, forms(verb), random)!;
	}
	throw new Error(`${verb} is never drawn with ${subject}`);
}

test('the present tense is one lesson of three rules, under its page', () => {
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === PRESENT_TENSE)?.points, points);
	assert.deepEqual(points.filter(isEndingsPoint), points);
	const rows = lessonRows(points, () => 'new');
	assert.deepEqual(rows[0].cues, ['-ати', '-увати', '-ити']);
	assert.equal(lessonHref(rows[0], rows), '/grammar/present-tense');
	for (const lang of ['en', 'uk'] as const) {
		const { meaning, mistaken } = messagesFor(lang).practice;
		for (const id of points) assert.ok(meaning[id] && mistaken[id], `${lang}: ${id}`);
	}
});

test('each phrase is of a verb its rule fits, and each verb has one', () => {
	for (const { point, verb } of PHRASES) {
		assert.ok(verb.endsWith(conjugationOf(point)!.cut), verb);
		assert.equal(/[ую]вати$/.test(verb), point === 'present-uvaty', verb);
	}
	assert.equal(new Set(PHRASES.map(({ verb }) => verb)).size, PHRASES.length);
	assert.deepEqual(endingRows('present-yty')[1], { person: 'ти', stem: 'говор', ending: 'иш' });
});

test('a sentence says who does it, asks ти and ви, and chooses у or в by the sounds around it', () => {
	const said = (verb: string, subject: string) => {
		const { uk, en } = made(verb, subject);
		return [uk, en];
	};
	assert.deepEqual(said('читати', 'я'), ['Я читаю книжку.', 'I’m reading a book.']);
	assert.deepEqual(said('говорити', 'ти'), ['Ти говориш українською?', 'Do you speak Ukrainian?']);
	assert.deepEqual(said('працювати', 'вона'), ['Вона працює в школі.', 'She works at a school.']);
	assert.deepEqual(said('працювати', 'ти'), ['Ти працюєш у школі?', 'Do you work at a school?']);
	assert.deepEqual(said('снідати', 'він'), ['Він снідає вдома.', 'He has breakfast at home.']);
	assert.deepEqual(said('дзвонити', 'ви'), ['Ви дзвоните мамі?', 'Are you calling Mum?']);
	assert.deepEqual(said('слухати', 'ми'), ['Ми слухаємо музику.', 'We’re listening to music.']);
	assert.deepEqual(said('знати', 'вони'), ['Вони знають відповідь.', 'They know the answer.']);
});

test("the ending is marked off the verb's stem, and the subject is what stands in bold", () => {
	for (const [verb, subject, stem, ending] of [
		['говорити', 'він', 'говор', 'ить'], ['читати', 'вона', 'чита', 'є'], ['працювати', 'ти', 'працю', 'єш']
	]) {
		const gap = made(verb, subject);
		assert.deepEqual([endingOf(gap).stem, endingOf(gap).ending], [stem, ending]);
		assert.equal(gap.uk.slice(gap.cue_start, gap.cue_start! + gap.cue_length!).toLowerCase(), subject);
		assert.equal(noteKey(pointOf(gap.point)!, gap, endingOf(gap)), '');
	}
});

test("an ending of the other set is the rule's mistake, not a typing slip", () => {
	const read = made('читати', 'ти');
	assert.equal(checkAnswer(read, 'читаєш'), 'right');
	assert.equal(checkAnswer(read, 'chytaiesh'), 'right');
	assert.equal(checkAnswer(read, 'читає'), 'form');
	for (const typed of ['читаиш', 'Читаїш ']) {
		assert.equal(checkAnswer(read, typed), 'form', typed);
		assert.ok(isMistaken(read, typed), typed);
	}
	assert.ok(!isMistaken(read, 'читає'));
	assert.deepEqual(struckEnding('читаиш', endingOf(read)), { kept: 'чита', struck: 'иш' });
	// It climbs the ladder of hints as any wrong ending does
	assert.deepEqual(climb(0, checkAnswer(read, 'читаиш'), endingOf(read)), { step: 1, outcome: null });

	const work = made('працювати', 'ти');
	assert.ok(isMistaken(work, 'працюваєш'));
	assert.deepEqual(struckEnding('працюваєш', endingOf(work)), { kept: 'працю', struck: 'ваєш' });
	const speak = made('говорити', 'ти');
	for (const typed of ['говорєш', 'говореш']) assert.ok(isMistaken(speak, typed), typed);
	assert.equal(checkAnswer(made('читати', 'ми'), 'читаєм'), 'right');
	assert.equal(checkAnswer(made('читати', 'ти'), 'читаєм'), 'form');
});

test('a round goes round the verbs and the persons, and no sentence comes twice', () => {
	for (const point of points) {
		const asked: EndingsAsked = new Map();
		const random = seededRandom(point);
		const drawn = Array.from({ length: 10 }, () => drawEndings(point, random, asked)!);
		assert.equal(new Set(drawn.map((d) => `${d.subject.uk} ${d.phrase.verb}`)).size, 10, point);
		assert.equal(new Set(drawn.slice(0, 6).map((d) => d.subject.row)).size, 6, `${point}: all six persons`);
		const verbs = PHRASES.filter((each) => each.point === point).length;
		assert.equal(new Set(drawn.map((d) => d.phrase.verb)).size, Math.min(10, verbs), point);
	}
	assert.equal(drawEndings('bez-gen', seededRandom('x'), new Map()), null);
});

test('the dictionary has every form asked for, and four real ones are offered', {
	skip: !existsSync(new URL('../nebokrai.db', import.meta.url))
}, async () => {
	const db = openLocal('nebokrai.db');
	const counts = await pointCounts(db);
	for (const point of points) {
		assert.equal(counts[point], endingsCount(point));
		const met = new Set<string>();
		for (let round = 0; round < 12; round++) {
			const gaps = await drawGaps(db, Array<string>(20).fill(point), seededRandom(point + round));
			// One is made for each asked: no verb is passed over for a form the dictionary lacks
			assert.equal(gaps.length, 20, point);
			for (const gap of gaps) {
				met.add(gap.word);
				assert.equal(plain(gap.answer), split(gap).word, gap.uk);
				assert.equal(new Set(gap.choices).size, 4, gap.uk);
				assert.ok(gap.choices.includes(gap.answer));
				for (const choice of gap.choices) assert.ok(gap.forms.includes(plain(choice)), `${gap.uk}: ${choice}`);
				for (const form of gap.mistaken!) assert.ok(!gap.forms.includes(form), form);
			}
		}
		assert.equal(met.size, PHRASES.filter((each) => each.point === point).length, point);
	}
});
