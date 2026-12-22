// Run with: npm test
//
// The sound of the flashcards: which cards are asked by ear, and what the
// player says of a recording that does not play.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GOOD, LEARNING, REVIEW, answer, newCard, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { typable } from '../src/lib/review/recall.ts';
import { HEAR_AFTER_DAYS, askedByEar, wordPlayer, type Sound } from '../src/lib/review/sound.ts';

const T0 = Date.UTC(2026, 11, 21, 12);
const card = (over: Partial<ReviewCard>): ReviewCard =>
	({ ...newCard('вода', T0), state: REVIEW, stability: HEAR_AFTER_DAYS, reps: 5, ...over });

test('only a word known well is asked by ear, and every other time', () => {
	assert.ok(askedByEar(card({})));
	assert.ok(!askedByEar(card({ reps: 6 })));
	assert.ok(askedByEar(card({ reps: 7 })));
	assert.ok(!askedByEar(card({ stability: HEAR_AFTER_DAYS - 0.1 })));
	assert.ok(!askedByEar(card({ state: LEARNING })));
	assert.ok(!askedByEar(newCard('вода', T0)));
	assert.ok(!askedByEar(null));
});

test('a word always remembered is typed before it is asked by ear', () => {
	let now = T0;
	let one = newCard('вода', now);
	const ways: string[] = [];
	for (let i = 0; i < 8; i += 1) {
		ways.push(askedByEar(one) ? 'ear' : typable(one) ? 'type' : 'see');
		one = answer(one, GOOD, now);
		now = one.due;
	}
	assert.ok(ways.indexOf('type') > 0 && ways.indexOf('type') < ways.indexOf('ear'), ways.join(' '));
	assert.ok(ways.lastIndexOf('type') > ways.indexOf('ear'), ways.join(' '));
});

/** An audio element whose play() ends as told, and which can be told an event. */
function fake(outcome: () => Promise<void>) {
	const heard = new Map<string, () => void>();
	const calls: string[] = [];
	const sound = {
		src: '',
		play: () => (calls.push('play'), outcome()),
		pause: () => void calls.push('pause'),
		load: () => void calls.push('load'),
		addEventListener: (type: string, run: () => void) => void heard.set(type, run)
	} as unknown as Sound;
	return { sound, calls, tell: (type: string) => heard.get(type)?.() };
}
const named = (name: string) => Object.assign(new Error(name), { name });

test('the radio is turned down for as long as the word sounds', async () => {
	let ducks = 0;
	const duck = () => {
		let down = true;
		ducks += 1;
		return () => {
			if (down) ducks -= 1;
			down = false;
		};
	};
	const { sound, tell, calls } = fake(() => Promise.resolve());
	const player = wordPlayer(duck, () => sound);
	player.ready();
	player.ready();
	assert.deepEqual(calls, ['load']); // a second Start does not cut off a word
	assert.equal(await player.play('a.mp3'), 'playing');
	assert.equal(ducks, 1);
	assert.equal(await player.play('b.mp3'), 'playing');
	assert.equal(ducks, 1);
	tell('ended');
	assert.equal(ducks, 0);
	await player.play('a.mp3');
	player.stop();
	assert.equal(ducks, 0);
});

test('a recording that is not heard says why, and gives the radio back', async () => {
	for (const [name, played] of [['NotAllowedError', 'blocked'], ['AbortError', 'stopped'], ['NotSupportedError', 'failed']]) {
		let ducks = 0;
		const player = wordPlayer(() => ((ducks += 1), () => void (ducks -= 1)), () => fake(() => Promise.reject(named(name))).sound);
		assert.equal(await player.play('a.mp3'), played);
		assert.equal(ducks, 0);
	}
});

test('what comes after a word waits for its end, and not for a word cut short', async () => {
	const { sound, tell } = fake(() => Promise.resolve());
	const player = wordPlayer(() => () => {}, () => sound);
	const heard: string[] = [];
	await player.play('a.mp3', () => void heard.push('a'));
	await player.play('b.mp3', () => void heard.push('b'));
	tell('ended');
	assert.deepEqual(heard, ['b']);
	await player.play('c.mp3', () => void heard.push('c'));
	player.stop();
	tell('ended');
	assert.deepEqual(heard, ['b']);
});
