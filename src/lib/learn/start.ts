// Who /learn greets as a newcomer, and whether it leads with the levelled
// path. Pure, so that `npm test` runs it (tests/learn-start.test.ts); the
// page reads the stores and storage and passes what they hold.
import type { DayCounts, DayList } from '../review/days.ts';

/** What the learner has done so far, as /learn reads it. */
export interface Begun {
	/** A card for a word. */
	words: boolean;
	/** A card for a grammar rule. */
	rules: boolean;
	/** A placement test taken. */
	placed: boolean;
	/** A word saved from the dictionary. */
	saved: boolean;
	/** A round of the first phrases finished (phrases.ts). */
	phrases: boolean;
	/** Reviews by day (Review.days): a day with a review, or one taken back, is a day begun. */
	reviewDays: DayCounts;
	/** Days a round or a story was finished on (Review.practisedDays). */
	practisedDays: DayList;
}

/**
 * A newcomer has done nothing yet: no card, no rule, no day, no placement
 * test, no round of the letters or the first phrases finished. They are asked
 * where they start from. The letters count since 2026-12-17 (owner's decision D4): until then
 * "I'm new" led to /alphabet and back to the same question. Opening /alphabet
 * without finishing a round still leaves a newcomer. The phrases count since
 * 2026-12-22, for the same reason: "I'm new" leads to them first by now, and
 * after a whole round /learn asked its question again. And so does whatever else
 * makes a day practised, a dialogue, the stress or a story: a newcomer's page has
 * no weekly goal to show the day on. And a saved word: with 47 of them and
 * nothing else the search page said "Pick up where you left off" and /learn
 * "Where are you starting from?" (2026-12-22).
 */
export const isNewcomer = (begun: Begun): boolean =>
	!(begun.words || begun.rules || begun.placed || begun.saved || begun.phrases || Object.keys(begun.reviewDays).length > 0 || begun.practisedDays.length > 0);

/**
 * The learner's word on the levelled path, kept in this browser (`path-follow`):
 * 'on' after choosing a first step or "Follow the path", 'off' after "Hide the
 * path", null when never said.
 */
export type PathChoice = 'on' | 'off' | null;

/** Where that word is kept in localStorage: read by /learn, written there and by the home page's ways in (PickUp.svelte). */
export const FOLLOW_KEY = 'path-follow';

export const parseChoice = (value: string | null): PathChoice => (value === 'on' || value === 'off' ? value : null);

/** That word as this browser keeps it. */
export function readChoice(): PathChoice {
	try {
		return parseChoice(localStorage.getItem(FOLLOW_KEY));
	} catch {
		return null; // storage blocked: the path can be shown for this visit
	}
}

/** Where the stages of the path reached so far are kept in localStorage (PathCard.svelte). */
export const REACHED_KEY = 'path-reached';

export function readReached(): string[] {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(REACHED_KEY) ?? '[]');
		return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
	} catch {
		return []; // storage blocked, or not JSON
	}
}

/** A placement result taken back: the stages it had opened are not kept as reached, and the next visit to /learn counts them anew. */
export function forgetReached() {
	try {
		localStorage.removeItem(REACHED_KEY);
	} catch {
		// storage blocked: none were kept
	}
}

/**
 * Whether /learn shows the path card. A learner who said shows or hides it
 * as they said; one who never said sees it while at the first two stages
 * (`early`, path.ts atStart), where the path's next step is a better start
 * than the next grammar lesson.
 */
export const showsPath = (choice: PathChoice, early: boolean): boolean => choice === 'on' || (choice === null && early);

/** From this many word cards on, a learner has more than a first step to look at. */
const SETTLED_WORDS = 30;
/** And from this many grammar rules: a lesson or two tried early. A guess, as the words' number is. */
const SETTLED_RULES = 8;

/**
 * Whether /learn shows today's short list in place of the whole dashboard
 * (the owner's pick, 2026-12-17): while the letters are the step the learner
 * is at, with few words and little grammar begun. One round of the letters used
 * to open every part of the page at once, with nothing in them yet; until
 * 2026-12-22 one round of grammar, which the list itself led to, still did.
 * Not for one who hid the path, or asked to see everything.
 */
export const showsToday = (at: {
	stage: string; words: number; rules: number; placed: boolean; choice: PathChoice; everything: boolean;
}): boolean =>
	at.stage === 'letters' && at.words < SETTLED_WORDS && at.rules < SETTLED_RULES && !at.placed && at.choice !== 'off' && !at.everything;

/**
 * Whether /practice, opened by itself, says that the letters come first. Its
 * sentences are in Cyrillic alone, and until 2026-12-27 only /learn said that
 * grammar is easier once they are read. Not for one who has met a rule or a good
 * many words, or hid the path: they have chosen their own way.
 */
export const lettersFirst = (at: { reads: boolean; words: number; rules: number; choice: PathChoice }): boolean =>
	!at.reads && at.rules === 0 && at.words < SETTLED_WORDS && at.choice !== 'off';

/** A placement of at least this many words says the letters are read already. */
export const LETTERS_BY_PLACEMENT = 500;

/**
 * Whether the letters are behind the learner: every one known, or `skipped`,
 * which they are by the learner's own word or by a placement test that found
 * words enough (review/progress.ts readsCyrillic). A path that starts past the
 * first 500 words is such a test's too.
 */
export const readsLetters = (letters: { known: number; total: number; skipped: boolean }, start: number): boolean =>
	letters.skipped || start - 1 >= LETTERS_BY_PLACEMENT || letters.known >= letters.total;
