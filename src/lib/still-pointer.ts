// Whether the mouse came to a word, or the word came to the mouse. A browser
// says "the pointer entered" in both cases. In a dialogue's practice the line
// appears right under the button just pressed, and the card of whichever word
// lay under the arrow opened by itself, over the buttons that take the answer.
// A page scrolled under a resting mouse did the same.

let last: { x: number; y: number } | null = null;

// When a word enters by a real movement, that is told before the movement
// itself, so `last` is still where the pointer was
if (typeof window !== 'undefined') {
	const note = ({ clientX, clientY }: PointerEvent) => (last = { x: clientX, y: clientY });
	addEventListener('pointermove', note, { capture: true, passive: true });
	addEventListener('pointerdown', note, { capture: true, passive: true });
}

/** For a pointerenter: the pointer is where it was, so it is the page that moved. */
export const pageMoved = ({ clientX, clientY }: Pick<PointerEvent, 'clientX' | 'clientY'>): boolean =>
	last !== null && last.x === clientX && last.y === clientY;
