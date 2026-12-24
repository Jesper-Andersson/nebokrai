// A round of the look-alikes (/look-alikes): ten sentences, each with one word
// marked, and four meanings to pick from. One is right, and one is what the
// word would mean in the language the learner knows.
//
// Why a sentence and not the bare pair: of three kinds of words met while
// reading, those that look like a word already known but mean another thing were
// learnt the least, and gained the most from a telling context
// (https://www.cambridge.org/core/product/B5305384F8C944F38A1B132134AA176E/core-reader).
// That a third Slavic language is understood by context, and misunderstood
// where it is thin, is from a test of such listeners
// (https://www.degruyterbrill.com/document/doi/10.1524/slaw.2009.0013/html,
// read as its abstract). No study of this exercise, or of Ukrainian learnt
// after Russian or Polish, was found (2026-12-22). The number ten and the
// choice of the other two meanings are guesses.
//
// Whatever is random is an argument. No Svelte, so `npm test` runs this file.
import { unmarked } from './notes.ts';
import { LOOK_ALIKES, type Known, type LookAlike, type Part } from './words.ts';

export const ROUND = 10;

export interface Round {
	/** The first is the one asked; a missed one joins the end again. */
	queue: LookAlike[];
	total: number;
	missed: LookAlike[];
}

function shuffled<T>(list: readonly T[], random: () => number): T[] {
	const out = [...list];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** The words for a learner who knows this language. */
export const alikesFor = (known: Known): LookAlike[] => LOOK_ALIKES.filter((each) => each[known]);

/** What a word of the list is found by (find.ts): itself, the other language's word, also typed without Polish letters, and what each means. */
export function textsOf(each: LookAlike, known: Known): string[] {
	const { word, means, say } = each[known]!;
	return [each.word, each.means, word, unmarked(word), means, say];
}

/** Ten words, of the whole list or of one `part`, those not `asked` before on this visit first. */
export function planRound(known: Known, asked: ReadonlySet<string>, random: () => number, part?: Part): Round {
	const all = shuffled(alikesFor(known).filter((each) => !part || each.part === part), random);
	const queue = shuffled(
		[...all.filter((each) => !asked.has(each.word)), ...all.filter((each) => asked.has(each.word))].slice(0, ROUND), random);
	return { queue, total: queue.length, missed: [] };
}

/** The round after an answer: a miss is asked again at the end, until it is right. */
export function answered(round: Round, right: boolean): Round {
	const [first, ...rest] = round.queue;
	return {
		...round,
		queue: right ? rest : [...rest, first],
		missed: right || round.missed.includes(first) ? round.missed : [...round.missed, first]
	};
}

/** Four meanings in a random order: the right one, the other language's, and two of other words. */
export function choices(asked: LookAlike, known: Known, random: () => number): string[] {
	const verb = (means: string) => means.startsWith('to ');
	const own = [asked.means, asked[known]!.means];
	// "to consider, to think" is no wrong answer beside "to think, to suppose"
	const said = new Set(own.flatMap((means) => means.split(', ')));
	// A verb among nouns would be told by its "to"
	const others = [...new Set(LOOK_ALIKES.map((each) => each.means))]
		.filter((means) => !means.split(', ').some((one) => said.has(one)) && verb(means) === verb(asked.means));
	const [first, ...rest] = shuffled(others, random);
	// Nor do the two others share a meaning: "to think, to suppose" beside "to consider, to think"
	// shows that neither is the answer
	const taken = new Set(first.split(', '));
	const second = rest.find((means) => !means.split(', ').some((one) => taken.has(one)))!;
	return shuffled([...own, first, second], random);
}

/** A sentence in three: before the word asked, the word, and after it. */
export function parts(sentence: string): [string, string, string] {
	const [, before, word, after] = /^([^[]*)\[([^\]]+)\](.*)$/.exec(sentence)!;
	return [before, word, after];
}
