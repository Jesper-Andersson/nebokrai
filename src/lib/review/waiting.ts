// Answers an account has not had, put aside when its cards leave this browser.
//
// When nobody is signed in any more, the cards here are emptied, so that the
// next person does not inherit them. Often nobody chose that: a sign-in runs
// out after 30 days, and someone may have practised without a connection for
// a week of them, having read that the answers go to the account. So what was
// not sent is put aside under the account's id. It is shown to no one, and
// goes nowhere but to that account, when the same person signs in here again.
import { addDays, parseDays, type DayCounts } from './days.ts';
import { mergeCards, parseCards } from './cards.ts';
import { parseSettings, type ReviewSettings } from './decks.ts';
import type { ReviewCard } from './fsrs.ts';
import { mergeRecords, parseRecords, type ProgressRecords } from './progress.ts';

export interface Waiting {
	/** The cards whose last answer was not sent. */
	cards: ReviewCard[];
	/** The name the account counts this browser's days under, and all of the days: it is sent whole numbers, not additions. */
	device: string | null;
	days: DayCounts;
	unsentDays: string[];
	/** Days brought in from another app and not sent. */
	imported: DayCounts;
	/** Null when the account has them already. */
	progress: ProgressRecords | null;
	/** The settings, where a change to them was not sent. */
	settings: ReviewSettings | null;
}

/** By account id. */
export type WaitingRoom = Record<string, Waiting>;

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v) => typeof v === 'string') : []);

export function parseRoom(value: unknown, now = Date.now()): WaitingRoom {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	const room: WaitingRoom = {};
	for (const [owner, kept] of Object.entries(value)) {
		if (!kept || typeof kept !== 'object') continue;
		const progress = kept.progress ? parseRecords(kept.progress, now) : null;
		room[owner] = {
			cards: parseCards(kept.cards, now),
			device: typeof kept.device === 'string' ? kept.device : null,
			days: parseDays(kept.days),
			unsentDays: strings(kept.unsentDays),
			imported: parseDays(kept.imported),
			progress,
			settings: kept.settings ? parseSettings(kept.settings, now) : null
		};
	}
	return room;
}

/** True when there is nothing in it the account lacks. */
export const isSent = (w: Waiting): boolean =>
	!w.cards.length && !w.unsentDays.length && !Object.keys(w.imported).length && !w.progress && !w.settings;

/** The larger count of each day. */
const larger = (a: DayCounts, b: DayCounts): DayCounts =>
	({ ...a, ...Object.fromEntries(Object.entries(b).map(([day, count]) => [day, Math.max(count, a[day] ?? 0)])) });

/**
 * Two pages of one browser may each put something aside for the same account.
 * Their day counts are of the same browser and largely the same reviews, so
 * the larger one stands.
 */
export function addWaiting(had: Waiting, more: Waiting): Waiting {
	return {
		cards: [...mergeCards(had.cards, more.cards).values()],
		device: more.device ?? had.device,
		days: larger(had.days, more.days),
		unsentDays: [...new Set([...had.unsentDays, ...more.unsentDays])],
		imported: larger(had.imported, more.imported),
		progress: had.progress && more.progress ? mergeRecords(had.progress, more.progress) : more.progress ?? had.progress,
		settings: (more.settings?.updated_at ?? 0) >= (had.settings?.updated_at ?? 0) ? more.settings : had.settings
	};
}

/** What was put aside, joined with what has been done here since, signed out. The card reviewed later wins. */
export function rejoin(
	waiting: Waiting,
	here: { cards: ReadonlyMap<string, ReviewCard>; days: DayCounts; imported: DayCounts; progress: ProgressRecords }
) {
	return {
		cards: mergeCards(here.cards.values(), waiting.cards),
		days: addDays(waiting.days, here.days),
		unsentDays: [...new Set([...waiting.unsentDays, ...Object.keys(here.days)])],
		imported: { ...waiting.imported, ...here.imported },
		progress: mergeRecords(here.progress, waiting.progress ?? {})
	};
}
