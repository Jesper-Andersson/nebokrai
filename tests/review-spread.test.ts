// Sending answered cards to quiet days (src/lib/review/spread.ts). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cardKey } from '../src/lib/practice/points.ts';
import {
	AGAIN, DAY, GOOD, REVIEW, answer, dayNumber, newCard, retrievability, type ReviewCard
} from '../src/lib/review/fsrs.ts';
import { dueByDay, spread, spreadRange } from '../src/lib/review/spread.ts';

// Midday local time: no step here crosses 04:00.
const T0 = new Date(2026, 10, 12, 12, 0).getTime();

/** A card last reviewed `ago` days before T0, and the same card answered at T0 and due `interval` days on. */
function pair(interval: number, ago: number): [ReviewCard, ReviewCard] {
	const before: ReviewCard = {
		...newCard('вода', T0 - 90 * DAY), state: REVIEW, stability: 10, difficulty: 5, reps: 3, last_review: T0 - ago * DAY, due: T0
	};
	return [before, { ...before, last_review: T0, due: T0 + interval * DAY }];
}
const daysOn = (card: ReviewCard) => Math.round((card.due - T0) / DAY);
const loadOf = (days: Record<number, number>) =>
	new Map(Object.entries(days).map(([day, n]) => [dayNumber(T0 + Number(day) * DAY), n]));

test('a card may move as far as ts-fsrs lets it', () => {
	// The ranges of getFuzzRange in ts-fsrs, worked out by hand from its three shares
	assert.deepEqual(spreadRange(1, 0), [1, 1]);
	assert.deepEqual(spreadRange(2, 0), [2, 2]);
	assert.deepEqual(spreadRange(3, 0), [2, 4]);
	assert.deepEqual(spreadRange(10, 3), [8, 12]);
	assert.deepEqual(spreadRange(30, 12), [27, 33]);
	// Grown from 9 days to 10: not back to 9 or fewer
	assert.deepEqual(spreadRange(10, 9), [10, 12]);
});

test('an answered card goes to the quietest day near its own', () => {
	const [before, after] = pair(10, 4);
	const to = (load: Record<number, number>) => daysOn(spread(before, after, T0, loadOf(load)));
	assert.equal(to({}), 10); // every day as quiet as the next: its own
	assert.equal(to({ 10: 5 }), 9); // 9 and 11 are equally near: the earlier
	assert.equal(to({ 8: 4, 9: 4, 10: 5, 11: 2, 12: 3 }), 11);
	assert.equal(to({ 8: 9, 9: 9, 10: 9, 11: 9, 12: 9, 13: 0 }), 10); // 13 is out of reach
});

test('only the day moves, and a learning step is left alone', () => {
	const [before, after] = pair(10, 4);
	const moved = spread(before, after, T0, loadOf({ 10: 5 }));
	assert.deepEqual({ ...moved, due: 0 }, { ...after, due: 0 });
	const learning = answer(newCard('кіт', T0), GOOD, T0);
	assert.equal(spread(newCard('кіт', T0), learning, T0, loadOf({ 0: 50 })), learning);
	const missed = answer(before, AGAIN, T0);
	assert.equal(spread(before, missed, T0, new Map()), missed);
});

test('dueByDay counts words in review, not learning steps or grammar points', () => {
	const [, after] = pair(3, 1);
	const point = { ...after, word: cardKey('u-loc') };
	const load = dueByDay([after, { ...after, word: 'хліб' }, point, answer(newCard('кіт', T0), GOOD, T0)]);
	assert.deepEqual([...load], [[dayNumber(T0 + 3 * DAY), 2]]);
});

test('seventy words learnt each Monday no longer come back as one pile', () => {
	const days = (spreading: boolean) => {
		let seed = 12345;
		const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
		const cards = new Map<string, ReviewCard>();
		const counts: number[] = [];
		for (let day = 0; day < 120; day++) {
			const now = T0 + day * DAY;
			const load = dueByDay(cards.values());
			const give = (card: ReviewCard, good: boolean) => {
				let next = answer(card, good ? GOOD : AGAIN, now);
				let at = now;
				while (next.state !== REVIEW) next = answer(next, GOOD, (at = next.due));
				if (spreading) next = spread(card, next, at, load);
				cards.set(card.word, next);
				const due = dayNumber(next.due);
				load.set(due, (load.get(due) ?? 0) + 1);
			};
			const due = [...cards.values()].filter((card) => dayNumber(card.due) <= dayNumber(now));
			for (const card of due) give(card, rand() < retrievability(card, now));
			if (day % 7 === 0) for (let i = 0; i < 70; i++) give(newCard(`w${day}-${i}`, now), true);
			if (day >= 60) counts.push(due.length);
		}
		return counts.slice(1).reduce((sum, n, i) => sum + Math.abs(n - counts[i]), 0) / (counts.length - 1);
	};
	const [together, apart] = [days(false), days(true)];
	assert.ok(apart < 0.7 * together, `from one day to the next ${together.toFixed(1)} cards, now ${apart.toFixed(1)}`);
});
