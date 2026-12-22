// The poems (src/lib/poems.ts): how they are written, whose they are, and their
// stresses, which are held to the dictionary (needs nebokrai.db).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { AUTHORS, POEMS, POEM_IDS, isPoem, lineCount, LITTLE_WORDS, OTHER_MEANING, nextPoem, noteFor, poemPath, sourceUrl, wordsToList } from '../src/lib/poems.ts';
import { MAX_LIST_NAME } from '../src/lib/saved.ts';
import { lemmasOf } from '../src/lib/search/match.ts';
import { openLocal } from './local-db.ts';

const STRESS = '\u0301';
const wordsOf = (text: string) => text.match(/[а-яіїєґ\u0301’-]+/gi) ?? [];
const linesOf = (id: (typeof POEM_IDS)[number]) => POEMS[id].stanzas.flat();
/** іти and йти are one verb, listed as йти. */
const oneSpelling = (word: string) => (word === 'іти' ? 'йти' : word);
const leftOut = (word: string) => LITTLE_WORDS.has(word) || OTHER_MEANING.has(word);
const bare = (word: string) => word.replaceAll(STRESS, '').toLowerCase();

test('every line has its English, and the list goes from short to long', () => {
	for (const id of POEM_IDS) {
		for (const { text, meaning } of linesOf(id)) {
			assert.ok(text && meaning, `${id}: ${text}`);
			assert.doesNotMatch(text, /[a-z=|]/i, text);
			assert.doesNotMatch(meaning, /[а-яіїєґ=|]/i, meaning);
		}
	}
	const counts = POEM_IDS.map((id) => lineCount(POEMS[id]));
	assert.deepEqual(counts, counts.toSorted((a, b) => a - b));
});

test('a word has one stress where there is a choice, and none where there is not', () => {
	for (const id of POEM_IDS) {
		for (const word of linesOf(id).flatMap(({ text }) => wordsOf(text)).flatMap((w) => w.split('-'))) {
			const vowels = word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
			assert.equal(word.split(STRESS).length - 1, vowels > 1 ? 1 : 0, `${id}: ${word}`);
			if (vowels > 1) assert.match(word, /[аеєиіїоуюя]\u0301/i, `${id}: ${word}`);
		}
	}
});

test('every poem is in the public domain, in Ukraine and in the USA', () => {
	for (const id of POEM_IDS) {
		const { author, year, source } = POEMS[id];
		assert.ok(AUTHORS[author].died <= 1955, `${author} died less than 70 years ago`);
		assert.ok(source.printed < 1931, `${id}: printed in ${source.printed}`);
		assert.match(year, /^\d{4}(–\d{4})?$/, id);
		assert.ok(Number(year.slice(-4)) <= Math.min(source.printed, AUTHORS[author].died), id);
		assert.ok(source.book.includes(String(source.printed)), id);
		assert.ok(URL.canParse(sourceUrl(POEMS[id])), id);
	}
});

test('a note is on a word of its poem, once, in both languages', () => {
	for (const id of POEM_IDS) {
		const poem = POEMS[id];
		const words = linesOf(id).flatMap(({ text }) => wordsOf(text));
		for (const note of poem.notes) {
			assert.ok(words.some((word) => bare(word) === note.word), `${id}: ${note.word}`);
			assert.ok(note.en && note.uk, `${id}: ${note.word}`);
		}
		assert.equal(new Set(poem.notes.map((note) => note.word)).size, poem.notes.length, id);
		for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).poems.about[id], `${id} ${lang}`);
	}
	assert.equal(noteFor(POEMS.testament, 'Моги́лі')?.entry, 'могила');
	assert.equal(noteFor(POEMS.testament, 'Бо́га'), undefined);
});

test('addresses and the poem after', () => {
	assert.equal(poemPath('hope'), '/poems/hope');
	assert.ok(isPoem('asters') && !isPoem('toString'));
	assert.equal(nextPoem('day-and-night'), 'i-stood-and-listened');
	assert.equal(nextPoem('contra-spem-spero'), null);
});

test('the dictionary stresses each word as the poems do, or a note says why not', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const flat = (word: string) => word.normalize('NFC').toLowerCase().replaceAll('’', "'");
	const stressed = new Map<string, Set<string>>();
	const rows = await db.all<{ text: string }>('SELECT form AS text FROM forms UNION SELECT headword FROM entries', []);
	for (const { text } of rows) {
		const form = flat(text);
		if (!form.includes(STRESS)) continue;
		const plain = form.replaceAll(STRESS, '');
		stressed.set(plain, (stressed.get(plain) ?? new Set()).add(form));
	}
	const entries = new Set((await db.all<{ word: string }>('SELECT word FROM entries', [])).map(({ word }) => word));
	// Words whose other stress the dictionary lacks. гадки́: Горох, and marked so in the book of 1892.
	const RIGHT = new Set(['гадки́', 'злила́сь']);
	const wrong: string[] = [];
	for (const id of POEM_IDS) {
		for (const word of linesOf(id).flatMap(({ text }) => wordsOf(text))) {
			const known = stressed.get(flat(word).replaceAll(STRESS, ''));
			if (!known || known.has(flat(word)) || !word.includes(STRESS) || RIGHT.has(flat(word))) continue;
			if (!/the verse stresses/.test(noteFor(POEMS[id], word)?.en ?? '')) wrong.push(`${id}: ${word}, the dictionary has ${[...known].join(', ')}`);
		}
		// The part of the dictionary that is in the repository lacks some of the entries the notes open
		if (entries.size > 40_000) for (const { word, entry } of POEMS[id].notes) assert.ok(!entry || entries.has(entry), `${id}: ${word} opens ${entry}`);
	}
	assert.deepEqual(wrong, []);
});

test('the words to save are whole and fit a list, and those in a list are left alone', () => {
	for (const id of POEM_IDS) {
		const { words, notes, title } = POEMS[id];
		assert.equal(new Set(words).size, words.length, id);
		assert.ok([...bare(title)].length <= MAX_LIST_NAME, title);
		for (const word of words) assert.ok(!leftOut(word), `${id}: ${word}`);
		for (const { entry } of notes) {
			if (entry) assert.ok(words.includes(oneSpelling(entry)) || leftOut(entry), `${id}: ${entry}`);
		}
	}
	const poem = POEMS['day-and-night'];
	assert.deepEqual(wordsToList(poem, () => false), poem.words);
	assert.deepEqual(wordsToList(poem, (word) => word !== 'правда'), ['правда']);
});

test('every word of a poem that the dictionary has is among its words to save', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const poemWords = new Set(POEM_IDS.flatMap((id) => linesOf(id)).flatMap(({ text }) => wordsOf(text)).map(bare));
	const found = await lemmasOf(db, [...poemWords]);
	// The small dictionary of the tests has дзвінок and lacks дзвінкий, which this is
	poemWords.delete('дзвінку');
	for (const id of POEM_IDS) {
		const poem = POEMS[id];
		for (const written of new Set(linesOf(id).flatMap(({ text }) => wordsOf(text)).map(bare))) {
			if (!poemWords.has(written)) continue;
			const note = noteFor(poem, written);
			// A note without an entry says that the dictionary lacks the word
			const lemmas = note ? (note.entry ? [note.entry] : []) : (found[written]?.lemmas ?? []);
			if (lemmas.length) assert.ok(lemmas.some((w) => poem.words.includes(oneSpelling(w)) || leftOut(w)), `${id}: ${written} (${lemmas.join(', ')})`);
		}
	}
});
