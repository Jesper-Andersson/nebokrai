// What a computer voice reads (src/lib/spoken.ts and src/lib/numbers/spoken.ts,
// made by data/spoken_lines.py):
// no line of a dialogue, first phrase or number is without its sound, whatever
// voices the browser has.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';

import { DIALOGUES, DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import { NUMBER_LINES, NUMBER_SETS } from '../src/lib/numbers/sets.ts';
import { NUMBERS_SPOKEN } from '../src/lib/numbers/spoken.ts';
import { GROUP_IDS, PHRASES, phraseSounds, soundsOf } from '../src/lib/phrases.ts';
import { SPOKEN } from '../src/lib/spoken.ts';
import { openLocal } from './local-db.ts';

const AGAIN = 'run data/spoken_lines.py (data/README.md)';

test('every line of a dialogue has a sound file', () => {
	for (const id of DIALOGUE_IDS) for (const { text } of DIALOGUES[id]) assert.ok(SPOKEN[text], `${text}: ${AGAIN}`);
});

test('every file listed is there, and none is left over', () => {
	const listed = [...Object.values(SPOKEN), ...Object.values(NUMBERS_SPOKEN)];
	for (const src of listed) assert.ok(statSync(`static${src}`).size > 2000, src);
	assert.deepEqual(readdirSync('static/audio/spoken').map((name) => `/audio/spoken/${name}`).sort(), [...new Set(listed)].sort());
});

test('every phrase has a recording or a sound file', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const sounds = await phraseSounds(openLocal('nebokrai.db'));
	for (const { word, text } of GROUP_IDS.flatMap((id) => PHRASES[id])) {
		assert.ok(sounds[word] || SPOKEN[text], `${text}: ${AGAIN}`);
	}
});

test('every number, date, time and price has a recording or a sound file', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const sounds = await soundsOf(openLocal('nebokrai.db'), NUMBER_LINES);
	for (const { parts, pool } of Object.values(NUMBER_SETS)) {
		for (const { word, text } of [...parts.flatMap(({ items }) => items), ...pool]) {
			assert.ok(sounds[word] || NUMBERS_SPOKEN[text], `${text}: ${AGAIN}`);
		}
	}
});
