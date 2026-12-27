// What the flashcards keep in this browser to work without a connection
// (/review/offline): what the coming cards show, and the words of the common
// decks. The cards themselves and their answers are in localStorage already
// (review.svelte.ts), and the page is kept by the service worker
// (src/service-worker/index.ts), which the review page asks to.
//
// The recordings are not kept: they are Wikimedia's, and a card asked by ear
// shows its word when it cannot be heard.
//
// Which words are kept says what someone is learning, so it goes when they
// sign out, as their cards do (dropKept). Everything here may fail, in a
// browser that blocks storage or has none left, and then the flashcards need
// a connection as before.
import { glossAt } from '../meaning.ts';
import type { WordCard } from '../search/word.ts';
import { minorWord, type Related } from './cards.ts';
import { DAY, REVIEW, type ReviewCard } from './fsrs.ts';
import { KEPT_CACHE } from './offline.ts';

/** How far ahead cards are kept: a week away from a connection. A guess, not a measured need. */
export const KEEP_DAYS = 7;
/** How many days of new words. They are not known ahead as the reviews are: a deck ticked today changes them. */
export const KEEP_NEW_DAYS = 3;
/** The most words kept, in one request (SUMMARY_MAX is 500). */
export const KEEP_MAX = 400;
/** After this long what is kept is asked for anew, so that a corrected meaning reaches it. */
const FRESH_FOR = 7 * DAY;

/**
 * The words to keep: cards being learnt, then those due within KEEP_DAYS,
 * soonest first, then the next new words. Room is held for the new words, or
 * a pile of 400 due would leave none.
 */
export function wordsAhead(
	cards: ReadonlyMap<string, ReviewCard>, words: readonly string[], newFrom: readonly string[],
	newPerDay: number, now: number, related?: Related
): string[] {
	const until = now + KEEP_DAYS * DAY;
	const fresh = [...new Set(newFrom)]
		.filter((word) => !cards.has(word) && !minorWord(related, word))
		.slice(0, newPerDay * KEEP_NEW_DAYS);
	const due = [...new Set(words)]
		.flatMap((word) => cards.get(word) ?? [])
		.filter((card) => card.state !== REVIEW || card.due <= until)
		.sort((a, b) => a.due - b.due)
		.map((card) => card.word);
	return [...due.slice(0, KEEP_MAX - fresh.length), ...fresh];
}

const address = (name: string) => `/kept/${name}`;

export async function readKept<T>(name: string): Promise<T | null> {
	try {
		const found = await (await caches.open(KEPT_CACHE)).match(address(name));
		return found ? ((await found.json()) as T) : null;
	} catch {
		return null; // no cache here, or not JSON
	}
}

export async function writeKept(name: string, value: unknown): Promise<void> {
	try {
		await (await caches.open(KEPT_CACHE)).put(address(name), Response.json(value));
	} catch {
		// storage blocked or full: the flashcards need a connection, as before
	}
}

/** Forget what was kept: the cards were an account's, and its owner has signed out. */
export async function dropKept(): Promise<void> {
	try {
		await caches.delete(KEPT_CACHE);
	} catch {
		// nothing was kept
	}
}

interface KeptCards {
	/** When they were last all asked for (ms). */
	at: number;
	cards: WordCard[];
}

/** What the kept cards show, by word. Empty when none are. */
export async function keptCards(): Promise<Map<string, WordCard>> {
	const kept = await readKept<KeptCards>('cards');
	return new Map((Array.isArray(kept?.cards) ? kept.cards : []).map((card) => [card.word, card]));
}

/**
 * Keep what these words' cards show, and nothing kept before that is not
 * among them. Only the words not kept yet are fetched, or all of them once a
 * week. `ask` fetches cards, and may answer with fewer than it was asked.
 * `meaningOf` says which meaning a word is saved with: a card kept with
 * another is asked for anew. `placeOf` says the same of the line it was met in.
 */
export async function keepCards(
	words: readonly string[], ask: (words: string[]) => Promise<WordCard[]>, now = Date.now(),
	meaningOf: (word: string) => string | undefined = () => undefined,
	placeOf: (word: string) => string | undefined = () => undefined
): Promise<void> {
	const kept = await readKept<KeptCards>('cards');
	const stale = !kept || !Array.isArray(kept.cards) || !(now - kept.at < FRESH_FOR);
	const shows = (card: WordCard) => {
		// Kept before it was known where the word was met, or for another place
		const place = placeOf(card.word);
		if (place && card.met !== null && card.met?.place !== place) return false;
		const meaning = meaningOf(card.word);
		return !meaning || glossAt(meaning, card, card.glosses) === 0;
	};
	const have = new Map(stale ? [] : kept.cards.filter(shows).map((card) => [card.word, card] as const));
	const missing = words.filter((word) => !have.has(word));
	const found = new Map(missing.length ? (await ask(missing)).map((card) => [card.word, card] as const) : []);
	const cards = words.flatMap((word) => have.get(word) ?? found.get(word) ?? []);
	await writeKept('cards', { at: stale ? now : kept.at, cards } satisfies KeptCards);
}

/** The words of a common deck, as /api/review/deck answers. */
export interface KeptDeck {
	words: string[];
	kin?: Record<string, string[]>;
	minor?: string[];
}
export const keptDeck = (id: string) => readKept<KeptDeck>(`deck/${id}`);
export const keepDeck = (id: string, deck: KeptDeck) => writeKept(`deck/${id}`, deck);
