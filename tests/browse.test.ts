// The pages for browsing (src/lib/browse.ts): the commonest words and the
// words under each letter. The order needs no database; the lists themselves
// need nebokrai.db in the repo root.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import {
	ALPHABET, COMMON_WORDS, OTHER, WORDS_PER_PAGE,
	commonKin, commonPath, commonWords, guideWords, kinByLook, letterIndex, letterOf, letterPath, listGloss, sayingWords, sortWords, wordsUnder
} from '../src/lib/browse.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'nebokrai.db is missing';

test('the letter a word is filed under', () => {
	assert.equal(ALPHABET.length, 33);
	assert.equal(letterOf('книга'), 'к');
	assert.equal(letterOf('Київ'), 'к');
	assert.equal(letterOf('-ський'), 'с'); // a suffix, under its first letter
	assert.equal(letterOf("-'я"), 'я');
	assert.equal(letterOf('їжак'), 'ї');
	assert.equal(letterOf('Ґанок'), 'ґ');
	for (const word of ['QR-код', 'Paryž', '№', ')))', '-∅', '']) assert.equal(letterOf(word), null, word);
});

test('words that look alike are paired from their spellings', () => {
	const pairs = (words: string[]) => kinByLook(words).map((pair) => pair.sort().join(' ')).sort();
	// A verb and its -ся, a question word and its -сь, but not о and ось
	assert.deepEqual(pairs(['вчити', 'вчитися', 'бачитись', 'бачити', 'що', 'щось', 'о', 'ось']),
		['бачити бачитись', 'вчити вчитися', 'що щось']);
	// One word in two spellings
	assert.deepEqual(pairs(['усі', 'всі', 'іти', 'йти', 'в', 'у']), ['в у', 'всі усі', 'йти іти']);
	// A letter changed, added or dropped, in words of four letters or more
	assert.deepEqual(pairs(['вона', 'вони', 'знати', 'знайти', 'пити', 'піти', 'вода']),
		['вода вона', 'вона вони', 'знайти знати', 'пити піти']);
	// Short words are all a letter apart, and two letters apart is another word
	assert.deepEqual(pairs(['та', 'то', 'ми', 'ви', 'він', 'вік', 'книга', 'книжка', 'слово', 'слава']), []);
});

test('words are sorted as a Ukrainian dictionary sorts them', () => {
	// By code point і, ї, є and ґ would stand after я, and capitals first
	assert.deepEqual(
		sortWords(['пюре', 'піна', 'пиво', "п'ять", 'пута', 'Південь', 'перо', 'пєц', 'па']),
		['па', 'перо', 'пєц', 'пиво', 'Південь', 'піна', 'пута', 'пюре', "п'ять"]);
	assert.deepEqual(sortWords(['ґанок', 'гай', 'дім', 'газ', 'ґава']), ['газ', 'гай', 'ґава', 'ґанок', 'дім']);
	// An apostrophe, a hyphen and a space do not count (п'ять above stands where пять would)
	assert.deepEqual(sortWords(['пів-на-пів', 'півень', 'пів']), ['пів', 'півень', 'пів-на-пів']);
	assert.deepEqual(sortWords(['віра', 'Віра', 'віра']), ['Віра', 'віра', 'віра']);
});

test('addresses of the pages', () => {
	assert.equal(letterPath('п'), '/words/п');
	assert.equal(letterPath('п', 1), '/words/п');
	assert.equal(letterPath('п', 3), '/words/п/3');
	assert.equal(letterPath(OTHER), '/words/other');
	assert.equal(commonPath(), '/common-words');
	assert.equal(commonPath(10), '/common-words/10');
});

test('guide words: the first and last word of each page', () => {
	const words = Array.from({ length: WORDS_PER_PAGE * 2 + 1 }, (_, i) => `w${i}`);
	assert.deepEqual(guideWords(words), [
		{ first: 'w0', last: `w${WORDS_PER_PAGE - 1}` },
		{ first: `w${WORDS_PER_PAGE}`, last: `w${WORDS_PER_PAGE * 2 - 1}` },
		{ first: `w${WORDS_PER_PAGE * 2}`, last: `w${WORDS_PER_PAGE * 2}` }
	]);
	assert.deepEqual(guideWords([]), []);
});

test('every word in the dictionary is under exactly one letter', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const [{ n: all }] = await db.all<{ n: number }>('SELECT count(DISTINCT word) AS n FROM entries');

	const seen = new Set<string>();
	let listed = 0;
	for (const letter of [...ALPHABET, OTHER]) {
		const before = db.rowsReturned;
		const words = await wordsUnder(db, letter);
		// Never the whole dictionary for one letter: п, the largest, is an eighth of it
		assert.ok(db.rowsReturned - before < all / 4, `${letter} read ${db.rowsReturned - before} rows`);
		assert.ok(words.length > 0, `nothing under ${letter}`);
		for (const word of words) {
			assert.equal(letterOf(word), letter === OTHER ? null : letter, word);
			seen.add(word);
		}
		listed += words.length;
	}
	// None twice, and none left out. A build of the dictionary with words in
	// letters Ukrainian does not use (ы, э) would fail here: see wordsUnder.
	assert.equal(listed, seen.size);
	assert.equal(seen.size, all);

	// The index is made from one query, and says of each letter what the letter's own page does
	const asked = db.rowsReturned;
	const index = await letterIndex(db);
	assert.equal(db.rowsReturned - asked, all);
	assert.deepEqual(index.map((entry) => entry.letter), [...ALPHABET, OTHER]);
	for (const { letter, count, pages } of index) {
		const words = await wordsUnder(db, letter);
		assert.equal(count, words.length, letter);
		assert.deepEqual(pages, guideWords(words), letter);
	}

	const p = await wordsUnder(db, 'п');
	assert.ok(p.indexOf('пиво') < p.indexOf('піна') && p.indexOf('піна') < p.indexOf('пюре'));
	assert.ok(p.includes('Польща') && p.includes("п'ять"));
	assert.ok((await wordsUnder(db, 'с')).includes('-ський'));
	assert.ok((await wordsUnder(db, OTHER)).includes('QR-код'));
});

