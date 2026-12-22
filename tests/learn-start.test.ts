// Who /learn greets as a newcomer, and when it leads with the path
// (src/lib/learn/start.ts, path.ts atStart). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isNewcomer, nextSteps, parseChoice, readsLetters, showsPath, showsToday, type Begun } from '../src/lib/learn/start.ts';
import { atStart, pathOf, type PathInput } from '../src/lib/path.ts';

const NOTHING: Begun = { words: false, rules: false, placed: false, phrases: false, reviewDays: {}, practisedDays: [] };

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

test('one who has begun without a card is offered a next step, never nothing', () => {
	const at = { started: true, cards: false, phrases: false, reads: false, words: true };
	assert.deepEqual(nextSteps(at), ['letters'], 'a round of the letters, or a test that placed at the start');
	assert.deepEqual(nextSteps({ ...at, phrases: true }), ['phrases', 'letters']);
	assert.deepEqual(nextSteps({ ...at, reads: true }), ['words'], 'the test placed past the letters');
	assert.deepEqual(nextSteps({ ...at, reads: true, words: false }), ['grammar'], 'every common word known');
	assert.deepEqual(nextSteps({ ...at, cards: true }), [], 'the cards have lines of their own');
	assert.deepEqual(nextSteps({ ...at, started: false }), [], 'a newcomer gets the ways in');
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
	const at = { stage: 'letters', words: 5, rules: false, placed: false, choice: null, everything: false } as const;
	assert.equal(showsToday(at), true);
	assert.equal(showsToday({ ...at, choice: 'on' }), true);
	for (const change of [
		{ stage: 'first-words' }, { words: 30 }, { rules: true }, { placed: true }, { choice: 'off' as const }, { everything: true }
	]) assert.equal(showsToday({ ...at, ...change }), false, JSON.stringify(change));
});
