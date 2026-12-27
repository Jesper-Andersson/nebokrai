// What a search says of a first name (src/lib/name/note.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nameFollows } from '../src/lib/name/follows.ts';
import { withName } from '../src/lib/name/note.ts';
import type { LookupResult } from '../src/lib/search/suggest.ts';

const answer = (query: string, ...results: [word: string, match: string, pos: string, gloss?: string][]) => withName({
	query, results: results.map(([word, match, pos, gloss = '']) => ({ word, match, pos, glosses: [gloss] })),
	suggestions: [{ word: 'іспит', pos: 'noun' }, { word: 'Сергій', pos: 'name' }]
} as unknown as LookupResult);

test('a first name says how it is written in Ukrainian, and nothing is guessed', () => {
	const jesper = answer('jesper');
	assert.deepEqual(jesper.named, { name: 'Jesper', uk: ['Є́спер'] });
	// Сергі́й is what Sergey meant; an exam is not
	assert.deepEqual(jesper.suggestions.map((each) => each.word), ['Сергій']);
	assert.ok(!nameFollows(jesper));
	assert.ok(!nameFollows(answer('emma', ['емаль', 'prefix', 'noun'])));
});

test('it stands under the Ukrainian name of the same origin', () => {
	const john = answer('john', ['Іван', 'english', 'name']);
	assert.equal(john.named?.uk[0], 'Джон');
	assert.ok(nameFollows(john));
	assert.ok(nameFollows(answer('daniel', ['Данило', 'english_mention', 'name', 'a male given name, equivalent to English Daniel'])));
	// Not under a name that only mentions it, or begins alike
	assert.ok(!nameFollows(answer('joe', ['Бідон', 'english_mention', 'name', 'a surname: Joe Biden'])));
	assert.ok(!nameFollows(answer('Lisa', ['лисий', 'latin_form', 'adj', 'bald'])));
	assert.ok(answer('Sonia', ['соня', 'latin', 'noun', 'sleepyhead']).named);
	assert.ok(!nameFollows(answer('andy', ['Андижан', 'prefix', 'name'])));
});

test('a word that is also a name is a name only with its capital', () => {
	assert.equal(answer('rose', ['троянда', 'english', 'noun', 'rose (flower)']).named, undefined);
	assert.ok(answer('Rose', ['троянда', 'english', 'noun']).named);
	// Found jam by its plural, whose meaning says nothing of James
	assert.ok(answer('james', ['джем', 'english', 'noun', 'jam (food)']).named);
	assert.ok(answer('kate', ['кат', 'latin_form', 'noun']).named);
});

test('nothing is said where the card is the name itself, or the word is none', () => {
	assert.equal(answer('oksana', ['Оксана', 'latin', 'name']).named, undefined);
	for (const query of ['Емма', 'Давид', 'рой']) assert.equal(answer(query).named, undefined, query);
	assert.equal(answer('Emma?').named?.name, 'Emma');
	assert.equal(answer('kava', ['кава', 'latin', 'noun']).named, undefined);
	assert.equal(answer('jesper andersson').named, undefined);
});
