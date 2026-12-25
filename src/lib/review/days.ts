// How many cards were reviewed on each day: what the heatmap on the review
// page draws, and what the weekly goal is counted from. Shared by the
// browser and the server; no imports from SvelteKit.
import { DAY, dayNumber } from './fsrs.ts';

/** Reviews by day: `{ "2026-11-12": 34 }`. A day is the visitor's own, starting at 04:00 (fsrs.ts). */
export type DayCounts = Record<string, number>;

/** The most days in one POST /api/review/sync: a little over a year. */
export const DAYS_MAX = 400;

/** The name the account keeps imported reviews under, as though they were one more browser. */
export const IMPORT_DEVICE = 'anki-import';

const KEY = /^\d{4}-\d{2}-\d{2}$/;

/** The key of day number `n` (see dayNumber). */
export const keyOfDay = (n: number): string => new Date(n * DAY).toISOString().slice(0, 10);
/** The key of the day `ms` falls in, on this machine's clock. */
export const dayKey = (ms: number): string => keyOfDay(dayNumber(ms));
export const dayOfKey = (key: string): number => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);

/** Read day counts from storage or from a browser, dropping what is malformed. */
export function parseDays(value: unknown, max = Infinity): DayCounts {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	const days: DayCounts = {};
	for (const [key, count] of Object.entries(value).slice(0, max)) {
		if (!KEY.test(key) || Number.isNaN(Date.parse(key))) continue;
		if (Number.isInteger(count) && count >= 0 && count <= 100_000) days[key] = count;
	}
	return days;
}

/**
 * The days something was finished that is no review: a round of the letters,
 * the phrases, a dialogue, the stress or the look-alikes, or a story read.
 * Oldest first: `["2026-12-17"]`. Until 2026-12-22 the letters alone counted,
 * and a week of dialogues left the weekly goal at nought. Kept apart from the
 * counts above, which are reviews and are shown as reviews (the heatmap, its
 * total, the activity columns): a round of twenty letters is no review of a
 * card, so it adds a day practised to the weekly goal (weekProgress `also`)
 * and nothing to a count (owner's decision D4, 2026-12-17). A day, not a number of rounds: two rounds
 * on one day are one day, and a list of days kept twice is the same list.
 */
export type DayList = readonly string[];

/** Read a list of days from storage, dropping what is not a day; the newest DAYS_MAX are kept. */
export function parseDayList(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	const days = value.filter((key): key is string =>
		typeof key === 'string' && KEY.test(key) && !Number.isNaN(Date.parse(key)));
	return [...new Set(days)].sort().slice(-DAYS_MAX);
}

/** The list with the day `key` in it: unchanged (the same list) when it was there already. */
export function addDay(days: DayList, key: string): DayList {
	return days.includes(key) ? days : parseDayList([...days, key]);
}

/** Two sets of counts added together, day by day. */
export function addDays(a: DayCounts, b: DayCounts): DayCounts {
	const sum: DayCounts = { ...a };
	for (const [key, count] of Object.entries(b)) sum[key] = (sum[key] ?? 0) + count;
	return sum;
}

/** The number of the Monday that starts the week of day `n`: weeks start on Monday in English (en-GB) and Ukrainian. */
export const weekStart = (n: number): number => n - ((n + 3) % 7); // day 0, 1 January 1970, was a Thursday

/**
 * Practice counted the forgiving way, in place of days in a row: a day
 * missed takes nothing away, it only fails to add. The research behind it is
 * in the plan for learning goals: a broken streak lowers later practice,
 * while one missed day barely slows a habit forming.
 */
export interface WeekProgress {
	/** Days with a review (or a day in `also`) this week, Monday to today. */
	week: number;
	/** Days with a review this calendar month, up to today. */
	month: number;
	/** The most days with a review in any one calendar month, this one included. */
	bestMonth: number;
}

/** `also`: days practised without a review, such as a round of the letters or a story (DayList). */
export function weekProgress(days: DayCounts, today: number, also: DayList = []): WeekProgress {
	const monday = weekStart(today);
	const thisMonth = keyOfDay(today).slice(0, 7);
	const byMonth = new Map<string, number>();
	const practised = new Set([...Object.keys(days).filter((key) => days[key] > 0), ...also]);
	let week = 0;
	for (const key of practised) {
		const n = dayOfKey(key);
		if (n > today) continue;
		if (n >= monday) week += 1;
		const month = key.slice(0, 7);
		byMonth.set(month, (byMonth.get(month) ?? 0) + 1);
	}
	return { week, month: byMonth.get(thisMonth) ?? 0, bestMonth: Math.max(0, ...byMonth.values()) };
}

/** The calendar's figures. Days in a row are no longer counted (2026-11-15): see WeekProgress. */
export interface ReviewStats {
	/** Days with at least one review. */
	daysLearned: number;
	total: number;
	/** Reviews a day, over the days with any. */
	average: number;
	/** The share of days with a review since the first one, 0 to 1. */
	share: number;
}

export function reviewStats(days: DayCounts, today: number): ReviewStats {
	const learned = Object.keys(days).filter((key) => days[key] > 0).map(dayOfKey).filter((n) => n <= today)
		.sort((a, b) => a - b);
	const total = learned.reduce((sum, n) => sum + days[keyOfDay(n)], 0);
	if (!learned.length) return { daysLearned: 0, total: 0, average: 0, share: 0 };
	return {
		daysLearned: learned.length,
		total,
		average: total / learned.length,
		share: learned.length / (today - learned[0] + 1)
	};
}
