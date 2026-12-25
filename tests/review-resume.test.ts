import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROUND } from '../src/lib/review/cards.ts';
import { ROUND_WAITS, roundPlace, type RoundPlace } from '../src/lib/review/resume.ts';

const T0 = Date.UTC(2026, 11, 20, 12);
const place: RoundPlace = {
	at: T0, who: null, search: '', given: [{ word: 'вода', good: true }, { word: 'хліб', good: false }], capped: true, newAnyway: false,
	shown: 5, met: [['кіт', 7]], recent: ['вода', 'хліб'], word: 'вечірка', flipped: true, hushed: true
};
const raw = (over: object = {}) => JSON.stringify({ ...place, ...over });

test('a round left for a word’s page is taken up where it stood', () => {
	assert.deepEqual(roundPlace(raw(), T0 + 2 * 60_000, '', null), place);
	// With no card on show, as between two cards
	assert.equal(roundPlace(raw({ word: null }), T0 + 1, '', null)?.word, null);
});

test('a round is not taken up after an hour, for another address, or once it is over', () => {
	assert.ok(roundPlace(raw(), T0 + ROUND_WAITS - 1, '', null));
	assert.equal(roundPlace(raw(), T0 + ROUND_WAITS, '', null), null);
	assert.equal(roundPlace(raw(), T0 - 1, '', null), null); // written in the future: a clock put back
	// One deck practised alone is another round than the day's cards
	assert.equal(roundPlace(raw(), T0 + 1, '?deck=common-500', null), null);
	assert.ok(roundPlace(raw({ search: '?deck=common-500' }), T0 + 1, '?deck=common-500', null));
	const full = Array.from({ length: ROUND }, () => ({ word: 'вода', good: true }));
	assert.equal(roundPlace(raw({ given: full }), T0 + 1, '', null), null);
	// Uncapped, as many answers as there were cards
	assert.ok(roundPlace(raw({ given: full, capped: false }), T0 + 1, '', null));
});

test('a round is not taken up in another account, or once logged out', () => {
	const hers = raw({ who: 'olena' });
	assert.ok(roundPlace(hers, T0 + 1, '', 'olena'));
	assert.equal(roundPlace(hers, T0 + 1, '', 'taras'), null);
	assert.equal(roundPlace(hers, T0 + 1, '', null), null);
	assert.equal(roundPlace(raw(), T0 + 1, '', 'olena'), null);
});

test('what is no round is left alone', () => {
	for (const bad of [null, '', 'no', '[]', '{}', raw({ given: 'all' }), raw({ given: [{ word: '', good: true }] }),
		raw({ given: [{ word: 'вода' }] }), raw({ shown: -1 }), raw({ shown: 1.5 }), raw({ met: [['кіт']] }),
		raw({ met: [[7, 'кіт']] }), raw({ recent: [1] }), raw({ word: 5 }), raw({ at: 'now' })]) {
		assert.equal(roundPlace(bad, T0 + 1, '', null), null, String(bad));
	}
});
