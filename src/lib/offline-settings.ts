// A page kept for use without a connection was asked for without cookies, so
// it comes with nobody's settings. Once it is open it takes them from the browser.
import { localPath } from './address.ts';
import { applySetting, readSettings, type Settings } from './settings.ts';

/** `path`: the kept page's bare address. */
export function takeSettings(settings: Settings, path: string): void {
	const cookies = new Map(document.cookie.split('; ').map((pair) => {
		const at = pair.indexOf('=');
		return [pair.slice(0, at), pair.slice(at + 1)] as const;
	}));
	// Opened at the bare address by someone who reads the site in Ukrainian
	// (offline.html's link): the Ukrainian page is kept beside this one.
	if (cookies.get('lang') === 'uk' && settings.lang === 'en') return location.replace(localPath(path + location.search, 'uk'));
	const { lang, ...own } = readSettings((name) => cookies.get(name), settings.lang);
	Object.assign(settings, own);
	// Those that <html> shows as well
	for (const name of ['theme', 'background', 'font'] as const) {
		if (cookies.has(name === 'background' ? 'bg' : name)) applySetting(name, own[name]);
	}
}
