// The extra round of the words a learner keeps forgetting (src/lib/review/hard.ts).
// Needs no data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { DEFAULT_SETTINGS, reviewWords } from '../src/lib/review/decks.ts';
import { REVIEW, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { HARD_LAPSES, HARD_ROUND, HARD_UNTIL_DAYS, answered, hardRound, hardWords } from '../src/lib/review/hard.ts';

const T0 = new Date(2026, 10, 12, 12, 0).getTime();
const card = (word: string, lapses: number, stability = 2): ReviewCard => ({
	word, lapses, stability, difficulty: 7, state: REVIEW, step: 0, reps: lapses + 5, due: T0, added_at: T0, last_review: T0
});
const byWord = (...cards: ReviewCard[]) => new Map(cards.map((each) => [each.word, each]));

test('a word forgotten three times and not known since is hard, the worst first', () => {
	const cards = byWord(
		card('вода', HARD_LAPSES), card('рука', HARD_LAPSES - 1), card('ніч', 8, HARD_UNTIL_DAYS), card('друг', 5, 4),
		card('день', 5, 1), card('хата', 3, HARD_UNTIL_DAYS - 0.1)
	);
	assert.deepEqual(hardWords(cards, cards.keys(), T0 - 1), ['день', 'друг', 'вода', 'хата']);
	assert.deepEqual(hardWords(cards, [], T0 - 1), []);
	assert.deepEqual(hardWords(new Map(), ['вода'], T0 - 1), []);
	assert.deepEqual(hardWords(cards, cards.keys(), T0), [], 'words due are for the flashcards');
});

test('only words of the decks that are not paused, each once', () => {
	const cards = byWord(card('вода', 3), card('рука', 4), card('practice:bez-gen', 9), card('ніч', 6));
	const common = new Map([['common-500', ['рука', 'вода']]]);
	const from = (paused: string[]) => hardWords(cards, reviewWords({ ...DEFAULT_SETTINGS, paused }, ['вода'], [], common), T0 - 1);
	assert.deepEqual(from([]), ['рука', 'вода'], 'a word in two decks once, a word in none and a rule of grammar never');
	assert.deepEqual(from(['common-500']), ['вода']);
	assert.deepEqual(from(['common-500', 'saved']), []);
});

test('a round has ten words at most, and the next one the words after them', () => {
	const words = Array.from({ length: HARD_ROUND + 3 }, (_, i) => `слово${i}`);
	const first = hardRound(words);
	assert.deepEqual(first, { queue: words.slice(0, HARD_ROUND), total: HARD_ROUND, missed: [] });
	assert.deepEqual(hardRound(words, new Set(first.queue)).queue, words.slice(HARD_ROUND));
	assert.equal(hardRound(words, new Set(words)).total, 0);
});

test('a missed word comes back after the others, until it is got once', () => {
	let round = hardRound(['а', 'б', 'в']);
	round = answered(round, false);
	assert.deepEqual(round, { queue: ['б', 'в', 'а'], total: 3, missed: ['а'] });
	round = answered(answered(round, true), true);
	assert.deepEqual(round.queue, ['а']);
	round = answered(round, false);
	assert.deepEqual(round, { queue: ['а'], total: 3, missed: ['а'] }, 'missed twice is one word missed');
	round = answered(round, true);
	assert.deepEqual(round, { queue: [], total: 3, missed: ['а'] });
	assert.equal(answered(round, true), round, 'an ended round stays as it is');
});

test('the round never writes to a card', () => {
	// The page says that it does not change when the cards come back
	for (const file of ['src/routes/review/hard/+page.svelte', 'src/lib/HardRound.svelte']) {
		assert.doesNotMatch(readFileSync(file, 'utf8'), /\.(record|undo|importCards)\(/, file);
	}
});
