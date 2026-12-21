// What the Saved page shows of the saved words: how far each has got on the
// flashcards, and which words a search finds. No Svelte and no browser, so
// `npm test` runs this file.
import { stateOf } from './practice/round.ts';
import type { ReviewCard } from './review/fsrs.ts';
import { isCyrillic, looseLatin, nationalTranslit, plain } from './search/normalize.ts';

/**
 * How far a word has got, counted as the bars on /review count it: `new` has
 * never been answered, `known` has held for weeks, and a shaky one is learning.
 */
export const PROGRESS = ['new', 'learning', 'known'] as const;
export type Progress = (typeof PROGRESS)[number];

export function progressOf(card: ReviewCard | undefined, now: number): Progress {
	const state = stateOf(card, now);
	return state === 'weak' ? 'learning' : state;
}

/** Letters and digits only, a space before each word: "to pay (money)" -> " to pay money". */
const spaced = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`;

/**
 * Whether a search on the page finds this saved word. Cyrillic is looked for
 * anywhere in the word. Latin letters are the start of a word of its meaning
 * (law: "lawyer"), or of the word itself in any common romanisation (kalina,
 * kalyna: калина). An empty search finds everything. `glosses` are missing
 * until the server has sent them; the word itself is found without.
 */
export function finds(query: string, word: string, glosses: readonly string[] = []): boolean {
	const asked = plain(query).trim().replace(/\s+/g, ' ');
	if (!asked) return true;
	if (isCyrillic(asked)) return plain(word).includes(asked);
	const start = spaced(asked);
	// Only signs, such as "?": nothing to look for
	if (start === ' ') return false;
	if (glosses.some((gloss) => spaced(gloss).includes(start))) return true;
	const loose = looseLatin(asked);
	return !!loose && looseLatin(nationalTranslit(word)).startsWith(loose);
}
