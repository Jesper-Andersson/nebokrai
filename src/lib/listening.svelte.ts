// Hearing a list of phrases or words, one at a time or one after another: the
// first phrases (PhraseGroup.svelte) and the words of a topic (WordTopic.svelte).
import type { Phrase } from './phrases.ts';
import type { Radio } from './radio.svelte.ts';
import { lacksUkrainian, play, type Ended } from './speak.ts';
import { SPOKEN } from './spoken.ts';

/**
 * Between two phrases: a moment's wait, then time to say the one just heard.
 * Saying a new word at once was found to get in the way of learning its
 * sounds, and saying it two to four seconds later was not
 * (https://medicalxpress.com/news/2023-01-words-loud-isnt.pdf).
 */
const BETWEEN_MS = 4000;
/** Some browsers never say that a voice has ended: the longest phrase takes under three seconds. */
const LONGEST_MS = 8000;

export class Listening {
	/** The one sounding now, by `word`. */
	sounding = $state<string | null>(null);
	/** "Play all" is going through the list. */
	running = $state(false);
	/** The browser has voices, and none of them reads Ukrainian: only what has a sound file can be heard. */
	mute = $state(false);

	readonly #radio: Pick<Radio, 'duck'>;
	readonly #items: () => readonly Phrase[];
	readonly #sounds: () => Record<string, string | null>;
	readonly #tell: (how: Ended) => void;
	readonly #spoken: Readonly<Record<string, string>>;
	#stop = () => {};
	/** Turns the radio up again after "Play all": between two lines it came back at full strength, into the time to say one. */
	#unduck = () => {};
	#timer: ReturnType<typeof setTimeout> | undefined;

	/**
	 * `sounds` has each one's recording by `word`: null for none, and nothing for what the dictionary lacks.
	 * `tell` hears how each sound ended (tell-silent.ts).
	 * `spoken` has the computer voice's files by `text`; the numbers have a list of their own.
	 */
	constructor(
		radio: Pick<Radio, 'duck'>, items: () => readonly Phrase[], sounds: () => Record<string, string | null>,
		tell: (how: Ended) => void, spoken: Readonly<Record<string, string>> = SPOKEN
	) {
		this.#radio = radio;
		this.#items = items;
		this.#sounds = sounds;
		this.#tell = tell;
		this.#spoken = spoken;
	}

	/** Those that can be heard here. */
	heard = $derived.by(() => this.#items().filter((item) => this.#file(item) || !this.mute));
	/** Some have no sound file and are left to the browser's voice. */
	voiced = $derived.by(() => this.#items().some((item) => !this.#file(item)));
	/** Some have no recording by a person, but a file made with a computer voice. */
	made = $derived.by(() => this.#items().some(({ word, text }) => !this.recorded(word) && text in this.#spoken));

	/** A person's recording, or else the file a computer voice made (spoken.ts). */
	#file({ word, text }: Phrase): string | undefined {
		return this.#sounds()[word] || this.#spoken[text];
	}

	/** A person said it: a file made with a computer voice is not a recording. */
	recorded(word: string): boolean {
		return !!this.#sounds()[word];
	}

	/** For onMount: looks for a Ukrainian voice. Returns what to do when the page is left. */
	start(): () => void {
		// Chrome's list of voices is empty at first and is filled in a moment later
		const look = () => (this.mute = lacksUkrainian());
		look();
		const voices = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
		voices?.addEventListener?.('voiceschanged', look);
		return () => {
			voices?.removeEventListener?.('voiceschanged', look);
			this.hush();
		};
	}

	hush(): void {
		clearTimeout(this.#timer);
		this.#ranOut();
		this.#stop();
		this.#stop = () => {};
	}

	#ranOut(): void {
		this.running = false;
		this.#unduck();
		this.#unduck = () => {};
	}

	#sound(phrase: Phrase, then: (how: Ended) => void = () => {}): void {
		const unduck = this.#radio.duck();
		this.sounding = phrase.word;
		let over = false;
		let late = false;
		let guard: ReturnType<typeof setTimeout> | undefined;
		const stop = play(phrase.word, this.#file(phrase), (how) => {
			over = true;
			unduck();
			clearTimeout(guard);
			if (this.sounding === phrase.word) this.sounding = null;
			this.#tell(how);
			then(late ? 'heard' : how);
		});
		if (over) return;
		guard = setTimeout(() => {
			late = true;
			stop();
		}, LONGEST_MS);
		this.#stop = stop;
	}

	hear(phrase: Phrase): void {
		this.hush();
		this.#sound(phrase);
	}

	playAll(): void {
		this.hush();
		this.running = true;
		this.#unduck = this.#radio.duck(true);
		const list = this.heard;
		const from = (i: number) => {
			this.#sound(list[i], (how) => {
				if (!this.running) return;
				// Not to be had, or cut short by another sound of the page: the rest would go the same way
				if (how !== 'heard' || i + 1 === list.length) this.#ranOut();
				else this.#timer = setTimeout(() => from(i + 1), BETWEEN_MS);
			});
		};
		from(0);
	}
}
