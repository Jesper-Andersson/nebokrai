// Words from home (src/lib/home/): the list of /from-home, and the note in search and on a word's page.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { homeWord, withHome } from '../src/lib/home/notes.ts';
import { HOME_WORDS, KINDS, PARTS } from '../src/lib/home/words.ts';
import { LOOK_ALIKES } from '../src/lib/alike/words.ts';
import { plain } from '../src/lib/search/normalize.ts';
import type { LookupResult } from '../src/lib/search/suggest.ts';

const vowels = (word: string) => word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;

test('every row is whole, no word is listed twice, and every part has words', () => {
	assert.equal(new Set(HOME_WORDS.map(({ word }) => plain(word))).size, HOME_WORDS.length);
	for (const { word, means, say, entry, part, kind } of HOME_WORDS) {
		assert.ok(word && means && say, word);
		assert.ok(PARTS.includes(part) && KINDS.includes(kind), word);
		assert.notEqual(plain(word), plain(say), word);
		for (const each of [say, entry ?? say]) {
			if (vowels(each) > 1) assert.equal(each.split('\u0301').length, 2, `the stress of ${each}`);
		}
	}
	for (const part of PARTS) assert.ok(HOME_WORDS.some((each) => each.part === part), part);
	const alike = new Set(LOOK_ALIKES.map(({ word }) => plain(word)));
	assert.deepEqual(HOME_WORDS.filter(({ word }) => alike.has(plain(word))), []);
});

const DB = new URL('../nebokrai.db', import.meta.url);
test('every word to say instead has an entry', { skip: !existsSync(DB) && 'needs nebokrai.db' }, async () => {
	const { DatabaseSync } = await import('node:sqlite');
	const db = new DatabaseSync(DB, { readOnly: true });
	const find = db.prepare("SELECT 1 FROM search_keys WHERE key = ? AND kind = 'word'");
	const missing = HOME_WORDS.map(({ say, entry }) => entry ?? say).filter((word) => !find.get(plain(word)));
	db.close();
	assert.deepEqual(missing, []);
});

test('a word that is also a standard one with another meaning gets no note', () => {
	assert.equal(homeWord('кобіта')?.say, 'жі́нка');
	assert.equal(homeWord(' Цьоця')?.kind, 'region');
	// ка́ра is a punishment, бу́льба a bubble
	assert.equal(homeWord('кара'), null);
	assert.equal(homeWord('бульба'), null);
});

const answer = (query: string, result?: { word: string; match: string; through?: object }) =>
	({ query, results: result ? [result] : [], suggestions: [] }) as unknown as LookupResult;

test('a search says so for the word typed, in any spelling, and not for its English meaning', () => {
	assert.equal(withHome(answer('трак')).home?.say, 'вантажі́вка');
	assert.equal(withHome(answer('tsyotsya', { word: 'цьоця', match: 'latin' })).home?.word, 'цьоця');
	assert.equal(withHome(answer('aunt', { word: 'цьоця', match: 'english' })).home, undefined);
	// The card says already what to use instead
	const said = answer('понімати', { word: 'розуміти', match: 'form', through: { word: 'понімати', kind: 'nonstandard' } });
	assert.equal(withHome(said).home, undefined);
});
