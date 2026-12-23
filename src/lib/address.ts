// The two languages by address: /word/knyha is the page in English and
// /uk/word/knyha the same page in Ukrainian. Until 2026-12-22 a cookie alone
// chose, and a search engine keeps no cookies, so it had never seen the
// Ukrainian site. Google asks for an address per language for that reason:
// https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
//
// There is one set of routes. src/hooks.ts takes the /uk off before a page is
// looked for, so everything in src/routes and every path written in the code
// (wordPath, '/learn') is the bare one, and a link adds the language where it
// is drawn (link.ts). The cookie still remembers the choice: whoever chose
// Ukrainian and opens a bare address goes on to the Ukrainian one
// (src/hooks.server.ts), so old links and bookmarks work as they did.
//
// Nothing here imports from SvelteKit, so `npm test` can run it.
export type Lang = 'en' | 'uk';

const UK = /^\/uk(?=\/|$)/;

/** What is not a page, and so has one address whatever the language. */
const NOT_PAGES = /^\/(api|login|auth|logout|sitemap|sitemap\.xml|picture|_app)(\/|$)/;

/** Whether a bare path can be a page, which has an address in each language. */
export const isPagePath = (path: string): boolean => !NOT_PAGES.test(path);

/** The language an address is in. */
export const langOf = (path: string): Lang => (UK.test(path) ? 'uk' : 'en');

/**
 * The address without its language: /uk/word/knyha is /word/knyha, and /uk is /.
 * One slash at the start, or the English link on /uk//evil.com would leave the site.
 */
export const barePath = (path: string): string => path.replace(UK, '').replace(/^\/*/, '/');

/**
 * A bare path in a language, with whatever follows it: /?q=kava is /uk?q=kava,
 * /grammar#cases is /uk/grammar#cases. English is the bare path itself.
 */
export function localPath(path: string, lang: Lang): string {
	return lang === 'uk' ? `/uk${path.replace(/^\/(?=[?#]|$)/, '')}` : path;
}

/**
 * Whether a bare address was opened from the same page in Ukrainian, by the link
 * at its foot that says English. A new tab opened with the middle button or the
 * menu runs no script that could remember the choice first.
 */
export function leavesUkrainian(url: URL, referer: string | null): boolean {
	try {
		const from = new URL(referer ?? '');
		return from.origin === url.origin && langOf(from.pathname) === 'uk' && barePath(from.pathname) === url.pathname;
	} catch {
		return false;
	}
}

/**
 * The language of a request: the address's own. What is not a page (the API,
 * signing in and out) is asked for by one, and takes its language from it, or
 * from the cookie when the browser does not say which page it was.
 */
export function requestLang(url: URL, referer: string | null, cookie: string | undefined): Lang {
	if (isPagePath(url.pathname)) return langOf(url.pathname);
	try {
		const from = new URL(referer ?? '');
		if (from.origin === url.origin) return langOf(from.pathname);
	} catch {
		// no page named
	}
	return cookie === 'uk' ? 'uk' : 'en';
}
