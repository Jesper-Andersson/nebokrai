// Saying a word aloud (src/lib/speak.ts): how a sound ends, and that one
// sounds at a time (src/lib/turn.ts), with a stand-in for the browser.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { wordPlayer, type Sound } from '../src/lib/review/sound.ts';
import { play, playWithin, speak, type Ended } from '../src/lib/speak.ts';
import { silence, takeTurn } from '../src/lib/turn.ts';

/** What sounds now, by its address or by the words read. */
let sounding: string[] = [];
/** Why a recording does not play, by the name of the error. */
let trouble: string | null = null;

class FakeAudio {
	src: string;
	playbackRate = 1;
	defaultPlaybackRate = 1;
	#told = new Map<string, () => void>();
	constructor(src = '') {
		this.src = src;
	}
	addEventListener(event: string, listener: () => void) {
		this.#told.set(event, listener);
	}
	load() {}
	async play() {
		if (trouble) {
			if (trouble !== 'NotAllowedError') this.#told.get('error')?.();
			throw Object.assign(new Error(trouble), { name: trouble });
		}
		sounding.push(this.src);
		playing = this;
	}
	pause() {
		sounding = sounding.filter((each) => each !== this.src);
	}
	end() {
		this.pause();
		this.#told.get('ended')?.();
	}
}
let playing: FakeAudio | null = null;

let voices: { lang: string }[] = [];
let reading: any = null;
let cancels = 0;
Object.assign(globalThis, {
	Audio: FakeAudio,
	SpeechSynthesisUtterance: class { text: string; constructor(text: string) { this.text = text; } },
	speechSynthesis: {
		getVoices: () => voices,
		speak: (one: { text: string }) => ((reading = one), sounding.push(one.text)),
		cancel: () => {
			cancels += 1;
			sounding = sounding.filter((each) => each !== reading?.text);
		}
	}
});

const settled = () => new Promise((done) => setTimeout(done));

beforeEach(() => {
	silence();
	sounding = [];
	trouble = null;
	voices = [{ lang: 'en-US' }, { lang: 'uk-UA' }];
	cancels = 0;
});

test('a recording ends as heard, once', async () => {
	const ends: Ended[] = [];
	const stop = play('кава', 'kava.mp3', (how) => ends.push(how));
	await settled();
	assert.deepEqual(sounding, ['kava.mp3']);
	playing!.end();
	stop();
	assert.deepEqual(ends, ['heard']);
});

test('a slower pace goes to the recording, and to the voice that stands in for it', async () => {
	play('кава', 'kava.mp3', () => {}, 0.75);
	await settled();
	assert.deepEqual([playing!.playbackRate, playing!.defaultPlaybackRate], [0.75, 0.75]);
	trouble = 'NotSupportedError';
	playWithin(1000, 'кава', 'kava.mp3', () => {}, 0.75);
	await settled();
	assert.equal(reading.rate, 0.75);
	speak('чай');
	assert.equal(reading.rate, 1);
	silence();
});

test('the next sound cuts the last one short', async () => {
	const ends: string[] = [];
	play('замок', 'castle.mp3', (how) => ends.push(`castle ${how}`));
	play('замок', 'lock.mp3', (how) => ends.push(`lock ${how}`));
	await settled();
	assert.ok(sounding.includes('lock.mp3') && ends[0] === 'castle stopped', ends.join());
	speak('вода', (how) => ends.push(`water ${how}`));
	assert.deepEqual(sounding.filter((each) => each === 'lock.mp3'), []);
	assert.deepEqual(ends, ['castle stopped', 'lock stopped']);
	silence();
	assert.deepEqual([sounding.at(-1) === 'вода', ends.at(-1)], [false, 'water stopped']);
});

test('a voice that has ended does not silence the one after it', () => {
	const stop = speak('один');
	reading.onend();
	speak('два');
	stop();
	assert.equal(cancels, 0);
});

test('a recording that cannot be had is read by the voice, and without one it failed', async () => {
	trouble = 'NotSupportedError';
	const ends: Ended[] = [];
	play('кава', 'kava.mp3', (how) => ends.push(how));
	await settled();
	assert.deepEqual([sounding, ends], [['кава'], []]);
	reading.onend();
	voices = [{ lang: 'en-US' }];
	play('кава', 'kava.mp3', (how) => ends.push(how));
	await settled();
	assert.deepEqual(ends, ['heard', 'failed']);
});

test('no recording and no Ukrainian voice: another voice is not asked to read it', () => {
	voices = [{ lang: 'en-US' }];
	const ends: Ended[] = [];
	play('кава', null, (how) => ends.push(how));
	assert.deepEqual([sounding, ends], [[], ['voiceless']]);
	// The list is empty until Chrome has filled it, and for good in some browsers that speak all the same
	voices = [];
	speak('кава');
	assert.deepEqual(sounding, ['кава']);
});

test('without a word to read, a recording that cannot be had has failed, whatever voices there are', async () => {
	trouble = 'NotSupportedError';
	const ends: Ended[] = [];
	play(null, 'kava.mp3', (how) => ends.push(how));
	await settled();
	assert.deepEqual([sounding, ends], [[], ['failed']]);
});

test('refused for want of a press is not a failure', async () => {
	trouble = 'NotAllowedError';
	voices = [{ lang: 'en-US' }];
	const ends: Ended[] = [];
	play('кава', 'kava.mp3', (how) => ends.push(how));
	await settled();
	assert.deepEqual(ends, ['stopped']);
});

test('a player of recordings is told when another sound takes its turn, and not by its own next word', async () => {
	let cut = 0;
	const player = wordPlayer(() => () => {}, () => new FakeAudio() as unknown as Sound, () => (cut += 1));
	await player.play('one.mp3');
	await player.play('two.mp3');
	assert.equal(cut, 0);
	takeTurn(() => {});
	assert.equal(cut, 1);
	assert.ok(!sounding.includes('two.mp3'));
});

test('in a list, a voice that never says it has ended is stopped and counts as heard', async () => {
	const ends: Ended[] = [];
	playWithin(5, 'кава', null, (how) => ends.push(how));
	assert.deepEqual([sounding, ends], [['кава'], []]);
	await new Promise((done) => setTimeout(done, 20));
	assert.deepEqual([sounding, ends], [[], ['heard']]);
	playWithin(5, 'чай', null, (how) => ends.push(how))();
	voices = [{ lang: 'en-US' }];
	playWithin(5, 'сік', null, (how) => ends.push(how));
	await new Promise((done) => setTimeout(done, 20));
	assert.deepEqual(ends, ['heard', 'stopped', 'voiceless']);
});

test('what is played because a voice was missing keeps the turn', () => {
	voices = [{ lang: 'en-US' }];
	let cut = 0;
	speak('кава', () => takeTurn(() => (cut += 1)));
	assert.equal(cut, 0);
	silence();
	assert.equal(cut, 1);
});
