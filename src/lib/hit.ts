// Tells the site that a page was shown or a search made, for the visit
// counts (POST /api/hit, src/lib/server/stats.ts). sendBeacon goes out even
// while the page is being left, sets no cookie of its own and is never waited for.

// `referrer` goes with the first page of a visit only (referringSite below).
// `suggested` is how many "did you mean" guesses stood under the answer: a
// search with no results but a guess is not counted as one that found nothing.
// `engaged` follows a view once a person has shown themselves on that page
// (watchEngagement below); a search says whether its page had by then.
export type Hit =
	| { kind: 'view'; path: string; referrer?: string }
	| { kind: 'engaged'; path: string }
	| { kind: 'search'; query: string; results: number; suggested: number; engaged: boolean };

/**
 * The site that sent the visitor here, as a host name: `www.google.com`
 * from `https://www.google.com/search?q=…`. The rest of that address never
 * leaves the browser. Empty when there is none, or when it is this site (a
 * reload, a link opened in a new tab).
 */
export function referringSite(referrer: string, here: string): string {
	try {
		const host = new URL(referrer).hostname;
		return host === here ? '' : host;
	} catch {
		return ''; // no referrer at all
	}
}

export function sendHit(hit: Hit): void {
	if (typeof navigator === 'undefined' || !navigator.sendBeacon) return;
	// A browser driven by a program (a test, a screenshot run) is not a visitor
	if (navigator.webdriver) return;
	try {
		navigator.sendBeacon('/api/hit', JSON.stringify(hit));
	} catch {
		// A browser may refuse a beacon (too many queued): the count is not worth an error.
	}
}

/**
 * How long a page must be on screen before the visit counts as a person's
 * without any input: Google Analytics' "engaged session" is ten seconds too.
 *
 * Why a visit has to earn it: on 26 to 28 Nov 2026 a scraper drove a real
 * browser through residential addresses in many countries, one page from
 * each, and was counted as about 98,000 visitors. It hid navigator.webdriver
 * and sent a browser's user agent, so neither check above saw it; it never
 * clicked, scrolled or stayed. The plain view is still counted beside this.
 */
export const ENGAGED_MS = 10_000;

const INPUT = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

/** What watchEngagement needs of `window` and `document`, so a test can stand in for them. */
export interface EngagementScope {
	window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
	document: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>;
}

/**
 * Calls `engaged` once, on the first click, tap, key or scroll, or after
 * ENGAGED_MS with the tab visible (time in a hidden tab does not count).
 * Returns a function that stops watching without calling it.
 */
export function watchEngagement(engaged: () => void, scope?: EngagementScope, ms = ENGAGED_MS): () => void {
	const env = scope ?? (typeof window === 'undefined' ? null : { window, document });
	if (!env) return () => {};
	let left = ms;
	let since = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	// Capture, so a scroll inside a list or a table counts too: scroll does not bubble
	const options = { capture: true, passive: true };
	const run = () => {
		since = Date.now();
		timer = setTimeout(fire, left);
	};
	const pause = () => {
		clearTimeout(timer);
		timer = undefined;
		left = Math.max(0, left - (Date.now() - since));
	};
	const visibility = () => {
		if (env.document.visibilityState === 'visible') {
			if (timer === undefined) run();
		} else if (timer !== undefined) pause();
	};
	const stop = () => {
		clearTimeout(timer);
		for (const name of INPUT) env.window.removeEventListener(name, fire, options);
		env.document.removeEventListener('visibilitychange', visibility);
	};
	function fire() {
		stop();
		engaged();
	}
	for (const name of INPUT) env.window.addEventListener(name, fire, options);
	env.document.addEventListener('visibilitychange', visibility);
	if (env.document.visibilityState === 'visible') run();
	return stop;
}

// Whether a person has shown themselves on the page now shown, for the
// searches made on it. The layout sets it per page (+layout.svelte).
let pageEngaged = false;
let stopWatching = () => {};

/**
 * Start watching a newly shown page: report it engaged once it is, and stop
 * watching the last one. `null` only stops (a page that is not counted).
 */
export function watchPage(path: string | null): void {
	stopWatching();
	stopWatching = () => {};
	pageEngaged = false;
	if (path === null) return;
	stopWatching = watchEngagement(() => {
		pageEngaged = true;
		sendHit({ kind: 'engaged', path });
	});
}

/**
 * Report a search once its answer has been looked at: on screen for
 * SEARCH_SEEN_MS, or a result opened before that. Not per letter typed.
 * Call `shown` with each new answer (null when the box is emptied, which
 * drops one not yet reported) and `leaving` before a result is opened.
 * Closing the tab or leaving the site with an answer on screen reports it
 * too (pagehide): the visitor read it and went. Each search says whether
 * a person had shown themselves on the page by then: a scraper opening
 * /?q=… and leaving is counted, but its words are not kept.
 */
export const SEARCH_SEEN_MS = 1500;

export function searchReporter() {
	let reported = '';
	let pending: { query: string; results: number; suggested: number } | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;
	// Listening only while an answer waits, so a reporter that is done holds nothing
	const listen = (on: boolean) => {
		if (typeof window === 'undefined') return;
		if (on) window.addEventListener('pagehide', flush);
		else window.removeEventListener('pagehide', flush);
	};
	const flush = () => {
		clearTimeout(timer);
		listen(false);
		if (pending && pending.query !== reported) {
			reported = pending.query;
			sendHit({ kind: 'search', ...pending, engaged: pageEngaged });
		}
		pending = null;
	};
	return {
		shown(answer: { query: string; results: unknown[]; suggestions: unknown[] } | null) {
			clearTimeout(timer);
			pending = answer && answer.query.trim()
				? { query: answer.query.trim(), results: answer.results.length, suggested: answer.suggestions.length }
				: null;
			listen(Boolean(pending));
			if (pending) timer = setTimeout(flush, SEARCH_SEEN_MS);
		},
		leaving: flush
	};
}
