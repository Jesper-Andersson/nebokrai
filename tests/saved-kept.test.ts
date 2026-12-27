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
const found = (...words: string[]) => new Map(words.map((word) => [word, summary(word)]));
const noMeaning = () => undefined;

test('a word shows the meaning it was asked with, and none once another was chosen', async () => {
	await keepMeanings(['ніж', 'кіт'], found('ніж', 'кіт'), (word) => (word === 'ніж' ? 'noun|ніж|knife' : undefined));
	assert.deepEqual([...(await keptMeanings(['ніж', 'кіт'], (word) => (word === 'ніж' ? 'noun|ніж|knife' : undefined))).keys()], ['ніж', 'кіт']);
	assert.deepEqual([...(await keptMeanings(['ніж', 'кіт'], (word) => (word === 'ніж' ? 'conj|ніж|than' : undefined))).keys()], ['кіт']);
	assert.equal((await keptMeanings(['пес'], noMeaning)).size, 0);
});

test('a newly saved word is asked for alone, one without an entry once, and a removed one goes', async () => {
	await keepMeanings(['кіт', 'пес'], found('кіт', 'пес'), noMeaning);
	const asked: string[][] = [];
	const ask = async (words: string[]) => {
		asked.push(words);
		return words.filter((word) => word !== 'ъъ').map((word) => summary(word));
	};
	await catchUpMeanings(['ъъ', 'сіль', 'кіт'], noMeaning, ask);
	assert.deepEqual(asked, [['ъъ', 'сіль']]);
	assert.deepEqual([...(await keptMeanings(['ъъ', 'сіль', 'кіт', 'пес'], noMeaning)).keys()], ['сіль', 'кіт']);
	await catchUpMeanings(['ъъ', 'сіль', 'кіт'], noMeaning, ask);
	assert.equal(asked.length, 1);
	// Logged out: nothing of theirs stays
	await catchUpMeanings([], noMeaning, ask);
	assert.equal((await keptMeanings(['кіт'], noMeaning)).size, 0);
});

test('nothing is asked for until the Saved page is kept, and a failed request leaves what was there', async () => {
	page = undefined;
	await catchUpMeanings(['кіт'], noMeaning, () => assert.fail('asked'));
	page = new Response('');
	await keepMeanings(['кіт'], found('кіт'), noMeaning);
	await catchUpMeanings(['кіт', 'пес'], noMeaning, async () => {
		throw new TypeError('Failed to fetch');
	});
	assert.deepEqual([...(await keptMeanings(['кіт', 'пес'], noMeaning)).keys()], ['кіт']);
});
