// What is new on the site, as listed on /updates: written by hand, newest
// first. Each entry is a file of its own in src/lib/updates/, and a change a
// visitor can notice adds its file in the same pull request. They were one
// list in this file until 2026-12-22, when 29 of 67 merges had stopped on it:
// every branch wrote its entry on the same line. tests/updates.test.ts holds
// the rules below.
//
// A new entry:
// - The file is named after the day and a short name:
//   src/lib/updates/2026-12-22-ways-to-practise.json. The name without .json is
//   the entry's id. A browser remembers the last id it saw, so a file is never
//   renamed once it is merged, and its name never used again.
// - `time` is the time in UTC when it was written (`date -u +%H:%M`). It puts
//   the entries of one day in order and is not shown. The entries that were in
//   the old list have 00:01, 00:02 and on, which is only their order there.
// - `kind`, `title`, `body` and `href` are described at `Entry` below.
//
// How to word it:
// - The title says what the visitor can now do, in sentence case, without
//   "we" and without developer words: "Bring your Anki decks with you", not
//   "Add Anki and CSV import".
// - The body is one sentence: where to find it, or what is different.
// - An entry is something a learner can now do, or will notice in what they do.
//   What only looks, moves or reads differently is a small fix.
// - A small fix is a file too, of kind `fixes`, with one short sentence and no
//   title. The page gathers a month's fixes under one heading, after the
//   month's other entries. Never add to another fix's file.
//   On 2026-12-22, 39 of the 100 entries were small and were made fixes.
// - Refactoring, CI, dependencies and anything a visitor cannot notice stay out.
// - English and Ukrainian are written together, never one now and one later.

/** `fixes` is something small, shown with the month's other small things. */
export const KINDS = ['new', 'changed', 'fixes'] as const;
export type Kind = (typeof KINDS)[number];

export const TITLE_MAX = 60;
export const BODY_MAX = 200;

interface Text {
	en: string;
	uk: string;
}

/** What a file in src/lib/updates/ holds. */
export interface Entry {
	/** HH:MM in UTC, for the order within the day */
	time: string;
	kind: Kind;
	/** Left out for `fixes`, whose heading comes from the interface strings */
	title?: Text;
	body: Text;
	/** A path on this site where the change can be seen */
	href?: string;
}

export interface Update extends Entry {
	/** The file's name without .json: `2026-11-15-anki-import` */
	id: string;
	/** The day (ISO) it reached the site. There are no version numbers; the date stands in. */
	date: string;
}

/** The entries of a set of files, by path or name, newest first. */
export function fromFiles(files: Record<string, Entry>): Update[] {
	const place = (u: Update) => `${u.date} ${u.time} ${u.id}`;
	return Object.entries(files)
		.map(([path, entry]) => {
			const id = path.replace(/^.*\//, '').replace(/\.json$/, '');
			return { ...entry, id, date: id.slice(0, 10) };
		})
		.sort((a, b) => (place(a) < place(b) ? 1 : -1));
}

// Small fixes are not news: they never colour the footer's link
const news = (list: Update[]) => list.filter((u) => u.kind !== 'fixes');

/** The id of the newest entry, which a browser stores once its visitor has seen the page. */
export function latestId(list: Update[]): string {
	return news(list)[0]?.id ?? '';
}

/**
 * Whether anything is newer than the entry a browser last saw. Nothing stored
 * means a first visit, and a newcomer has nothing to catch up on, so no marker.
 * Position decides, not the text of the id: entries of one day are in the order
 * of their times. An id that is no longer in the list falls back to its date.
 */
export function hasUnseen(seenId: string, list: Update[]): boolean {
	const entries = news(list);
	if (!seenId || !entries.length) return false;
	const at = entries.findIndex((u) => u.id === seenId);
	if (at >= 0) return at > 0;
	return entries[0].date > seenId.slice(0, 10);
}

export interface Month {
	/** `2026-11` */
	month: string;
	items: Update[];
	/** The month's small fixes, shown together after `items` */
	fixes: Update[];
}

/** Entries grouped under their month, in the order of the list. */
export function byMonth(list: Update[]): Month[] {
	const groups: Month[] = [];
	for (const u of list) {
		const month = u.date.slice(0, 7);
		let group = groups.at(-1);
		if (group?.month !== month) groups.push((group = { month, items: [], fixes: [] }));
		(u.kind === 'fixes' ? group.fixes : group.items).push(u);
	}
	return groups;
}
