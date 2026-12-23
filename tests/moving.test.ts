// Moving to Ukraine (src/lib/moving.ts): how the replies are written, a round,
// the way through, and their stresses, held to the dictionary (needs nebokrai.db).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { DIALOGUES, DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import {
	MOVING_IDS, REPLIES, STEP_COUNT, doneCount, exchangeOf, isDue, isMoving, newReplies, nextStep, repliesReturns, stepsOf
} from '../src/lib/moving.ts';
import { answered } from '../src/lib/phrases.ts';
import { parseSets } from '../src/lib/review/progress.ts';
import { openLocal } from './local-db.ts';

const STRESS = '\u0301';
const LINES = MOVING_IDS.flatMap((id) => REPLIES[id].flatMap(({ question, replies }) => [question, ...replies]));
const WORDS = [...new Set(LINES.flatMap(({ text }) => text.match(/[а-яіїєґ\u0301’-]+/gi) ?? []))];

test('three questions to a situation, three replies to each, no two alike', () => {
	for (const id of MOVING_IDS) {
		assert.equal(REPLIES[id].length, 3, id);
		for (const { question, replies } of REPLIES[id]) {
			assert.match(question.text, /\?$/);
			assert.equal(replies.length, 3, question.text);
			assert.equal(new Set(replies.map(({ meaning }) => meaning)).size, 3, question.text);
		}
	}
	for (const { text, meaning } of LINES) {
		assert.ok(text && meaning, text);
		assert.doesNotMatch(text, /[a-z>=\d]/i, text);
	}
	assert.equal(new Set(LINES.map(({ text }) => text)).size, LINES.length, 'the round knows a reply by its text');
});

test('a reply is not what the learner says, whose voice is another', () => {
	const mine = new Set(DIALOGUE_IDS.flatMap((id) => DIALOGUES[id].filter((line) => line.mine).map(({ text }) => text)));
	for (const { replies } of MOVING_IDS.flatMap((id) => REPLIES[id])) {
		for (const { text } of replies) assert.ok(!mine.has(text), text);
	}
});

test('a word has one stress where there is a choice, and none where there is not', () => {
	for (const word of WORDS) {
		const vowels = word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
		assert.equal(word.split(STRESS).length - 1, vowels > 1 ? 1 : 0, word);
	}
});

test('a round has every reply once, and no two to one question together', () => {
	for (const id of MOVING_IDS) {
		const { queue, total } = newReplies(id, Math.random);
		assert.deepEqual([total, new Set(queue).size], [9, 9]);
		for (let i = 1; i < queue.length; i++) assert.notEqual(exchangeOf(id, queue[i]), exchangeOf(id, queue[i - 1]));
	}
	const round = answered(newReplies('taxi', () => 0), false);
	assert.equal(round.queue.at(-1), round.missed[0], 'a missed one comes again at the end');
});

test('the way through: the first not done, and before it what has come back', () => {
	const DAY = 20_000;
	assert.deepEqual(nextStep({}, DAY), stepsOf('taxi')[0]);
	const one = { taxi: { times: 1, day: DAY } };
	assert.deepEqual(nextStep(one, DAY), stepsOf('taxi')[1]);
	const two = repliesReturns.practised({}, 'taxi-replies', DAY);
	assert.equal(nextStep({ ...one, ...two }, DAY)?.id, 'flat');
	assert.equal(nextStep({ ...one, ...two }, DAY + 1)?.href, '/dialogues/taxi');
	assert.ok(isDue({ ...one, ...two }, stepsOf('taxi')[1], DAY + 1));
	assert.deepEqual([doneCount({ ...one, ...two, cafe: one.taxi } as never), STEP_COUNT], [2, 10]);
	const all = Object.fromEntries(MOVING_IDS.flatMap((id) => [id, `${id}-replies`]).map((id) => [id, { times: 5, day: DAY }]));
	assert.equal(nextStep(all, DAY + 100), null);
	assert.deepEqual(Object.keys(parseSets({ sets: all, updated_at: 1 })?.sets ?? {}), Object.keys(all), 'the account keeps them');
	assert.ok(isMoving('flat') && !isMoving('cafe') && !isMoving('toString'));
});

test('the dictionary stresses each word as the replies do', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const plain = (word: string) => word.normalize('NFC').toLowerCase().replaceAll('’', "'");
	const rows = await db.all<{ text: string }>('SELECT form AS text FROM forms UNION SELECT headword FROM entries', []);
	const known = new Set(rows.map(({ text }) => plain(text)));
	// Forms of words whose table the dictionary lacks: злама́тися
	for (const form of ['злама́вся']) known.add(plain(form));
	assert.deepEqual(WORDS.filter((word) => word.includes(STRESS) && !known.has(plain(word))), []);
});
