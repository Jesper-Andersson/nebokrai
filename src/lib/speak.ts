// Saying a word aloud: the Wiktionary recording when there is one, otherwise
// the browser's own Ukrainian voice. Browser only.

/** `done`, however many of the events that end a sound arrive. */
function once(done: () => void): () => void {
	let ran = false;
	return () => {
		if (ran) return;
		ran = true;
		done();
	};
}

/**
 * Read the word with the browser's speech voice. Does nothing where the browser has none.
 * `done` runs once the voice has finished or failed, or at once when there is no voice:
 * the radio (radio.svelte.ts) passes the end of its ducking here. Returns what stops the
 * voice, which also counts as done. `voice` picks one, where any Ukrainian one will not do.
 */
export function speak(word: string, done: () => void = () => {}, voice: SpeechSynthesisVoice | null = null): () => void {
	const ended = once(done);
	if (typeof speechSynthesis === 'undefined') {
		ended();
		return () => {};
	}
	const utterance = new SpeechSynthesisUtterance(word);
	utterance.lang = 'uk-UA';
	if (voice) utterance.voice = voice;
	utterance.onend = utterance.onerror = ended;
	speechSynthesis.speak(utterance);
	return () => {
		speechSynthesis.cancel();
		ended();
	};
}

/**
 * Play the recording; if it cannot be loaded or played (a dead link, a blocked
 * file), read the word instead. `done` runs once, when whichever of the two
 * sounded has finished. Returns what stops it, which also counts as done.
 */
export function play(word: string, audioUrl: string | null | undefined, done: () => void = () => {}): () => void {
	if (!audioUrl) return speak(word, done);
	const ended = once(done);
	// A failed file both fires `error` and rejects play(): fall back only once,
	// and not when it was stopped, which rejects play() as well.
	let over = false;
	let stopVoice = () => {};
	const fallBack = () => {
		if (over) return;
		over = true;
		stopVoice = speak(word, ended);
	};
	const audio = new Audio(audioUrl);
	audio.addEventListener('ended', ended);
	audio.addEventListener('error', fallBack);
	audio.play().catch(fallBack);
	return () => {
		over = true;
		audio.pause();
		stopVoice();
		ended();
	};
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
