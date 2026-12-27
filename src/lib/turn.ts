// One word or line sounds at a time, whatever part of the page plays it. The
// headword's button, the recording beside it (RecordCompare.svelte) and the
// words of a list each had a player of their own, so pressing twice, or one and
// then another, played both at once, and what sounded got into the learner's
// own recording. Whoever is about to sound takes the turn here first, and
// leaves what stops it; that is called when the next one takes the turn.
//
// The radio is not among them: it is turned down instead (radio.svelte.ts duck).
// No Svelte, so `npm test` runs this file.

let stopLast = () => {};

/** Stop what sounds now. `stop` is for the next to call, perhaps long after this has ended: it must bear that. */
export function takeTurn(stop: () => void): void {
	const before = stopLast;
	stopLast = stop;
	// The same player starting its next word has stopped its last one itself
	if (before !== stop) before();
}

/** Stop what sounds now, with nothing in its place: a page that is left, a microphone about to listen. */
export const silence = (): void => takeTurn(() => {});
