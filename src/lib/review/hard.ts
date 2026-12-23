// The words a learner keeps forgetting, and an extra round of them
// (/review/hard). Nothing in here changes a card: the round is practice on top
// of the schedule, and the schedule goes on as though it had not been.
//
// What is evidence:
// - Recalling a word right once and leaving it for the day. Words recalled
//   once in each of three sessions on different days were remembered a week
//   later at 68%; recalled three times in one session, at 26% (the review at
//   https://journals.sagepub.com/doi/full/10.1177/09637214221100484). The
//   extra gain from more recalls on the first day was mostly gone after a few
//   sessions of relearning, each of which asked for one right answer
//   (https://link.springer.com/10.3758/s13421-016-0606-y). For Japanese
//   learners of English five or seven recalls in a session beat one, but one
//   gave the most for the time it took (Nakata,
//   https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/does-repeated-practice-make-perfect-the-effects-of-withinsession-repeated-retrieval-on-second-language-vocabulary-learning/F14BA8A576CD2563D14CEA46E35D842E,
//   read as its abstract). So a round ends when each word has been got once,
//   and its end sends the learner back tomorrow, not round again.
// - A missed word goes to the very end. Swahili words practised with all the
//   others between were remembered better a week later than those practised in
//   short blocks (https://link.springer.com/article/10.3758/s13421-012-0200-x).
// - The sentence is on the back only. A telling context helped people
//   understand a new word, but having to recall its meaning made them remember
//   it (van den Broek and others, https://forms.mpi.nl/node/42032, the abstract).
//
// What is advice: that a word forgotten again and again needs something new to
// hold on to, more than it needs repeating (the Anki manual,
// https://docs.ankiweb.net/leeches.html, and SuperMemo's rules,
// https://www.supermemo.com/en/archives1990-2015/articles/20rules). Hence the
// sentence, the way to the word's page and the line at the end.
//
// What is a guess: the numbers below. Anki calls a card a leech at eight
// lapses; three is when it can still be helped before it has cost that much.
// Asking from Ukrainian to the meaning is what the flashcards do with words
// this young; no study was found of which way round helps a word often forgotten.
//
// No Svelte, so `npm test` runs this file.
import type { ReviewCard } from './fsrs.ts';

/** Forgotten this many times once known, a word is one the learner keeps forgetting. */
export const HARD_LAPSES = 3;
/** Days a word must be expected to hold before it is known after all: as on the map of rules (KNOWN_DAYS, practice/round.ts). */
export const HARD_UNTIL_DAYS = 21;
/** With fewer such words than this the flashcards offer no round: there would be next to nothing between a miss and its return. */
export const HARD_OFFER = 4;
/** The most words in one round. */
export const HARD_ROUND = 10;

/**
 * The words of `words` (every deck not paused, reviewWords in decks.ts) that
 * are forgotten again and again and not known yet, the worst first: the most
 * often forgotten, then the one that holds the shortest. A word that is due
 * is left to the flashcards: gone over here a few minutes before, it would be
 * answered "Good" there from fresh memory and put off for too long.
 */
export function hardWords(cards: ReadonlyMap<string, ReviewCard>, words: Iterable<string>, now: number): string[] {
	return [...new Set(words)]
		.flatMap((word) => cards.get(word) ?? [])
		.filter((card) => card.lapses >= HARD_LAPSES && card.stability < HARD_UNTIL_DAYS && card.due > now)
		.sort((a, b) => b.lapses - a.lapses || a.stability - b.stability)
		.map((card) => card.word);
}

export interface HardRound {
	/** The first is the one asked; a missed one joins the end again. */
	queue: readonly string[];
	total: number;
	/** The words missed at least once, in the order they were. */
	missed: readonly string[];
}

/** A round of the first of `words`, those `asked` already on this visit left out. */
export function hardRound(words: readonly string[], asked: ReadonlySet<string> = new Set()): HardRound {
	const queue = words.filter((word) => !asked.has(word)).slice(0, HARD_ROUND);
	return { queue, total: queue.length, missed: [] };
}

/** The round after an answer: a word got is done, a word missed is asked again after all the others. */
export function answered(round: HardRound, got: boolean): HardRound {
	const [first, ...rest] = round.queue;
	if (first === undefined) return round;
	return {
		...round,
		queue: got ? rest : [...rest, first],
		missed: got || round.missed.includes(first) ? round.missed : [...round.missed, first]
	};
}
