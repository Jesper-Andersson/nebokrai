// How a sentence that was built is read (/build): the marks of sentences.ts,
// the words to choose from, and whether an order is right.
//
// Three answers and not two, besides right. Right words in an order that parts a preposition
// from its noun, or the two halves of a sentence, are not the same mistake as
// a wrong ending, and saying only "wrong" to both would teach neither.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import { cyrillicTwins, plain } from '../search/normalize.ts';
import type { Random } from '../practice/round.ts';
import type { BuildSentence } from './sentences.ts';

const BARE = /[.,!?…«»:;]/g;

/** The sentence as it is read, with stress and punctuation: Я живу́ в мі́сті. */
export const shown = (sentence: BuildSentence): string => sentence.uk.replaceAll(' | ', ' ').replaceAll('_', ' ');

/** Its words in the usual order, with stress, as the tiles show them: small, but for a name. */
export function wordsOf(sentence: BuildSentence): string[] {
	const [first, ...rest] = shown(sentence).replace(BARE, '').split(' ');
	return [first.toLocaleLowerCase('uk'), ...rest];
}

/** The words to choose from, those that do not belong among them, in no order. */
export function tilesOf(sentence: BuildSentence, random: Random): string[] {
	const right = wordsOf(sentence);
	const out = [...right, ...sentence.extra];
	for (let tries = 0; tries < 5; tries++) {
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		// Never the answer as it stands
		if (right.some((word, i) => out[i] !== word)) break;
	}
	return out;
}

/**
 * A word as it is compared, a verb's -сь as its -ся. у and в are one word, as are і and й, з, із and
 * зі, and уже and вже: which is written goes by the sounds around it, so an
 * order turned round, or a typed answer, may have the other.
 */
export function same(word: string): string {
	const bare = plain(cyrillicTwins(word)).replace(BARE, '');
	if (bare === 'у') return 'в';
	if (bare === 'й') return 'і';
	if (bare === 'би') return 'б';
	if (bare === 'із' || bare === 'зі') return 'з';
	// зустрілись is зустрілися
	return bare.replace(/сь$/, 'ся').replace(/^у(?=[бвгґджзклмнпрстфхцчшщ])/, 'в').replace(/^й(?=[бвгґджзклмнпрстфхцчшщ])/, 'і');
}

/** What was typed, word by word. */
export const typedWords = (typed: string): string[] =>
	// бо and тому що are the same because, and the comma may stand in the second
	typed.replace(BARE, ' ').replace(/(^|\s)тому\s+що(?=\s)/giu, '$1бо').replace(/\s[-–—]\s/g, ' ').trim().split(/\s+/).filter(Boolean);

/** The groups between the bars, each a list of its words, each word with what may stand in its place (кни́жка/кни́га). */
const segments = (pattern: string): string[][][][] =>
	pattern.split(' | ').map((part) => part.split(' ').map((group) => group.split('_').map((word) => word.split('/').map(same))));

/** Whether the words are these groups, each once, in any order. */
function anyOrder(words: readonly string[], groups: readonly string[][][]): boolean {
	if (!groups.length) return !words.length;
	return groups.some((group, i) =>
		group.every((word, at) => word.includes(words[at])) && anyOrder(words.slice(group.length), groups.toSpliced(i, 1)));
}

function fits(words: readonly string[], pattern: string): boolean {
	let at = 0;
	for (const groups of segments(pattern)) {
		const length = groups.flat().length;
		if (!anyOrder(words.slice(at, at + length), groups)) return false;
		at += length;
	}
	return at === words.length;
}

/**
 * `usual`: as the sentence is written; `also`: another order that is as good;
 * `way`: other words that say the same (sentences.ts, `ways`), or its pronoun left out;
 * `order`: the right words, in an order that parts what belongs together;
 * `words`: a word is wrong, missing or too many.
 */
export type Verdict = 'usual' | 'also' | 'way' | 'order' | 'words';

export function judge(sentence: BuildSentence, given: readonly string[]): Verdict {
	const words = given.map(same);
	const right = wordsOf(sentence).map(same);
	if (words.length === right.length && words.every((word, i) => word === right[i])) return 'usual';
	// б stands after a vowel only: я прийшов би, never прийшов б
	const parted = given.some((word, i) => i > 0 && plain(word) === 'б' && !/[аеєиіїоуюя]$/.test(plain(given[i - 1])));
	if (!parted && [sentence.uk, ...sentence.also].some((pattern) => fits(words, pattern))) return 'also';
	const ways = [...(sentence.ways ?? []), sentence.uk, ...sentence.also];
	if (!parted && [words, ...withPronoun(words)].some((said) => ways.some((pattern) => fits(said, pattern)))) return 'way';
	return [...words].sort().join(' ') === [...right].sort().join(' ') ? 'order' : 'words';
}

export const isRight = (verdict: Verdict): boolean => verdict === 'usual' || verdict === 'also' || verdict === 'way';

/** Whose a verb's ending is: живу, живеш, живемо, живете. Not the past, whose forms do not say. */
const PERSON: readonly [pronoun: string, ending: RegExp][] = [
	['я', /[юу](ся)?$/], ['ти', /[еєиї]ш(ся)?$/], ['ми', /[еєиї]мо(ся)?$/], ['ви', /[еєиї]те(ся)?$/]
];

/**
 * The words with the я, ти, ми or ви that Ukrainian may leave out, put back
 * before each verb that shows it: Живу в місті is Я живу в місті.
 */
const withPronoun = (words: readonly string[]): string[][] =>
	words.flatMap((word, i) =>
		PERSON.filter(([, ending]) => ending.test(word)).map(([pronoun]) => words.toSpliced(words[i - 1] === 'не' ? i - 1 : i, 0, pronoun)));

/** The words given that are not in the sentence, to be marked once it is shown. */
export function strangers(sentence: BuildSentence, given: readonly string[]): boolean[] {
	const left = wordsOf(sentence).map(same);
	return given.map((word) => {
		const at = left.indexOf(same(word));
		if (at < 0) return true;
		left.splice(at, 1);
		return false;
	});
}
