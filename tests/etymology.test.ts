// The flattened "etymology tree" Wiktionary's text may open with is left out (src/lib/etymology.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withoutTree } from '../src/lib/etymology.ts';

test('the tree goes and the sentence after it stays', () => {
	assert.equal(
		withoutTree('Etymology tree\nProto-Indo-European *h₃erbʰ-\nProto-Slavic *orbiti\nOld East Slavic робити (robiti)\nUkrainian робити\nInherited from Old East Slavic робити (robiti), from Proto-Slavic *orbiti.'),
		'Inherited from Old East Slavic робити (robiti), from Proto-Slavic *orbiti.'
	);
});

test('an etymology without a tree is left as it is', () => {
	const plain = 'From Proto-Slavic *voda.\nCognate with Polish woda.';
	assert.equal(withoutTree(plain), plain);
});

test('a tree with nothing after it is shown rather than an empty row', () => {
	assert.equal(withoutTree('Etymology tree\nProto-Slavic *voda\nUkrainian вода'), 'Proto-Slavic *voda\nUkrainian вода');
	// No line for the word itself: only the heading goes
	assert.equal(withoutTree('Etymology tree\nProto-Slavic *voda\nFrom Proto-Slavic.'), 'Proto-Slavic *voda\nFrom Proto-Slavic.');
});
