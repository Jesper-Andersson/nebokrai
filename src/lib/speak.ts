// Saying a word aloud: the Wiktionary recording when there is one, otherwise
// the browser's own Ukrainian voice. Browser only.

import { silence, takeTurn } from './turn.ts';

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
function read(word: string, done: (how: Ended) => void, voice: SpeechSynthesisVoice | null): () => void {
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
export function speak(word: string, done: (how: Ended) => void = () => {}, voice: SpeechSynthesisVoice | null = null): () => void {
	silence();
	const stop = read(word, done, voice);
	takeTurn(stop);
	return stop;
}

/**
 * Play the recording; if it cannot be loaded or played (a dead link, a blocked
 * file), read the word instead. `done` runs once, when whichever of the two
 * sounded has finished. Returns what stops it, which also counts as done.
 */
export function play(word: string, audioUrl: string | null | undefined, done: (how: Ended) => void = () => {}): () => void {
	if (!audioUrl) return speak(word, done);
	const ended = once(done);
	// A failed file both fires `error` and rejects play(): fall back only once,
	// and not when it was stopped, which rejects play() as well.
	let over = false;
	let stopVoice = () => {};
	const fallBack = (why?: unknown) => {
		if (over) return;
		over = true;
		// Refused for want of a press: the button is there for one, and nothing is wrong
		const refused = why instanceof Error && why.name === 'NotAllowedError';
		// Otherwise it is the file that is missing, more than a voice to stand in for it
		stopVoice = read(word, (how) => ended(how !== 'voiceless' ? how : refused ? 'stopped' : 'failed'), null);
	};
	const audio = new Audio(audioUrl);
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
