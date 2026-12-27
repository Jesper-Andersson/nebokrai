// A bar that stays in sight under the site's header while the page scrolls: a
// story's player (PlayerBar.svelte) and the ticked words on /saved.
//
// Two things are only known in the browser. Where the header ends: with the
// text set large on a phone it scrolls away with the page (Header.svelte), and
// the bar, held as far down as the header is tall, then hung in the middle of
// the screen with the story showing over and under it. And how far down the bar
// reaches: going back through a page with Shift and Tab, or by the arrows from
// word to word, the browser brought the word up to under the header, where the
// bar lay over it (both 2026-12-27).
import type { Attachment } from 'svelte/attachments';

/** Air between the bar and what the keyboard brings under it. */
const GAP = 8;

/** `on`: the bar is held there now. */
export const underHeader = (on: boolean): Attachment<HTMLElement> => (bar) => {
	const header = document.querySelector('header');
	const root = document.documentElement;
	const measure = () => {
		const top = header && getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
		bar.style.top = `${top}px`;
		// In place of the one in app.css, which knows of the header alone
		const covered = on && getComputedStyle(bar).position === 'sticky' ? top + bar.offsetHeight + GAP : 0;
		root.style.scrollPaddingTop = covered ? `${covered}px` : '';
		// The bar's own buttons stand in that room and are in sight all the same:
		// without this each Tab among them moved the page up by 370px (app.css)
		bar.style.setProperty('--covered', `${-covered}px`);
	};
	const watch = new ResizeObserver(measure);
	if (header) watch.observe(header);
	watch.observe(bar);
	bar.dataset.underHeader = '';
	// A phone turned on its side can let the header go without changing its height
	addEventListener('resize', measure);
	measure();
	return () => {
		watch.disconnect();
		removeEventListener('resize', measure);
		root.style.scrollPaddingTop = '';
	};
};
