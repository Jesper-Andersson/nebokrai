// A round of flashcards left half way and come back to.
//
// "Open in the dictionary" on a card, or any link of the page, took the
// visitor off /review, and the round with it: back on the page they stood at
// its start screen, pressed Start and began a new round of 20 from its first
// card (a visitor's report, 2026-12-20). The answers themselves were never
// lost, each is stored as it is given; what went was the place in the round.
// So the place is kept in sessionStorage, which lasts as long as the tab, and
// the page takes the round up again where it was left.
//
// What is read back is checked here, away from the page, so `npm test` runs it.
import { ROUND } from './cards.ts';

/** Where a round stands: what the review page needs to go on with it. */
export interface RoundPlace {
	/** When it was written down (ms). */
	at: number;
	/** The account it was begun in, null for none: another person's round is not gone on with. */
	who: string | null;
	/** The address's query, `?deck=common-500`: a round of one deck is no round of all of them. */
	search: string;
	/** The answers given so far, in order. */
	given: { word: string; good: boolean }[];
	/** The round stops after ROUND answers. */
	capped: boolean;
	/** New words were asked for over a long pile of reviews. */
	newAnyway: boolean;
	/** How many cards have been shown, which the turns in `met` count from. */
	shown: number;
	/** New words looked at and not yet asked, each with the card to ask it on. */
	met: [word: string, turn: number][];
	/** The words of the cards shown last, for keeping kin apart. */
	recent: string[];
	/** The card that was on show, and whether its answer was. */
	word: string | null;
	flipped: boolean;
	/** "Can't listen now" was pressed: the round goes on without its sound. */
	hushed: boolean;
}

export const ROUND_KEY = 'review-round';

/**
 * How long a round waits to be taken up again. A look at a word's page takes
 * a minute or two; after an hour away it is another sitting, and a round
 * that opens on its thirteenth card would only puzzle.
 */
export const ROUND_WAITS = 60 * 60 * 1000;

const word = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 200;
const count = (value: unknown, max: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/**
 * The round written down in `raw`, if it can still be gone on with: written
 * less than ROUND_WAITS ago, for the same address and account, and whole. Anything else
 * (another tab's old round, a hand-edited value) is no round, and the page
 * shows its start as before.
 */
export function roundPlace(raw: string | null, now: number, search: string, who: string | null): RoundPlace | null {
	if (!raw) return null;
	let value: unknown;
	try {
		value = JSON.parse(raw);
	} catch {
		return null;
	}
	if (!value || typeof value !== 'object') return null;
	const { at, given, capped, newAnyway, shown, met, recent, flipped, hushed } = value as Record<string, unknown>;
	const place = value as Record<string, unknown>;
	if (typeof at !== 'number' || at > now || now - at >= ROUND_WAITS || place.search !== search || place.who !== who) return null;
	if (!Array.isArray(given) || given.length > 10_000 || !Array.isArray(met) || !Array.isArray(recent)) return null;
	if (!given.every((g) => g && word(g.word) && typeof g.good === 'boolean')) return null;
	if (!count(shown, 100_000) || !met.every((pair) => Array.isArray(pair) && word(pair[0]) && count(pair[1], 100_000))) return null;
	if (!recent.every(word) || !(place.word === null || word(place.word))) return null;
	// A capped round that has had its answers is over: there is nothing of it to go on with
	if (capped === true && given.length >= ROUND) return null;
	return {
		at, who, search, shown, recent,
		given: given.map((g) => ({ word: g.word, good: g.good })),
		capped: capped === true, newAnyway: newAnyway === true,
		met: met.map((pair) => [pair[0], pair[1]]),
		word: place.word as string | null, flipped: flipped === true, hushed: hushed === true
	};
}
