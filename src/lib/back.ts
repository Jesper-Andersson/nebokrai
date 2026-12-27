// The phone's Back: the button, or the swipe from the edge of the screen.
//
// In the Android app nothing else goes back, and Back was only ever the page
// before: with the quick search, the settings or a word's card open it left the
// page under them, and in the middle of a round it left the round's page for
// the one before it (tried 2026-12-24). In an app Back first shuts what is open
// on top, so here it does too, and in a round it presses Stop.
//
// The browser's own way for this is the CloseWatcher
// (https://developer.mozilla.org/docs/Web/API/CloseWatcher): Back goes to the
// newest one, and to the page before when there is none. It adds nothing to the
// history, and the browser sees to it that a page cannot hold Back for ever.
// Where a browser has none, Back is what it was.

interface Watcher {
	onclose: (() => void) | null;
	destroy(): void;
}

/** What is needed of the window, so that a test can stand in for it. */
interface Surroundings {
	CloseWatcher?: new () => Watcher;
	matchMedia(query: string): { matches: boolean };
	addEventListener(type: 'keydown', listener: (event: KeyboardEvent) => void, capture: boolean): void;
	removeEventListener(type: 'keydown', listener: (event: KeyboardEvent) => void, capture: boolean): void;
}

/**
 * Have the next Back call `back` in place of leaving the page. The function
 * returned gives Back up again.
 *
 * Only on a touch screen. With a keyboard a CloseWatcher hears Escape, which the
 * panels hear for themselves, and which must not end a round. A tablet can have
 * both, so there Escape is told apart and the watcher put back.
 */
export function takeBack(back: () => void, around: Surroundings = window as unknown as Surroundings): () => void {
	const Watch = around.CloseWatcher;
	if (!Watch || !around.matchMedia('(pointer: coarse)').matches) return () => {};
	let watcher: Watcher | null = null;
	// When Escape was last pressed: the watcher hears of it at once, and a Back
	// some time after it is a Back. The Escape that shuts a panel (below) is no key.
	let escaped = -Infinity;
	const hear = (event: KeyboardEvent) => {
		if (event.isTrusted) escaped = event.key === 'Escape' ? performance.now() : -Infinity;
	};
	const watch = () => {
		watcher = new Watch();
		watcher.onclose = () => {
			watcher = null;
			if (performance.now() - escaped < 300) watch();
			else back();
		};
	};
	around.addEventListener('keydown', hear, true);
	watch();
	return () => {
		around.removeEventListener('keydown', hear, true);
		watcher?.destroy();
		watcher = null;
	};
}

/** For the button that ends a round (`{@attach pressedByBack}`): Back presses it for as long as it is on the page. */
export const pressedByBack = (button: HTMLElement): (() => void) => takeBack(() => button.click());

const PANELS = '[role="dialog"], [role="menu"]';

/**
 * Back shuts any panel or menu that is open. Bits UI puts each one at the end of
 * <body>, so they are met here, all of them, and one that is added later needs
 * nothing of its own. It is shut as by Escape: Bits UI then shuts the topmost
 * and gives the focus back to the button that opened it.
 */
export function backShutsPanels(): () => void {
	const open = new Map<Element, () => void>();
	const shut = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
	const look = () => {
		for (const [panel, giveUp] of open) {
			if (panel.isConnected) continue;
			giveUp();
			open.delete(panel);
		}
		for (const child of document.body.children) {
			const panel = child.matches(PANELS) ? child : child.querySelector(PANELS);
			// The page itself is a child of <body> too, and its own content is not a panel over it
			if (panel && !child.querySelector('main') && !open.has(panel)) open.set(panel, takeBack(shut));
		}
	};
	const observer = new MutationObserver(look);
	observer.observe(document.body, { childList: true });
	look();
	return () => {
		observer.disconnect();
		for (const giveUp of open.values()) giveUp();
	};
}
