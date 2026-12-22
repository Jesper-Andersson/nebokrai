// The address a link, a button or a `goto` leads to, in the language the
// visitor is reading (address.ts). Every link to a page of this site goes
// through linkTo; tests/address.test.ts finds the ones that do not. A link
// without it would drop a reader of the Ukrainian site into the English one.
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { barePath, langOf, localPath } from './address.ts';
import { applySetting, type Lang } from './settings.ts';

/** The address shown. `page.url` stays at the page's first one when only the address was changed (a shallow `goto`). */
const shown = (): Pick<URL, 'pathname' | 'search' | 'hash'> => page.shallow?.url ?? page.url;

/** The language of the page. */
export const pageLang = (): Lang => langOf(shown().pathname);

/** The page's path without its language, to compare with the paths in the code. */
export const pagePath = (): string => barePath(page.url.pathname);

/** A path of this site in the language of the page. */
export const linkTo = (path: string): string => localPath(path, pageLang());

/** The page being read, in either language. */
export function pageIn(lang: Lang): string {
	const { pathname, search, hash } = shown();
	return localPath(barePath(pathname) + search + hash, lang);
}

/** The language chosen on this visit, in this tab. */
let chosen: Lang | null = null;

/**
 * Read on in another language: remember it, and change the address under the
 * page. Shallow, so nothing is loaded and a round under way stays where it is,
 * and in place of the old address, so that Back still leaves the page.
 */
export function readIn(lang: Lang): void {
	applySetting('lang', lang);
	chosen = lang;
	if (lang === pageLang()) return;
	// The search box writes the address too, and `shown` may be a letter behind it
	const address = localPath(barePath(location.pathname) + location.search + location.hash, lang);
	void goto(address, { shallow: true, replace: true, state: page.state }).catch(() => {});
}

/**
 * After a page is shown: Back to one read before the language was changed is
 * shown in the new language too, or its links would lead on in the old one.
 */
export function keepChosen(): void {
	if (chosen) readIn(chosen);
}
