// How much room a headword asks for (src/lib/headword.ts)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { LENGTHS, lengthStep, longestPart } from '../src/lib/headword.ts';

test('the stress mark takes no room', () => {
	assert.equal(longestPart('фотогра́фія'), 10);
});

test('a phrase and a compound are as long as their longest part', () => {
	assert.equal(longestPart('будь ла́ска'), 5);
	assert.equal(longestPart('украї́нсько-англі́йський'), 11);
});

test('a word goes to the first step it fits', () => {
	assert.equal(lengthStep(4), 8);
	assert.equal(lengthStep(9), 11);
	assert.equal(lengthStep(13), 14);
	assert.equal(lengthStep(22), 'more');
});

test('the search card has a width for every step, wide enough for its longest word', () => {
	const styles = readFileSync(new URL('../src/lib/WordCard.svelte', import.meta.url), 'utf8');
	for (const most of LENGTHS) {
		const width = styles.match(new RegExp(`@container card \\(max-width: ([\\d.]+)rem\\) \\{\\s*\\.up-to-${most}\\b`))?.[1];
		assert.ok(width, `no width for words of up to ${most} letters`);
		// The smallest a headword is set (1.2rem, 0.68 of it a letter), its play button and the card's buttons
		assert.ok(Number(width) >= most * 0.68 * 1.2 + 2.9 + 7.25, `${width}rem is too narrow for ${most} letters`);
	}
});
