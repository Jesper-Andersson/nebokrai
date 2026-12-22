// What a computer voice reads (src/lib/spoken.ts, made by data/spoken_lines.py):
// no line of a dialogue is without its sound, whatever voices the browser has.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';

import { DIALOGUES, DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import { GROUP_IDS, PHRASES, phraseSounds } from '../src/lib/phrases.ts';
import { SPOKEN } from '../src/lib/spoken.ts';
import { openLocal } from './local-db.ts';

const AGAIN = 'run data/spoken_lines.py (data/README.md)';

test('every line of a dialogue has a sound file', () => {
	for (const id of DIALOGUE_IDS) for (const { text } of DIALOGUES[id]) assert.ok(SPOKEN[text], `${text}: ${AGAIN}`);
});

test('every file listed is there, and none is left over', () => {
	const listed = Object.values(SPOKEN);
	for (const src of listed) assert.ok(statSync(`static${src}`).size > 2000, src);
	assert.deepEqual(readdirSync('static/audio/spoken').map((name) => `/audio/spoken/${name}`).sort(), [...new Set(listed)].sort());
});

test('every phrase has a recording or a sound file', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const sounds = await phraseSounds(openLocal('nebokrai.db'));
	for (const { word, text } of GROUP_IDS.flatMap((id) => PHRASES[id])) {
		assert.ok(sounds[word] || SPOKEN[text], `${text}: ${AGAIN}`);
	}
});
