// What the computer voice reads at /read and /modern-texts (src/lib/read-aloud.ts,
// made by data/read_aloud.py): every page of a tale and paragraph of a modern text
// has its file, and the file is of the text as it is now.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';

import { TEXTS, TEXT_IDS } from '../src/lib/modern-texts.ts';
import { readAloud } from '../src/lib/read-aloud.ts';

const AGAIN = 'run data/read_aloud.py (data/README.md)';
const plain = (text: string) => text.normalize('NFC').replaceAll('\u0301', '').split(/\s+/).join(' ').trim();
/** What the name of a text's file begins with. */
const mark = (text: string) => createHash('sha256').update(plain(text)).digest('hex').slice(0, 8);
const marksOf = (id: string) => readAloud(id).map((src) => src.split('/').pop()!.slice(0, 8));

/** The Ukrainian of a tale's pages; the README beside it has the format. */
const pagesOf = (file: string) =>
	readFileSync(file, 'utf8').split('\n---\n')[1].trim().split('\n\n')
		.map((block) => block.split('\n= ')[0].replaceAll(/ [/~] /g, ' '));

const tales = ['data/folk-tales', 'data/classics'].flatMap((folder) =>
	readdirSync(folder).filter((name) => name.endsWith('.txt')).map((name) => `${folder}/${name}`));
/** The address is made from the title, and these files have a shorter name. */
const LONGER: Record<string, string> = {
	'dva-tsapy': 'pro-dvokh-tsapiv', 'choho-zradily': 'choho-zh-vony-zradily', 'try-mishky': 'try-mishky-khytroshchiv'
};
const slugOf = (file: string) => {
	const name = file.replace(/^.*\/\d+-|\.txt$/g, '');
	return LONGER[name] ?? name;
};

test('every paragraph of a modern text has the sound of its words', () => {
	for (const id of TEXT_IDS) assert.deepEqual(marksOf(id), TEXTS[id].paragraphs.map(({ text }) => mark(text)), `${id}: ${AGAIN}`);
});

test('every page of the tales has the sound of its words', () => {
	for (const file of tales) {
		const sounds = marksOf(slugOf(file));
		// A tale added later may be without a voice, but never with half of one
		if (sounds.length) assert.deepEqual(sounds, pagesOf(file).map(mark), `${file}: ${AGAIN}`);
	}
	assert.ok(tales.filter((file) => readAloud(slugOf(file)).length).length >= 22);
});

test('every file listed is there, and none is left over', () => {
	const listed = [...TEXT_IDS, ...tales.map(slugOf)].flatMap(readAloud);
	for (const src of listed) assert.ok(statSync(`static${src}`).size > 2000, src);
	assert.deepEqual(readdirSync('static/audio/read').map((name) => `/audio/read/${name}`).sort(), [...new Set(listed)].sort());
	assert.deepEqual(readAloud('no-such-text'), []);
});
