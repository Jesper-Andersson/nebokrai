// The levelled path: six named stages from the letters to reading, each a few
// things to have done, worked out from what the learner already has: the
// letters (alphabet/drill.ts), the decks of common words (review/decks.ts),
// the grammar lessons (practice/lessons.ts), every one of them on a stage, the
// coverage figure (coverage.ts) and the stories marked as read
// (review/progress.ts).
//
// Nothing is ever locked: a stage is a summary and a next step, not a gate.
// A placement test (placement.ts) moves where the learner starts, never what
// they have: a start of 1,001 counts the first thousand words of the decks as
// had for the stages, without making a card for any of them.
//
// An input that is missing drops its criterion, so the path works on a
// database without the stories' tables: without `texts` the stories are left
// out and every stage can still be reached. A stage once reached stays reached
// (`reached`, kept by the caller): a card that slips shows as needing review,
// it does not take the stage away.
//
// Pure: no Svelte, no storage, so `npm test` runs it (tests/path.test.ts).
import { coverage, milestones, type CoverageTable } from './coverage.ts';
import { readsLetters } from './learn/start.ts';
import { lessonHref } from './practice/intros.ts';
import { LESSONS, lessonRows, type LessonGroup } from './practice/lessons.ts';
import { cardKey, type Point } from './practice/points.ts';
import { stateOf as pointState, wantsAgain, type PointState } from './practice/round.ts';
import { COMMON_DECKS, type CommonDeckId } from './review/decks.ts';
import type { ReviewCard } from './review/fsrs.ts';

export const STAGE_IDS = ['letters', 'first-words', 'everyday', 'getting-around', 'conversations', 'reading'] as const;
export type StageId = (typeof STAGE_IDS)[number];

/** How many of a deck's words are known, of how many. */
export interface DeckCount {
	known: number;
	/** Begun and not known yet. */
	learning?: number;
	total: number;
}

/** A lesson as the path needs it: lessonRows (practice/lessons.ts) gives these fields. */
export interface PathLesson {
	id: string;
	group: LessonGroup;
	/** Its place in its group's list, from 1. */
	n: number;
	/** `again`: held after one round, and wants another on another day (round.ts wantsAgain). */
	points: readonly { state: PointState; again?: 'now' | 'tomorrow' | null }[];
	/** Passed in the placement test: done without a card. */
	placed?: boolean;
}

/**
 * A text read, by the reading feature: its Storybooks level, 1 (easiest) to 5
 * (texts.ts). Stories have no frequency band: every level needed the same one.
 */
export interface TextRead {
	level: number;
	/** When it was marked as read (ms), where that is known. */
	at?: number;
}

export interface PathInput {
	/** Letters known (alphabet/drill.ts knownAmong) of the 33, and whether the learner said they read Cyrillic. */
	letters: { known: number; total: number; skipped: boolean };
	/** Known words of each deck of common words (deckCounts). A deck not given counts as none known. */
	decks: Partial<Record<CommonDeckId, DeckCount>>;
	/** Where new common words start, from the placement test: 1 when there was none. */
	start: number;
	/** The grammar lessons that have sentences, in order. */
	lessons: readonly PathLesson[];
	/** The texts read; missing while there are no stories, which drops their criteria. */
	texts?: readonly TextRead[];
	/** The share of everyday Ukrainian the known words cover, 0 to 1 (coverage.ts); missing drops it. */
	coverage?: number;
	/** The same learner by what they had begun before GRAMMAR_FROM, while there is any. */
	earlier?: PathInput;
}

export type CriterionKind = 'letters' | 'deck' | 'lessons' | 'texts' | 'coverage';

/** One thing a stage asks for, with how far along it is and where to go to do it. */
export interface Criterion {
	kind: CriterionKind;
	/** For a deck, its id; for lessons, the stage's. */
	key: string;
	have: number;
	need: number;
	done: boolean;
	href: string;
	/** For a deck, how many more of its words are being learnt. */
	learning?: number;
	/** For lessons, the first not yet done, by id: what the next step opens. */
	lesson?: string;
	/** For that lesson, when all it wants is a second round: whether it can be had now or only tomorrow. */
	again?: 'now' | 'tomorrow';
}

