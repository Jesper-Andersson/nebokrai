// Review cards as they are stored and exchanged: reading them from somewhere
// not trusted, joining two copies, and choosing what to show next. Shared by
// the browser and the server; no imports from SvelteKit.
import { isPointKey } from '../practice/points.ts';
import { MAX_WORD_LENGTH } from '../saved.ts';
import {
	DAY, LEARNING, RELEARNING, REVIEW, dayNumber, newCard, retrievability, type CardState, type ReviewCard
} from './fsrs.ts';

/** The most cards kept for one visitor: the saved list at its fullest, and every deck. */
export const MAX_REVIEW = 10000;
/** The most cards in one POST /api/review/sync. */
export const SYNC_MAX = 500;
/** The answers in one round, when there are cards enough for one: a pile of 300 is cleared in short sittings. */
export const ROUND = 20;
/** With more cards due than this, new words wait: each one adds reviews to the pile. */
export const NEW_HOLD = 50;
/** A new word is shown with its meaning, and asked this many cards later. */
export const ASK_AFTER = 3;

const whole = (x: unknown, min: number, max: number): x is number =>
	Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const within = (x: unknown, min: number, max: number): x is number =>
	typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;

/**
 * Read cards from storage or from a browser, dropping what is malformed. Only
 * a card answered at least once is a card: a word not yet seen has none.
 * A clock that runs ahead must not win every later comparison, so a review
 * dated after `now` is dated `now`.
 */
export function parseCards(value: unknown, now = Date.now(), max = MAX_REVIEW): ReviewCard[] {
	if (!Array.isArray(value)) return [];
	const seen = new Set<string>();
	const cards: ReviewCard[] = [];
	for (const item of value.slice(0, max)) {
		if (!item || typeof item !== 'object') continue;
		const { word, due, stability, difficulty, state, step, reps, lapses, added_at, last_review } = item;
		if (typeof word !== 'string' || !word || word.length > MAX_WORD_LENGTH || seen.has(word)) continue;
		if (!within(stability, 0.001, 36500) || !within(difficulty, 1, 10)) continue;
		if (!whole(state, LEARNING, RELEARNING) || !whole(step, 0, 9)) continue;
		if (!whole(reps, 1, 1e6) || !whole(lapses, 0, reps)) continue;
		if (!whole(last_review, 1, Number.MAX_SAFE_INTEGER) || !whole(due, 1, Number.MAX_SAFE_INTEGER)) continue;
		const reviewed = Math.min(last_review, now);
		seen.add(word);
		cards.push({
			word, stability, difficulty, state: state as CardState, step, reps, lapses,
			due: Math.min(Math.max(due, reviewed), reviewed + 36500 * DAY),
			added_at: whole(added_at, 1, reviewed) ? added_at : reviewed,
			last_review: reviewed
		});
	}
	return cards;
}

/** True when `a` is the copy to keep: the one reviewed later, or more often. */
export function newer(a: ReviewCard, b: ReviewCard): boolean {
	return a.last_review > b.last_review || (a.last_review === b.last_review && a.reps > b.reps);
}

/** Two copies of a visitor's cards as one: for each word, the copy reviewed later. */
export function mergeCards(mine: Iterable<ReviewCard>, theirs: Iterable<ReviewCard>): Map<string, ReviewCard> {
	const merged = new Map<string, ReviewCard>();
	for (const card of mine) merged.set(card.word, card);
	for (const card of theirs) {
		const had = merged.get(card.word);
		if (!had || newer(card, had)) merged.set(card.word, card);
	}
	return merged;
}

/** A length of time as one rounded number and a unit, for a button: 10 min, 2 d, 4 mo. */
export function span(ms: number): { n: number; unit: 'min' | 'h' | 'd' | 'mo' | 'y' } {
	const minutes = ms / 60_000;
	if (minutes < 60) return { n: Math.max(1, Math.round(minutes)), unit: 'min' };
	if (minutes < 24 * 60) return { n: Math.round(minutes / 60), unit: 'h' };
	const days = Math.round(ms / DAY);
	if (days < 30) return { n: days, unit: 'd' };
	if (days < 365) return { n: Math.round(days / 30), unit: 'mo' };
	return { n: Math.round(days / 36.5) / 10, unit: 'y' };
}

