// The rules of the stress practice (/stress): what a round asks, which vowels
// can be tapped, and whether the one tapped is right. The page draws; the
// words' meanings and recordings come from /api/words/cards. No Svelte and no
// browser, so `npm test` runs this file, and whatever is random is an argument.
//
// Ten questions of three kinds:
// - word: a word the learner has on a flashcard, or else a common one;
// - form: a noun in the plural or the accusative, beside its dictionary form,
//   where the stress has moved (рука́ → ру́ки) or stayed (маши́на → маши́ни);
// - meaning: one of two words spelled alike (за́мок castle, замо́к lock).
//
// The word stands without its mark, as Ukrainian is written, and the learner
// says where the stress is before being told: English speakers shown stress
// marks while learning new words did not learn the stress better for them
// (Hayes-Harb and Hacking 2015, made-up words like Russian ones). That having
// to recall it does more is likely from research on words in general; no
// study of this exercise for Ukrainian was found (2026-12-22).
import type { WordCard } from '../search/word.ts';
import { stressMoved, stressedSyllables, syllables, unstressed } from '../stress.ts';
import accepted from './accepted.json' with { type: 'json' };
import { NOUN_FORMS, PAIRS, type FormName, type NounForm, type Reading } from './nouns.ts';

/** A number from 0 up to, not including, 1: Math.random, or a fixed sequence in a test. */
export type Random = () => number;

export const ROUND = 10;
/** Of the ten: nouns whose stress moves, and as many whose stress stays, so that neither is the safe guess. */
const MOVING = 2;
const STAYING = 2;
const MEANINGS = 1;
/** Words whose cards are asked for, for the five a round needs: some have no stress to ask. */
export const WORDS_ASKED = 24;
/** The longest word whose vowels are still wide enough to tap on a phone. */
const LONGEST = 14;

const BOTH: Readonly<Record<string, number[]>> = accepted.both;
const APART: ReadonlySet<string> = new Set(accepted.apart);

export interface Question {
	/** What the answer is remembered by: word:вода, plural:рука, meaning:замо́к */
	id: string;
	kind: 'word' | 'form' | 'meaning';
	/** The word asked, with its stress. Shown without it until answered. */
	text: string;
	/** The syllables that are right, from 0. Two where both stresses are in use. */
	right: number[];
	meaning: string;
	/** The dictionary word: what a round asks once only, and what is linked to. */
	word: string;
	/** For a form: which one it is, and the dictionary form with its stress. */
	form?: FormName;
	base?: string;
	/** For a meaning: the other word of the same spelling. */
	other?: Reading;
	/** The recording of the word asked; a form has none. */
	audio: string | null;
}

/** What is remembered of each question: when it was last asked, and whether the first try was right. */
export type Progress = Readonly<Record<string, { at: number; right: boolean }>>;
/** Where the browser keeps it. */
export const PROGRESS_KEY = 'stress-practice';
const PROGRESS_MAX = 1000;

/** What storage held, as Progress; anything that cannot be is left out. */
export function parseProgress(text: string | null): Progress {
	let value: unknown;
	try {
		value = JSON.parse(text ?? 'null');
	} catch {
		return {};
	}
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	const out: Record<string, { at: number; right: boolean }> = {};
	for (const [id, mark] of Object.entries(value)) {
		if (Number.isFinite(mark?.at) && typeof mark.right === 'boolean') out[id] = { at: mark.at, right: mark.right };
	}
	return out;
}

/** The progress with one more answer; past a thousand questions the oldest are let go. */
export function remember(progress: Progress, id: string, right: boolean, now: number): Progress {
	const all = Object.entries({ ...progress, [id]: { at: now, right } });
	if (all.length <= PROGRESS_MAX) return Object.fromEntries(all);
	return Object.fromEntries(all.sort(([, a], [, b]) => b.at - a.at).slice(0, PROGRESS_MAX));
}

/**
 * `items` in the order to ask them: those missed last time, then those never
 * asked, then those got right, the longest ago first. Chance decides among equals.
 */
export function inTurn<T>(items: readonly T[], idOf: (item: T) => string, progress: Progress, random: Random): T[] {
	return items
		.map((item) => {
			const mark = progress[idOf(item)];
			return { item, group: !mark ? 1 : mark.right ? 2 : 0, at: mark?.at ?? 0, chance: random() };
		})
		.sort((a, b) => a.group - b.group || a.at - b.at || a.chance - b.chance)
		.map(({ item }) => item);
}

const wordId = (word: string) => `word:${word}`;

/** Whether a word can be asked by its spelling: two vowels or more, one word, and one word only of that spelling. */
export function askable(word: string): boolean {
	return !/[\s-]/.test(word) && word.length <= LONGEST && syllables(word) > 1 && !APART.has(word);
}

