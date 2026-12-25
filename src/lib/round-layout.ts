// What the rounds of practice share on a phone: the header steps aside while
// one runs, the main button stays at the foot of the screen (.ui-dock,
// app.css), and what is to be read next is brought clear of both.
//
// Grammar practice had this first (PracticeRound.svelte, PracticeGap.svelte).
// In the phrases, the dialogues and the alphabet the button stood below the
// screen after every answer: at 390 × 664 "Next" was at 671–745px and
// "I said it" at 705–819px, and at 360 × 640 the alphabet's Next took the
// focus and pulled the page 361px up, away from the letter that was asked.

/**
 * Enter held down on a button presses it over and over, and in a round the next
 * button takes the focus each time: half a second in a stage check answered
 * four questions that nobody had read (2026-12-24). Only the first press counts.
 */
export function pressOnce(event: KeyboardEvent): void {
	if (event.repeat && event.key === 'Enter' && event.target instanceof Element && event.target.closest('button')) event.preventDefault();
}

/**
 * For the bar over a round (`{@attach practising}`): slims a phone's header
 * while the round is on the page (Header.svelte), and holds Enter to one press.
 */
export function practising(): () => void {
	document.documentElement.dataset.practising = '';
	window.addEventListener('keydown', pressOnce);
	return () => {
		delete document.documentElement.dataset.practising;
		window.removeEventListener('keydown', pressOnce);
	};
}

/**
 * How far to scroll to show what lies from `top` to `bottom` in the part of
 * the window left free, from `from` to `to`: 0 if it is in view already. What
 * is taller than that part starts at its top, so it is read from the beginning.
 */
export function scrollToShow(top: number, bottom: number, from: number, to: number): number {
	if (top < from) return top - from;
	if (bottom > to) return Math.min(bottom - to, top - from);
	return 0;
}

/**
 * Where the header ends: 0 once it is out of the window. With the text set
 * large it scrolls away with the page (Header.svelte), and its foot is then
 * above the window: measured from there, a round that had scrolled out of
 * sight counted as in view, and at 200% on a phone grammar practice began with
 * nothing but the site's footer on the screen (2026-12-25).
 */
export function headerFoot(): number {
	return Math.max(0, document.querySelector('header')?.getBoundingClientRect().bottom ?? 0);
}

const GAP = 8;

/**
 * The button that goes on takes the focus without pulling the page along: at
 * the foot of the screen it is in view already. Where the foot scrolls with
 * the page (text set large), the page moves just enough to show it.
 */
export function focusNext(node: HTMLElement): void {
	node.focus({ preventScroll: true });
	const dock = node.closest('.ui-dock');
	if (dock && getComputedStyle(dock).position !== 'sticky') bringIntoView(dock);
}

/** Brings an element clear of the header and of the button at the foot, moving no more than it must. */
export function bringIntoView(node: Element | null | undefined): void {
	if (!node) return;
	const { top, bottom } = node.getBoundingClientRect();
	const from = headerFoot() + GAP;
	const dock = document.querySelector('.ui-dock, [data-practice-dock]');
	// On a wide screen the button is not fixed: it stands under what it follows
	const foot = dock && getComputedStyle(dock).position === 'sticky' ? dock.getBoundingClientRect().top : innerHeight;
	const by = scrollToShow(top, bottom, from, Math.min(foot, innerHeight) - GAP);
	if (!by) return;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	window.scrollBy({ top: by, behavior: still ? 'instant' : 'smooth' });
}
