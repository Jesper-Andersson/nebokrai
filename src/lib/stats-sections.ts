// The parts of the site a page view is counted in, for the "Where people go"
// bar of /stats, and which count of a day /stats shows. Here and not in
// server/stats.ts, because the page needs them too and a component may not
// import values from the server's files.
import type { DayRow } from './server/stats.ts';

export const SECTION_NAMES = ['words', 'search', 'learn', 'saved', 'other'] as const;
export type Section = (typeof SECTION_NAMES)[number];

/**
 * What a page that does not exist is counted as, whatever its address: the
 * layout sends this in place of the path, so mistyped and made-up addresses
 * are one row and not thousands.
 */
export const NOT_FOUND = '(not found)';

/**
 * The rounds whose end the site counts (POST /api/hit, kind 'finished'): the
 * alphabet trainer's, grammar practice's, the stress practice's, the look-alikes', the spelling's, the listening's, the built sentences', the stage checks', and a
 * flashcard session that ran out of cards. A story is not here: it is read as one long page, with no
 * moment at which it is done.
 */
export const FINISHED = ['alphabet', 'practice', 'review', 'stress', 'look-alikes', 'spelling', 'listening', 'build', 'check'] as const;
export type Finished = (typeof FINISHED)[number];

/** A visit that no other site sent: a typed address, a bookmark, or a browser that does not say. */
export const DIRECT = '(direct)';
/** What is counted together: paths outside the site's sections, and keys past a day's limit. */
export const OTHER = '(other)';

/** A counted path as it is read: /words/%D0%B0 is /words/а. One that cannot be decoded is shown as it is. */
export function readablePath(path: string): string {
	try {
		return decodeURIComponent(path);
	} catch {
		return path;
	}
}

/** The counts of a day (DayRow) that have an engaged twin, and its name. */
export const ENGAGED_TWIN = {
	views: 'engaged_views',
	visitors: 'engaged_visitors',
	signed_in_visitors: 'engaged_signed_in_visitors',
	searches: 'engaged_searches',
	empty_searches: 'engaged_empty_searches',
	guessed_searches: 'engaged_guessed_searches'
} as const;
export type Counted = keyof typeof ENGAGED_TWIN;

/**
 * The bot surges among `days` (oldest first), each as its first and last day:
 * days next to each other are one surge. Two surges weeks apart must not read
 * as one long one, with the good days between them left out too.
 */
export function surgeSpans(days: DayRow[]): { from: string; to: string }[] {
	const spans: { from: string; to: string }[] = [];
	days.forEach((day, i) => {
		if (!day.surge) return;
		if (i > 0 && days[i - 1].surge) spans[spans.length - 1].to = day.day;
		else spans.push({ from: day.day, to: day.day });
	});
	return spans;
}

/**
 * A count of a day as /stats shows it: the engaged one where it was kept,
 * the plain one on a day before, and nothing on a bot surge day.
 */
export function shownCount(day: DayRow, what: Counted): number {
	return day.surge ? 0 : (day[ENGAGED_TWIN[what]] ?? day[what]);
}