export interface Stage {
	id: StageId;
	/** From 1, kept for reference beside the name. */
	n: number;
	criteria: Criterion[];
	/** Every criterion is done now. */
	met: boolean;
	/** Met now or before, or a later stage is. */
	reached: boolean;
}

export interface Path {
	stages: Stage[];
	/** The furthest stage reached, or null before the first. */
	current: StageId | null;
	/**
	 * The stage after it and its first criterion not yet done: the one next step. One that can only go on
	 * tomorrow stands back for the others. Null at the end.
	 */
	next: { stage: StageId; criterion: Criterion } | null;
}

// --- The stages ---
//
// Words are counted per deck: common-500 is places 1–500, common-1000 501–1000,
// common-2000 1001–2000. The coverage thresholds sit a little below what the
// words the stage asks for (with those of the stages before it) would cover if
// they were the commonest ones, measured on nebokrai.db with milestones() on
// 2026-11-17: 675 words (500 × 85% + 500 × 50%, Getting around) cover 79.6%,
// and 1,625 (+ 500 × 80% + 1,000 × 80%, Reading) about 88%. Known words are
// rarely exactly the commonest, hence the margin; tests/path.test.ts keeps it
// under six points.

type Need =
	| { kind: 'letters' }
	| { kind: 'deck'; deck: CommonDeckId; share: number }
	| { kind: 'deck-count'; deck: CommonDeckId; words: number }
	/** The lessons of the stage and of those before it (STAGE_LESSONS). */
	| { kind: 'lessons' }
	/** `count` texts read at `level` or a harder one: an easy story is no proof of reading a hard one. */
	| { kind: 'texts'; level: number; count: number }
	| { kind: 'coverage'; share: number };

export const STAGE_NEEDS: Readonly<Record<StageId, readonly Need[]>> = {
	letters: [{ kind: 'letters' }],
	'first-words': [
		{ kind: 'deck-count', deck: 'common-500', words: 100 },
		{ kind: 'lessons' }
	],
	everyday: [
		{ kind: 'deck', deck: 'common-500', share: 0.6 },
		{ kind: 'lessons' },
		{ kind: 'texts', level: 1, count: 1 }
	],
	'getting-around': [
		{ kind: 'deck', deck: 'common-500', share: 0.85 },
		{ kind: 'deck', deck: 'common-1000', share: 0.5 },
		{ kind: 'lessons' },
		// Three stories of any level, the easiest included
		{ kind: 'texts', level: 1, count: 3 },
		{ kind: 'coverage', share: 0.75 }
	],
	conversations: [
		{ kind: 'deck', deck: 'common-1000', share: 0.8 },
		{ kind: 'deck', deck: 'common-2000', share: 0.4 },
		{ kind: 'lessons' },
		// Level 3 and above: longer stories, longer sentences (18 of the 29)
		{ kind: 'texts', level: 3, count: 3 }
	],
	reading: [
		{ kind: 'deck', deck: 'common-2000', share: 0.8 },
		{ kind: 'lessons' },
		{ kind: 'coverage', share: 0.85 },
		// Level 4 and above (6 of the 29)
		{ kind: 'texts', level: 4, count: 3 }
	]
};

/**
 * The lessons new at each stage, in the order they are met there: that of
 * LESSONS, but for the first lesson of verbs' patterns, which comes early.
 *
 * Until 2026-12-24 the stages asked only for the cases after prepositions and
 * the verbs' patterns, 20 lessons of 44. The present, the past and the future,
 * the genders and the plurals were on no stage: a learner could reach the last
 * one and never be told of them. Every lesson is on one stage now, and
 * tests/path.test.ts fails for a new lesson that is on none.
 *
 * Where a stage ends is a judgement. The 2024 state standard has the genders,
 * the plural and the plain accusative at A1, and longer sentences after them.
 */
