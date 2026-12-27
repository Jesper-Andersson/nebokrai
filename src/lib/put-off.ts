// What a round asked by ear does with a question that cannot be played, as when
// the connection is lost: it comes again after the others. "Listen and fill in"
// and "Hear it, write it" left it out until 2026-12-27, and without a
// connection each press on "Next" took one away, until the page stood at its
// start without a word. No Svelte, so `npm test` runs this file.

export interface HeardRound<T> {
	/** Still to be asked; the first is the one on show. */
	queue: readonly T[];
	total: number;
	/** Got wrong the first time, in the order they came. */
	missed: readonly T[];
	/** How many were put off, one after another, since the last answer: they could not be played. */
	putOff: number;
}

/** The one on show comes again after the others. */
export const putOff = <T, R extends HeardRound<T>>(round: R & HeardRound<T>): R =>
	({ ...round, queue: [...round.queue.slice(1), round.queue[0]], putOff: round.putOff + 1 });

/** When the one on show cannot be played either: none of those left can, so there is no next one to offer. */
export const isStuck = ({ queue, putOff }: Pick<HeardRound<unknown>, 'queue' | 'putOff'>): boolean => putOff >= queue.length - 1;

/** Ended with questions left that could not be played: those never answered are not counted. */
export const cutShort = <T, R extends HeardRound<T>>(round: R & HeardRound<T>): R =>
	({ ...round, queue: [], total: round.total - round.queue.filter((each) => !round.missed.includes(each)).length });
