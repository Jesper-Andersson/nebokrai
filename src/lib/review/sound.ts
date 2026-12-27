// The sound of the flashcards (/review): a new word is played as it appears
// with its spelling, and a word known well is now and then asked by its sound
// alone. Which cards those are, and the one player they share. No Svelte, so
// `npm test` runs this file.
//
// Why this way round. Learners who saw and heard new words on flashcards
// needed fewer looks to learn them than those who only saw them (Barclay, 58
// students); learners who only heard them recalled fewer (Uchihara et al.
// 2022, 75 students). So the sound comes with the spelling at first, and
// alone only once the word has held.
import { takeTurn } from '../turn.ts';
import { REVIEW, type ReviewCard } from './fsrs.ts';

/**
 * Days a word must be expected to hold (FSRS stability) before it is asked by
 * ear: the three weeks from which the site counts a word as known
 * (practice/round.ts). No study gives this number.
 */
export const HEAR_AFTER_DAYS = 21;

/**
 * Whether a card's word is to be heard and not seen: known well, and every
 * other time. The times between, it is typed as before (recall.ts), so that
 * writing a word is not given up for hearing it. The count is the card's own
 * number of answers, so the same card is asked the same way after an Undo and
 * on another device.
 */
export const askedByEar = (card: ReviewCard | null | undefined): boolean =>
	!!card && card.state === REVIEW && card.stability >= HEAR_AFTER_DAYS && card.reps % 2 === 1;

/**
 * How a recording went: it sounds; the browser wants a press first; another
 * one or a stop came before it began; or it could not be had.
 */
export type Played = 'playing' | 'blocked' | 'stopped' | 'failed';

/** What the player needs of an audio element, so that a test can stand in for it. */
export type Sound = Pick<HTMLAudioElement, 'src' | 'play' | 'pause' | 'load' | 'addEventListener'>;

/**
 * One audio element for the whole visit, one word at a time. Safari lets a
 * page play without a press only the elements it was given during one, so
 * `ready` is called in the click on Start, and the cards after it play by
 * themselves. `duck` turns the radio down, and gives back what turns it up.
 * `cut` runs when another sound of the page takes the turn (turn.ts).
 */
export function wordPlayer(duck: () => () => void, create: () => Sound = () => new Audio(), cut: () => void = () => {}) {
	let sound: Sound | null = null;
	let release = () => {};
	/** Told when the word has sounded to its end; not when it is cut short. */
	let heard = () => {};

	function element(): Sound {
		if (sound) return sound;
		sound = create();
		sound.addEventListener('ended', () => {
			release();
			heard();
		});
		sound.addEventListener('error', () => release());
		return sound;
	}

	function stop() {
		heard = () => {};
		sound?.pause();
		release();
	}

	/** Another sound takes the turn. */
	function yieldTurn() {
		stop();
		cut();
	}

	return {
		ready() {
			if (!sound) element().load();
		},
		stop,
		async play(url: string, whole: () => void = () => {}): Promise<Played> {
			stop();
			takeTurn(yieldTurn);
			heard = whole;
			const up = duck();
			release = up;
			const one = element();
			one.src = url;
			try {
				await one.play();
				return 'playing';
			} catch (error) {
				up();
				const name = error instanceof Error ? error.name : '';
				return name === 'AbortError' ? 'stopped' : name === 'NotAllowedError' ? 'blocked' : 'failed';
			}
		}
	};
}
