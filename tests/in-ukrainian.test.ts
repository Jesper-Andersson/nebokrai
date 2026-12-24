// The pages that say what an English word is in Ukrainian (src/lib/in-ukrainian/).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { ANSWERS } from '../src/lib/in-ukrainian/answers.ts';
import { ANSWER_IDS, answerFor, answerPath, headingOf, termOf } from '../src/lib/in-ukrainian/list.ts';
import { openLocal, wholeDictionary } from './local-db.ts';

const STRESS = '́';
const bare = (text: string) => text.replaceAll(STRESS, '');

test('every page is whole, in both languages', () => {
	assert.equal(new Set(ANSWER_IDS).size, ANSWER_IDS.length);
	assert.deepEqual(Object.keys(ANSWERS).sort(), [...ANSWER_IDS].sort());
	for (const id of ANSWER_IDS) {
		const { lead, words, notes, see } = ANSWERS[id];
		assert.ok(words.length && notes.length && see.length, `${id}: words, a note and a way on`);
		for (const { en, uk } of [lead, ...notes, ...words.map((word) => word.use)]) {
			assert.ok(en.trim() && uk.trim(), id);
			assert.match(uk, /[а-яіїєґ]/, `${id}: ${uk}`);
			assert.doesNotMatch(en + uk, /['"]/, `${id}: straight quotes`);
		}
		// A search result shows about this much of the description, which is the lead
		assert.ok(bare(lead.en).length <= 160, `${id}: a lead of ${bare(lead.en).length} characters`);
		assert.ok(!(see as readonly string[]).includes(id), `${id} leads to itself`);
		for (const { text, example } of words) assert.ok(text && example.uk && example.en, `${id}: ${text}`);
	}
});

test('what is typed finds its page', () => {
	assert.equal(answerFor('friend'), 'friend');
	assert.equal(answerFor(' Friend '), 'friend');
	assert.equal(answerFor('to learn'), 'learn');
	assert.equal(answerFor('a dog'), 'dog');
	assert.equal(answerFor('Thank you!'), 'thank-you');
	assert.equal(answerFor('grandma'), 'grandmother');
	assert.equal(answerFor('I love you'), 'i-love-you');
	assert.equal(answerFor('What’s your name?'), 'what-is-your-name');
	assert.equal(answerFor("you're welcome"), 'welcome');
	assert.equal(answerFor('happy Christmas'), 'merry-christmas');
	assert.equal(answerFor('terms of endearment'), 'pet-names');
	assert.equal(answerFor('I am'), 'i-am');
	assert.equal(answerFor("I'm"), 'i-am');
	assert.equal(answerFor('cabbage rolls'), 'cabbage');
	assert.equal(answerFor('friends of mine'), undefined);
	assert.equal(answerFor('друг'), undefined);
	assert.equal(answerFor(''), undefined);
	for (const id of ANSWER_IDS) assert.equal(answerFor(termOf(id)), id);
	assert.equal(answerPath('good-morning'), '/in-ukrainian/good-morning');
});

/** Everyday words the dictionary has no entry for, or stresses in two ways at once (про́шу́). */
const OWN = new Set(['як ти', 'ви́бач', 'проба́чте', 'за здоро́в’я', 'про́шу',
	'моє́ ім’я́', 'як вас зва́ти', 'як тебе́ зва́ти', 'як ва́ше ім’я́', 'щасли́вого Ново́го ро́ку', 'я скуча́ю за тобо́ю', 'я ску́чив за тобо́ю', 'чорно́биль',
	'до́брого ве́чора', 'га́рного ве́чора', 'ра́дий знайо́мству', 'у́спіхів', 'бу́дьте здоро́ві', 'будь здоро́вий', 'хай Бог благослови́ть', 'співчува́ю',
	'сла́ва Украї́ні', 'іди́ сюди́', 'підійді́ть', 'се́рденько', 'те́та', 'варе́ники', 'пельме́ні', 'галу́шки']);

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('the words and sentences are the dictionary’s', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const wrong: string[] = [];
	// The small dictionary CI uses lacks a few of them, so there only what it has is compared
	const part = !wholeDictionary();
	for (const id of ANSWER_IDS) {
		for (const { text, example } of ANSWERS[id].words) {
			const rows = await db.all<{ headword: string }>(
				"SELECT e.headword FROM search_keys k JOIN entries e ON e.id = k.entry_id WHERE k.key = ? AND k.kind = 'word'",
				[bare(text).replaceAll('’', "'").toLowerCase()]);
			const known = rows.map((row) => row.headword.replaceAll('’', "'").replace(/\s*(?:[!?]|\.{3})$/, ''));
			if (!OWN.has(text) && !(part && !rows.length) && !known.includes(text.replaceAll('’', "'"))) wrong.push(`${id}: ${text} (${known.join(', ') || 'no entry'})`);
			if (!example.tatoeba) continue;
			const [from] = await db.all<{ uk: string }>(
				'SELECT uk FROM examples WHERE tatoeba_id = ? UNION SELECT uk FROM cloze WHERE tatoeba_id = ?',
				[example.tatoeba, example.tatoeba]);
			if (!(part && !from) && from?.uk !== example.uk) wrong.push(`${id}: ${example.tatoeba} is “${from?.uk}”`);
		}
	}
	assert.deepEqual(wrong, []);
});

test('a word that stands alone begins with a capital, and keeps its other letters', () => {
	assert.equal(headingOf('good-morning'), 'Good morning');
	assert.equal(headingOf('merry-christmas'), 'Merry Christmas');
	assert.equal(headingOf('i-love-you'), 'I love you');
	for (const id of ANSWER_IDS) assert.match(headingOf(id), /^[A-Z]/);
});
