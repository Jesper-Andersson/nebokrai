// A round of "Hear it, write it" (/spelling): which ten words are played, and
// how what was written is compared with the word. No Svelte, so `npm test`
// runs this file.
//
// Why a word is asked first and explained after: practice tests with
// correction taught spelling better than copying, and being taught it better
// than picking it up along the way (Pan, Rickard and Bjork 2021, a review,
// mostly of English and of first-language learners). No study of Ukrainian
// spelling among those who grew up abroad was found.
import { cyrillicTwins, isCyrillic, plain } from '../search/normalize.ts';
import type { Random } from '../practice/round.ts';
import { SPELLING_WORDS, type SpellingGroup, type SpellingWord } from './words.ts';

export const ROUND = 10;

export const keyOf = (word: SpellingWord): string => plain(word.word);

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * Ten words of one group, or of all of them: first those missed before, then
 * those not asked on this visit. Of all the groups, no more than two of each
 * while others are left, so that a round shows the learner where they slip.
 */
export function planRound(
	group: SpellingGroup | null, missed: ReadonlySet<string>, asked: ReadonlySet<string>, random: Random
): SpellingWord[] {
	const all = shuffled(SPELLING_WORDS.filter((each) => !group || each.group === group), random);
	const rank = (each: SpellingWord) => (missed.has(keyOf(each)) ? 0 : asked.has(keyOf(each)) ? 2 : 1);
	const ordered = all.sort((a, b) => rank(a) - rank(b));
	const picked: SpellingWord[] = [];
	for (const most of group ? [ROUND] : [2, ROUND]) {
		for (const each of ordered) {
			if (picked.length === ROUND) break;
			if (picked.includes(each) || picked.filter((one) => one.group === each.group).length >= most) continue;
			picked.push(each);
		}
	}
	return shuffled(picked, random);
}

/**
 * What was written, as it is compared: small letters, one kind of apostrophe, no
 * stress, a Latin i read as і. Without a mark after it: a phone turns two spaces
 * into a full stop, and «хліб.» was counted as a miss (2026-12-25).
 */
export const written = (typed: string): string =>
	plain(cyrillicTwins(typed.trim())).replace(/[\s.,!?]+$/, '').replace(/\s+/g, ' ');

/** Written in Latin letters: the word may be known, but this practice asks for its Ukrainian spelling. */
export const inLatin = (typed: string): boolean => /[a-z]/i.test(typed) && !isCyrillic(typed);

export const isRight = (word: SpellingWord, typed: string): boolean => written(typed) === keyOf(word);

/** A letter of the word, and whether it was written. */
export interface Letter {
	letter: string;
	ok: boolean;
}

/**
 * The word letter by letter, with those that were left out or written as
 * another marked. The two are laid beside each other with as few changes as
 * there can be. Where only extra letters were written, the letter after them
 * is marked, so that a miss always shows something.
 */
export function marked(word: SpellingWord, typed: string): Letter[] {
	const right = [...keyOf(word)];
	const given = [...written(typed)];
	const cost: number[][] = Array.from({ length: right.length + 1 }, (_, i) =>
		Array.from({ length: given.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
	for (let i = 1; i <= right.length; i++) {
		for (let j = 1; j <= given.length; j++) {
			cost[i][j] = Math.min(
				cost[i - 1][j - 1] + (right[i - 1] === given[j - 1] ? 0 : 1), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
		}
	}
	const ok = right.map(() => false);
	const extra: number[] = [];
	let i = right.length;
	let j = given.length;
	while (i || j) {
		if (i && j && cost[i][j] === cost[i - 1][j - 1] + (right[i - 1] === given[j - 1] ? 0 : 1)) {
			ok[i - 1] = right[i - 1] === given[j - 1];
			i -= 1;
			j -= 1;
		} else if (i && cost[i][j] === cost[i - 1][j] + 1) {
			i -= 1;
		} else {
			extra.push(i);
			j -= 1;
		}
	}
	if (ok.every(Boolean)) for (const at of extra) ok[Math.min(at, ok.length - 1)] = false;
	return right.map((letter, at) => ({ letter: letter === "'" ? '’' : letter, ok: ok[at] }));
}
