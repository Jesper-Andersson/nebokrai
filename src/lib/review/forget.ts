// Whether this browser may delete what a signed-out visitor has learnt.
//
// WebKit, the engine of Safari, deletes what a site's scripts have stored
// after seven days without the visitor using the site: the flashcards, the
// saved words and the letters of anyone not signed in
// (https://webkit.org/tracking-prevention/). Every browser on an iPhone or
// iPad is built on WebKit. A learner who took a week off would come back to
// an empty page, and the site said only "kept in this browser".
//
// A site opened from the home screen is exempt, but has a store of its own
// that starts empty (https://bugs.webkit.org/show_bug.cgi?id=181849), so
// "add it to your home screen" would look like the very loss it was meant to
// prevent. Signing in is the one way offered.

/** What is asked of `navigator`, so a test can stand in for it. */
export interface Browser {
	userAgent: string;
	/** Opened from the home screen or the Dock, with no browser bars */
	standalone: boolean;
}

/** Whether the browser is one that deletes a site's storage after a week without a visit. */
export function mayForget({ userAgent, standalone }: Browser): boolean {
	if (standalone) return false;
	// Chrome on a Mac names AppleWebKit too, for old times' sake; on an iPhone it says CriOS and is WebKit
	return /iPhone|iPad|iPod|Macintosh/.test(userAgent) && /AppleWebKit/.test(userAgent) && !/Chrome\//.test(userAgent);
}

export const thisBrowser = (): Browser => ({
	userAgent: navigator.userAgent,
	standalone: matchMedia('(display-mode: standalone)').matches
});

/** Cards, or saved words, from which there is something to lose: less than a first day's words is no loss to warn of. */
export const WORTH_KEEPING = 5;
/** How long "Not now" puts the warning away (ms): it would be too late after the week itself. */
export const NOT_NOW_FOR = 3 * 24 * 60 * 60 * 1000;
