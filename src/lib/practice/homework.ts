// Homework: a link that gives everybody the same ten sentences, and what a
// student sends back when they are done.
//
//   /practice?lesson=where-to&set=k7m2qx
//   /practice?rule=bez-gen&set=k7m2qx&answer=type
//
// Read as a teacher in December 2026, the practice had no such thing: two
// phones on the same link got different sentences, so "do number 4" could not
// be said, and the score was gone with the page.
//
// Nothing is stored on the site. The set is a seed the sentences are drawn
// from (/api/practice, `set`), and the result is a text the student copies and
// sends where the class already writes. A new lesson plan needs no account,
// and no pupil's marks are anybody's to keep safe. The price: a set gives other
// sentences once the dictionary's sentences have changed, so it is for this
// week's homework, not for a book; the box that makes the link says so.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import { split, type Gap, type Outcome, type Random } from './round.ts';
import { whereAnswer, type WhereAnswer } from './where.ts';

const SET = /^[a-z0-9]{4,12}$/;
/** Without 0, 1, l and o, which are misread when a set is copied by hand. */
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
const LENGTH = 6;

/** The set named in an address, or null: whatever else stands there is no set. */
export const parseSet = (text: string | null): string | null => (text && SET.test(text) ? text : null);

export const newSet = (random: Random): string =>
	Array.from({ length: LENGTH }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');

/** Numbers from 0 to 1 that are the same ones for the same seed (mulberry32, seeded by FNV-1a). */
export function seeded(seed: string): Random {
	let state = 0x811c9dc5;
	for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 0x01000193) >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** What homework is set on: a whole lesson, or one of its rules. */
export interface Homework {
	lesson?: string;
	rule?: string;
	set: string;
	/** Answered by typing; by choosing where it is not said. */
	typing: boolean;
}

export function homeworkPath({ lesson, rule, set, typing }: Homework): string {
	const params = new URLSearchParams(rule ? { rule } : { lesson: lesson ?? '' });
	params.set('set', set);
	if (typing) params.set('answer', 'type');
	return `/practice?${params}`;
}

/** One sentence of the result, as the end of the round shows it and the text to send has it. */
export interface Line {
	/** The sentence, with a line where the word is left out. */
	sentence: string;
	given: string;
	/** What was right, where the answer given was not. */
	right: string | null;
	outcome: Outcome;
}

const QUESTION: Record<WhereAnswer, string> = { where: 'де?', whereTo: 'куди?' };

export function lineOf(gap: Gap, outcome: Outcome, given: string): Line {
	const missed = outcome === 'missed';
	if (gap.kind === 'where') {
		const right = whereAnswer(gap.point);
		return {
			sentence: gap.uk, outcome, given: QUESTION[given as WhereAnswer] ?? given, right: missed ? QUESTION[right] : null
		};
	}
	if (gap.kind === 'who' && gap.roles) {
		// Which of the two does it: the pick says who the arrow starts from
		const { doer } = gap.roles;
		return {
			sentence: gap.uk, outcome, given: given === 'doer' ? doer.word : gap.word, right: missed ? doer.word : null
		};
	}
	const { before, after } = split(gap);
	return {
		sentence: `${before}___${after}`, outcome, given: bare(given) || '–', right: missed ? bare(gap.answer) : null
	};
}

/** Without stress marks, which a chat may draw beside the letter. */
const bare = (text: string) => text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').trim();

/**
 * The result as a text to send: a title, the score, a line for each sentence,
 * and the link, so that the teacher can open the same sentences.
 */
export function resultText(
	{ title, score, helped, link, lines }: { title: string; score: string; helped: string; link: string; lines: readonly Line[] }
): string {
	const rows = lines.map(({ sentence, given, right, outcome }, i) =>
		`${i + 1}. ${right === null ? '✓' : '✗'} ${sentence} ${given}${right === null ? '' : ` → ${right}`}${outcome === 'helped' ? ` (${helped})` : ''}`
	);
	return [title, score, '', ...rows, '', link].join('\n');
}
