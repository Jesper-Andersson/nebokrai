// The words shown after a round of letters (src/lib/alphabet/first-words.ts) and the groups that
// come next (drill.ts nextGroups). The dictionary check needs nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { metAmong, nextGroups, type Progress } from '../src/lib/alphabet/drill.ts';
import { FIRST_WORDS, wordsToRead } from '../src/lib/alphabet/first-words.ts';
import { GROUP_IDS, lettersOf, type GroupId } from '../src/lib/alphabet/letters.ts';
import { openLocal } from './local-db.ts';

const after = (groups: readonly GroupId[], box = 3): Progress =>
	Object.fromEntries(lettersOf(groups).map((letter) => [letter, { box, seen: 3, right: box }]));

test('each group of letters, once met, spells five words, most with a letter just met', () => {
	for (let n = 1; n <= GROUP_IDS.length; n++) {
		const groups = GROUP_IDS.slice(0, n);
		const fresh = lettersOf([GROUP_IDS[n - 1]]);
		const words = wordsToRead(after(groups), fresh, () => 0.5);
		assert.equal(words.length, 5, GROUP_IDS[n - 1]);
		const letters = new Set(lettersOf(groups));
		for (const { word } of words) {
			assert.ok([...word.toLowerCase()].every((letter) => letters.has(letter)), word);
			assert.ok([...word.toLowerCase()].some((letter) => fresh.includes(letter)), word);
		}
	}
});

test('a word with a letter answered wrongly last is not one that can be read', () => {
	const progress = { ...after(['same', 'false-friends']), к: { box: 0, seen: 2, right: 0 } };
	for (const { word } of wordsToRead(progress, ['к'], () => 0.5)) assert.ok(!word.includes('к'), word);
	// Three letters right leave the words of those three, and none right none
	const three = { ...after(['same'], 0), ...Object.fromEntries(['т', 'а', 'м'].map((letter) => [letter, { box: 1, seen: 3, right: 1 }])) };
	assert.deepEqual(wordsToRead(three, lettersOf(['same']), () => 0.5).map(({ word }) => word).sort(), ['мама', 'там']);
	assert.deepEqual(wordsToRead(after(['same'], 0), lettersOf(['same']), () => 0.5), []);
	assert.deepEqual(wordsToRead({}, [], () => 0.5), []);
});

test('the next letters: the first group not met, after those not yet known', () => {
	assert.deepEqual(nextGroups({}), ['same']);
	assert.deepEqual(nextGroups(after(['same'])), ['false-friends']);
	assert.deepEqual(nextGroups(after(['same'], 1)), ['same', 'false-friends']);
	assert.deepEqual(nextGroups(after(GROUP_IDS, 1)), [...GROUP_IDS]);
	assert.deepEqual(nextGroups(after(GROUP_IDS)), []);
	assert.equal(metAmong(after(['same']), lettersOf(GROUP_IDS)), 7);
});

test('every word is in the dictionary with the meaning given', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	assert.equal(new Set(FIRST_WORDS.map(({ word }) => word)).size, FIRST_WORDS.length);
	// The site's English is British, Wiktionary's here is not
	const spelt: Record<string, string> = { mum: 'mom' };
	const wrong: string[] = [];
	for (const { word, meaning } of FIRST_WORDS) {
		const rows = await db.all<{ gloss: string }>(
			'SELECT s.gloss FROM entries e JOIN senses s ON s.entry_id = e.id WHERE e.word = ?', [word]);
		if (!rows.some(({ gloss }) => new RegExp(`\\b${spelt[meaning] ?? meaning}\\b`, 'i').test(gloss))) wrong.push(`${word}: ${meaning}`);
	}
	assert.deepEqual(wrong, []);
});