/**
 * Common words a learner takes for one: люди and людина, вже and уже, її and
 * вона, вирішувати and вирішити (browse.ts commonKin). Met one after the other they are confused with
 * each other ("interference", the first enemy in SuperMemo's rules of
 * learning, and the reason Anki keeps a note's sibling cards a day apart), so
 * the second is begun once the first has had time to settle, and two such
 * cards are shown KIN_APART cards apart where the day's cards allow it.
 */
export interface Related {
	/** Each word's kin, both ways. */
	kin: ReadonlyMap<string, readonly string[]>;
	/** Words not begun as new at all, for their commoner spelling is taught: уже beside вже. */
	minor: ReadonlySet<string>;
}

/** How many days after a word is begun its kin waits, if it is not still on its learning steps. */
export const KIN_DAYS = 3;

/**
 * How many cards pass before the kin of a card comes up. One card between
 * them, as it was until 2026-12-20, still read as a pair: вирішувати, one
 * other word, вирішити, and the second was answered from the first. Half a
 * round of 20 is far enough for the first to have left the mind.
 */
export const KIN_APART = 10;

/** What there is to review today. */
export interface Plan {
	/** Cards on a learning step, soonest first. They come back within minutes. */
	learning: ReviewCard[];
	/** Cards whose day has come, the likeliest to be remembered first. */
	due: ReviewCard[];
	/** Words not yet seen, as many as today's limit still allows. */
	fresh: string[];
	/** How many of those are kept back, and so not in `fresh`, while more than NEW_HOLD cards are due. */
	held: number;
}

/** Whether a spelling is never begun as a new word, for its other spelling is in the decks too (browse.ts CommonKin). */
export const minorWord = (related: Related | undefined, word: string): boolean => related?.minor.has(word) ?? false;

/**
 * Today's reviews. `words` are the words whose cards are reviewed: every deck
 * not paused (reviewWords in decks.ts). `newFrom` are the words new cards
 * come from, in the order they should be met: the decks ticked. Without it,
 * as for one deck practised alone, both come from `words`. A card whose word
 * is in no deck is left alone: its schedule is kept for when the word is
 * saved again.
 *
 * The cards due come in the order of the chance of recall, highest first, as
 * Anki's "descending retrievability" has it. After weeks away a word at 85%
 * can still be saved by one answer, while one at 40% is mostly learnt anew
 * whether it waits another day or not. Only the order is chosen here: no
 * card's memory or due date changes. `holdNew` off gives new words however
 * many cards are due, for a visitor who asks for them.
 *
 * `related` holds back a new word whose kin was begun less than KIN_DAYS ago,
 * is still being learnt, or is among today's new words; the next word in the
 * deck takes its place, and it comes on a later day. A minor spelling is never
 * begun.
 */
export function plan(
	cards: ReadonlyMap<string, ReviewCard>, words: string[], newPerDay: number, now: number, newFrom: string[] = words,
	holdNew = true, related?: Related
): Plan {
	const today = dayNumber(now);
	const learning: ReviewCard[] = [];
	const due: ReviewCard[] = [];
	for (const word of new Set(words)) {
		const card = cards.get(word);
		if (!card) continue;
		if (card.state !== REVIEW) learning.push(card);
		else if (dayNumber(card.due) <= today) due.push(card);
	}
	const unseen = [...new Set(newFrom)].filter((word) => !cards.has(word));
	let metToday = 0;
	// A grammar point of /practice met today is kept among the cards too, and takes no new word's place.
	for (const card of cards.values()) if (dayNumber(card.added_at) === today && !isPointKey(card.word)) metToday += 1;
	const byDue = (a: ReviewCard, b: ReviewCard) => a.due - b.due;
	// Worked out once for each card: a sort would ask for it many times over
	const recall = new Map(due.map((card) => [card, retrievability(card, now)]));
	const room = Math.max(0, newPerDay - metToday);
	const fresh: string[] = [];
	const settling = (word: string) => {
		if (fresh.includes(word)) return true;
		const card = cards.get(word);
		return !!card && (card.state !== REVIEW || today - dayNumber(card.added_at) < KIN_DAYS);
	};
	for (const word of unseen) {
		if (fresh.length >= room) break;
		if (minorWord(related, word) || related?.kin.get(word)?.some(settling)) continue;
		fresh.push(word);
	}
	const hold = holdNew && due.length > NEW_HOLD;
	return {
		learning: learning.sort(byDue),
		due: due.sort((a, b) => recall.get(b)! - recall.get(a)! || byDue(a, b)),
		fresh: hold ? [] : fresh,
		held: hold ? fresh.length : 0
	};
}

