// What an everyday English search puts first (tests/english-searches.tsv), so a
// change to the ranking can be measured against the same 480 searches. Of the
// first 442, 383 had a good first answer before the list made by hand
// (src/lib/search/english.json, 2026-12-22). The database tests are skipped
// without nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import lists from '../src/lib/search/english.json' with { type: 'json' };
import { search } from '../src/lib/search/search.ts';
import { distance, lookup, oneEdit } from '../src/lib/search/suggest.ts';
import { openLocal } from './local-db.ts';

const EXPECTED = readFileSync(new URL('./english-searches.tsv', import.meta.url), 'utf8')
	.split('\n').filter((line) => line && !line.startsWith('#'))
	.map((line) => {
		const [query, words] = line.split('\t');
		return { query, words: words.split('|') };
	});

// A lowercase i is the Latin letter of і (PRONOUNS in search.py); "I" is я
const KNOWN_WRONG = new Set(['i']);

test('english.json is written as the search reads it', () => {
	for (const [query, items] of Object.entries(lists.first)) {
		assert.equal(query, query.toLowerCase(), query);
		assert.ok(items.length, query);
		for (const item of items) assert.match(item, /^[а-яіїєґ'’ -]+(\/[a-z]+(\/[а-яіїєґ']+)?)?$/, `${query}: ${item}`);
	}
	for (const pair of lists.spellings) assert.equal(pair.length, 2, pair.join());
	const pairs = lists.spellings.map((pair) => pair.join());
	assert.equal(new Set(pairs).size, pairs.length);
});

test('a letter wrong', () => {
	for (const word of ['tomorrow', 'tomorw', 'tomorwo', 'tomarow']) assert.ok(oneEdit('tomorow').includes(word), word);
	assert.ok(!oneEdit('tomorow').includes('tomorow'));
	assert.equal(distance('freind', 'friend'), 1);
	assert.equal(distance('restaraunt', 'restaurant'), 2);
	assert.equal(distance('cat', 'dog'), 3);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('an everyday English search puts an everyday word first', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const wrong: string[] = [];
	for (const { query, words } of EXPECTED) {
		const [first] = await search(db, query);
		if (!words.includes(first?.word.toLowerCase()) && !KNOWN_WRONG.has(query)) wrong.push(`${query}: ${first?.word}`);
	}
	assert.deepEqual(wrong, []);
});

// прикла́д is the butt of a rifle, and has the spelling of при́клад "example"
test('of two words with one spelling, the everyday one answers', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const words = { instance: 'при́клад', приклад: 'при́клад', гладкий: 'гла́дкий', проводити: 'прово́дити' };
	for (const [query, headword] of Object.entries(words)) assert.equal((await search(db, query))[0]?.headword, headword, query);
});

test('every listed word has its entry', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const missing: string[] = [];
	for (const item of Object.values(lists.first).flat()) {
		const [word, pos] = item.split('/');
		const found = await db.all<{ pos: string }>(
			"SELECT e.pos FROM search_keys k JOIN entries e ON e.id = k.entry_id WHERE k.key=? AND k.kind='word'", [word]);
		if (!found.some((row) => !pos || row.pos === pos)) missing.push(item);
	}
	// батьки "parents" has no entry yet: the search passes over it to батько
	assert.deepEqual(missing.filter((item) => item !== 'батьки/noun'), []);
});

test('misspelled English is put right', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const meant = async (query: string) => (await lookup(db, query)).corrected;
	for (const [typed, word] of [
		['tomorow', 'tomorrow'], ['restaraunt', 'restaurant'], ['langauge', 'language'], ['definately', 'definitely'],
		['freind', 'friend'], ['wensday', 'wednesday'], ['kichen', 'kitchen'], ['good mornig', 'good morning']
	]) {
		const found = await meant(typed);
		assert.equal(found?.query, word, typed);
		assert.ok(found!.results.length, typed);
	}
	// Ukrainian in Latin letters is left to the Ukrainian guesses
	for (const typed of ['shastya', 'pryvt', 'dobry den', 'kalyna']) assert.equal(await meant(typed), undefined, typed);
	// Words that start with what was typed are there: the English word is only named
	const beside = await meant('speek');
	assert.equal(beside?.query, 'speak');
	assert.deepEqual(beside?.results, []);
});

test('the meaning an English word matched', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const [camera] = await search(db, 'camera');
	assert.ok(camera.matched_glosses!.every((i) => /camera/.test(camera.glosses[i])));
	const [me] = await search(db, 'me');
	assert.equal(me.word, 'я');
	assert.ok(me.matched_forms!.some((f) => f.tags.includes('accusative')));
});

test('a city comes before the surname spelled like it', { skip: !existsSync('nebokrai.db') && 'needs nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	for (const query of ['khmelnitsky', 'Хмельницький']) {
		assert.match((await search(db, query))[0].glosses[0], /a city/, query);
	}
});