export const STAGE_LESSONS: Readonly<Record<StageId, readonly string[]>> = {
	letters: [],
	'first-words': ['where', 'where-to', 'present-tense', 'verb-stems', 'past-tense', 'noun-gender'],
	everyday: ['possessives', 'calling-people', 'who-whom', 'plurals', 'objects', 'adjectives', 'pronouns', 'there-is-no', 'with-from'],
	'getting-around': ['numbers', 'future-tense', 'commands', 'comparisons', 'aspect', 'motion', 'for-about', 'gov-na-acc'],
	conversations: [
		'before-after', 'around', 'above-below',
		...LESSONS.filter(({ id, group }) => group === 'government' && id !== 'gov-na-acc').map(({ id }) => id),
		'motion-prefixes'
	],
	reading: [
		'relative', 'conditions', 'that-and-so-that', 'participles', 'verbal-adverbs', 'because-although', 'ones-own',
		'nobody-somebody', 'numbers-in-cases'
	]
};

/** The lessons of a stage and of those before it, the first met first. */
const lessonsUpTo = (id: StageId): string[] =>
	STAGE_IDS.slice(0, STAGE_IDS.indexOf(id) + 1).flatMap((stage) => STAGE_LESSONS[stage]);

/**
 * Whoever began before this may have reached a stage by the lessons it asked
 * for then (EARLIER_LESSONS), and keeps it: the new ones are asked at the stage
 * they are working towards. PathCard keeps the stages reached in the browser it
 * is seen in, and another device or the search page would have sent them back.
 * A little after the change went live, which costs nothing: no stage is reached
 * in a few days but through the placement test.
 */
export const GRAMMAR_FROM = Date.UTC(2027, 0, 1);

/** How many lessons of the two groups each stage asked for until then. */
const EARLIER_LESSONS: Readonly<Record<StageId, Partial<Record<LessonGroup, number>>>> = {
	letters: {},
	'first-words': { preposition: 2 },
	everyday: { preposition: 5 },
	'getting-around': { preposition: 7, government: 1 },
	conversations: { preposition: 99, government: 99 },
	reading: {}
};

// `start`: straight to the first card. Without it the step led to a page with a second Start
const DECK_HREF = (deck: CommonDeckId) => `/review?deck=${deck}&start`;

/** The words of a deck before `start`: had through the placement test, without cards. */
function placedIn(deck: CommonDeckId, start: number): number {
	const { from, to } = COMMON_DECKS.find((d) => d.id === deck)!;
	return Math.max(0, Math.min(start - 1, to) - from + 1);
}

const held = ({ state }: { state: PointState }) => state === 'learning' || state === 'known';

/** A lesson is done when every rule in it is being learnt or known and has held on a second day, or the test placed it. */
export function lessonDone(lesson: PathLesson): boolean {
	return !!lesson.placed || lesson.points.every((point) => held(point) && !point.again);
}

/** For a lesson whose rules all hold and that only wants a second round: when. Now, if any of them can be had now. */
function againOf(lesson: PathLesson): 'now' | 'tomorrow' | undefined {
	if (lessonDone(lesson) || !lesson.points.every(held)) return undefined;
	return lesson.points.some(({ again }) => again === 'now') ? 'now' : 'tomorrow';
}

/** The lessons the placement test asks about. It says nothing of the others. */
const TESTED: ReadonlySet<string> = new Set(
	LESSONS.filter(({ group }) => group === 'preposition' || group === 'government').map(({ id }) => id));

/**
 * The lessons that do not hold a learner back, though they are not done: those
 * the placement test does not ask about, at the stages where every lesson it
 * does ask was passed. Without this a perfect test ended at the first words,
 * waiting for the present tense. They are still offered, after the others
 * (nextLesson).
 */
