// The learner's progress outside the cards, as it is stored and exchanged:
// the placement test's results, the alphabet trainer's letters, the texts
// read, the first phrases, dialogues, topics and numbers practised, the answers of the
// stress practice, the sentences built, the checks taken, and the days any of it was done on. Each is a record of its own, kept in the account as one row
// (user_progress, server/users.ts) and joined with the browser's copy by
// POST /api/review/sync, so letters learnt on a phone are known on the laptop.
//
// Records, not fields of the review settings: the settings are one blob where
// the later copy wins whole, and two browsers learning letters at once must
// both be kept.
//
// Shared by the browser and the server; no imports from SvelteKit.
import { parseProgress as parseLetters, type Mark, type Progress as Letters } from '../alphabet/drill.ts';
import { LESSONS } from '../practice/lessons.ts';
import { MAX_START } from '../placement.ts';
import { GAPS, type Practised } from '../returns.ts';
import { addDay, dayKey, dayOfKey, keyOfDay, parseDayList, type DayList } from './days.ts';

export const PROGRESS_KINDS = ['placement', 'alphabet', 'reading', 'phrases', 'dialogues', 'topics', 'numbers', 'stress', 'build', 'checks', 'practice', 'lately'] as const;
export type ProgressKind = (typeof PROGRESS_KINDS)[number];

// --- Placement ---

/** One sitting of the placement test. */
export interface PlacementResult {
	/** When it was taken (ms). */
	at: number;
	/** Words estimated known among the commonest 5,000. */
	size: number;
	/** The place new common words start from, 1 to MAX_START. */
	start: number;
	reliable: boolean;
	/** Lessons placed out, by id. */
	placed: string[];
}

export interface PlacementRecord {
	/** Newest first, at most PLACEMENT_KEPT. The first is the one in force; none when every result was undone. */
	results: PlacementResult[];
	updated_at: number;
}

/** A retake replaces the result in force, and the last three are kept. */
export const PLACEMENT_KEPT = 3;

// --- Alphabet ---

export interface AlphabetRecord {
	/** By letter, as the trainer keeps them (alphabet/drill.ts). */
	letters: Letters;
	/** The same letters written by hand. Left out until one has been practised. */
	hand?: Letters;
	/** The learner said they read Cyrillic already. */
	skipped: boolean;
	/** When every letter was last forgotten (ms), or 0: a copy older than this loses its letters. */
	cleared_at: number;
	updated_at: number;
}

// --- Reading ---

export interface TextMark {
	/** Its Storybooks level, 1 (easiest) to 5 (texts.ts): what the path asks by. */
	level: number;
	/** When it was last marked, either way (ms). */
	at: number;
	/**
	 * False once the mark was taken back. The mark stays, or the copy in the
	 * account or on another device would bring the story back as read.
	 */
	read: boolean;
}

export interface ReadingRecord {
	/** By the story's slug. */
	texts: Record<string, TextMark>;
	updated_at: number;
}

export const MAX_TEXTS = 2000;
const TEXT_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** The easiest and the hardest of the Storybooks levels. */
const TEXT_LEVELS = [1, 5] as const;

// --- First phrases and dialogues ---

/** What comes back in whole sets (returns.ts): the groups of the first phrases, the dialogues, the topics of words, the numbers' pages, or the sentences to build. */
export interface SetsRecord {
	/**
	 * By the set's id. Any id that could be one is kept: this file is part of
	 * every page, and the lists of ids would bring all their text with them.
	 */
	sets: Record<string, Practised>;
	updated_at: number;
}

const MAX_SETS = 200;
const SET_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

// --- Word stress ---

/** One question of the stress practice, by its first try the last time it was asked. */
export interface StressMark {
	at: number;
	right: boolean;
}

export interface StressRecord {
	/** By the question's id: word:вода, plural:рука (stress/round.ts Question). */
	asked: Record<string, StressMark>;
	updated_at: number;
}