/**
 * The words to fetch cards for, in the order to ask them: any missed last
 * time, then the learner's own, those on their flashcards, not asked yet,
 * then common words not asked yet, then those got right, the longest ago
 * first. With the learner's own always first, five flashcards filled every
 * round, and a common word missed never came back.
 */
export function wordsToAsk(own: readonly string[], common: readonly string[], progress: Progress, random: Random): string[] {
	const mine = new Set(own);
	const all = inTurn([...new Set([...own, ...common])].filter(askable), wordId, progress, random);
	const missed = all.filter((word) => progress[wordId(word)]?.right === false);
	const unasked = all.filter((word) => !progress[wordId(word)]);
	const known = all.filter((word) => progress[wordId(word)]?.right);
	return [
		...missed, ...unasked.filter((word) => mine.has(word)), ...unasked.filter((word) => !mine.has(word)), ...known
	].slice(0, WORDS_ASKED);
}

/** The question a word's card gives, or null when it has no stress mark or no meaning that can be shown. */
export function wordQuestion(card: Pick<WordCard, 'word' | 'headword' | 'glosses' | 'audio_url'>): Question | null {
	if (!askable(card.word)) return null;
	const right = BOTH[card.word] ?? stressedSyllables(card.headword);
	const meaning = card.glosses[0];
	// "alternative form of вчи́тель" would give the answer away, and tells a learner nothing
	if (!right.length || !meaning || meaning !== unstressed(meaning)) return null;
	return {
		id: wordId(card.word), kind: 'word', text: card.headword, right, meaning, word: card.word, audio: card.audio_url
	};
}

function formQuestion({ base, text, form, meaning }: NounForm): Question {
	const word = unstressed(base);
	return { id: `${form}:${word}`, kind: 'form', text, right: stressedSyllables(text), meaning, word, form, base, audio: null };
}

function meaningQuestion(asked: Reading, other: Reading): Question {
	return {
		id: `meaning:${asked.text}`, kind: 'meaning', text: asked.text, right: stressedSyllables(asked.text),
		meaning: asked.meaning, word: unstressed(asked.text), other, audio: null
	};
}

export const FORM_QUESTIONS: readonly Question[] = NOUN_FORMS.map(formQuestion);
export const MEANING_QUESTIONS: readonly Question[] = PAIRS.flatMap(([a, b]) => [meaningQuestion(a, b), meaningQuestion(b, a)]);

/** Whether a form has its stress on another syllable than the dictionary form. */
export const moved = (question: Question): boolean => question.base !== undefined && stressMoved(question.base, question.text);

/**
 * A round: two nouns whose stress moves, two whose stress stays, one word
 * told from another by its stress, and the rest `words`. Where these are too
 * few, as when the cards could not be fetched, more nouns take their places.
 * No word is asked twice in one round, not even in another form.
 */
export function planRound(words: readonly Question[], progress: Progress, random: Random): Question[] {
	const chosen: Question[] = [];
	const used = new Set<string>();
	const take = (from: readonly Question[], many: number) => {
		for (const question of inTurn(from, ({ id }) => id, progress, random)) {
			if (many <= 0) return;
			if (used.has(question.word)) continue;
			used.add(question.word);
			chosen.push(question);
			many -= 1;
		}
	};
	take(FORM_QUESTIONS.filter(moved), MOVING);
	take(FORM_QUESTIONS.filter((question) => !moved(question)), STAYING);
	take(MEANING_QUESTIONS, MEANINGS);
	// In the order given (wordsToAsk)
	for (const question of words) {
		if (chosen.length >= ROUND) break;
		if (used.has(question.word)) continue;
		used.add(question.word);
		chosen.push(question);
	}
	take(FORM_QUESTIONS, ROUND - chosen.length);
	for (let i = chosen.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[chosen[i], chosen[j]] = [chosen[j], chosen[i]];
	}
	return chosen;
}

/** One letter of the word on show; `syllable` for a vowel, which can be tapped. */
export interface Letter {
	letter: string;
	syllable: number | null;
}

/** The letters of a word without its marks, its vowels numbered from 0. */
export function lettersOf(text: string): Letter[] {
	let syllable = 0;
	return [...unstressed(text.normalize('NFC'))].map((letter) => ({
		letter, syllable: syllables(letter) ? syllable++ : null
	}));
}

/** The word with its stress on the syllable given: `markedAt('вода', 1)` is вода́. */
export const markedAt = (text: string, syllable: number): string =>
	lettersOf(text).map((each) => each.letter + (each.syllable === syllable ? '\u0301' : '')).join('');

