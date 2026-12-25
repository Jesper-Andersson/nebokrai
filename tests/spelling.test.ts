// "Hear it, write it" (src/lib/spelling/): the words, the round and what is marked.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { messagesFor } from '../src/lib/i18n.ts';
import { ROUND, inLatin, isRight, keyOf, marked, planRound } from '../src/lib/spelling/round.ts';
import { GROUPS, SPELLING_WORDS, type SpellingWord } from '../src/lib/spelling/words.ts';

const vowels = (word: string) => word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
const none = new Set<string>();
const random = () => 0.4;
const wordOf = (key: string): SpellingWord => {
	const word = SPELLING_WORDS.find((each) => keyOf(each) === key);
	assert.ok(word, key);
	return word;
};
/** The word with the letters that were missed in brackets. */
const shown = (key: string, typed: string) =>
	marked(wordOf(key), typed).map(({ letter, ok }) => (ok ? letter : `[${letter}]`)).join('');

test('every row is whole, with its stress, and every group fills a round', () => {
	assert.equal(new Set(SPELLING_WORDS.map(keyOf)).size, SPELLING_WORDS.length);
	for (const { word, means, hear } of SPELLING_WORDS) {
		assert.ok(means, word);
		for (const each of [word, hear ?? word]) {
			if (vowels(each) > 1) assert.equal(each.split('\u0301').length, 2, `the stress of ${each}`);
		}
	}
	for (const group of GROUPS) {
		assert.ok(SPELLING_WORDS.filter((each) => each.group === group).length >= ROUND, group);
		for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).spelling.rule[group], group);
	}
	// A related word to compare with, where the rule says to think of one
	for (const each of SPELLING_WORDS) if (each.group === 'vowels') assert.ok(each.hear, each.word);
});

const DB = new URL('../nebokrai.db', import.meta.url);
test('every word has an entry with a recording', { skip: !existsSync(DB) && 'needs nebokrai.db' }, async () => {
	const { DatabaseSync } = await import('node:sqlite');
	const db = new DatabaseSync(DB, { readOnly: true });
	const find = db.prepare("SELECT 1 FROM search_keys k JOIN entries e ON e.id = k.entry_id WHERE k.key = ? AND k.kind = 'word' AND e.audio_url IS NOT NULL");
	const missing = SPELLING_WORDS.map(keyOf).filter((key) => !find.get(key));
	db.close();
	assert.deepEqual(missing, []);
});

test('a round is ten different words, no more than two of a group', () => {
	const round = planRound(null, none, none, random);
	assert.equal(new Set(round.map(keyOf)).size, ROUND);
	for (const group of GROUPS) assert.ok(round.filter((each) => each.group === group).length <= 2, group);
	assert.ok(planRound('soft', none, none, random).every((each) => each.group === 'soft'));
});

test('words missed before come first, and those asked on this visit last', () => {
	const soft = SPELLING_WORDS.filter((each) => each.group === 'soft').map(keyOf);
	const missed = new Set([soft[0]]);
	const asked = new Set(soft.slice(0, 2));
	const round = planRound('soft', missed, asked, random).map(keyOf);
	assert.ok(round.includes(soft[0]));
	assert.ok(!round.includes(soft[1]));
});

test('an apostrophe of any kind, capitals and a Latin i are right; Latin letters are no answer', () => {
	for (const typed of ['м’ясо', "м'ясо", 'Мʼясо ', 'м’я́со']) assert.ok(isRight(wordOf("м'ясо"), typed), typed);
	assert.ok(isRight(wordOf('сіль'), 'сiль'));
	// Two spaces on a phone are a full stop
	for (const typed of ['сіль.', 'Сіль. ', 'сіль!']) assert.ok(isRight(wordOf('сіль'), typed), typed);
	assert.ok(!isRight(wordOf('сіль'), '.'));
	assert.ok(!isRight(wordOf("м'ясо"), 'мясо'));
	assert.ok(inLatin('sil'));
	assert.ok(!inLatin('сiль'));
});

test('the letters missed are marked, and a miss always marks something', () => {
	assert.equal(shown('земля', 'зимля'), 'з[е]мля');
	assert.equal(shown("м'ясо", 'мясо'), 'м[’]ясо');
	assert.equal(shown('життя', 'життя'), 'життя');
	assert.equal(shown('життя', 'житя').includes('['), true);
	// An extra letter: the one after it is marked
	assert.equal(shown('село', 'сельо'), 'сел[о]');
	for (const each of SPELLING_WORDS) assert.ok(marked(each, `${keyOf(each)}ь`).some(({ ok }) => !ok), each.word);
});
