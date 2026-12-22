// How the lessons beyond the first verbs write their sentences down for "which
// fits" (choice.ts): relative.ts, conditions.ts, prefixes.ts, participles.ts
// and verbal-adverbs.ts. aspect.ts and motion.ts came first and have a shape
// of their own.
//
// These sentences are long on purpose, eight words or more in half of them:
// on 2026-12-22 half of all practice sentences had five words or fewer, and a
// relative or an "if" clause does not fit in five.
import type { Pick } from './choice.ts';

/**
 * A sentence with what fits in [ ] and its clues in { }; what does not fit,
 * parted by " / "; the English; and the dictionary form, once where all the
 * answers share it, or one for each, the one that fits first.
 */
export type Row = readonly [uk: string, others: string, en: string, word: string];

export const pickRows = (why: string, rows: readonly Row[]): Pick[] =>
	rows.map(([uk, others, en, word]) => {
		const choices = others.split(' / ');
		const words = word.split(' / ');
		return { uk, en, choices, words: words.length > 1 ? words : [word, ...choices.map(() => word)], why };
	});
