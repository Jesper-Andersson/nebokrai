// The learner's progress outside the cards, as it is stored and exchanged:
// the placement test's results, the alphabet trainer's letters and the texts
// read. Each is a record of its own, kept in the account as one row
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

export const PROGRESS_KINDS = ['placement', 'alphabet', 'reading'] as const;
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

export interface ProgressRecords {
	placement?: PlacementRecord;
	alphabet?: AlphabetRecord;
	reading?: ReadingRecord;
}

const whole = (x: unknown, min: number, max: number): x is number =>
	Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
/** A time, never after `now`: a clock that runs ahead must not win every later comparison. */
const time = (x: unknown, now: number): number => (whole(x, 1, Number.MAX_SAFE_INTEGER) ? Math.min(x, now) : 0);
const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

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

export function parseAlphabet(value: unknown, now = Date.now()): AlphabetRecord | null {
	if (!isObject(value)) return null;
	return {
		letters: parseLetters(value.letters),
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

/** Every record sent, each read as above; a record that is not one is left out. */
export function parseRecords(value: unknown, now = Date.now()): ProgressRecords {
	if (!isObject(value)) return {};
	const records: ProgressRecords = {};
	const placement = parsePlacement(value.placement, now);
	const alphabet = parseAlphabet(value.alphabet, now);
	const reading = parseReading(value.reading, now);
	if (placement) records.placement = placement;
	if (alphabet) records.alphabet = alphabet;
	if (reading) records.reading = reading;
	return records;
}

// --- Joining two copies ---

/** The placement record changed later wins whole: an undo or a retake is a change like any other. */
export function mergePlacement(a: PlacementRecord, b: PlacementRecord): PlacementRecord {
	return b.updated_at > a.updated_at ? b : a;
}

/**
 * Letters by letter, the copy asked more often winning. A copy last changed
 * before the other was cleared loses its letters: what it held was forgotten.
 * Skipped in either copy is skipped: nothing on the site takes that back, and
 * a learner who said it on one device should not be asked again on the next.
 */
export function mergeAlphabet(a: AlphabetRecord, b: AlphabetRecord): AlphabetRecord {
	const cleared = Math.max(a.cleared_at, b.cleared_at);
	const letters: Record<string, Mark> = {};
	for (const side of [a, b]) {
		if (side.updated_at < cleared) continue;
		for (const [letter, mark] of Object.entries(side.letters)) {
			const had = letters[letter];
			if (!had || mark.seen > had.seen) letters[letter] = mark;
		}
	}
	return { letters, skipped: a.skipped || b.skipped, cleared_at: cleared, updated_at: Math.max(a.updated_at, b.updated_at) };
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

/** Two copies of every record as one. */
export function mergeRecords(a: ProgressRecords, b: ProgressRecords): ProgressRecords {
	const out: ProgressRecords = {};
	const placement = a.placement && b.placement ? mergePlacement(a.placement, b.placement) : a.placement ?? b.placement;
	const alphabet = a.alphabet && b.alphabet ? mergeAlphabet(a.alphabet, b.alphabet) : a.alphabet ?? b.alphabet;
	const reading = a.reading && b.reading ? mergeReading(a.reading, b.reading) : a.reading ?? b.reading;
	if (placement) out.placement = placement;
	if (alphabet) out.alphabet = alphabet;
	if (reading) out.reading = reading;
	return out;
}

// --- What the record means ---

/** The placement result in force, or null. */
export const placementInForce = (record: PlacementRecord | undefined): PlacementResult | null =>
	record?.results[0] ?? null;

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
