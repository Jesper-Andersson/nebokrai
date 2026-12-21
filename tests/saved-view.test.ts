// The Saved page's search and progress (src/lib/saved-view.ts). Needs no database.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DAY, LEARNING, RELEARNING, REVIEW, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { finds, progressOf } from '../src/lib/saved-view.ts';

const T0 = 1_800_000_000_000;
const card = (over: Partial<ReviewCard>): ReviewCard => ({
	word: 'вода', stability: 40, difficulty: 5, state: REVIEW, step: 0, reps: 4, lapses: 0,
	due: T0 + 30 * DAY, added_at: T0 - 60 * DAY, last_review: T0 - DAY, ...over
});

test('a saved word is new, learning or known', () => {
	assert.equal(progressOf(undefined, T0), 'new');
	assert.equal(progressOf(card({}), T0), 'known');
	assert.equal(progressOf(card({ stability: 5 }), T0), 'learning');
	assert.equal(progressOf(card({ state: LEARNING }), T0), 'learning');
	// Forgotten just now, or left so long that it may well be: no longer known
	assert.equal(progressOf(card({ state: RELEARNING }), T0), 'learning');
	assert.equal(progressOf(card({ last_review: T0 - 900 * DAY }), T0), 'learning');
});

test('a search finds a word by its letters, stress and capitals aside', () => {
	assert.ok(finds('', 'вода'));
	assert.ok(finds('  ', 'вода'));
	assert.ok(finds('Вода́', 'вода'));
	assert.ok(finds('пис', 'підписати'));
	assert.ok(finds('пʼять', "п'ять"));
	assert.ok(!finds('воді', 'вода'));
});

test('a search in Latin letters finds a meaning or the word itself', () => {
	assert.ok(finds('law', 'адвокат', ['lawyer']));
	assert.ok(finds('Pay', 'платити', ['to pay (give money)']));
	assert.ok(finds('give money', 'платити', ['to pay (give money)']));
	// The start of a word, not its middle: "ate" is not in "water"
	assert.ok(!finds('ate', 'вода', ['water']));
	for (const typed of ['kalyna', 'kalina', 'kal']) assert.ok(finds(typed, 'калина'), typed);
	// Before the meanings have come
	assert.ok(!finds('water', 'вода'));
});

test('a search of signs alone finds nothing', () => {
	assert.ok(!finds('?', 'вода', ['water']));
});
