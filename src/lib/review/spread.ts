// Which day a card comes back on, near the one the scheduler asks for. Words
// learnt on one day are all sent the same number of days ahead and fall due
// together: 70 words met on a Monday make a pile that moves through the weeks
// as one. Each is sent to the quietest of the days around its own instead.
//
// How far a card may move is ts-fsrs' fuzz range (open-spaced-repetition,
// MIT): a day either way at three days, three at a month. Choosing by how many
// cards are due there, and not by chance, is the idea of Anki's load balancer.
// In a simulation of this scheduler (2026-12-17) it took the 95th percentile
// of the day's reviews from 98 to 89 for a learner of ten words a day, and
// from 122 to 108 for one who meets 70 each Monday; chance alone did nothing
// for the first. Recall at review went from 88.0% to 87.3%.
//
// Only the day moves. What the card says of the memory, its stability and
// difficulty, is as fsrs.ts left it.
import { isPointKey } from '../practice/points.ts';
import { DAY, REVIEW, dayNumber, type ReviewCard } from './fsrs.ts';

/** From how many days, up to how many, and the share of those days a card may move by. */
const RANGES = [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]] as const;

/** How many words fall due on each day, by dayNumber. Grammar points are practised elsewhere and left out. */
export function dueByDay(cards: Iterable<ReviewCard>): Map<number, number> {
	const load = new Map<number, number>();
	for (const card of cards) {
		if (card.state !== REVIEW || isPointKey(card.word)) continue;
		const day = dayNumber(card.due);
		load.set(day, (load.get(day) ?? 0) + 1);
	}
	return load;
}

/**
 * The fewest and the most days a card may be sent ahead when `interval` is
 * asked for. Never fewer than two, and, when the interval has grown, never as
 * few as the `elapsed` days since its last review: a remembered word must not
 * come back sooner than it just did.
 */
export function spreadRange(interval: number, elapsed: number): [min: number, max: number] {
	if (interval < 2.5) return [interval, interval];
	let reach = 1;
	for (const [from, to, share] of RANGES) reach += share * Math.max(Math.min(interval, to) - from, 0);
	const max = Math.round(interval + reach);
	const min = Math.max(2, Math.round(interval - reach), interval > elapsed ? elapsed + 1 : 0);
	return [Math.min(min, max), max];
}

/**
 * The card as answered at `now`, sent to the quietest day in its range: the
 * nearest to its own among equals, then the earlier. The same cards always
 * give the same day, so a button can say it before the answer is given. A
 * card still on a learning step is left as it is: it comes back in minutes.
 */
export function spread(before: ReviewCard, answered: ReviewCard, now: number, load: ReadonlyMap<number, number>): ReviewCard {
	if (answered.state !== REVIEW) return answered;
	const interval = Math.round((answered.due - now) / DAY);
	const elapsed = before.last_review ? Math.max(0, dayNumber(now) - dayNumber(before.last_review)) : 0;
	const [min, max] = spreadRange(interval, elapsed);
	const dueOn = (days: number) => load.get(dayNumber(now + days * DAY)) ?? 0;
	let best = interval;
	let fewest = Infinity;
	for (let days = min; days <= max; days++) {
		const n = dueOn(days);
		const nearer = Math.abs(days - interval) < Math.abs(best - interval);
		if (n < fewest || (n === fewest && nearer)) {
			best = days;
			fewest = n;
		}
	}
	return { ...answered, due: now + best * DAY };
}
