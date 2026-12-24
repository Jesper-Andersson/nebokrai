// What the flashcards keep to work without a connection (review/kept.ts), and
// that an offline page is not taken for someone having signed out
// (review.svelte.ts is Svelte, so that part is tried in a browser).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { DAY, GOOD, answer, newCard, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { KEEP_MAX, KEEP_NEW_DAYS, dropKept, keepCards, keptCards, wordsAhead } from '../src/lib/review/kept.ts';
import type { WordCard } from '../src/lib/search/word.ts';

const T0 = new Date(2026, 11, 22, 12, 0).getTime();

function known(word: string, due: number): ReviewCard {
	let card = newCard(word, T0 - 30 * DAY);
	for (let i = 0; i < 3; i += 1) card = answer(card, GOOD, card.due);
	return { ...card, due };
}
const byWord = (cards: ReviewCard[]) => new Map(cards.map((card) => [card.word, card]));

test('the coming week is kept, soonest first, and then the next new words', () => {
	const learning = answer(newCard('кіт', T0), GOOD, T0);
	const cards = byWord([known('пес', T0 + 6 * DAY), known('хліб', T0 - DAY), known('небо', T0 + 9 * DAY), learning]);
	const words = [...cards.keys()];
	assert.deepEqual(wordsAhead(cards, words, ['пес', 'сіль', 'уже', 'вода'], 1, T0, { kin: new Map(), minor: new Set(['уже']) }),
		['хліб', 'кіт', 'пес', 'сіль', 'вода']);
	// A word in no deck is left out, as it is from the day's reviews
	assert.deepEqual(wordsAhead(cards, ['пес'], [], 10, T0), ['пес']);
	assert.deepEqual(wordsAhead(new Map(), [], [], 10, T0), []);
});

test('a long pile leaves room for the new words', () => {
	const pile = Array.from({ length: KEEP_MAX * 2 }, (_, i) => known(`w${i}`, T0 - DAY + i));
	const fresh = Array.from({ length: 100 }, (_, i) => `n${i}`);
	const ahead = wordsAhead(byWord(pile), pile.map((card) => card.word), fresh, 5, T0);
	assert.equal(ahead.length, KEEP_MAX);
	assert.equal(ahead.filter((word) => word.startsWith('n')).length, 5 * KEEP_NEW_DAYS);
	assert.equal(ahead[0], 'w0');
});

// A stand-in for the browser's caches: names to maps of address to answer
const stores = new Map<string, Map<string, Response>>();
beforeEach(() => stores.clear());
Object.assign(globalThis, {
	caches: {
		async open(name: string) {
			const store = stores.get(name) ?? new Map<string, Response>();
			stores.set(name, store);
			return {
				match: async (address: string) => store.get(address)?.clone(),
				put: async (address: string, response: Response) => void store.set(address, response)
			};
		},
		delete: async (name: string) => stores.delete(name)
	}
});

const card = (word: string) => ({ word }) as WordCard;

test('only what is missing is asked for, and what is no longer coming is let go', async () => {
	const asked: string[][] = [];
	const ask = async (words: string[]) => {
		asked.push(words);
		return words.filter((word) => word !== 'зникло').map(card);
	};
	await keepCards(['кіт', 'пес', 'зникло'], ask, T0);
	assert.deepEqual([...(await keptCards()).keys()], ['кіт', 'пес']);
	await keepCards(['пес', 'хліб'], ask, T0 + DAY);
	assert.deepEqual([...(await keptCards()).keys()], ['пес', 'хліб']);
	// After a week all of them anew: a meaning may have been corrected
	await keepCards(['пес', 'хліб'], ask, T0 + 8 * DAY);
	assert.deepEqual(asked, [['кіт', 'пес', 'зникло'], ['хліб'], ['пес', 'хліб']]);

	// A request that fails leaves what was kept
	await assert.rejects(keepCards(['сіль'], () => Promise.reject(new Error('offline')), T0 + 9 * DAY));
	assert.deepEqual([...(await keptCards()).keys()], ['пес', 'хліб']);
	await dropKept();
	assert.equal((await keptCards()).size, 0);
});

test('a card kept with another meaning is asked for again', async () => {
	const than = { word: 'ніж', headword: 'ніж', pos: 'conj', glosses: ['than'] } as WordCard;
	const knife = { ...than, pos: 'noun', glosses: ['knife'] };
	await keepCards(['ніж'], async () => [than], T0);
	const meaningOf = () => 'noun|ніж|knife';
	await keepCards(['ніж'], async () => [knife], T0 + 1, meaningOf);
	assert.deepEqual((await keptCards()).get('ніж')?.glosses, ['knife']);
	await keepCards(['ніж'], async () => assert.fail('kept already'), T0 + 2, meaningOf);
});

test('a card kept without the line its word was met in is asked for again, once', async () => {
	const card = { word: 'мрія', headword: 'мрі́я', pos: 'noun', glosses: ['dream'] } as WordCard;
	const place = 'poem/hope/4/мрії';
	await keepCards(['мрія'], async () => [card], T0);
	await keepCards(['мрія'], async () => [{ ...card, met: null }], T0 + 1, undefined, () => place);
	assert.equal((await keptCards()).get('мрія')?.met, null);
	// The text has it no longer: null says so, and it is not asked for at every visit
	await keepCards(['мрія'], async () => assert.fail('kept already'), T0 + 2, undefined, () => place);
});
