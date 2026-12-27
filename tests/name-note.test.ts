// What a search says of a first name (src/lib/name/note.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nameFollows } from '../src/lib/name/follows.ts';
import { withName } from '../src/lib/name/note.ts';
import type { LookupResult } from '../src/lib/search/suggest.ts';

const answer = (query: string, ...results: [word: string, match: string, pos: string][]) => withName({
	query, results: results.map(([word, match, pos]) => ({ word, match, pos })), suggestions: [{ word: 'іспит' }]
} as unknown as LookupResult);

test('a first name says how it is written in Ukrainian, and nothing is guessed', () => {
	const jesper = answer('jesper');
	assert.deepEqual(jesper.named, { name: 'Jesper', uk: ['Є́спер'] });
	assert.deepEqual(jesper.suggestions, []);
	assert.ok(!nameFollows(jesper));
	assert.ok(!nameFollows(answer('emma', ['емаль', 'prefix', 'noun'])));
});

test('it stands under the Ukrainian name of the same origin', () => {
	const john = answer('john', ['Іван', 'english', 'name']);
	assert.equal(john.named?.uk[0], 'Джон');
	assert.ok(nameFollows(john));
});

test('a word that is also a name is a name only with its capital', () => {
	assert.equal(answer('rose', ['троянда', 'english', 'noun']).named, undefined);
	assert.ok(answer('Rose', ['троянда', 'english', 'noun']).named);
	assert.ok(answer('kate', ['кат', 'latin_form', 'noun']).named);
});

test('nothing is said where the card is the name itself, or the word is none', () => {
	assert.equal(answer('oksana', ['Оксана', 'latin', 'name']).named, undefined);
	assert.equal(answer('kava', ['кава', 'latin', 'noun']).named, undefined);
	assert.equal(answer('jesper andersson').named, undefined);
});