export const MAX_ASKED = 1000;
const QUESTION_ID = /^[a-z]{1,16}:[^\s"\\]{1,40}$/u;

// --- The checks of the path's stages ---

/** The best result of a stage's check, and when it was reached. */
export interface CheckMark {
	at: number;
	right: number;
	total: number;
}

export interface ChecksRecord {
	/** By the stage's id (path.ts). */
	stages: Record<string, CheckMark>;
	updated_at: number;
}

const MAX_CHECKS = 20;

/** The better of two results: the larger share right, and of two alike the later. */
const betterCheck = (a: CheckMark, b: CheckMark): CheckMark => {
	const by = b.right * a.total - a.right * b.total;
	return by > 0 || (by === 0 && b.at > a.at) ? b : a;
};

// --- Days practised ---

/** The days something was finished that is no review of a card (review/days.ts DayList): they count towards the weekly goal. */
export interface PracticeRecord {
	days: DayList;
	updated_at: number;
}

export interface ProgressRecords {
	placement?: PlacementRecord;
	alphabet?: AlphabetRecord;
	reading?: ReadingRecord;
	phrases?: SetsRecord;
	dialogues?: SetsRecord;
	topics?: SetsRecord;
	numbers?: SetsRecord;
	stress?: StressRecord;
	build?: SetsRecord;
	checks?: ChecksRecord;
	practice?: PracticeRecord;
	/** The exercises that come up by turns in today's list (learn/turns.ts), each with the last day a round of it was finished. */
	lately?: SetsRecord;
}

const whole = (x: unknown, min: number, max: number): x is number =>
	Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
/** A time, never after `now`: a clock that runs ahead must not win every later comparison. */
const time = (x: unknown, now: number): number => (whole(x, 1, Number.MAX_SAFE_INTEGER) ? Math.min(x, now) : 0);
const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

const DAY = 24 * 60 * 60 * 1000;

const LESSON_IDS = new Set(LESSONS.map((lesson) => lesson.id));

// --- Reading what was sent ---

export function parsePlacement(value: unknown, now = Date.now()): PlacementRecord | null {
	if (!isObject(value) || !Array.isArray(value.results)) return null;
	const results: PlacementResult[] = [];
	for (const item of value.results.slice(0, PLACEMENT_KEPT)) {
		if (!isObject(item)) continue;
		const { at, size, start, reliable, placed } = item;
		const when = time(at, now);
		if (!when || !whole(size, 0, 1_000_000) || !whole(start, 1, MAX_START) || typeof reliable !== 'boolean') continue;
		results.push({
			at: when, size, start: reliable ? start : 1, reliable,
			placed: reliable && Array.isArray(placed)
				? [...new Set(placed.filter((id): id is string => typeof id === 'string' && LESSON_IDS.has(id)))]
				: []
		});
	}
	return { results, updated_at: time(value.updated_at, now) };
}

/** The handwritten letters as a field of the record, or no field when there are none. */
const handOf = (hand: Letters): { hand?: Letters } => (Object.keys(hand).length ? { hand } : {});

export function parseAlphabet(value: unknown, now = Date.now()): AlphabetRecord | null {
	if (!isObject(value)) return null;
	return {
		letters: parseLetters(value.letters),
		...handOf(parseLetters(value.hand)),
		skipped: value.skipped === true,
		cleared_at: time(value.cleared_at, now),
		updated_at: time(value.updated_at, now)
	};
}

export function parseReading(value: unknown, now = Date.now()): ReadingRecord | null {
	if (!isObject(value) || !isObject(value.texts)) return null;
	const texts: Record<string, TextMark> = {};
	for (const [id, mark] of Object.entries(value.texts).slice(0, MAX_TEXTS)) {
		if (!TEXT_ID.test(id) || !isObject(mark) || !whole(mark.level, ...TEXT_LEVELS)) continue;
		const at = time(mark.at, now);
		if (at) texts[id] = { level: mark.level, at, read: mark.read === true };
	}
	return { texts, updated_at: time(value.updated_at, now) };
}

export function parseSets(value: unknown, now = Date.now()): SetsRecord | null {
	if (!isObject(value) || !isObject(value.sets)) return null;
	const sets: Record<string, Practised> = {};
	// The learner's own date, which may be a day ahead of the server's
	const latest = Math.floor(now / DAY) + 1;
	for (const [id, mark] of Object.entries(value.sets).slice(0, MAX_SETS)) {
		if (!SET_ID.test(id) || !isObject(mark)) continue;
		const { times, day } = mark;
		if (!whole(times, 1, Number.MAX_SAFE_INTEGER) || !whole(day, 1, Number.MAX_SAFE_INTEGER)) continue;
		sets[id] = { times: Math.min(times, GAPS.length + 1), day: Math.min(day, latest) };
	}
	return { sets, updated_at: time(value.updated_at, now) };
}

/** The newest MAX_ASKED of the questions asked. */
function newest(asked: Record<string, StressMark>): Record<string, StressMark> {
	const all = Object.entries(asked);
	if (all.length <= MAX_ASKED) return asked;
	return Object.fromEntries(all.sort(([, a], [, b]) => b.at - a.at).slice(0, MAX_ASKED));
}

export function parseStress(value: unknown, now = Date.now()): StressRecord | null {
	if (!isObject(value) || !isObject(value.asked)) return null;
	const asked: Record<string, StressMark> = {};
	for (const [id, mark] of Object.entries(value.asked)) {
		if (!QUESTION_ID.test(id) || !isObject(mark) || typeof mark.right !== 'boolean') continue;
		const at = time(mark.at, now);
		if (at) asked[id] = { at, right: mark.right };
	}
	return { asked: newest(asked), updated_at: time(value.updated_at, now) };
}

export function parseChecks(value: unknown, now = Date.now()): ChecksRecord | null {
	if (!isObject(value) || !isObject(value.stages)) return null;
	const stages: Record<string, CheckMark> = {};
	for (const [id, mark] of Object.entries(value.stages).slice(0, MAX_CHECKS)) {
		if (!SET_ID.test(id) || !isObject(mark) || !whole(mark.total, 1, 100) || !whole(mark.right, 0, mark.total)) continue;
		const at = time(mark.at, now);
		if (at) stages[id] = { at, right: mark.right, total: mark.total };
	}
	return { stages, updated_at: time(value.updated_at, now) };
}

export function parsePractice(value: unknown, now = Date.now()): PracticeRecord | null {
	if (!isObject(value) || !Array.isArray(value.days)) return null;
	// The learner's own date, which may be a day ahead of the server's
	const latest = Math.floor(now / DAY) + 1;
	return {
		days: parseDayList(value.days.filter((key) => typeof key === 'string' && dayOfKey(key) <= latest)),
		updated_at: time(value.updated_at, now)
	};
}

/** Every record sent, each read as above; a record that is not one is left out. */
export function parseRecords(value: unknown, now = Date.now()): ProgressRecords {
	if (!isObject(value)) return {};
	const records: ProgressRecords = {};
	const placement = parsePlacement(value.placement, now);
	const alphabet = parseAlphabet(value.alphabet, now);
	const reading = parseReading(value.reading, now);
	const phrases = parseSets(value.phrases, now);
	const dialogues = parseSets(value.dialogues, now);
	const topics = parseSets(value.topics, now);
	const numbers = parseSets(value.numbers, now);
	const stress = parseStress(value.stress, now);
	const build = parseSets(value.build, now);
	const checks = parseChecks(value.checks, now);
	const practice = parsePractice(value.practice, now);
	const lately = parseSets(value.lately, now);
	if (placement) records.placement = placement;
	if (alphabet) records.alphabet = alphabet;
	if (reading) records.reading = reading;
	if (phrases) records.phrases = phrases;
	if (dialogues) records.dialogues = dialogues;
	if (topics) records.topics = topics;
	if (numbers) records.numbers = numbers;
	if (stress) records.stress = stress;
	if (build) records.build = build;
	if (checks) records.checks = checks;
	if (practice) records.practice = practice;
	if (lately) records.lately = lately;
	return records;
}

// --- Joining two copies ---

/** The placement record changed later wins whole: an undo or a retake is a change like any other. */
export function mergePlacement(a: PlacementRecord, b: PlacementRecord): PlacementRecord {
	return b.updated_at > a.updated_at ? b : a;
}

/**
 * Letters by letter, printed and handwritten each for itself, the copy asked
 * more often winning. A copy last changed
 * before the other was cleared loses its letters: what it held was forgotten.
 * Skipped in either copy is skipped: nothing on the site takes that back, and
 * a learner who said it on one device should not be asked again on the next.
 */
export function mergeAlphabet(a: AlphabetRecord, b: AlphabetRecord): AlphabetRecord {
	const cleared = Math.max(a.cleared_at, b.cleared_at);
	const joined = (style: 'letters' | 'hand'): Letters => {
		const letters: Record<string, Mark> = {};
		for (const side of [a, b]) {
			if (side.updated_at < cleared) continue;
			for (const [letter, mark] of Object.entries(side[style] ?? {})) {
				const had = letters[letter];
				if (!had || mark.seen > had.seen) letters[letter] = mark;
			}
		}
		return letters;
	};
	return {
		letters: joined('letters'), ...handOf(joined('hand')), skipped: a.skipped || b.skipped, cleared_at: cleared,
		updated_at: Math.max(a.updated_at, b.updated_at)
	};
}

/** Every text marked in either copy; of one marked in both, the later mark, so taking one back carries too. */
export function mergeReading(a: ReadingRecord, b: ReadingRecord): ReadingRecord {
	const texts: Record<string, TextMark> = { ...a.texts };
	for (const [id, mark] of Object.entries(b.texts)) {
		const had = texts[id];
		if (!had || mark.at > had.at || (mark.at === had.at && mark.read)) texts[id] = mark;
	}
	const kept = Object.entries(texts).sort(([, x], [, y]) => x.at - y.at).slice(0, MAX_TEXTS);
	return { texts: Object.fromEntries(kept), updated_at: Math.max(a.updated_at, b.updated_at) };
}

/**
 * Every set practised in either copy; of one practised in both, the copy with
 * more rounds, and of as many the later day. Not the later day first: one
 * round on a new phone, before it had heard from the account, would send a
 * group back from its last repeat to its first.
 */
export function mergeSets(a: SetsRecord, b: SetsRecord): SetsRecord {
	const sets: Record<string, Practised> = { ...a.sets };
	for (const [id, mark] of Object.entries(b.sets)) {
		const had = sets[id];
		if (!had || mark.times > had.times || (mark.times === had.times && mark.day > had.day)) sets[id] = mark;
	}
	return { sets, updated_at: Math.max(a.updated_at, b.updated_at) };
}

/** Every question asked in either copy, by its later answer. Of two at the same moment a miss, which only asks it again. */
export function mergeStress(a: StressRecord, b: StressRecord): StressRecord {
	const asked: Record<string, StressMark> = { ...a.asked };
	for (const [id, mark] of Object.entries(b.asked)) {
		const had = asked[id];
		if (!had || mark.at > had.at || (mark.at === had.at && !mark.right)) asked[id] = mark;
	}
	return { asked: newest(asked), updated_at: Math.max(a.updated_at, b.updated_at) };
}

/** Every stage checked in either copy, by its better result. */
export function mergeChecks(a: ChecksRecord, b: ChecksRecord): ChecksRecord {
	const stages: Record<string, CheckMark> = { ...a.stages };
	for (const [id, mark] of Object.entries(b.stages)) stages[id] = stages[id] ? betterCheck(stages[id], mark) : mark;
	return { stages, updated_at: Math.max(a.updated_at, b.updated_at) };
}

/** Every day in either copy: a day practised on two devices is one day. */
export function mergePractice(a: PracticeRecord, b: PracticeRecord): PracticeRecord {
	return { days: parseDayList([...a.days, ...b.days]), updated_at: Math.max(a.updated_at, b.updated_at) };
}

/** Two copies of every record as one. */
export function mergeRecords(a: ProgressRecords, b: ProgressRecords): ProgressRecords {
	const out: ProgressRecords = {};
	const placement = a.placement && b.placement ? mergePlacement(a.placement, b.placement) : a.placement ?? b.placement;
	const alphabet = a.alphabet && b.alphabet ? mergeAlphabet(a.alphabet, b.alphabet) : a.alphabet ?? b.alphabet;
	const reading = a.reading && b.reading ? mergeReading(a.reading, b.reading) : a.reading ?? b.reading;
	const phrases = a.phrases && b.phrases ? mergeSets(a.phrases, b.phrases) : a.phrases ?? b.phrases;
	const dialogues = a.dialogues && b.dialogues ? mergeSets(a.dialogues, b.dialogues) : a.dialogues ?? b.dialogues;
	const topics = a.topics && b.topics ? mergeSets(a.topics, b.topics) : a.topics ?? b.topics;
	const numbers = a.numbers && b.numbers ? mergeSets(a.numbers, b.numbers) : a.numbers ?? b.numbers;
	const stress = a.stress && b.stress ? mergeStress(a.stress, b.stress) : a.stress ?? b.stress;
	const build = a.build && b.build ? mergeSets(a.build, b.build) : a.build ?? b.build;
	const checks = a.checks && b.checks ? mergeChecks(a.checks, b.checks) : a.checks ?? b.checks;
	const practice = a.practice && b.practice ? mergePractice(a.practice, b.practice) : a.practice ?? b.practice;
	const lately = a.lately && b.lately ? mergeSets(a.lately, b.lately) : a.lately ?? b.lately;
	if (placement) out.placement = placement;
	if (alphabet) out.alphabet = alphabet;
	if (reading) out.reading = reading;
	if (phrases) out.phrases = phrases;
	if (dialogues) out.dialogues = dialogues;
	if (topics) out.topics = topics;
	if (numbers) out.numbers = numbers;
	if (stress) out.stress = stress;
	if (build) out.build = build;
	if (checks) out.checks = checks;
	if (practice) out.practice = practice;
	if (lately) out.lately = lately;
	return out;
}

// --- What the record means ---

/** The placement result in force, or null. */
export const placementInForce = (record: PlacementRecord | undefined): PlacementResult | null =>
	record?.results[0] ?? null;

/** So many words known in the placement test say that the letters are read: every word of it stands in Cyrillic alone. */
export const READS_FROM = 100;

/**
 * Whether the letters are behind the learner by their own word on /learn, or by
 * the placement test. One the test told "You probably know 500–1,000 words"
 * was put at the stage "Letters", with 33 of them to learn (2026-12-25).
 * Someone who knows no letter knows no word there, and guesses are taken off the
 * size (placement.ts scoreWords); the number leaves room for a few that are not.
 */
export const readsCyrillic = (records: Pick<ProgressRecords, 'alphabet' | 'placement'>): boolean => {
	const result = placementInForce(records.placement);
	return (records.alphabet?.skipped ?? false) || (!!result?.reliable && result.size >= READS_FROM);
};

/** Where new common words start: 1 without a reliable placement. */
export const startOf = (record: PlacementRecord | undefined): number => {
	const result = placementInForce(record);
	return result?.reliable ? result.start : 1;
};

/** The lessons placed out by the result in force. */
export const placedOf = (record: PlacementRecord | undefined): ReadonlySet<string> =>
	new Set(placementInForce(record)?.reliable ? placementInForce(record)!.placed : []);

/** The record with a new result in force; the oldest beyond PLACEMENT_KEPT goes. */
export function addResult(record: PlacementRecord | undefined, result: PlacementResult, now: number): PlacementRecord {
	return { results: [result, ...(record?.results ?? [])].slice(0, PLACEMENT_KEPT), updated_at: now };
}

/** The record with the result in force taken back: the one before it, if any, is in force again. */
export function undoResult(record: PlacementRecord, now: number): PlacementRecord {
	return { results: record.results.slice(1), updated_at: now };
}

const NO_LETTERS: AlphabetRecord = { letters: {}, skipped: false, cleared_at: 0, updated_at: 0 };

/** The record with the letters as they stand after an answer in the trainer. */
export function withLetters(record: AlphabetRecord | undefined, letters: Letters, now: number): AlphabetRecord {
	const had = record ?? NO_LETTERS;
	// Never before the last clear, whatever this device's clock says, or the merge would take it for a forgotten copy
	return { ...had, letters, updated_at: Math.max(now, had.updated_at) };
}

/** The record with the handwritten letters as they stand after an answer. */
export const withHand = (record: AlphabetRecord | undefined, hand: Letters, now: number): AlphabetRecord =>
	({ ...withLetters(record, record?.letters ?? {}, now), hand });

/** The record once the learner has said they read Cyrillic already. */
export const withSkipped = (record: AlphabetRecord | undefined, now: number): AlphabetRecord =>
	({ ...withLetters(record, record?.letters ?? {}, now), skipped: true });

/** The record with every letter forgotten, later than any copy it was joined from, so that they lose theirs too. */
export function withoutLetters(record: AlphabetRecord | undefined, now: number): AlphabetRecord {
	const had = record ?? NO_LETTERS;
	const at = Math.max(now, had.updated_at + 1);
	return { letters: {}, skipped: had.skipped, cleared_at: at, updated_at: at };
}

/**
 * The letters as the trainer kept them until 2026-12-21, in two entries of the
 * browser's storage with no time on them, or null when it holds neither. They
 * are given the earliest time there is, so letters forgotten in the account
 * since are not brought back by a browser that had not been opened.
 */
export function oldLetters(progress: unknown, skipped: unknown): AlphabetRecord | null {
	const letters = parseLetters(progress);
	if (!Object.keys(letters).length && skipped !== true) return null;
	return { letters, skipped: skipped === true, cleared_at: 0, updated_at: 1 };
}

/** The record with a story marked as read, or the mark taken back. */
export function withText(
	record: ReadingRecord | undefined, id: string, level: number, read: boolean, now: number
): ReadingRecord {
	// Later than the mark it replaces, whatever this device's clock says
	const at = Math.max(now, (record?.texts[id]?.at ?? 0) + 1);
	return {
		texts: { ...record?.texts, [id]: { level, at, read } },
		updated_at: Math.max(at, record?.updated_at ?? 0)
	};
}

export const isRead = (record: ReadingRecord | undefined, id: string): boolean => record?.texts[id]?.read === true;

/** The texts read, as the path counts them (path.ts TextRead). */
export const textsRead = (record: ReadingRecord | undefined): TextMark[] =>
	Object.values(record?.texts ?? {}).filter((mark) => mark.read);

/** The record with its sets as they stand after a round (returns.ts practised). */
export const withSets = (
	record: SetsRecord | undefined, sets: Readonly<Partial<Record<string, Practised>>>, now: number
): SetsRecord => ({
	sets: { ...record?.sets, ...sets } as Record<string, Practised>,
	updated_at: Math.max(now, record?.updated_at ?? 0)
});

/** The record with one more answer; past MAX_ASKED questions the oldest are let go. */
export function withAnswer(record: StressRecord | undefined, id: string, right: boolean, now: number): StressRecord {
	// Later than the answer it replaces, whatever this device's clock says
	const at = Math.max(now, (record?.asked[id]?.at ?? 0) + 1);
	return { asked: newest({ ...record?.asked, [id]: { at, right } }), updated_at: Math.max(at, record?.updated_at ?? 0) };
}

/** The record with a stage's check taken; an earlier, better result stays. */
export const withCheck = (record: ChecksRecord | undefined, id: string, right: number, total: number, now: number): ChecksRecord =>
	mergeChecks(record ?? { stages: {}, updated_at: 0 }, { stages: { [id]: { at: now, right, total } }, updated_at: now });

/** The record with the day of `now` in it. */
export const withDay = (record: PracticeRecord | undefined, now: number): PracticeRecord =>
	({ days: addDay(record?.days ?? [], dayKey(now)), updated_at: Math.max(now, record?.updated_at ?? 0) });

/**
 * The records with the days practised before those were kept (2026-12-22), as
 * far as the other records still tell: the last day of each set, story and
 * stress question. Once only, and not again as the records change: from then
 * on a day is one on which a round was finished, and a stress question
 * answered in a round given up is not. The earliest time there is, as in
 * oldLetters: nothing was practised by counting it.
 */
export function withPastDays(records: ProgressRecords): ProgressRecords {
	if (records.practice || !Object.keys(records).length) return records;
	const sets = [...Object.values(records.phrases?.sets ?? {}), ...Object.values(records.dialogues?.sets ?? {})];
	const marks = [...textsRead(records.reading), ...Object.values(records.stress?.asked ?? {})];
	const days = parseDayList([...sets.map(({ day }) => keyOfDay(day)), ...marks.map(({ at }) => dayKey(at))]);
	return { ...records, practice: { days, updated_at: 1 } };
}

/**
 * The first phrases, dialogues and stress practice as each page kept them
 * until 2026-12-22, in an entry of its own in the browser's storage. Like
 * oldLetters, with the earliest time there is.
 */
export function oldPractice(phrases: unknown, dialogues: unknown, stress: unknown): ProgressRecords {
	const all = parseRecords({
		phrases: { sets: phrases, updated_at: 1 },
		dialogues: { sets: dialogues, updated_at: 1 },
		stress: { asked: stress, updated_at: 1 }
	});
	const out: ProgressRecords = {};
	if (Object.keys(all.phrases?.sets ?? {}).length) out.phrases = all.phrases;
	if (Object.keys(all.dialogues?.sets ?? {}).length) out.dialogues = all.dialogues;
	if (Object.keys(all.stress?.asked ?? {}).length) out.stress = all.stress;
	return out;
}