function waived(input: PathInput): Set<string> {
	const row = new Map(input.lessons.map((lesson) => [lesson.id, lesson]));
	const out = new Set<string>();
	for (const id of STAGE_IDS) {
		const asked = lessonsUpTo(id).filter((lesson) => TESTED.has(lesson) && row.has(lesson));
		if (!asked.length) continue;
		if (!asked.every((lesson) => row.get(lesson)!.placed)) break;
		for (const lesson of STAGE_LESSONS[id]) if (!TESTED.has(lesson)) out.add(lesson);
	}
	return out;
}

/** The lessons named that have sentences in this database, in the order named. */
const rowsOf = (ids: readonly string[], input: PathInput): PathLesson[] =>
	ids.flatMap((id) => input.lessons.find((lesson) => lesson.id === id) ?? []);

/** The lessons still open at a stage: its own first, then what an earlier one has come to ask since the learner passed it. */
function openAt(id: StageId, input: PathInput): PathLesson[] {
	const own = STAGE_LESSONS[id];
	return rowsOf([...own, ...lessonsUpTo(id).filter((lesson) => !own.includes(lesson))], input).filter((lesson) => !lessonDone(lesson));
}

/**
 * The lesson to offer today to a learner working towards `id`: the next of the
 * stage, or with those done the next of the stages after it, so that the
 * grammar goes on while the words are still being learnt. Until 2026-12-24 it
 * stopped there: a stage's words take about a month, its two or three lessons a
 * few days. Null when nothing is left that can be had today.
 */
export function nextLesson(id: StageId, input: PathInput): { id: string; href: string } | null {
	const later = STAGE_IDS.slice(STAGE_IDS.indexOf(id) + 1).flatMap((stage) => STAGE_LESSONS[stage]);
	const open = [...openAt(id, input), ...rowsOf(later, input).filter((lesson) => !lessonDone(lesson))]
		.filter((lesson) => againOf(lesson) !== 'tomorrow');
	const last = waived(input);
	const next = open.find((lesson) => !last.has(lesson.id)) ?? open[0];
	return next ? { id: next.id, href: lessonHref(next, input.lessons) } : null;
}

function criterion(need: Need, input: PathInput, stage: StageId): Criterion | null {
	switch (need.kind) {
		case 'letters': {
			const { known, total } = input.letters;
			const done = readsLetters(input.letters, input.start);
			return { kind: 'letters', key: 'letters', have: done ? total : known, need: total, done, href: '/alphabet' };
		}
		case 'deck':
		case 'deck-count': {
			const { from, to } = COMMON_DECKS.find((d) => d.id === need.deck)!;
			const size = to - from + 1;
			const count = input.decks[need.deck];
			const total = count?.total || size;
			const wanted = need.kind === 'deck' ? Math.ceil(total * need.share) : need.words;
			// Known through cards or placed by the test, whichever is more: the
			// placed words have no cards, and cards begun before a placement still count
			const have = Math.min(Math.max(count?.known ?? 0, placedIn(need.deck, input.start)), total);
			return { kind: 'deck', key: need.deck, have, need: wanted, done: have >= wanted, href: DECK_HREF(need.deck), learning: count?.learning ?? 0 };
		}
		case 'lessons': {
			// A lesson with no sentences in this database is not shown, so not asked for either
			const past = waived(input);
			const asked = rowsOf(lessonsUpTo(stage), input).filter((lesson) => lessonDone(lesson) || !past.has(lesson.id));
			if (!asked.length) return null;
			const done = asked.filter(lessonDone);
			const open = openAt(stage, input).filter((lesson) => !past.has(lesson.id));
			// Not the one just practised, while another can be begun today
			const first = open.find((lesson) => againOf(lesson) !== 'tomorrow') ?? open[0];
			const again = first && againOf(first);
			return {
				kind: 'lessons', key: stage, have: done.length, need: asked.length,
				done: done.length === asked.length, href: first ? lessonHref(first, input.lessons) : '/practice',
				...(first ? { lesson: first.id } : {}), ...(again ? { again } : {})
			};
		}
		case 'texts': {
			if (!input.texts) return null;
			// Nobody placed past the 2,000 commonest words is held back by a story for
			// beginners: a perfect test ended at "Everyday", waiting for twenty words of one
			const past = need.level === 1 && input.start > COMMON_DECKS[COMMON_DECKS.length - 1].to;
			const have = past ? need.count : Math.min(input.texts.filter((text) => text.level >= need.level).length, need.count);
			return { kind: 'texts', key: String(need.level), have, need: need.count, done: have >= need.count, href: `/read?level=${need.level}` };
		}
		case 'coverage': {
			if (input.coverage === undefined) return null;
			// In whole percents, as the page shows it
			const have = Math.floor(input.coverage * 100 + 1e-9);
			const wanted = Math.round(need.share * 100);
			// Coverage grows as words become known: reviewing is the way to it
			return { kind: 'coverage', key: 'coverage', have, need: wanted, done: have >= wanted, href: '/review' };
		}
	}
}

