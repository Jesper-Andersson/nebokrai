// Reviews by day and the streak counted from them (src/lib/review/days.ts).
// Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
	DAYS_MAX, addDay, addDays, dayKey, dayOfKey, keyOfDay, parseDayList, parseDays, reviewStats, weekProgress, weekStart
} from '../src/lib/review/days.ts';
import { dayNumber } from '../src/lib/review/fsrs.ts';

const TODAY = dayOfKey('2026-11-12');
/** Counts for days given as "days ago": `{ 0: 5, 1: 3 }` is five today and three yesterday. */
const ago = (counts: Record<number, number>) =>
	Object.fromEntries(Object.entries(counts).map(([n, count]) => [keyOfDay(TODAY - Number(n)), count]));

test('a day has a key, and the key leads back to the day', () => {
	assert.equal(keyOfDay(TODAY), '2026-11-12');
	assert.equal(keyOfDay(TODAY + 30), '2026-12-12');
	// The visitor's own date, with the night before four counted to the evening.
	assert.equal(dayKey(new Date(2026, 10, 12, 12, 0).getTime()), '2026-11-12');
	assert.equal(dayKey(new Date(2026, 10, 13, 3, 30).getTime()), '2026-11-12');
	assert.equal(dayKey(new Date(2026, 10, 13, 4, 0).getTime()), '2026-11-13');
	const now = Date.now();
	assert.equal(dayOfKey(dayKey(now)), dayNumber(now));
});

test('parseDays drops what is not a day and a count', () => {
	assert.deepEqual(parseDays({ '2026-11-12': 5, '2026-11-11': 0 }), { '2026-11-12': 5, '2026-11-11': 0 });
	assert.deepEqual(
		parseDays({ '2026-13-40': 1, today: 2, '2026-11-12': -1, '2026-11-11': 1.5, '2026-11-10': '3', '2026-11-09': 1e9 }),
		{});
	for (const bad of [null, 'x', 5, [['2026-11-12', 5]]]) assert.deepEqual(parseDays(bad), {});
	assert.deepEqual(parseDays({ '2026-11-12': 5, '2026-11-11': 3 }, 1), { '2026-11-12': 5 });
});

test('addDays sums day by day', () => {
	assert.deepEqual(addDays({ '2026-11-12': 5, '2026-11-11': 3 }, { '2026-11-12': 2, '2026-11-01': 7 }),
		{ '2026-11-12': 7, '2026-11-11': 3, '2026-11-01': 7 });
});

test('the calendar counts days learned, reviews and the share of days', () => {
	const stats = reviewStats(ago({ 0: 5, 1: 3, 2: 10, 4: 1, 5: 1, 6: 1, 7: 1, 9: 20, 3: 0 }), TODAY);
	assert.deepEqual([stats.daysLearned, stats.total], [8, 42]);
	assert.equal(stats.average, 42 / 8);
	assert.equal(stats.share, 8 / 10); // eight of the ten days since the first
});

test('no reviews, no figures', () => {
	assert.deepEqual(reviewStats({}, TODAY), { daysLearned: 0, total: 0, average: 0, share: 0 });
	// A clock set wrong once must not leave a day in the future holding the streak.
	assert.equal(reviewStats({ [keyOfDay(TODAY + 3)]: 9 }, TODAY).daysLearned, 0);
});

test('a week starts on Monday', () => {
	// 12 November 2026 is a Thursday; its week began on Monday the 9th.
	assert.equal(keyOfDay(weekStart(TODAY)), '2026-11-09');
	assert.equal(weekStart(dayOfKey('2026-11-09')), dayOfKey('2026-11-09'));
	assert.equal(keyOfDay(weekStart(dayOfKey('2026-11-15'))), '2026-11-09');
	assert.equal(keyOfDay(weekStart(dayOfKey('2026-11-16'))), '2026-11-16');
	assert.equal(keyOfDay(weekStart(0)), '1969-12-29');
});

test('days practised this week and this month, where a missed day takes nothing away', () => {
	// Thursday, Tuesday and Monday this week; last Sunday counts for the month only.
	const days = ago({ 0: 5, 2: 3, 3: 1, 4: 7, 1: 0 });
	assert.deepEqual(weekProgress(days, TODAY), { week: 3, month: 4, bestMonth: 4 });
	// Yesterday missed and nothing yet today: the week still holds what was done.
	assert.equal(weekProgress(ago({ 2: 3, 3: 1 }), TODAY).week, 2);
	// A new month starts from nought, and the best month remembers the old one.
	const october = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`2026-10-${String(i + 10)}`, 2]));
	assert.deepEqual(weekProgress({ ...october, ...ago({ 0: 1 }) }, TODAY), { week: 1, month: 1, bestMonth: 9 });
	// A day in the future, from a clock set wrong, is not counted.
	assert.deepEqual(weekProgress({ [keyOfDay(TODAY + 1)]: 4 }, TODAY), { week: 0, month: 0, bestMonth: 0 });
	assert.deepEqual(weekProgress({}, TODAY), { week: 0, month: 0, bestMonth: 0 });
});

// --- Rounds of the letters (owner's decision D4, 2026-12-17) ---

test('a finished round of the letters adds a day practised to the week and the month', () => {
	const reviews = ago({ 1: 5 });
	const before = weekProgress(reviews, TODAY);
	const after = weekProgress(reviews, TODAY, addDay([], keyOfDay(TODAY)));
	assert.equal(after.week, before.week + 1);
	assert.equal(after.month, before.month + 1);
});

test('no round finished, no day: the day list is empty until one is added', () => {
	assert.deepEqual(parseDayList(null), []);
	assert.deepEqual(weekProgress({}, TODAY, parseDayList(null)), { week: 0, month: 0, bestMonth: 0 });
});

test('two rounds on one day are one day, and a day with a review and a round is one day', () => {
	const once = addDay([], keyOfDay(TODAY));
	const twice = addDay(once, keyOfDay(TODAY));
	assert.equal(twice, once, 'the same list back: nothing to store');
	assert.deepEqual(twice, [keyOfDay(TODAY)]);
	assert.equal(weekProgress(ago({ 0: 4 }), TODAY, twice).week, 1);
});

test('a round of the letters is no review: the review figures do not move', () => {
	const reviews = ago({ 0: 4, 2: 6 });
	const letters = addDay(addDay([], keyOfDay(TODAY)), keyOfDay(TODAY - 1));
	// The counts are untouched by a round, so the heatmap's total and average are the reviews alone
	assert.deepEqual(reviews, ago({ 0: 4, 2: 6 }));
	assert.deepEqual(reviewStats(reviews, TODAY), { daysLearned: 2, total: 10, average: 5, share: 2 / 3 });
	assert.equal(weekProgress(reviews, TODAY, letters).week, 3);
});

test('a day list read from storage keeps days alone, once each, oldest first, the newest DAYS_MAX', () => {
	assert.deepEqual(parseDayList(['2026-11-12', 'today', '2026-13-40', 3, '2026-11-10', '2026-11-12']),
		['2026-11-10', '2026-11-12']);
	assert.deepEqual(parseDayList({ '2026-11-12': 1 }), []);
	const many = Array.from({ length: DAYS_MAX + 5 }, (_, i) => keyOfDay(TODAY - i));
	const kept = parseDayList(many);
	assert.equal(kept.length, DAYS_MAX);
	assert.equal(kept.at(-1), keyOfDay(TODAY));
});

test('a round on a day still to come is not counted', () => {
	assert.equal(weekProgress({}, TODAY, [keyOfDay(TODAY + 1)]).week, 0);
});
