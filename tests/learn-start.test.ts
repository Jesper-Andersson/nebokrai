// Who /learn greets as a newcomer, and when it leads with the path
// (src/lib/learn/start.ts, path.ts atStart). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isNewcomer, lettersFirst, parseChoice, readsLetters, showsPath, showsToday, type Begun } from '../src/lib/learn/start.ts';
import { atStart, pathOf, type PathInput } from '../src/lib/path.ts';

const NOTHING: Begun = { words: false, rules: false, placed: false, saved: false, phrases: false, reviewDays: {}, practisedDays: [] };

test('someone who has done nothing is a newcomer', () => {
	assert.equal(isNewcomer(NOTHING), true);
});

test('a finished round of the letters ends being a newcomer (D4, 2026-12-17)', () => {
	assert.equal(isNewcomer({ ...NOTHING, practisedDays: ['2026-12-17'] }), false);
});

test('opening /alphabet without finishing a round leaves a newcomer', () => {
	// Letters answered go to the alphabet's own store, not to these: only a finished round adds a day
	assert.equal(isNewcomer({ ...NOTHING, practisedDays: [] }), true);
});

test('a finished round of the first phrases ends being a newcomer (2026-12-22)', () => {
	assert.equal(isNewcomer({ ...NOTHING, phrases: true }), false);
});

test('a saved word ends being a newcomer: /learn asked where to start beside 47 of them (2026-12-22)', () => {
	assert.equal(isNewcomer({ ...NOTHING, saved: true }), false);
});

test('the letters are read when all are known, when said so, or when the test starts past 500 words', () => {
	const none = { known: 0, total: 33, skipped: false };
	assert.equal(readsLetters(none, 1), false);
	assert.equal(readsLetters(none, 500), false);
	assert.equal(readsLetters(none, 501), true);
	assert.equal(readsLetters({ ...none, skipped: true }, 1), true);
	assert.equal(readsLetters({ ...none, known: 33 }, 1), true);
});

test('a card, a rule, a placement test or a day of reviews each end being a newcomer', () => {
	assert.equal(isNewcomer({ ...NOTHING, words: true }), false);
	assert.equal(isNewcomer({ ...NOTHING, rules: true }), false);
	assert.equal(isNewcomer({ ...NOTHING, placed: true }), false);
	assert.equal(isNewcomer({ ...NOTHING, reviewDays: { '2026-12-17': 0 } }), false);
});

test('the path is shown when asked for, hidden for good once hidden, and unasked at the first stages', () => {
	assert.equal(showsPath('on', false), true);
	assert.equal(showsPath('on', true), true);
	assert.equal(showsPath('off', true), false, 'hidden stays hidden, even at the letters');
	assert.equal(showsPath('off', false), false);
	assert.equal(showsPath(null, true), true);
	assert.equal(showsPath(null, false), false);
});

test('/practice says the letters come first, until they are read or something else is well begun', () => {
	const at = { reads: false, words: 0, rules: 0, choice: null } as const;
	assert.equal(lettersFirst(at), true);
	assert.equal(lettersFirst({ ...at, words: 5, choice: 'on' }), true, 'a few first words do not teach the letters');
	for (const change of [{ reads: true }, { words: 30 }, { rules: 1 }, { choice: 'off' as const }])
		assert.equal(lettersFirst({ ...at, ...change }), false, JSON.stringify(change));
});

test('only "on" and "off" are a choice; anything else stored is none', () => {
	assert.equal(parseChoice('on'), 'on');
	assert.equal(parseChoice('off'), 'off');
	assert.equal(parseChoice(null), null);
	assert.equal(parseChoice('yes'), null);
});

test('the first two stages are the letters and the first words', () => {
	const nobody: PathInput = { letters: { known: 0, total: 33, skipped: false }, decks: {}, start: 1, lessons: [] };
	assert.equal(atStart(pathOf(nobody)), true); // working towards the letters
	const reads: PathInput = { ...nobody, letters: { known: 0, total: 33, skipped: true } };
	assert.equal(atStart(pathOf(reads)), true); // towards the first words
	// Placed past the first thousand: the first words are had, and the path is past its start
	assert.equal(atStart(pathOf({ ...reads, start: 1001 })), false);
	assert.equal(atStart(pathOf(nobody, ['first-words'])), false);
});

test('today’s list stands while the letters are the step, until everything is asked for', () => {
	const at = { stage: 'letters', words: 5, rules: 0, placed: false, choice: null, everything: false } as const;
	assert.equal(showsToday(at), true);
	assert.equal(showsToday({ ...at, choice: 'on' }), true);
	assert.equal(showsToday({ ...at, rules: 2 }), true, 'a round of grammar tried early leaves the list');
	for (const change of [
		{ stage: 'first-words' }, { words: 30 }, { rules: 8 }, { placed: true }, { choice: 'off' as const }, { everything: true }
	]) assert.equal(showsToday({ ...at, ...change }), false, JSON.stringify(change));
});
