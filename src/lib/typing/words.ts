// The ten words typed on /typing (TypeRound.svelte), and what to press next.
//
// Each word brings a letter that people look for on the keyboard, the plain ones
// first and the two that hide, ґ and the apostrophe, near the end. They are
// copied from the page, not remembered: this is for finding the keys. For
// learning the letters themselves typing is the weaker way (adults learnt an
// unknown script better by writing it by hand: Wiley and Rapp, 2021,
// https://doi.org/10.1177/0956797621993111), so the page sends to /alphabet for that.
import { plain } from '../search/normalize.ts';

export interface TypingWord {
	/** With its stress mark, for the list at the end */
	word: string;
	means: string;
}

export const TYPING_WORDS: readonly TypingWord[] = [
	{ word: 'дім', means: 'house, home' },
	{ word: 'сир', means: 'cheese' },
	{ word: 'ї́жа', means: 'food' },
	{ word: 'Євро́па', means: 'Europe' },
	{ word: 'день', means: 'day' },
	{ word: 'борщ', means: 'borscht' },
	{ word: 'п’ять', means: 'five' },
	{ word: 'ґу́дзик', means: 'button' },
	{ word: 'сім’я́', means: 'family' },
	{ word: 'Украї́на', means: 'Ukraine' }
];

/** What is typed, compared without regard to capitals, stress marks or which apostrophe a keyboard has. */
const typedForm = (typed: string) => plain(typed.trim());

export type Step =
	| { kind: 'letter'; letter: string; done: number }
	| { kind: 'delete'; done: number }
	| { kind: 'right'; done: number };

/** What to press next: a letter, the delete key after a wrong one, or nothing. `done` is how many letters are right so far. */
export function nextStep(word: string, typed: string): Step {
	const wanted = [...plain(word)];
	const given = [...typedForm(typed)];
	const wrong = given.findIndex((letter, i) => letter !== wanted[i]);
	if (wrong !== -1) return { kind: 'delete', done: wrong };
	if (given.length === wanted.length) return { kind: 'right', done: given.length };
	return { kind: 'letter', letter: wanted[given.length], done: given.length };
}
