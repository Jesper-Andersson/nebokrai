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
 * no weekly goal to show the day on.
 */
export const isNewcomer = (begun: Begun): boolean =>
	!(begun.words || begun.rules || begun.placed || begun.phrases || Object.keys(begun.reviewDays).length > 0 || begun.practisedDays.length > 0);

/**
 * The learner's word on the levelled path, kept in this browser (`path-follow`):
 * 'on' after choosing a first step or "Follow the path", 'off' after "Hide the
 * path", null when never said.
 */
export type PathChoice = 'on' | 'off' | null;

/** Where that word is kept in localStorage: read by /learn, written there and by the home page's ways in (PickUp.svelte). */
export const FOLLOW_KEY = 'path-follow';

export const parseChoice = (value: string | null): PathChoice => (value === 'on' || value === 'off' ? value : null);

/**
 * Whether /learn shows the path card. A learner who said shows or hides it
 * as they said; one who never said sees it while at the first two stages
 * (`early`, path.ts atStart), where the path's next step is a better start
 * than the next grammar lesson.
 */
export const showsPath = (choice: PathChoice, early: boolean): boolean => choice === 'on' || (choice === null && early);

/** From this many word cards on, a learner has more than a first step to look at. */
const SETTLED_WORDS = 30;

/**
 * Whether /learn shows today's short list in place of the whole dashboard
 * (the owner's pick, 2026-12-17): while the letters are the step the learner
 * is at, with few words and no grammar begun. One round of the letters used
 * to open every part of the page at once, with nothing in them yet. Not for
 * one who hid the path, or asked to see everything.
 */
export const showsToday = (at: {
	stage: string; words: number; rules: boolean; placed: boolean; choice: PathChoice; everything: boolean;
}): boolean =>
	at.stage === 'letters' && at.words < SETTLED_WORDS && !at.rules && !at.placed && at.choice !== 'off' && !at.everything;

/** A placement of at least this many words says the letters are read already. */
export const LETTERS_BY_PLACEMENT = 500;

/**
 * Whether the letters are behind the learner: every one known, or they said
 * they read Cyrillic, or the placement test starts them past the first 500 words.
 */
export const readsLetters = (letters: { known: number; total: number; skipped: boolean }, start: number): boolean =>
	letters.skipped || start - 1 >= LETTERS_BY_PLACEMENT || letters.known >= letters.total;

export type Step = 'phrases' | 'letters' | 'words' | 'grammar';

/**
 * What the search page offers a learner who has begun but has no card yet, as
 * the flashcards' and the grammar's own lines say nothing then: one who had
 * only taken the placement test, or only practised letters, was offered
 * nothing at all until 2026-12-22. The next group of phrases for one who began
 * those, then the letters, or for one who reads them the words, or the grammar
 * when the test found every common word known.
 */
export function nextSteps(at: {
	/** Not a newcomer (isNewcomer). */
	started: boolean;
	/** A card, for a word or a rule. */
	cards: boolean;
	/** The phrases were begun, and there is a group not practised yet. */
	phrases: boolean;
	/** readsLetters */
	reads: boolean;
	/** The decks of common words have a word to give. */
	words: boolean;
}): Step[] {
	if (!at.started || at.cards) return [];
	return [...(at.phrases ? ['phrases' as const] : []), !at.reads ? 'letters' : at.words ? 'words' : 'grammar'];
}
