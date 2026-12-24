// The words typed on /typing, and which key is marked next.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { TYPING_WORDS, nextStep } from '../src/lib/typing/words.ts';
import { openLocal } from './local-db.ts';

test('the next key is the next letter, and the delete key after a wrong one', () => {
	assert.deepEqual(nextStep('ї́жа', ''), { kind: 'letter', letter: 'ї', done: 0 });
	assert.deepEqual(nextStep('ї́жа', 'їж'), { kind: 'letter', letter: 'а', done: 2 });
	assert.deepEqual(nextStep('ї́жа', 'іж'), { kind: 'delete', done: 0 });
	assert.deepEqual(nextStep('ї́жа', 'їжак'), { kind: 'delete', done: 3 });
	assert.deepEqual(nextStep('ї́жа', 'їжа'), { kind: 'right', done: 3 });
});

test('capitals, the kind of apostrophe and a space at the end do not matter', () => {
	assert.equal(nextStep('Украї́на', 'україна').kind, 'right');
	assert.equal(nextStep('дім', 'Дім ').kind, 'right');
	for (const mark of ["'", '’', 'ʼ']) assert.equal(nextStep('п’ять', `п${mark}ять`).kind, 'right', mark);
	assert.deepEqual(nextStep('п’ять', 'п'), { kind: 'letter', letter: "'", done: 1 });
});

test('the words bring every letter the page tells how to find', () => {
	const all = TYPING_WORDS.map((each) => each.word).join('').toLowerCase();
	for (const letter of 'іиїєґщь’') assert.ok(all.includes(letter), letter);
});

test('each word has a page in the dictionary, with the stress shown here', { skip: !existsSync('nebokrai.db') }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { word } of TYPING_WORDS) {
		const rows = await db.all<{ headword: string }>('SELECT headword FROM entries WHERE word = ?', [word.replaceAll('\u0301', '').replace('’', "'")]);
		assert.ok(rows.some((row) => row.headword === word.replace('’', "'")), word);
	}
});
