// The word of the day (src/lib/word-of-day.ts). The choice of rank needs no
// database; the entry itself needs nebokrai.db in the repo root.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { GRIM, isFitForHome, rankForDay, today, wordOfDay } from '../src/lib/word-of-day.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'nebokrai.db is missing';

test('the rank for a day', () => {
	const day = today(Date.UTC(2026, 10, 12));
	assert.equal(day, 20769);
	assert.equal(today(Date.UTC(2026, 10, 12, 23, 59)), day); // the same word until midnight UTC
	assert.equal(rankForDay(day), rankForDay(day)); // and for everyone

	// Sixteen years of days: every rank in range, and none of them twice
	const ranks = new Set<number>();
	for (let d = day; d < day + 5701; d++) {
		const rank = rankForDay(d);
		assert.ok(rank >= 300 && rank <= 6000, `rank ${rank}`);
		ranks.add(rank);
	}
	assert.equal(ranks.size, 5701);
	// Tomorrow's word is not the next one down the frequency list
	assert.ok(Math.abs(rankForDay(day + 1) - rankForDay(day)) > 100);
});

test('the entry for a day', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const day = today(Date.UTC(2026, 10, 12));
	const entry = await wordOfDay(db, day);
	assert.ok(entry);
	assert.deepEqual(await wordOfDay(db, day), entry);
	assert.ok(['noun', 'verb', 'adj', 'adv'].includes(entry.pos));
	assert.ok(entry.freq_rank !== null && entry.freq_rank >= rankForDay(day));
	assert.ok(entry.senses.length >= 1 && entry.senses.length <= 3);
	assert.ok(entry.example.uk && entry.example.en);
	// The word in its sentence stands out and opens no card (керівництвом, of
	// керівництво). Which sentence comes first changes with the data, so the test
	// asks only that the marked words are in it.
	const inSentence = entry.example.uk.toLowerCase().split(/[^\p{L}'’ʼ-]+/u);
	assert.ok(entry.own.length > 0);
	assert.ok(entry.own.every((w) => inSentence.includes(w.toLowerCase())), `${entry.own} in ${entry.example.uk}`);

	// A month of words: all different, and none a word to keep off the front page
	const rude = ['vulgar', 'offensive', 'derogatory', 'slang'];
	const old = ['archaic', 'obsolete', 'dated', 'rare', 'dialectal'];
	const words = new Set<string>();
	for (let d = day; d < day + 30; d++) {
		const found = await wordOfDay(db, d);
		assert.ok(found);
		words.add(found.word);
		const all = await db.all<{ tags: string }>(
			`SELECT s.tags FROM senses s JOIN entries e ON e.id = s.entry_id
			 WHERE e.word = ? AND e.freq_rank = ?`, [found.word, found.freq_rank]);
		for (const { tags } of all) assert.ok(!rude.some((tag) => tags.includes(`"${tag}"`)), found.word);
		// nor one whose main meaning is out of use
		assert.ok(!old.some((tag) => found.senses[0].tags.includes(tag)), found.word);
		// nor an "adjective" that is a word said of a state (однаково, "all the same")
		assert.ok(!(found.pos === 'adj' && found.senses[0].tags.includes('predicative')), found.word);
	}
	assert.equal(words.size, 30);

	// 16 November 2026 landed on шпита́ль, "(archaic) hospital"
	const after = await wordOfDay(db, today(Date.UTC(2026, 10, 16)));
	assert.ok(after && after.word !== 'шпиталь');
});

test('the sentence is one to meet on the front page', { skip }, async () => {
	for (const en of ['Your ex-fiancé is an idiot.', "Please, don't kill me.", 'Tom is a pain in the ass.', 'She beat him to death.', 'He was shot dead.', 'Tom hanged himself.', 'Shut up!', 'Nobody can escape death.', 'Tom has a large gun collection.', 'The hero died at the end of the book.']) assert.ok(!isFitForHome(en), en);
	// Whole words: a skill, a class, a shell, a grape
	for (const en of ['He has the skill.', 'The class is over.', 'She found a shell.', 'I ate a grape.', 'He is on a diet.', 'He won an award.', 'The show has begun.']) assert.ok(isFitForHome(en), en);

	// 25 December 2026 landed on колишній and "Your ex-fiancé is an idiot"
	const db = openLocal('nebokrai.db');
	const day = today(Date.UTC(2026, 11, 25));
	const first = await wordOfDay(db, day);
	// The same word, by a later sentence of its own
	assert.equal(first?.word, 'колишній');
	assert.equal(first.example.en, 'I shook hands with the former student.');
	for (let d = day; d < day + 60; d++) {
		const found = await wordOfDay(db, d);
		assert.ok(found && isFitForHome(found.example.en), found?.example.en);
	}
});

test('the word is not about killing, war or sex', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rows = await db.all<{ word: string; freq_rank: number }>(
		`SELECT word, min(freq_rank) AS freq_rank FROM entries WHERE word IN (${GRIM.map(() => '?').join(', ')}) GROUP BY word`, [...GRIM]);
	const missing = GRIM.filter((word) => !rows.some((row) => row.word === word));
	assert.deepEqual(missing, [], 'a word written wrong keeps nothing off');

	// The search from each one's own rank finds another word, and there is always one to find
	const first = today(Date.UTC(2026, 11, 27));
	const dayOf = new Map<number, number>();
	for (let d = first; d < first + 5701; d++) dayOf.set(rankForDay(d), d);
	for (const { word, freq_rank } of rows) {
		const day = dayOf.get(freq_rank);
		if (day === undefined) continue; // rarer than the day's words are
		const found = await wordOfDay(db, day);
		assert.ok(found && !GRIM.includes(found.word), word);
	}
	// An egg, without the other thing it can mean
	const egg = await wordOfDay(db, dayOf.get(976)!);
	assert.equal(egg?.word, 'яйце');
	assert.ok(egg.senses.length && !egg.senses.some(({ gloss }) => gloss.includes('testicles')));
});
