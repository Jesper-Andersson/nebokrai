// Saying a word aloud: the Wiktionary recording when there is one, otherwise
// the browser's own Ukrainian voice. Browser only.

import { takeTurn } from './turn.ts';

/** The slower playing, as a share of the usual pace, which is itself a little slow (data/spoken_lines.py). A guess, not measured. */
export const SLOWER = 0.75;

// Chrome's list of voices is empty until it has been asked for once: the first
// word pressed was given to a voice that could not read it, and nothing said so
if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices();

/**
 * How a sound ended: played to its end; cut short, by a stop or by the next
 * sound (turn.ts); not to be had, as without a connection; or there was no
 * recording and the browser has no Ukrainian voice to read it.
 */
export type Ended = 'heard' | 'stopped' | 'failed' | 'voiceless';

/** `done`, however many of the events that end a sound arrive: the first one counts. */
function once(done: (how: Ended) => void): (how: Ended) => void {
	let ran = false;
	return (how) => {
		if (ran) return;
		ran = true;
		done(how);
	};
}

/** The voice alone, without taking the turn: `play` falls back to it within its own. */
function read(word: string, done: (how: Ended) => void, voice: SpeechSynthesisVoice | null, pace = 1): () => void {
	let over = false;
	const ended = once((how) => {
		over = true;
		done(how);
	});
	if (!voice && lacksUkrainian()) {
		ended('voiceless');
		return () => {};
	}
	const utterance = new SpeechSynthesisUtterance(word);
	utterance.lang = 'uk-UA';
	if (voice) utterance.voice = voice;
	utterance.rate = pace;
	utterance.onend = () => ended('heard');
	utterance.onerror = ({ error }) => ended(error === 'canceled' || error === 'interrupted' ? 'stopped' : 'failed');
	speechSynthesis.speak(utterance);
	return () => {
		// Once it has ended, the voice may be reading for another
		if (!over) speechSynthesis.cancel();
		ended('stopped');
	};
}

/**
 * Read the word with the browser's speech voice. `done` runs once the voice has
 * finished or failed, or at once when no voice here reads Ukrainian: a computer
 * with English voices alone was asked all the same and stayed silent, and the
 * button looked broken. The radio (radio.svelte.ts) passes the end of its ducking
 * here. Returns what stops the voice, which also counts as done. `voice` picks
 * one, where any Ukrainian one will not do.
 */
export function speak(word: string, done: (how: Ended) => void = () => {}, voice: SpeechSynthesisVoice | null = null, pace = 1): () => void {
	let stop = () => {};
	// Before it is read: `done` can run at once, and what it plays has the turn then
	takeTurn(() => stop());
	stop = read(word, done, voice, pace);
	return stop;
}

/**
 * Play the recording; if it cannot be loaded or played (a dead link, a blocked
 * file), read the word instead. `done` runs once, when whichever of the two
 * sounded has finished. Returns what stops it, which also counts as done.
 * With null for the word nothing is read in the recording's place.
 * `pace` is a share of the usual one; the pitch stays as it is.
 */
export function play(word: string | null, audioUrl: string | null | undefined, done: (how: Ended) => void = () => {}, pace = 1): () => void {
	if (!audioUrl && word !== null) return speak(word, done, null, pace);
	const ended = once(done);
	if (!audioUrl) {
		ended('failed');
		return () => {};
	}
	// A failed file both fires `error` and rejects play(): fall back only once,
	// and not when it was stopped, which rejects play() as well.
	let over = false;
	let stopVoice = () => {};
	const fallBack = (why?: unknown) => {
		if (over) return;
		over = true;
		// Refused for want of a press: the button is there for one, and nothing is wrong
		const refused = why instanceof Error && why.name === 'NotAllowedError';
		if (word === null) return ended(refused ? 'stopped' : 'failed');
		// Otherwise it is the file that is missing, more than a voice to stand in for it
		stopVoice = read(word, (how) => ended(how !== 'voiceless' ? how : refused ? 'stopped' : 'failed'), null, pace);
	};
	const audio = new Audio(audioUrl);
	// Both: loading sets the pace back to the default one
	audio.defaultPlaybackRate = audio.playbackRate = pace;
	const stop = () => {
		over = true;
		audio.pause();
		stopVoice();
		ended('stopped');
	};
	takeTurn(stop);
	audio.addEventListener('ended', () => ended('heard'));
	audio.addEventListener('error', () => fallBack());
	audio.play().catch(fallBack);
	return stop;
}

/**
 * As `play`, for one of a list. Some browsers never say that a voice has ended:
 * after `longest` ms it is stopped and counts as heard, so that the list goes on.
 */
export function playWithin(
	longest: number, word: string | null, audioUrl: string | null | undefined, done: (how: Ended) => void, pace = 1
): () => void {
	let over = false;
	let late = false;
	let guard: ReturnType<typeof setTimeout> | undefined;
	const stop = play(word, audioUrl, (how) => {
		over = true;
		clearTimeout(guard);
		done(late ? 'heard' : how);
	}, pace);
	if (!over) {
		guard = setTimeout(() => {
			late = true;
			stop();
		}, longest);
	}
	return stop;
}

/**
 * The browser lists its voices and none is Ukrainian: a sentence would be read
 * by another language's voice, or not at all. False while the list is empty,
 * as it is before Chrome has filled it and for good in some phones' browsers,
 * which speak all the same.
 */
export function lacksUkrainian(): boolean {
	if (typeof speechSynthesis === 'undefined') return true;
	const voices = speechSynthesis.getVoices();
	return voices.length > 0 && !voices.some(({ lang }) => /^uk\b/i.test(lang.replace('_', '-')));
}

/** A Ukrainian voice kept on the device, for what must not leave it: other voices may send the text to their maker. */
export function deviceVoice(): SpeechSynthesisVoice | null {
	if (typeof speechSynthesis === 'undefined') return null;
	return speechSynthesis.getVoices().find(({ lang, localService }) => localService && /^uk\b/i.test(lang.replace('_', '-'))) ?? null;
}
