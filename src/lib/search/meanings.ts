// Which meanings of a word a search result has room for.

export interface ShownMeaning {
	/** Its place among the word's meanings, from 0. */
	at: number;
	/** The meaning searched for, when it is not the word's first and so easily missed. */
	sought: boolean;
}

/**
 * The first `room` meanings, in their own order; but when none of those is one
 * the search matched, the first that matched takes the last place. The first
 * meaning stays, because it says what the word mostly is: ка́мера is 1. cell and
 * 4. camera for "camera".
 */
export function shownMeanings(count: number, matched: number[] | undefined, room: number): ShownMeaning[] {
	const places = Array.from({ length: Math.min(count, room) }, (_, i) => i);
	if (matched?.length && !matched.some((i) => i < room)) places[places.length - 1] = matched[0];
	const first = matched?.includes(0);
	return places.map((at) => ({ at, sought: !first && Boolean(matched?.includes(at)) }));
}
