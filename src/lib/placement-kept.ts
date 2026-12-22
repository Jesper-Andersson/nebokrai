// A placement test that is not finished, kept in this browser.
//
// The test is up to 110 questions, and until 2026-12 the answers were only in
// the page: a reload, a phone that dropped the tab, or one failed request at
// the end threw all of them away, and "Try again" drew a new test. Now every
// answer is written down as it is given, and the start screen offers to go on.
//
// The questions are kept with the answers, as each test is drawn anew.
import type { GrammarResult, WordAnswer, WordScore } from './placement.ts';
import { pointOf } from './practice/points.ts';
import type { Gap } from './practice/round.ts';

export const KEPT_KEY = 'placement-test';
/** Raised when what is kept, or a sentence of it (Gap), changes its shape: an older test is then forgotten. */
const VERSION = 1;
/** After a fortnight a learner may know other words than when they began. */
export const KEPT_MS = 14 * 24 * 60 * 60 * 1000;

export interface TestItem {
	lesson: string;
	gap: Gap;
}

export interface KeptTest {
	/** When it was last answered (ms). */
	at: number;
	/** The account it was taken in, or null while logged out. */
	owner: string | null;
	words: string[];
	items: TestItem[];
	answers: WordAnswer[];
	results: GrammarResult[];
	/** The place in `items` of the next to ask; past the last when all are answered. */
	next: number;
	/** The words' score, once the server has given it. */
	score: WordScore | null;
}

/** Asked for each time, and inside a try: where storage is blocked, naming `localStorage` is itself an error. */
type Store = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const listOf = <T>(x: unknown, is: (item: Record<string, unknown>) => boolean): x is T[] =>
	Array.isArray(x) && x.every((item) => isObject(item) && is(item));

/** Read a kept test; null when there is none, it is too old, or any of it cannot be used. */
export function parseKept(value: unknown, now: number): KeptTest | null {
	if (!isObject(value) || value.v !== VERSION) return null;
	const { at, owner, words, items, answers, results, next, score } = value;
	if (typeof at !== 'number' || now - at > KEPT_MS) return null;
	if (owner !== null && typeof owner !== 'string') return null;
	if (!Array.isArray(words) || !words.length || !words.every((word) => typeof word === 'string')) return null;
	// A sentence whose rule the site no longer has could not be shown
	if (!listOf<TestItem>(items, ({ lesson, gap }) =>
		typeof lesson === 'string' && isObject(gap) && typeof gap.uk === 'string' && typeof gap.point === 'string' && !!pointOf(gap.point)
	)) return null;
	if (!listOf<WordAnswer>(answers, ({ word, yes }) => typeof word === 'string' && typeof yes === 'boolean')) return null;
	if (!answers.length || answers.length > words.length) return null;
	if (!listOf<GrammarResult>(results, ({ lesson, right }) =>
		typeof lesson === 'string' && Array.isArray(right) && right.every((r) => typeof r === 'boolean')
	)) return null;
	if (!Number.isInteger(next) || (next as number) < 0) return null;
	const scored = isObject(score) && typeof score.size === 'number' && typeof score.start === 'number' && typeof score.reliable === 'boolean';
	return {
		at, owner, words, items, answers, results, next: next as number,
		score: scored ? (score as unknown as WordScore) : null
	};
}

/**
 * The test to offer `user` (an account's id, or null while logged out). One
 * begun in an account is offered to that account alone: the next person at
 * this browser must not go on with it.
 */
export function readKept(store: Store, user: string | null, now: number): KeptTest | null {
	try {
		const kept = parseKept(JSON.parse(store().getItem(KEPT_KEY) ?? 'null'), now);
		return kept && (kept.owner === null || kept.owner === user) ? kept : null;
	} catch {
		return null; // storage blocked, or not JSON
	}
}

/** Write the test down as it stands, or forget it (null). */
export function writeKept(store: Store, kept: KeptTest | null): void {
	try {
		if (kept) store().setItem(KEPT_KEY, JSON.stringify({ v: VERSION, ...kept }));
		else store().removeItem(KEPT_KEY);
	} catch {
		// Storage blocked or full: the test goes on, and lasts as long as the page
	}
}