/** The furthest stage reached before GRAMMAR_FROM by what the stages asked for until then, as an index; -1 for none. */
function reachedEarlier(input: PathInput | undefined): number {
	if (!input) return -1;
	const met = STAGE_IDS.map((id) =>
		STAGE_NEEDS[id].every((need) => need.kind === 'lessons' || (criterion(need, input, id)?.done ?? true))
		&& Object.entries(EARLIER_LESSONS[id]).every(([group, count]) =>
			input.lessons.filter((lesson) => lesson.group === group && lesson.n <= count).every(lessonDone)));
	const missed = met.indexOf(false);
	return (missed < 0 ? met.length : missed) - 1;
}

/**
 * The path as it stands. `reached` are the stages reached before, as the
 * caller keeps them. The stages build on each other: the current stage is the
 * end of the unbroken run of stages met now or reached before, so a learner
 * placed past every deck still meets the verbs' lessons at Getting around
 * rather than being shown at Reading. Every stage before the current one counts
 * as reached.
 */
export function pathOf(input: PathInput, reached: readonly string[] = []): Path {
	const built = STAGE_IDS.map((id, i) => {
		const criteria = STAGE_NEEDS[id].map((need) => criterion(need, input, id)).filter((c): c is Criterion => c !== null);
		return { id, n: i + 1, criteria, met: criteria.every((c) => c.done) };
	});
	// A stage reached before carries every stage up to it
	const kept = Math.max(reachedEarlier(input.earlier), ...built.map((stage, i) => (reached.includes(stage.id) ? i : -1)));
	let furthest = -1;
	for (const [i, stage] of built.entries()) {
		if (!(stage.met || i <= kept)) break;
		furthest = i;
	}
	const stages = built.map((stage, i) => ({ ...stage, reached: i <= furthest }));
	const after = stages[furthest + 1];
	const left = after?.criteria.filter((c) => !c.done) ?? [];
	const step = left.find((c) => c.again !== 'tomorrow') ?? left[0];
	return {
		stages,
		current: furthest >= 0 ? stages[furthest].id : null,
		// The stage after the current one is not met, so it has a criterion not done
		next: after ? { stage: after.id, criterion: step ?? after.criteria[0] } : null
	};
}

/** The stages reached, to keep for next time: those of `path`, with what was kept before. */
export function reachedStages(path: Path, before: readonly string[] = []): StageId[] {
	return STAGE_IDS.filter((id) => before.includes(id) || path.stages.some((stage) => stage.id === id && stage.reached));
}

/**
 * The known words of each deck of common words, counted as the Learn page's
 * vocabulary card counts them (stateOf: 21 days' stability is known). A deck
 * not yet fetched is left out, and `pathOf` takes it as none known.
 */
export function deckCounts(
	cards: ReadonlyMap<string, ReviewCard>, common: ReadonlyMap<string, readonly string[]>, now: number
): Partial<Record<CommonDeckId, DeckCount>> {
	const counts: Partial<Record<CommonDeckId, DeckCount>> = {};
	for (const { id } of COMMON_DECKS) {
		const words = common.get(id);
		if (!words) continue;
		const states = words.map((word) => pointState(cards.get(word), now));
		const known = states.filter((state) => state === 'known').length;
		const learning = states.filter((state) => state !== 'known' && state !== 'new').length;
		counts[id] = { known, learning, total: words.length };
	}
	return counts;
}

