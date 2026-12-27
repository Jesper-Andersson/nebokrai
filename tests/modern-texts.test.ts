// The modern texts (src/lib/modern-texts.ts): how they are written, and their
// stresses and notes, which are held to the dictionary (needs nebokrai.db).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { TEXTS, TEXT_IDS, isTextId, nextText, noteFor, textPath, wordCount } from '../src/lib/modern-texts.ts';
import { tokens } from '../src/lib/sentence.ts';
import { openLocal, wholeDictionary } from './local-db.ts';

const STRESS = '\u0301';
type Id = (typeof TEXT_IDS)[number];
const wordsOf = (text: string) => tokens(text).filter((token) => token.word).map((token) => token.text);
const allWords = (id: Id) => [TEXTS[id].title, ...TEXTS[id].paragraphs.map((p) => p.text)].flatMap(wordsOf);
const flat = (word: string) => word.normalize('NFC').toLowerCase().replaceAll('’', "'");
const bare = (word: string) => flat(word).replaceAll(STRESS, '');

test('every paragraph has its English, and the list goes from short to long', () => {
	for (const id of TEXT_IDS) {
		assert.ok(TEXTS[id].paragraphs.length > 2, id);
		for (const { text, meaning } of TEXTS[id].paragraphs) {
			assert.ok(text && meaning, `${id}: ${text}`);
			assert.doesNotMatch(text, /[=|{}]|\s{2}/, text);
			assert.doesNotMatch(meaning, /[а-яіїєґ=|]/i, meaning);
		}
		for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).modernTexts.about[id], `${id} ${lang}`);
	}
	// To the nearest fifty: the flat and the house answer each other and stand together
	const counts = TEXT_IDS.map((id) => Math.floor(wordCount(TEXTS[id]) / 50));
	assert.deepEqual(counts, counts.toSorted((a, b) => a - b));
});

test('a word has one stress where there is a choice, and none where there is not', () => {
	for (const id of TEXT_IDS) {
		for (const word of allWords(id).flatMap((w) => w.split('-'))) {
			// ЖЕК, ОСББ and ТЗ are read letter by letter or as they stand
			if (word === word.toUpperCase() && word.length > 1) continue;
			const vowels = word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
			assert.equal(word.split(STRESS).length - 1, vowels > 1 ? 1 : 0, `${id}: ${word}`);
			if (vowels > 1) assert.match(word, /[аеєиіїоуюя]\u0301/i, `${id}: ${word}`);
		}
	}
});

test('a note is on a word of its text, once, in both languages', () => {
	for (const id of TEXT_IDS) {
		const words = new Set(allWords(id).map(bare));
		const { notes } = TEXTS[id];
		for (const { word, en, uk } of notes) {
			assert.ok(words.has(bare(word)) || word === 'Agile', `${id}: ${word}`);
			assert.ok(en && uk, `${id}: ${word}`);
		}
		assert.equal(new Set(notes.map(({ word }) => bare(word))).size, notes.length, id);
	}
	assert.equal(noteFor(TEXTS['two-summits'], 'коли́бу')?.en, 'a shepherds’ hut in the Carpathians');
	assert.equal(noteFor(TEXTS['two-summits'], 'гора́'), undefined);
});

test('addresses and the text after', () => {
	assert.equal(textPath('two-summits'), '/modern-texts/two-summits');
	assert.ok(isTextId('two-summits') && !isTextId('toString'));
	assert.equal(nextText('life-in-a-flat'), 'life-in-a-house');
	assert.equal(nextText('two-summits'), null);
});

test('the dictionary stresses each word as the texts do', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const stressed = new Map<string, Set<string>>();
	const rows = await db.all<{ text: string }>('SELECT form AS text FROM forms UNION SELECT headword FROM entries', []);
	for (const { text } of rows) {
		const form = flat(text);
		if (form.split(STRESS).length !== 2) continue;
		const plain = form.replaceAll(STRESS, '');
		stressed.set(plain, (stressed.get(plain) ?? new Set()).add(form));
	}
	// The surname, which the dictionary takes for a form of the town Бенде́ри; bets,
	// where the small dictionary has only ponds (ставки́), looked up at goroh.pp.ua;
	// раз after a number ending in 2, 3 or 4: рази́ alone, but 23 ра́зи (Pohribnyi);
	// and натиска́ти, which the dictionary has as нати́скати
	const RIGHT = new Set(['бе́ндер', 'ста́вки', 'ра́зи', 'натиска́в']);
	const wrong: string[] = [];
	for (const id of TEXT_IDS) {
		for (const word of allWords(id)) {
			const known = stressed.get(bare(word));
			if (known && word.includes(STRESS) && !known.has(flat(word)) && !RIGHT.has(flat(word))) wrong.push(`${id}: ${word}, the dictionary has ${[...known].join(', ')}`);
		}
	}
	assert.deepEqual(wrong, []);
});

test('a note opens an entry that the dictionary has', { skip: !wholeDictionary() && 'needs the whole dictionary' }, async () => {
	const db = openLocal('nebokrai.db');
	const entries = new Set((await db.all<{ word: string }>('SELECT word FROM entries', [])).map(({ word }) => word));
	for (const id of TEXT_IDS) for (const { word, entry } of TEXTS[id].notes) assert.ok(!entry || entries.has(entry), `${id}: ${word} opens ${entry}`);
});
