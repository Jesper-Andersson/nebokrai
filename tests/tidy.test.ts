// A query as it is meant (tidy in src/lib/search/normalize.ts), and cut to
// what an address takes (src/lib/limits.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_QUERY_LENGTH, cutQuery } from '../src/lib/limits.ts';
import { tidy } from '../src/lib/search/normalize.ts';

test('what a word was copied with does not hide it', () => {
	for (const [typed, meant] of [
		['«кава»', 'кава'], ['„кава“', 'кава'], ['(кава)', 'кава'], ['кава:', 'кава'], ['  будь \n ласка ', 'будь ласка'],
		['cік', 'сік'], ['cат', 'сат']
	]) assert.equal(tidy(typed), meant, typed);
});

test('a query that needs nothing is left as it is', () => {
	for (const query of ['кава', 'cat', 'ice cream', 'п’ять', "п'ять", 'що?', '«', '', 'Wi-Fi', 'кава cat']) assert.equal(tidy(query), query);
	assert.equal(tidy('над «і»'), 'над «і»', 'a mark that belongs to the phrase');
	assert.equal(tidy('to go (by foot)'), 'to go (by foot)');
});

test('a long query is cut, never through an emoji', () => {
	assert.equal(cutQuery('я'.repeat(MAX_QUERY_LENGTH + 5)).length, MAX_QUERY_LENGTH);
	const cut = cutQuery('я'.repeat(MAX_QUERY_LENGTH - 1) + '😀');
	assert.equal(cut, 'я'.repeat(MAX_QUERY_LENGTH - 1));
	assert.doesNotThrow(() => encodeURIComponent(cut));
});
