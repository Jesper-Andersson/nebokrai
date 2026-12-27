// A round of "Listen and fill in" (/listening): which ten sentences are played,
// in what order the four words stand, and what this browser remembers. No
// Svelte, so `npm test` runs this file.
//
// Why the sentence is shown at all, and not only heard: dictation together with
// reading did more for listening than dictation by ear alone (Miao 2021, Chinese
// students of English). No good trial of this very exercise was found, so the
// page promises nothing.
import type { Random } from '../practice/round.ts';
import { tokens } from '../sentence.ts';
import { LISTENING_SENTENCES, type ListeningSentence } from './sentences.ts';

export const ROUND = 10;
export const LEVELS = [1, 2, 3] as const;
export type Level = (typeof LEVELS)[number];

/** How many words, counted from the most common, a level's sentences are made of. */
export const WORDS_OF_LEVEL: Record<Level, number> = { 1: 500, 2: 1000, 3: 2000 };

/** Where this browser keeps which sentences were heard. */
export const HEARD_KEY = 'nebokrai-listening-heard';

const STRESS = '\u0301';
const bare = (text: string) => text.replaceAll(STRESS, '');

/** The file the computer voice made (data/spoken_lines.py). */
export const soundOf = (sentence: ListeningSentence): string => `/audio/listening/${sentence.sound}`;

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** The sentence cut at its missing word, without stress marks: they would tell one form from another by eye. */
export function gapOf(sentence: ListeningSentence): { before: string; answer: string; after: string } {
	const parts = tokens(sentence.uk);
	const at = parts.findIndex((token, i) => token.word && parts.slice(0, i).filter(({ word }) => word).length === sentence.gap);
	const text = (some: typeof parts) => bare(some.map((token) => token.text).join(''));
	return { before: text(parts.slice(0, at)), answer: bare(parts[at].text), after: text(parts.slice(at + 1)) };
}

/** The missing word and the three beside it. */
export const choicesOf = (sentence: ListeningSentence, random: Random): string[] =>
	shuffled([gapOf(sentence).answer, ...sentence.others], random);

/** Ten sentences of a level: first those never heard here, then the ones heard longest ago. `heard` has the latest last. */
export function planRound(level: Level, heard: readonly number[], random: Random): ListeningSentence[] {
	const all = shuffled(LISTENING_SENTENCES.filter((each) => each.level === level), random);
	return shuffled(all.sort((a, b) => heard.indexOf(a.id) - heard.indexOf(b.id)).slice(0, ROUND), random);
}

/** The remembered sentences with this one as the latest. */
export const withHeard = (heard: readonly number[], id: number): number[] => [...heard.filter((each) => each !== id), id];

/** What was kept, read back: anything that is not a list of numbers is nothing. */
export function readHeard(kept: string | null): number[] {
	try {
		const found: unknown = JSON.parse(kept ?? '[]');
		return Array.isArray(found) ? found.filter((each) => Number.isInteger(each)) : [];
	} catch {
		return [];
	}
}

/** A round as it goes. */
export interface ListeningRound {
	/** Still to be asked; the first is the one on show. */
	queue: readonly ListeningSentence[];
	total: number;
	/** Got wrong the first time, in the order they came. */
	missed: readonly ListeningSentence[];
	/** How many were put off, one after another, since the last answer: they could not be played. */
	putOff: number;
}

export const begin = (sentences: readonly ListeningSentence[]): ListeningRound => ({ queue: sentences, total: sentences.length, missed: [], putOff: 0 });

/** Asked for the second time, after a miss. */
export const isAgain = ({ queue, missed }: ListeningRound): boolean => missed.includes(queue[0]);

/** Answered: a miss is asked once more at the end, and only once. The first answer is the one that counts. */
export function answered(round: ListeningRound, right: boolean): ListeningRound {
	const [now, ...rest] = round.queue;
	if (right || isAgain(round)) return { ...round, queue: rest, putOff: 0 };
	return { ...round, queue: [...rest, now], missed: [...round.missed, now], putOff: 0 };
}

/**
 * Could not be played: it comes again after the others. It was left out of the
 * round until 2026-12-27, and with the connection lost each press on "Next
 * sentence" took one away, until the page stood at its start without a word.
 */
export const putOff = (round: ListeningRound): ListeningRound =>
	({ ...round, queue: [...round.queue.slice(1), round.queue[0]], putOff: round.putOff + 1 });

/** When the one on show cannot be played either: none of those left can, so there is no next one to offer. */
export const isStuck = ({ queue, putOff }: ListeningRound): boolean => putOff >= queue.length - 1;

/** Ended with sentences left that could not be played: those never answered are not counted. */
export const cutShort = (round: ListeningRound): ListeningRound =>
	({ ...round, queue: [], total: round.total - round.queue.filter((each) => !round.missed.includes(each)).length });
