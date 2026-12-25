// What the first flashcards teach, where that is not the word's commonest entry.
//
// The first cards are words to say to someone (decks.ts FIRST_TO_SAY), and a
// card shows the commonest entry of its spelling: так came as "so, thus" with
// "Thus passes the glory of the world", while the front page's list of the same
// words says "yes" (2026-12-25). A meaning the learner has saved the word with, or
// picks on the card's back, still comes first. tests/meaning.test.ts holds each
// line to the dictionary. Apart from chosen-meanings.ts, which has every
// story's and is too much for this page to fetch.

import type { SavedWords } from '../saved.svelte.ts';

/** By the word: так → intj|так|yes (meaning.ts meaningKey) */
export const FIRST_MEANINGS: Readonly<Record<string, string>> = {
	так: 'intj|так|yes',
	добре: 'intj|до́бре|OK, all right',
	хто: 'pron|хто|who (interrogative pronoun)',
	що: 'pron|що|what (interrogative pronoun)'
};

type Saved = Pick<SavedWords, 'meaningOf'>;

/** Which meaning a word's card shows: the one it was saved with, or the first card's. Undefined for the commonest. */
export const cardMeaning = (word: string, saved?: Saved): string | undefined =>
	saved?.meaningOf(word) ?? (Object.hasOwn(FIRST_MEANINGS, word) ? FIRST_MEANINGS[word] : undefined);

/** The same for several, as /api/words/cards is asked with them: `{ "так": "intj|так|yes" }`. */
export const cardMeanings = (words: Iterable<string>, saved?: Saved): Record<string, string> =>
	Object.fromEntries([...words].flatMap((word) => {
		const meaning = cardMeaning(word, saved);
		return meaning ? [[word, meaning] as const] : [];
	}));
