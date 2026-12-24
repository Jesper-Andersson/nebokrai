// What the alphabet trainer (/alphabet) remembers: which box each letter is
// in, whether the learner reads Cyrillic already, and their choices for the
// drill. The rules are in src/lib/alphabet/drill.ts; this file only keeps
// their results.
//
// The letters are one of the progress records kept beside the flashcards
// (review.svelte.ts, review/progress.ts): in this browser, and in the account
// when signed in, so letters learnt on a phone are known on the laptop. Until
// 2026-12-21 they stayed in the browser, and a learner who signed in on
// another device was sent back to the first letter. The choices for the drill
// still do: how loud a recording plays is a matter of the device.
//
// Made by the page that uses it, not shared through context. (Never a module
// variable: on the server one module serves every visitor.)
import { DEFAULT_OPTIONS, openingOptions, parseOptions, type Options, type Progress } from './alphabet/drill.ts';
import type { Review } from './review.svelte.ts';
import { withHand, withLetters, withSkipped, withoutLetters } from './review/progress.ts';

const OPTIONS_KEY = 'alphabet-options';

function readOptions(): Options {
	try {
		return openingOptions(JSON.parse(localStorage.getItem(OPTIONS_KEY) ?? 'null'));
	} catch {
		return DEFAULT_OPTIONS; // storage blocked, or not JSON
	}
}

const NONE: Progress = {};

export class Alphabet {
	#review: Review;
	options = $state.raw<Options>(DEFAULT_OPTIONS);
	/** False until the browser's copy has been read. */
	ready = $state(false);

	constructor(review: Review) {
		this.#review = review;
	}

	/** Replaced, never changed in place. */
	get progress(): Progress {
		return this.#review.progress.alphabet?.letters ?? NONE;
	}

	/** How well each letter is known as it is written by hand: kept apart, or reading т would count as reading its m. */
	get hand(): Progress {
		return this.#review.progress.alphabet?.hand ?? NONE;
	}

	/** The letters as they are practised now: handwritten or printed. */
	get practised(): Progress {
		return this.options.hand ? this.hand : this.progress;
	}

	/**
	 * The learner reads Cyrillic already and has said so on /learn, which then
	 * stops counting the letters as something still to do. The drill is not
	 * changed by it, and what it has recorded is kept.
	 */
	get skipped(): boolean {
		return this.#review.progress.alphabet?.skipped ?? false;
	}

	/** Browser only: read what this browser holds. A second call does nothing. */
	load(): void {
		if (this.ready) return;
		this.#review.peek();
		this.options = readOptions();
		// Another tab changed the choices. Printed or handwritten stays as it is in this one.
		addEventListener('storage', (event) => {
			if (event.key === OPTIONS_KEY) this.options = { ...readOptions(), hand: this.options.hand };
		});
		this.ready = true;
	}

	/** The progress after an answer (drill.ts `grade`). Sent to the account with the round's end, or when the page is left. */
	remember(progress: Progress): void {
		if (progress === this.practised) return;
		const keep = this.options.hand ? withHand : withLetters;
		this.#review.changeProgress('alphabet', keep(this.#review.progress.alphabet, progress, Date.now()), false);
	}

	change(part: Partial<Options>): void {
		// Through the same reading as storage, so nothing that cannot be is ever kept
		const next = { ...this.options, ...part };
		this.options = parseOptions(next);
		// Except that no group at all is a choice while the page is open: "Deselect
		// all", then the one group wanted. Read from storage it is the first group
		// again, so that nobody comes back to a page that cannot start a round.
		if (!next.groups.length) this.options = { ...this.options, groups: [] };
		try {
			localStorage.setItem(OPTIONS_KEY, JSON.stringify(this.options));
		} catch {
			// Storage blocked or full: the choices hold until the page is closed.
		}
	}

	/** Say that the letters are known already. */
	skip(): void {
		this.#review.changeProgress('alphabet', withSkipped(this.#review.progress.alphabet, Date.now()));
	}

	/** Forget every letter, here and in the account, as if the page had never been opened. The choices stay. */
	forget(): void {
		this.#review.changeProgress('alphabet', withoutLetters(this.#review.progress.alphabet, Date.now()));
	}
}