/**
 * The coverage to give `pathOf`: the learner's own, or what the words before
 * the placement start would cover (`milestones` in coverage.ts, given as
 * `placedShare`), whichever is more.
 */
export const pathCoverage = (own: number, placedShare = 0): number => Math.max(own, placedShare);

/**
 * The stage the learner is working towards, for the path card: the one after
 * the current, or the last when every stage is reached.
 */
export function workingStage(path: Path): Stage {
	const at = path.current ? STAGE_IDS.indexOf(path.current) + 1 : 0;
	return path.stages[Math.min(at, path.stages.length - 1)];
}

/**
 * Whether the learner is working towards one of the first two stages, the
 * letters or the first words: where /learn leads with the path rather than
 * with the next grammar lesson (learn/start.ts showsPath).
 */
export const atStart = (path: Path): boolean => {
	const id = workingStage(path).id;
	return id === 'letters' || id === 'first-words';
};

/**
 * Whether it is grammar, and not words, that keeps the learner at a stage: its
 * words are had and a lesson is the next thing to do. The placement test could
 * say "1,000–2,000 words" and /learn then "First words", with no word of why.
 */
export function grammarHolds(stage: Stage): boolean {
	const words = stage.criteria.filter((c) => c.kind === 'deck');
	const first = stage.criteria.find((c) => !c.done);
	return words.length > 0 && words.every((c) => c.done) && first?.kind === 'lessons' && first.again !== 'tomorrow';
}

/** What the pages hold, as `learnerInput` needs it. */
export interface LearnerState {
	cards: ReadonlyMap<string, ReviewCard>;
	/** The decks of common words fetched so far. */
	common: ReadonlyMap<string, readonly string[]>;
	/** The coverage table, once fetched; without it the coverage criteria are left out. */
	frequency: CoverageTable | null;
	letters: PathInput['letters'];
	start: number;
	/** The grammar rules that have sentences. */
	offered: readonly string[];
	placed: ReadonlySet<string>;
	/** The stories read, or null on a site that has none: they are then not asked for. */
	texts: readonly TextRead[] | null;
	/** When the placement test in force was taken (ms). */
	placedAt?: number;
	now: number;
}

/** The path's input from what /learn and /placement hold. */
export function learnerInput(state: LearnerState): PathInput {
	const input = inputOf(state);
	const before = new Map([...state.cards].filter(([, card]) => card.added_at < GRAMMAR_FROM));
	const test = (state.placedAt ?? Infinity) < GRAMMAR_FROM;
	if (!before.size && !test) return input;
	return {
		...input,
		// Without the coverage, which the stage's words nearly make by themselves
		earlier: inputOf({
			...state, cards: before, frequency: null, start: test ? state.start : 1, placed: test ? state.placed : new Set(),
			texts: state.texts && state.texts.filter(({ at }) => (at ?? 0) < GRAMMAR_FROM)
		})
	};
}

function inputOf(state: LearnerState): PathInput {
	const { cards, common, frequency, letters, start, offered, placed, texts, now } = state;
	const card = (point: Point) => cards.get(cardKey(point.id));
	return {
		letters,
		decks: deckCounts(cards, common, now),
		start,
		lessons: lessonRows(offered, (point) => pointState(card(point), now), placed).map((lesson) => ({
			...lesson,
			points: lesson.points.map((each) => ({ ...each, again: wantsAgain(card(each.point), now) }))
		})),
		...(texts ? { texts } : {}),
		...(frequency
			? {
					coverage: pathCoverage(
						coverage(frequency, cards, now).known, start > 1 ? milestones(frequency, [start - 1])[0] : 0)
				}
			: {})
	};
}
