// The notes on words of the stories (src/lib/story-notes.ts), and that a press
// on any word of a story says something. Needs nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { glossFor } from '../src/lib/gloss.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { tokens } from '../src/lib/sentence.ts';
import { notesOf } from '../src/lib/story-notes.ts';
import { apartIn } from '../src/lib/text-meanings.ts';
import { openLocal, wholeDictionary } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';

/** Misspelt in the stories and put right by data/storybooks-corrections.tsv, which a dictionary made earlier does not have. */
const PUT_RIGHT = new Set(['грунт', 'подаруноком']);

test('a note is in both languages, once, and on a word of its story', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const texts = await db.all<{ slug: string }>('SELECT slug FROM texts');
	let notes = 0;
	for (const { slug } of texts) {
		const rows = await db.all<{ uk: string }>('SELECT s.uk FROM text_sentences s JOIN texts t ON t.id = s.text_id WHERE t.slug = ?', [slug]);
		const words = new Set(rows.flatMap(({ uk }) => tokens(uk).filter((token) => token.word).map((token) => plain(token.text))));
		for (const [form, note] of Object.entries(notesOf(slug))) {
			notes++;
			// The small dictionary has an older wording of this tale
			if (form === 'дер-дер' && slug === 'solomianyi-bychok' && !wholeDictionary()) continue;
			assert.ok(words.has(form), `${slug}: ${form}`);
			assert.ok(note.en && note.uk, `${slug}: ${form}`);
			// A page's number means nothing to a reader
			assert.doesNotMatch(note.en + note.uk, /\d\.\d/, `${slug}: ${form}`);
		}
	}
	assert.ok(notes > 400);
	assert.deepEqual(notesOf('no-such-story'), {});
	assert.equal(notesOf('rukavychka')['мишка-шкряботушка'].entry, 'миша');
});

// Many words the dictionary lacks are found by their dictionary form in VESUM, of which GitHub has only a few words
test('a note opens an entry that the dictionary has', { skip: !wholeDictionary() && 'needs the whole dictionary' }, async () => {
	const db = openLocal('nebokrai.db');
	const entries = new Set((await db.all<{ word: string }>('SELECT DISTINCT word FROM entries')).map(({ word }) => word));
	for (const { slug } of await db.all<{ slug: string }>('SELECT slug FROM texts')) {
		for (const [form, { entry }] of Object.entries(notesOf(slug))) assert.ok(!entry || entries.has(entry), `${slug}: ${form} opens ${entry}`);
	}
});

test('every word of a story that neither list of words knows has a note', { skip: !(wholeDictionary() && existsSync('vesum.db')) && 'needs the whole dictionary and the whole of VESUM' }, async () => {
	const db = openLocal('nebokrai.db');
	const vesum = openLocal('vesum.db');
	const silent = new Set<string>();
	const rows = await db.all<{ slug: string; uk: string; lemmas: string }>('SELECT t.slug, s.uk, s.lemmas FROM text_sentences s JOIN texts t ON t.id = s.text_id');
	for (const { slug, uk, lemmas } of rows) {
		const notes = notesOf(slug);
		const words = tokens(uk).filter((token) => token.word);
		for (const [i, found] of (JSON.parse(lemmas) as string[][]).entries()) {
			const word = plain(words[i].text);
			if (found.length || Object.hasOwn(notes, word) || PUT_RIGHT.has(word) || silent.has(`${slug}: ${word}`)) continue;
			if (!(await glossFor(db, vesum, word)).readings.length) silent.add(`${slug}: ${word}`);
		}
	}
	assert.deepEqual([...silent], []);
});

test('a neighbour makes no phrase that the story does not have', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	// «Пішо́в я з рушни́цею» is not "I'm from", and «Я з Кана́ди» is
	const apart = apartIn('zavziatyi-zaiets');
	assert.equal((await glossFor(db, undefined, 'я', 'пішов', 'з рушницею', { apart })).phrase, null);
	assert.equal((await glossFor(db, undefined, 'я', undefined, 'з Канади')).phrase?.word, 'я з');
	assert.equal((await glossFor(db, undefined, 'як', 'думати', 'би втекти')).phrase, null);
	assert.equal((await glossFor(db, undefined, 'вулиці', 'жити на')).phrase?.word, 'на вулиці');
	assert.equal((await glossFor(db, undefined, 'вулиці', 'жити на', undefined, { apart: ['на вулиці'] })).phrase, null);
});

test('a card opens on a meaning, and on the one chosen for the text', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	// за opened on "[with genitive]" and nothing more
	const [behind] = (await glossFor(db, undefined, 'за')).readings;
	assert.match(behind.meaning!, /\w.*;.*\w/);
	const meant = { їх: 'pron|їх|genitive/accusative of вони́', ту: 'det|той|that' };
	assert.equal((await glossFor(db, undefined, 'їх', undefined, undefined, { meant })).readings[0].meaning, 'genitive/accusative of вони́');
	// Chosen for the form alone: "they" stays "they", and та stays "and"
	assert.equal((await glossFor(db, undefined, 'вони', undefined, undefined, { meant })).readings[0].meaning, 'they');
	assert.equal((await glossFor(db, undefined, 'ту', undefined, undefined, { meant })).readings[0].word, 'той');
	assert.equal((await glossFor(db, undefined, 'та', undefined, undefined, { meant })).readings[0].word, 'та');
});

test('each correction to a Storybooks story names its place and changes something', () => {
	const rows = readFileSync('data/storybooks-corrections.tsv', 'utf8').split('\n').filter((line) => line && !line.startsWith('#'));
	assert.ok(rows.length > 100);
	for (const row of rows) {
		const [story, page, language, now, better, ...more] = row.split('\t');
		assert.match(story, /^\d{4}$/, row);
		assert.match(page, /^\d+$/, row);
		assert.ok(language === 'uk' || language === 'en', row);
		assert.ok(now && better && now !== better && !more.length, row);
	}
});