test('a meaning is cut to one line for the list of common words', () => {
	// The case a preposition asks for, and the long explanation after it
	assert.equal(
		listGloss('in, at [with locative] (used to express static position/location; followed by a vowel)'), 'in, at');
	assert.equal(
		listGloss("[with accusative]; onto (movement that reaches the top of an object or place, e.g., 'Land on')"), 'onto');
	// A number in brackets at the end
	assert.equal(listGloss('for (2)'), 'for');
	assert.equal(listGloss('ten (10)'), 'ten');
	// A short note stays, brackets within brackets too
	assert.equal(listGloss('not (used to negate verbs)'), 'not (used to negate verbs)');
	assert.equal(
		listGloss('to confide [with dative ‘to (someone)’] (to say (something) in confidence)'),
		'to confide (to say (something) in confidence)');
	// A long meaning with no brackets to lose is left whole
	const long = 'used to indicate a physical object on which an action is taking place, or a space';
	assert.equal(listGloss(`[with locative]; ${long}`), long);
	// Nothing but a note: the caller takes the next sense
	assert.equal(listGloss('[with genitive]'), '');
});

test('the commonest words, each spelling once', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const words = await commonWords(db);
	assert.equal(words.length, COMMON_WORDS);
	// Film subtitles: я with мене, мені and мною, then не, then ти with тебе and тобі
	assert.deepEqual(words.slice(0, 3).map((w) => w.word), ['я', 'не', 'ти']);

	const spellings = new Set(words.map((w) => w.word));
	assert.equal(spellings.size, COMMON_WORDS);
	for (const w of words) {
		assert.ok(w.gloss, `${w.word} has no meaning`);
		assert.ok(w.pos.length >= 1 && new Set(w.pos).size === w.pos.length, w.word);
	}
	// що is a pronoun and a conjunction, and one word to a learner
	assert.deepEqual(words.find((w) => w.word === 'що')?.pos, ['pron', 'conj']);
	// No names and no letters of the alphabet: По, the river, is ranked before
	// по, and я is also the last letter
	assert.ok(spellings.has('по') && spellings.has('того') === false);
	for (const w of words) {
		assert.equal(w.word, w.word.toLowerCase(), w.word);
		assert.ok(!w.pos.includes('name') && !w.pos.includes('character'), w.word);
	}
	assert.deepEqual(words.find((w) => w.word === 'я')?.pos, ['pron']);
});

test('the common words that are one word to a learner, or nearly', { skip }, async () => {
	const { kin, minor } = await commonKin(openLocal('nebokrai.db'), 2000);
	const linked = (a: string, b: string) => kin.get(a)?.includes(b) && kin.get(b)?.includes(a);
	// A form of the other's entry, an alternative spelling, a form Wiktionary names
	assert.ok(linked('люди', 'людина') && linked('її', 'вона') && linked('прошу', 'просити'));
	assert.ok(linked('вже', 'уже') && linked('б', 'би') && linked('краще', 'добре'));
	// The two verbs of an aspect pair, and neither is left out as the other's spelling
	assert.ok(linked('вирішити', 'вирішувати') && linked('сказати', 'казати') && linked('робити', 'зробити'));
	assert.ok(!minor.has('вирішити') && !minor.has('вирішувати'));
	// Words answered one from the other: a look, a meaning, a synonym, an opposite
	assert.ok(linked('вчити', 'вчитися') && linked('що', 'щось') && linked('всі', 'усі') && linked('вона', 'вони'));
	assert.ok(linked('донька', 'дочка') && linked('авто', 'машина') && linked('великий', 'малий'));
	// A word is not kept from the whole list: бити has the most kin, nine (2026-12-20)
	assert.ok(Math.max(...[...kin.values()].map((others) => others.length)) <= 12);
	// The rarer of two alternatives is not started as a new word; the commoner is
	assert.ok(minor.has('уже') && !minor.has('вже'), [...minor].join(' '));
	assert.ok(minor.has('із') && !minor.has('з'));
	// Every link points both ways
	for (const [word, others] of kin) for (const other of others) assert.ok(kin.get(other)?.includes(word), `${word} ${other}`);
});

test('words to say lead with the meaning said to someone', { skip }, async () => {
	const words = await sayingWords(openLocal('nebokrai.db'), ['так', 'привіт', 'дякую', 'немаєтакогослова']);
	assert.deepEqual(words.map((w) => w.word), ['так', 'привіт', 'дякую']);
	// так is an adverb first by rank, "so, thus"; to a beginner it is "yes"
	assert.match(words[0].gloss, /^yes; /);
	assert.equal(words[0].pos[0], 'intj');
	assert.match(words[1].gloss, /^hello/);
});
