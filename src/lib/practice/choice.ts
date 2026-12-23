// Choosing between verbs, for the practice page (/practice): a sentence with
// its verb left out, and two to four verbs in the same form, one of which
// fits. What decides is a clue in the sentence:
//
//   Щодня він ___ газету.      чита́в / прочита́в     again and again
//   Він нарешті ___ цю книжку. чита́в / прочита́в     finished at last
//
// The sentences are written by hand, a list to a file: which of two verbs of
// a pair (aspect.ts), which verb of motion (motion.ts) and with which prefix
// (prefixes.ts). The lessons on longer sentences ask the same way for a word
// that is no verb, or for a whole clause: який (relative.ts), якщо and якби,
// що and щоб (conditions.ts), a participle (participles.ts), a verbal adverb
// (verbal-adverbs.ts), бо, тому and хоча (because.ts). So do свій (own.ts), хтось
// and ніхто (nobody.ts) and the numbers in the cases (number-cases.ts). They are not drawn from Tatoeba, because in most real
// sentences either verb is good Ukrainian and only the meaning differs; here
// each has to have a clue that leaves one. A verb is always chosen, never
// typed: to type it a learner would have to be told which verb.
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it.
import { plain } from '../search/normalize.ts';
import { ASPECT_PICKS, ASPECT_RULES } from './aspect.ts';
import { BECAUSE_PICKS, BECAUSE_RULES } from './because.ts';
import { CONDITION_PICKS, CONDITION_RULES } from './conditions.ts';
import { MOTION_PICKS, MOTION_RULES } from './motion.ts';
import { NOBODY_PICKS, NOBODY_RULES } from './nobody.ts';
import { NUMBER_CASE_PICKS, NUMBER_CASE_RULES } from './number-cases.ts';
import { OWN_PICKS, OWN_RULES } from './own.ts';
import { PARTICIPLE_PICKS, PARTICIPLE_RULES } from './participles.ts';
import { PREFIX_PICKS, PREFIX_RULES } from './prefixes.ts';
import { RELATIVE_PICKS, RELATIVE_RULES } from './relative.ts';
import { VERBAL_ADVERB_PICKS, VERBAL_ADVERB_RULES } from './verbal-adverbs.ts';
import type { Example } from './intros.ts';
import type { Gap, Random } from './round.ts';

/** A sentence written for choosing its verb. */
export interface Pick {
	/** The verb that fits in [ ], with its stress, and each clue in { }: {Щодня} він [чита́в] газету. */
	uk: string;
	en: string;
	/** The verbs that do not fit, in the same form, with stress. */
	choices: readonly string[];
	/** The dictionary form of the one that fits, then of each of `choices`, with stress. */
	words: readonly string[];
	/** Why it fits: a key of `practice.verb.why` in i18n.ts. */
	why: string;
}

/** A row of what a rule says, for its card and the lesson's page: the clues, a verb with one, and what it means. */
export interface ChoiceRule {
	/** A key of `practice.verb.when` in i18n.ts. */
	when: string;
	clues: string;
	/** The verb in [ ], as intros.ts marks it. */
	example: string;
}

const PICKS: Readonly<Record<string, readonly Pick[]>> = {
	...ASPECT_PICKS, ...MOTION_PICKS, ...PREFIX_PICKS, ...RELATIVE_PICKS, ...CONDITION_PICKS, ...PARTICIPLE_PICKS, ...VERBAL_ADVERB_PICKS,
	...BECAUSE_PICKS, ...OWN_PICKS, ...NOBODY_PICKS, ...NUMBER_CASE_PICKS
};
const RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	...ASPECT_RULES, ...MOTION_RULES, ...PREFIX_RULES, ...RELATIVE_RULES, ...CONDITION_RULES, ...PARTICIPLE_RULES, ...VERBAL_ADVERB_RULES,
	...BECAUSE_RULES, ...OWN_RULES, ...NOBODY_RULES, ...NUMBER_CASE_RULES
};

export const isChoicePoint = (point: string): boolean => point in PICKS;
export const picksOf = (point: string): readonly Pick[] => PICKS[point] ?? [];
export const choiceRules = (point: string): readonly ChoiceRule[] => RULES[point] ?? [];
export const choiceCount = (point: string): number => picksOf(point).length;

/** What a round has asked so far: how often each reason, verb and sentence. */
export type ChoiceAsked = Map<string, number>;

/**
 * A sentence for `point`: of the reason asked least so far, then of the verb
 * asked least. So a round of one rule asks both sides of it in turn, and
 * always picking the same side is right only half the time.
 */
export function drawChoice(point: string, random: Random, asked: ChoiceAsked): Gap | null {
	const all = picksOf(point);
	if (!all.length) return null;
	const times = (key: string) => asked.get(key) ?? 0;
	const least = (list: readonly Pick[], key: (pick: Pick) => string): readonly Pick[] => {
		const fewest = Math.min(...list.map((pick) => times(key(pick))));
		return list.filter((pick) => times(key(pick)) === fewest);
	};
	const sentence = (pick: Pick) => `s ${pick.uk}`;
	const why = (pick: Pick) => `${point} ${pick.why}`;
	// The verb and its partners count as one: читати and прочитати are asked about alike
	const verbs = (pick: Pick) => `v ${[...pick.words].sort().join(' ')}`;

	const from = least(least(least(all, why), sentence), verbs);
	const pick = from[Math.floor(random() * from.length)];
	for (const key of [why(pick), sentence(pick), verbs(pick)]) asked.set(key, times(key) + 1);
	return choiceGap(point, pick, random);
}

/** A sentence without its marks, where its clues stand, and the verb left out of it. */
export function readPick(uk: string): { text: string; start: number; answer: string; clues: [start: number, length: number][] } {
	let text = '';
	let start = 0;
	let answer = '';
	const clues: [number, number][] = [];
	for (const bit of uk.split(/(\[[^\]]*\]|\{[^}]*\})/)) {
		if (bit.startsWith('[')) {
			answer = bit.slice(1, -1);
			start = text.length;
			text += answer.replaceAll('́', '');
		} else if (bit.startsWith('{')) {
			clues.push([text.length, bit.length - 2]);
			text += bit.slice(1, -1);
		} else text += bit;
	}
	return { text, start, answer, clues };
}

/** The question as a round asks it, its choices in no order. */
export function choiceGap(point: string, pick: Pick, random: Random): Gap {
	const { text, start, answer, clues } = readPick(pick.uk);
	const offered = [answer, ...pick.choices].map((form, i) => ({ form, word: pick.words[i] }));
	for (let i = offered.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[offered[i], offered[j]] = [offered[j], offered[i]];
	}
	return {
		kind: 'verb',
		point,
		uk: text,
		en: pick.en,
		start,
		length: plain(answer).length,
		answer,
		also: [],
		number: 'singular',
		word: plain(pick.words[0]),
		headword: pick.words[0],
		choices: offered.map(({ form }) => form),
		words: offered.map(({ word }) => word),
		forms: offered.map(({ form }) => plain(form)),
		tatoeba_id: 0,
		clues,
		why: pick.why
	};
}

/** The examples of a lesson's page: the first sentence written for each reason, so both sides of a rule are shown. */
export function choiceExamples(points: readonly string[]): Example[] {
	return points.flatMap((point) => {
		const seen = new Set<string>();
		return picksOf(point)
			.filter(({ why }) => !seen.has(why) && seen.add(why))
			.map((pick) => {
				const { uk, en, start, length, word } = choiceGap(point, pick, () => 0);
				return { point, uk, en, start, length, word, tatoeba_id: 0 };
			});
	});
}
