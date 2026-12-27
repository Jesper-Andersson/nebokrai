// "Listen and fill in" (src/lib/listen/): the sentences, their sound, and the round.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import {
	LEVELS, ROUND, answered, begin, choicesOf, gapOf, isAgain, planRound, readHeard, withHeard
} from '../src/lib/listen/round.ts';
import { LISTENING_SENTENCES } from '../src/lib/listen/sentences.ts';
import { cutShort, isStuck, putOff } from '../src/lib/put-off.ts';
import { tokens } from '../src/lib/sentence.ts';
import { syllables } from '../src/lib/stress.ts';

const ACUTE = '\u0301';
const wordsOf = (uk: string) => tokens(uk).filter(({ word }) => word).map(({ text }) => text);

test('each level has enough sentences for several rounds, and none is there twice', () => {
	for (const level of LEVELS) assert.ok(LISTENING_SENTENCES.filter((each) => each.level === level).length >= 5 * ROUND, `level ${level}`);
	assert.equal(new Set(LISTENING_SENTENCES.map(({ id }) => id)).size, LISTENING_SENTENCES.length);
	assert.equal(new Set(LISTENING_SENTENCES.map(({ uk }) => uk)).size, LISTENING_SENTENCES.length);
});

test('a sentence is 3 to 9 words, and each of two syllables or more has one stress mark', () => {
	for (const { uk, en } of LISTENING_SENTENCES) {
		const words = wordsOf(uk);
		assert.ok(words.length >= 3 && words.length <= 9, uk);
		assert.ok(en.trim(), uk);
		assert.doesNotMatch(uk, /\d/, uk);
		for (const word of words) assert.equal(word.split(ACUTE).length - 1, syllables(word) > 1 ? 1 : 0, `${word} in ${uk}`);
	}
});

test('four choices, all different, the answer among them and written small', () => {
	for (const sentence of LISTENING_SENTENCES) {
		const { answer, before, after } = gapOf(sentence);
		const choices = choicesOf(sentence, Math.random);
		assert.equal(choices.length, 4, sentence.uk);
		assert.equal(new Set(choices).size, 4, sentence.uk);
		assert.ok(choices.includes(answer), sentence.uk);
		for (const choice of choices) assert.equal(choice, choice.toLowerCase(), sentence.uk);
		assert.equal(before + answer + after, sentence.uk.replaceAll(ACUTE, ''));
		// Left out once and still there to be read elsewhere, it would give itself away
		assert.equal(wordsOf(before + after).filter((word) => word.toLowerCase() === answer).length, 0, sentence.uk);
	}
});

test('no two choices sound the same: е and и, у and в, -ся and -сь', () => {
	const heard = (word: string) => word.replace(/сь$/, 'ся').replace(/^у(?=[^аеєиіїоуюя])/, 'в').replace(/^і(?=[^аеєиіїоуюя])/, 'й').replaceAll('ь', '');
	for (const sentence of LISTENING_SENTENCES) {
		const choices = choicesOf(sentence, Math.random);
		assert.equal(new Set(choices.map(heard)).size, 4, choices.join(' '));
	}
});

test('each sentence has its sound file, and no file is left over', () => {
	const files = readdirSync(new URL('../static/audio/listening', import.meta.url)).filter((file) => file.endsWith('.mp3'));
	assert.deepEqual(files.toSorted(), LISTENING_SENTENCES.map(({ sound }) => sound).toSorted());
});

test('only sentences read and kept are shown', () => {
	const lines = readFileSync(new URL('../data/listening-sentences.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map((line) => line.split('\t'));
	const kept = new Map(lines.filter(([, , verdict]) => verdict === 'ok').map(([id, word]) => [Number(id), word]));
	assert.deepEqual([...kept.keys()].toSorted(), LISTENING_SENTENCES.map(({ id }) => id).toSorted());
	for (const sentence of LISTENING_SENTENCES) assert.equal(gapOf(sentence).answer, kept.get(sentence.id));
});

test('a round is ten of the level: first what was never heard, then what was heard longest ago', () => {
	const ids = LISTENING_SENTENCES.filter((each) => each.level === 2).map(({ id }) => id);
	const round = planRound(2, ids.slice(0, -4), Math.random);
	assert.equal(round.length, ROUND);
	assert.ok(round.every(({ level }) => level === 2));
	assert.deepEqual(round.map(({ id }) => id).toSorted(), [...ids.slice(-4), ...ids.slice(0, 6)].toSorted());
});

test('what was heard is remembered with the latest last, and what is not ours is left', () => {
	assert.deepEqual(withHeard([1, 2, 3], 2), [1, 3, 2]);
	assert.deepEqual(readHeard('[1,2]'), [1, 2]);
	for (const kept of [null, '', '{', '{"a":1}', '"x"']) assert.deepEqual(readHeard(kept), []);
});

test('a missed sentence comes once more at the end, and the first answer is the one that counts', () => {
	const [a, b] = LISTENING_SENTENCES;
	let round = answered(begin([a, b]), false);
	assert.deepEqual(round.queue, [b, a]);
	assert.equal(isAgain(round), false);
	round = answered(round, true);
	assert.equal(isAgain(round), true);
	// Missed again: told the answer twice, the learner is let go
	round = answered(round, false);
	assert.deepEqual([round.queue.length, round.total, round.missed], [0, 2, [a]]);
});

test('a sentence that cannot be played comes again after the others, and takes nothing from the round', () => {
	const [a, b, c] = LISTENING_SENTENCES;
	let round = begin([a, b, c]);
	assert.equal(isStuck(round), false);
	round = putOff(putOff(round));
	assert.deepEqual([round.queue, round.total, round.missed], [[c, a, b], 3, []]);
	// a and b could not be played: if c cannot either, there is no other to go to
	assert.equal(isStuck(round), true);
	// It could: the others are worth another try
	round = answered(round, true);
	assert.deepEqual([round.queue, isStuck(round)], [[a, b], false]);
	assert.equal(isStuck(begin([a])), true);
});

test('a round ended early counts what was answered, and not what was never heard', () => {
	const [a, b, c] = LISTENING_SENTENCES;
	const round = answered(answered(begin([a, b, c]), false), true);
	assert.deepEqual(round.queue, [c, a]);
	const end = cutShort(round);
	assert.deepEqual([end.queue, end.total, end.missed], [[], 2, [a]]);
	assert.equal(cutShort(begin([a, b])).total, 0);
});
