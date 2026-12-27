// The Anki deck of the visitor's flashcards (src/lib/anki-package.ts), read
// back with the site's own reader of Anki decks. What Anki makes of the file
// was tried by hand in the `anki` package from PyPI; needs no database.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crc32 } from 'node:zlib';
import initSqlJs from 'sql.js';

import { NOTE_TYPE } from '../src/lib/anki-connect.ts';
import { ankiPackage, scheduleOf } from '../src/lib/anki-package.ts';
import { ankiText } from '../src/lib/export.ts';
import { fromSqlJs, readAnki } from '../src/lib/import/anki.ts';
import { ankiItems } from '../src/lib/import/deck.ts';
import { writeZip, zipNames, readFirst } from '../src/lib/import/zip.ts';
import { AGAIN, DAY, GOOD, LEARNING, RELEARNING, REVIEW, answer, dayNumber, easeOf, newCard, type Rating, type ReviewCard } from '../src/lib/review/fsrs.ts';
import type { WordCard } from '../src/lib/search/word.ts';

const NOW = new Date(2026, 11, 27, 12).getTime();
const card = (word: string): WordCard => ({
	word, headword: word, pos: 'noun', tags: [], ipa: null, audio_url: null, glosses: ['a <b>&"'], example: null
});
/** A card answered each time it came back, the last time `ago` days before NOW at the latest. */
function studied(word: string, start: number, answers: Rating[]): ReviewCard {
	let at = NOW - start * DAY;
	let progress = newCard(word, at);
	for (const rating of answers) {
		progress = answer(progress, rating, at);
		at = progress.due;
	}
	return progress;
}
const unused = () => {
	throw new Error('not compressed with zstd');
};

test('a deck read back has every card where it was in the schedule', async () => {
	const SQL = await initSqlJs();
	const all = [
		studied('вода', 60, [GOOD, GOOD, GOOD, GOOD]),
		studied('давно', 300, [GOOD, GOOD, GOOD]),
		studied('важко', 90, [AGAIN, GOOD, GOOD, GOOD, AGAIN, GOOD, GOOD]),
		studied('щойно', 0, [GOOD])
	];
	const progress = new Map(all.map((c) => [c.word, c]));
	const file = await ankiPackage(SQL, [...progress.keys(), 'нове'].map(card), progress, (pos) => pos, NOW);
	const col = await readAnki(file, fromSqlJs(SQL), unused);

	assert.deepEqual(col.noteTypes.map((t) => [t.name, t.fields]), [[NOTE_TYPE, ['Word', 'Meaning', 'Details']]]);
	assert.equal(col.notes[0].fields[1], 'a &lt;b&gt;&amp;&quot;');
	const back = new Map(ankiItems(col, NOW).map((item) => [item.source, item.progress]));
	assert.equal(back.size, 5);
	assert.equal(back.get('нове'), null);
	for (const was of all) {
		const is = back.get(was.word)!;
		assert.equal(is.state, was.state, was.word);
		assert.equal(is.reps, was.reps);
		assert.equal(is.lapses, was.lapses);
		assert.ok(Math.abs(is.stability - was.stability) < 0.0001);
		assert.ok(Math.abs(is.difficulty - was.difficulty) < 0.001);
		assert.equal(dayNumber(is.due), dayNumber(was.due), `${was.word} is due on its day`);
		assert.equal(dayNumber(is.last_review), dayNumber(was.last_review), `${was.word} was last seen on its day`);
	}
});

test('each state of a card has the numbers Anki gives it', () => {
	const today = dayNumber(NOW);
	const base: ReviewCard = {
		word: 'а', due: NOW + 3 * DAY, stability: 5, difficulty: 5, state: REVIEW, step: 0, reps: 4, lapses: 1,
		added_at: NOW - 20 * DAY, last_review: NOW - 2 * DAY
	};
	const review = scheduleOf(base, today - 10, 1);
	assert.deepEqual([review.type, review.queue, review.due, review.ivl, review.left], [2, 2, 13, 5, 0]);
	assert.deepEqual(JSON.parse(review.data), { s: 5, d: 5, lrt: Math.floor(base.last_review / 1000) });

	// The two steps of a new word: Anki counts the ones left, and keeps no interval yet
	const minutes = Math.floor(base.due / 1000);
	const first = scheduleOf({ ...base, state: LEARNING, step: 0 }, today, 1);
	assert.deepEqual([first.type, first.queue, first.due, first.ivl, first.left], [1, 1, minutes, 0, 2]);
	assert.equal(scheduleOf({ ...base, state: LEARNING, step: 1 }, today, 1).left, 1);
	const again = scheduleOf({ ...base, state: RELEARNING }, today, 1);
	assert.deepEqual([again.type, again.queue, again.due, again.left], [3, 1, minutes, 1]);
	assert.ok(again.ivl >= 1);

	const fresh = scheduleOf(undefined, today, 7);
	assert.deepEqual([fresh.type, fresh.queue, fresh.due, fresh.data], [0, 0, 7, '{}']);
});

test('the ease is the growth of the interval, within what Anki allows', () => {
	// Anki's own way back, from an ease to a difficulty (fsrs-rs, memory_state_from_sm2)
	const difficulty = (ease: number, s: number) =>
		11 - (ease - 1) / (Math.exp(1.8722) * s ** -0.1666 * (Math.exp(0.1 * 0.796) - 1));
	for (const [stability, d] of [[46.3, 2.1], [10, 5], [200, 7]]) {
		assert.ok(Math.abs(difficulty(easeOf({ stability, difficulty: d }), stability) - d) < 0.01);
	}
	assert.equal(easeOf({ stability: 30000, difficulty: 10 }), 1.3);
	assert.equal(easeOf({ stability: 0.1, difficulty: 1 }), 4);
});

test('the text file and the deck know a word by the same id', async () => {
	const SQL = await initSqlJs();
	const file = await ankiPackage(SQL, [card('вода')], new Map(), (pos) => pos, NOW);
	const { data } = (await readFirst(file, ['collection.anki2']))!;
	const db = fromSqlJs(SQL)(data) as { all(sql: string): Record<string, unknown>[]; close(): void };
	const [{ guid }] = db.all('SELECT guid FROM notes');
	db.close();
	assert.equal(ankiText([{ ...card('вода'), saved_at: 0 }], (pos) => pos).split('\n').at(-2)!.split('\t')[0], guid);
});

test('a zip written here can be read, and says the right checksum', async () => {
	const data = new TextEncoder().encode('небокрай '.repeat(1000));
	const zip = await writeZip([{ name: 'a', data }, { name: 'media', data: new TextEncoder().encode('{}') }]);
	assert.deepEqual(await zipNames(zip), ['a', 'media']);
	assert.deepEqual((await readFirst(zip, ['a']))!.data, data);
	assert.equal(new DataView(await zip.arrayBuffer()).getUint32(14, true), crc32(data));
	assert.ok(zip.size < data.length / 10);
});
