// The flattened "etymology tree" Wiktionary's text may open with is left out (src/lib/etymology.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withoutTree } from '../src/lib/etymology.ts';

test('the tree goes and the sentence after it stays', () => {
	assert.equal(
		withoutTree('Etymology tree\nProto-Indo-European *h₃erbʰ-\nProto-Slavic *orbiti\nOld East Slavic робити (robiti)\nUkrainian робити\nInherited from Old East Slavic робити (robiti), from Proto-Slavic *orbiti.', 'робити'),
		'Inherited from Old East Slavic робити (robiti), from Proto-Slavic *orbiti.'
	);
});

test('an etymology without a tree is left as it is', () => {
	const plain = 'From Proto-Slavic *voda.\nCognate with Polish woda.';
	assert.equal(withoutTree(plain, 'вода'), plain);
});

test('a tree with nothing after it is shown rather than an empty row', () => {
	assert.equal(withoutTree('Etymology tree\nProto-Slavic *voda\nUkrainian вода', 'вода'), 'Proto-Slavic *voda\nUkrainian вода');
	// No line for the word itself: only the heading goes
	assert.equal(withoutTree('Etymology tree\nProto-Slavic *voda\nFrom Proto-Slavic.', 'вода'), 'Proto-Slavic *voda\nFrom Proto-Slavic.');
});

test('the ending a word is made with stands in its tree, and the tree still goes', () => {
	const tree = 'Etymology tree\nProto-Slavic *pytati\nUkrainian пита́ти (pytáty)\nProto-Indo-European *-h₂\nUkrainian -ння (-nnja)\nUkrainian пита́ння\nFrom пита́ти + -ння.';
	assert.equal(withoutTree(tree, 'питання'), 'From пита́ти + -ння.');
	// The word's name begins another line above its own
	assert.equal(withoutTree('Etymology tree\nUkrainian ліс (lis)\nUkrainian лісни́к\nFrom ліс.', 'лісник'), 'From ліс.');
});

test('an ending has its sentence on the line of the tree', () => {
	assert.equal(
		withoutTree('Etymology tree\nProto-Slavic *-a\nUkrainian -а Inherited from Old Ruthenian -а (-a).', '-а'),
		'Inherited from Old Ruthenian -а (-a).'
	);
});