/**
 * The card to show now, or null when the day is done: a learning step that has
 * run out, then a review, then a new word. With nothing else left, a learning
 * card is shown ahead of its time, not left for the visitor to wait for.
 * `newFirst` puts the new words before the reviews: behind a long pile, words
 * the visitor asked for would not come up at all.
 *
 * `met` are the new words shown this sitting and not yet asked, each with the
 * turn it is to be asked on; `turn` counts the cards shown. Such a word comes
 * up once its turn has come, or sooner when nothing else is left. Counted in
 * cards and not in minutes, a visitor holds three new words in mind at most.
 */
export function nextUp(
	{ learning, due, fresh }: Pick<Plan, 'learning' | 'due' | 'fresh'>, now: number,
	{ newFirst = false, met = new Map(), turn = 0, recent = [], kin }: {
		newFirst?: boolean; met?: ReadonlyMap<string, number>; turn?: number;
		/**
		 * The words of the cards shown last, the latest at the end, and each
		 * word's kin (Related). A review or a new word waits while its kin is
		 * among the last KIN_APART; a learning step, which has its minute to
		 * keep, waits only for the card after its kin.
		 */
		recent?: readonly string[]; kin?: Related['kin'];
	} = {}
): ReviewCard | null {
	const last = recent.at(-1);
	// A new word looked at and not yet asked is in mind as much as a card just
	// shown: відчути was met, відчувати came up for review, and відчути was
	// asked straight after it (a visitor's cards, 2026-12-21).
	const near = new Set([...recent.slice(-KIN_APART), ...met.keys()].flatMap((word) => kin?.get(word) ?? []));
	const follows = (word: string) => !!last && !!kin?.get(last)?.includes(word);
	const ready = learning.filter((card) => card.due <= now);
	// With every ready step the kin of the card just shown, another card goes
	// between; if there is none, the last line shows the step all the same.
	const step = ready.find((card) => !follows(card.word));
	if (step) return step;
	const waiting = fresh.filter((word) => met.has(word)).sort((a, b) => met.get(a)! - met.get(b)!);
	// Asked a card later than its turn, if the card before it was its kin
	const asked = waiting.find((word) => met.get(word)! <= turn && !follows(word));
	if (asked !== undefined) return newCard(asked, now);
	const unmet = fresh.find((word) => !met.has(word) && !near.has(word)) ?? fresh.find((word) => !met.has(word));
	if (newFirst && unmet !== undefined) return newCard(unmet, now);
	if (due.length) return due.find((card) => !near.has(card.word)) ?? due[0];
	const next = unmet ?? waiting[0];
	if (next !== undefined) return newCard(next, now);
	return learning[0] ?? null;
}

/**
 * The answers today's cards take if each is "Good": one for a review, two for
 * a new word or one put back to its first step (the learning steps in
 * fsrs.ts). An "Again" adds to them.
 */
export function answersLeft({ learning, due, fresh }: Pick<Plan, 'learning' | 'due' | 'fresh'>): number {
	return learning.reduce((n, card) => n + (card.state === LEARNING && card.step === 0 ? 2 : 1), 0) + due.length + 2 * fresh.length;
}

/**
 * How a round went, counted in words and not in answers: a new word is asked
 * two or three times in one round. A word missed once is missed, though it
 * was right later: it is the one to look at again.
 */
export function roundResult(answers: { word: string; good: boolean }[]): { words: number; remembered: number; missed: string[] } {
	const missed = [...new Set(answers.filter(({ good }) => !good).map(({ word }) => word))];
	const words = new Set(answers.map(({ word }) => word)).size;
	return { words, remembered: words - missed.length, missed };
}
