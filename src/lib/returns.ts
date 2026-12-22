// What is practised in whole sets (a group of the first phrases, a dialogue)
// comes back for another round on a few later days. Which sets were practised,
// and when, is a progress record (review/progress.ts SetsRecord): in this
// browser, and in the account when signed in.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

/**
 * Days from one round of a set to its next: five rounds over a month, then
 * it is left alone. One session with no return fades; that the returns be
 * days apart, and the gaps longer the longer it is to be kept, is well shown
 * (https://pubmed.ncbi.nlm.nih.gov/19076480). These very numbers, and that
 * four returns are enough, are the site's own guess.
 */
export const GAPS: readonly number[] = [1, 3, 7, 21];

/** Rounds that counted, and the day of the last one (review/fsrs.ts dayNumber). */
export interface Practised {
	times: number;
	day: number;
}
export type Progress<Id extends string> = Readonly<Partial<Record<Id, Practised>>>;

/** The rules above for the sets named, in their order. */
export function returning<Id extends string>(ids: readonly Id[]) {
	/** Days until a set is to be practised again, 0 or less when it is time; null for one never practised or finished with. */
	function daysLeft(progress: Progress<Id>, id: Id, today: number): number | null {
		const last = progress[id];
		const gap = last && GAPS[last.times - 1];
		return last && gap ? last.day + gap - today : null;
	}

	/** The sets to practise again today. */
	const due = (progress: Progress<Id>, today: number): Id[] =>
		ids.filter((id) => (daysLeft(progress, id, today) ?? 1) <= 0);

	/** After a finished round. One done before its day is extra: the set still comes back when it would have. */
	function practised(progress: Progress<Id>, id: Id, today: number): Progress<Id> {
		if (progress[id] && !due(progress, today).includes(id)) return progress;
		return { ...progress, [id]: { times: (progress[id]?.times ?? 0) + 1, day: today } };
	}

	/** The first set not practised yet, or null once all have been. */
	const next = (progress: Progress<Id>): Id | null => ids.find((id) => !progress[id]) ?? null;

	return { daysLeft, due, practised, next };
}
