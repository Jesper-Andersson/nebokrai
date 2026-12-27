// What the saved words keep to be read without a connection (src/lib/saved-kept.ts).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { catchUpMeanings, keepMeanings, keptMeanings } from '../src/lib/saved-kept.ts';
import type { WordSummary } from '../src/lib/search/word.ts';

// A stand-in for the browser's caches; `page` is the kept page
const store = new Map<string, Response>();
let page: Response | undefined;
Object.assign(globalThis, {
	caches: {
		open: async () => ({
			match: async (address: string) => store.get(address)?.clone(),
			put: async (address: string, answer: Response) => void store.set(address, answer)
		}),
		match: async () => page
	}
});
beforeEach(() => {
	store.clear();
	page = new Response('');
});

const summary = (word: string, gloss = word): WordSummary => ({ word, headword: word, pos: 'noun', glosses: [gloss] });
const noMeaning = () => undefined;
/** One answered request about these words, which are all that is saved. */
const keep = (words: string[], meaningOf: (word: string) => string | undefined = noMeaning) =>
	keepMeanings(new Map(words.map((word) => [word, meaningOf(word)])), words.map((word) => summary(word)), () => words);

test('a word shows the meaning it was asked with, and none once another was chosen', async () => {
	await keep(['ніж', 'кіт'], (word) => (word === 'ніж' ? 'noun|ніж|knife' : undefined));
	assert.deepEqual([...(await keptMeanings(['ніж', 'кіт'], (word) => (word === 'ніж' ? 'noun|ніж|knife' : undefined))).keys()], ['ніж', 'кіт']);
	assert.deepEqual([...(await keptMeanings(['ніж', 'кіт'], (word) => (word === 'ніж' ? 'conj|ніж|than' : undefined))).keys()], ['кіт']);
	assert.equal((await keptMeanings(['пес'], noMeaning)).size, 0);
});

test('a newly saved word is asked for alone, one without an entry once, and a removed one goes', async () => {
	await keep(['кіт', 'пес']);
	const asked: string[][] = [];
	const ask = async (words: string[]) => {
		asked.push(words);
		return words.filter((word) => word !== 'ъъ').map((word) => summary(word));
	};
	await catchUpMeanings(() => ['ъъ', 'сіль', 'кіт'], noMeaning, ask);
	assert.deepEqual(asked, [['ъъ', 'сіль']]);
	assert.deepEqual([...(await keptMeanings(['ъъ', 'сіль', 'кіт', 'пес'], noMeaning)).keys()], ['сіль', 'кіт']);
	await catchUpMeanings(() => ['ъъ', 'сіль', 'кіт'], noMeaning, ask);
	assert.equal(asked.length, 1);
	// Logged out: nothing of theirs stays
	await catchUpMeanings(() => [], noMeaning, ask);
	assert.equal((await keptMeanings(['кіт'], noMeaning)).size, 0);
});

test('nothing is asked for until the Saved page is kept, and a failed request leaves what was there', async () => {
	page = undefined;
	await catchUpMeanings(() => ['кіт'], noMeaning, () => assert.fail('asked'));
	page = new Response('');
	await keep(['кіт']);
	await assert.rejects(catchUpMeanings(() => ['кіт', 'пес'], noMeaning, async () => {
		throw new TypeError('Failed to fetch');
	}));
	assert.deepEqual([...(await keptMeanings(['кіт', 'пес'], noMeaning)).keys()], ['кіт']);
});

test('an answer about one word leaves the others as they are, whichever comes first', async () => {
	await keep(['кава', 'вода']);
	// The request for вода is still on its way, or has failed
	await keepMeanings(new Map([['хліб', undefined]]), [summary('хліб')], () => ['хліб', 'кава', 'вода']);
	assert.equal((await keptMeanings(['хліб', 'кава', 'вода'], noMeaning)).size, 3);
	let answer = (_: WordSummary[]) => {};
	let saved = ['а'];
	const slow = catchUpMeanings(() => saved, noMeaning, () => new Promise((resolve) => (answer = resolve)));
	await new Promise((done) => setTimeout(done));
	saved = ['б', 'а'];
	await catchUpMeanings(() => saved, noMeaning, async (words) => words.map((word) => summary(word)));
	answer([summary('а')]);
	await slow;
	assert.equal((await keptMeanings(['б', 'а'], noMeaning)).size, 2);
});

test('a page left open writes nothing once another tab has logged out, and a new app asks before its page is here', async () => {
	await keep(['кіт']);
	let mine = true;
	await catchUpMeanings(() => (mine ? ['кіт', 'пес'] : null), noMeaning, async (words) => {
		mine = false;
		store.clear();
		return words.map((word) => summary(word));
	});
	assert.equal(store.size, 0);
	page = undefined;
	await catchUpMeanings(() => ['кіт'], noMeaning, async () => [summary('кіт')], true);
	assert.equal((await keptMeanings(['кіт'], noMeaning)).size, 1);
});
