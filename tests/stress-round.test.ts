// The stress practice (/stress): what a round asks and what counts as right,
// and that every noun picked by hand is stressed as the dictionary has it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { wordDetails } from '../src/lib/search/word.ts';
import { differOnlyByStress, unstressed } from '../src/lib/stress.ts';
import accepted from '../src/lib/stress/accepted.json' with { type: 'json' };
import { NOUN_FORMS, PAIRS } from '../src/lib/stress/nouns.ts';
import {
	FORM_QUESTIONS, MEANING_QUESTIONS, ROUND, WORDS_ASKED, askable, inTurn, lettersOf, markedAt, moved, parseProgress,
	planRound, remember, wordQuestion, wordsToAsk, type Progress
} from '../src/lib/stress/round.ts';
import { openLocal } from './local-db.ts';

const hasDb = existsSync('nebokrai.db');

/** A fixed run of numbers in place of Math.random. */
function seeded(seed = 1) {
	return () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
}

const card = (headword: string, gloss = 'a meaning') =>
	({ word: unstressed(headword), headword, glosses: [gloss], audio_url: null });

test('vowels are numbered and nothing else can be tapped', () => {
	assert.deepEqual(lettersOf("сім'я́").map((each) => each.syllable), [null, 0, null, null, 1]);
	assert.deepEqual(lettersOf('Украї́на').filter((each) => each.syllable !== null).map((each) => each.letter), ['У', 'а', 'ї', 'а']);
	assert.equal(markedAt('вода', 1), 'вода́');
	assert.equal(markedAt("і́м'я", 1), "ім'я́");
});

test('a word with two accepted stresses takes both', () => {
	assert.deepEqual(wordQuestion(card('поми́лка'))?.right, [0, 1]);
	assert.deepEqual(wordQuestion(card('та́кож'))?.right, [0, 1]);
	assert.deepEqual(wordQuestion(card('вода́'))?.right, [1]);
	// Added by hand (data/accepted_stresses.py)
	assert.deepEqual(wordQuestion(card('у́се'))?.right, [0, 1]);
	assert.deepEqual(wordQuestion(card('залиши́тися'))?.right, [1, 2]);
});

test('words that cannot be asked fairly are left out', () => {
	assert.equal(askable('дім'), false, 'one syllable');
	assert.equal(askable('замок'), false, 'two words of one spelling');
	assert.equal(askable('послухати'), false);
	assert.equal(askable('будь ласка'), false);
	assert.equal(askable('вода'), true);
	assert.equal(wordQuestion(card('вода')), null, 'no stress known');
	assert.equal(wordQuestion(card('учи́тель', 'alternative form of вчи́тель')), null, 'the meaning gives it away');
	assert.equal(wordQuestion({ ...card('вода́'), glosses: [] }), null);
});

test('the words on the learner’s cards come before the common ones', () => {
	const own = ['вода', 'дім', 'книга'];
	const common = ['робота', 'вода', 'голова'];
	const words = wordsToAsk(own, common, {}, seeded());
	assert.deepEqual(new Set(words.slice(0, 2)), new Set(['вода', 'книга']));
	assert.deepEqual(new Set(words.slice(2)), new Set(['робота', 'голова']));
	// A common word missed comes back before the learner's own, and those got right wait
	const later: Progress = { 'word:голова': { at: 3, right: false }, 'word:книга': { at: 2, right: true } };
	assert.deepEqual(wordsToAsk(own, common, later, seeded()), ['голова', 'вода', 'робота', 'книга']);
	const many = Array.from({ length: 60 }, (_, i) => `вода${'абвгд'[i % 5]}${'клмнп'[Math.floor(i / 5) % 5]}${i > 24 ? 'т' : ''}`);
	assert.equal(wordsToAsk(many, common, {}, seeded()).length, WORDS_ASKED);
});

test('what was missed comes first, then what is new, then what was right longest ago', () => {
	const progress: Progress = {
		a: { at: 5, right: true }, b: { at: 9, right: false }, d: { at: 2, right: true }
	};
	assert.deepEqual(inTurn(['a', 'b', 'c', 'd'], (id) => id, progress, seeded()), ['b', 'c', 'd', 'a']);
});

test('a round is ten questions, some that move and some that stay, no word twice', () => {
	const words = ['робо́та', 'приві́т', 'дя́кую', 'до́бре', 'тепе́р', 'за́раз', 'рука́'].map((word) => wordQuestion(card(word))!);
	for (let seed = 1; seed <= 200; seed++) {
		const round = planRound(words, {}, seeded(seed));
		assert.equal(round.length, ROUND);
		assert.equal(new Set(round.map((question) => question.word)).size, ROUND);
		assert.equal(round.filter((question) => question.kind === 'word').length, 5);
		assert.equal(round.filter((question) => question.kind === 'meaning').length, 1);
		const forms = round.filter((question) => question.kind === 'form');
		assert.equal(forms.filter(moved).length, 2);
		assert.equal(forms.filter((question) => !moved(question)).length, 2);
	}
});

test('with no words to be had a round is still ten questions', () => {
	const round = planRound([], {}, seeded());
	assert.equal(round.length, ROUND);
	assert.equal(new Set(round.map((question) => question.word)).size, ROUND);
});

test('progress survives storage, and nonsense in it does not', () => {
	const progress = remember({}, 'word:вода', false, 7);
	assert.deepEqual(parseProgress(JSON.stringify(progress)), progress);
	assert.deepEqual(parseProgress('{"a":{"at":"x","right":true},"b":null,"c":{"at":1,"right":true}}'), { c: { at: 1, right: true } });
	for (const text of [null, '', '[]', '3', '{']) assert.deepEqual(parseProgress(text), {});
	let full: Progress = {};
	for (let i = 0; i < 1005; i++) full = remember(full, String(i), true, i);
	assert.equal(Object.keys(full).length, 1000);
	assert.ok(!full['0'] && full['1004']);
});

test('every question picked by hand has one stress, and an id of its own', () => {
	const all = [...FORM_QUESTIONS, ...MEANING_QUESTIONS];
	assert.equal(new Set(all.map((question) => question.id)).size, all.length);
	for (const question of all) {
		assert.equal(question.right.length, 1, question.text);
		assert.ok(question.meaning, question.text);
	}
	for (const [a, b] of PAIRS) assert.ok(differOnlyByStress(a.text, b.text), a.text);
	// A noun with two accepted stresses would mark a right answer wrong
	for (const { base } of NOUN_FORMS) assert.ok(!(unstressed(base) in accepted.both), base);
});

test('the nouns’ forms are the dictionary’s, each with one stress there', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { base, text, form } of NOUN_FORMS) {
		const entries = (await wordDetails(db, unstressed(base))).filter((entry) => entry.headword === base && entry.pos === 'noun');
		assert.ok(entries.length, `${base} is not a noun in the dictionary`);
		const tags = form === 'plural' ? ['nominative', 'plural'] : ['accusative', 'singular'];
		const cells = entries.flatMap((entry) => entry.forms)
			.filter((cell) => tags.every((tag) => cell.tags.includes(tag)) && cell.tags.length === 2)
			.map((cell) => cell.form);
		assert.deepEqual([...new Set(cells)], [text], `${base}: ${form}`);
	}
	for (const { text } of PAIRS.flat()) {
		const found = await db.all('SELECT 1 FROM entries WHERE headword = ? UNION SELECT 1 FROM forms WHERE form = ?', [text, text]);
		assert.ok(found.length, text);
	}
});
