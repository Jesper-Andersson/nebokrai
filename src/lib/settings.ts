// The visitor's settings. They live in cookies so the server can render the
// page in the right theme (hooks.server.ts). The language is in the page's
// address; its cookie remembers the choice for the next visit (address.ts).
import { getContext, setContext } from 'svelte';
import type { Lang } from './address.ts';

export type { Lang };
export type Theme = 'system' | 'light' | 'sepia' | 'dark';
/** On-screen keyboard layout: standard ЙЦУКЕН, or phonetic (xkb "homophonic"). */
export type KeyboardLayout = 'standard' | 'phonetic';

/**
 * The page's colour in each theme (--bg in app.css), for the phone's own bar
 * over the page: the strip with the clock, which in the Android app is all
 * there is above the header. It followed the phone's theme alone, so whoever
 * chose Dark on a light phone had a white strip over a black page (2026-12-24).
 */
export const BAR = { light: '#f7f6f2', sepia: '#e3d5b8', dark: '#131211' } as const;

/** The bar's colour on a light phone and on a dark one. A theme that was chosen is the same on both. */
export const barColours = (theme: Theme): { light: string; dark: string } =>
	theme === 'system' ? { light: BAR.light, dark: BAR.dark } : { light: BAR[theme], dark: BAR[theme] };

/** What is behind the page: the theme's plain colour, or one of the photos in src/lib/assets/backgrounds. */
export type Background = 'plain' | 'field' | 'hills';
export const BACKGROUNDS: Background[] = ['plain', 'field', 'hills'];

/** Whether the radio button is in the corner of the page (RadioPlayer.svelte). Off until the visitor asks for it. */
export type RadioButton = 'off' | 'on';

/** The face of titles, example sentences and pages of text: Zakon, or Fixel like the rest of the page. */
export type FontChoice = 'serif' | 'sans';
export const FONTS: FontChoice[] = ['serif', 'sans'];

/** A switch that is only on or off. */
export type OnOff = 'off' | 'on';

export interface Settings {
	/** Read from the page's address and never set: readIn in link.ts goes to the other language's. */
	readonly lang: Lang;
	theme: Theme;
	layout: KeyboardLayout;
	background: Background;
	font: FontChoice;
	radio: RadioButton;
	/** The headword in Latin letters under it (vodá). On unless turned off. */
	roman: OnOff;
	/** The headword in the phonetic alphabet ([wɔˈda]). Off unless turned on: most learners do not read it. */
	ipa: OnOff;
	/**
	 * The English under an example sentence, and the word of the day's meanings,
	 * blurred until pressed (Translation.svelte). Until the visitor chooses, it
	 * is on in the English interface and off in the Ukrainian one: a learner
	 * reads the Ukrainian first, but for someone who reads the site in
	 * Ukrainian the English is what they came to look up, and it met them
	 * blurred (2026-12).
	 */
	blur: OnOff;
	/**
	 * Not a choice of the visitor's: the id of the newest entry on /updates this
	 * browser has seen (src/lib/updates.ts), or '' on a first visit. It is a
	 * cookie like the rest so that the server can colour the footer's link on
	 * the first paint.
	 */
	seen: string;
	/**
	 * Not a choice either: the id of the appeal (src/lib/appeal.ts) whose banner
	 * this browser closed, or ''. A cookie, so a closed banner is left out of
	 * the page the server sends instead of flashing and then going.
	 */
	closed: string;
	/**
	 * Not a choice either: 'on' once this browser has pressed a blurred
	 * translation. Until then the first blurred line of a page says "Show the
	 * English" in words (Translation.svelte): on a phone, where no pointer
	 * rests on it to raise the tooltip, the blur alone looked like a fault. A
	 * cookie, so the words are left out of the page the server sends to someone
	 * who knows.
	 */
	revealed: OnOff;
}

/** `lang` is the page's, which its address says (address.ts), not the cookie. */
export function readSettings(cookie: (name: string) => string | undefined, lang: Lang): Settings {
	const theme = cookie('theme');
	const background = cookie('bg');
	const seen = cookie('seen') ?? '';
	const closed = cookie('closed') ?? '';
	const blur = cookie('blur');
	return {
		lang,
		theme: theme === 'light' || theme === 'sepia' || theme === 'dark' ? theme : 'system',
		layout: cookie('kbd') === 'phonetic' ? 'phonetic' : 'standard',
		background: background === 'field' || background === 'hills' ? background : 'plain',
		font: cookie('font') === 'sans' ? 'sans' : 'serif',
		radio: cookie('radio') === 'on' ? 'on' : 'off',
		roman: cookie('roman') === 'off' ? 'off' : 'on',
		ipa: cookie('ipa') === 'on' ? 'on' : 'off',
		blur: blur === 'on' || blur === 'off' ? blur : lang === 'uk' ? 'off' : 'on',
		// Anything that is not shaped like an id counts as a first visit
		seen: /^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(seen) ? seen : '',
		closed: /^[a-z0-9-]+$/.test(closed) ? closed : '',
		revealed: cookie('revealed') === 'on' ? 'on' : 'off'
	};
}

// The value a switch has when its cookie is not set; only the other value is written down.
// Not `blur`: what it is when unset depends on the language, so a choice is written either way.
const SWITCH_DEFAULTS = { radio: 'off', roman: 'on', ipa: 'off' } as const;

const YEAR = 60 * 60 * 24 * 365;
// A closed appeal comes back after a month: long enough not to nag, short
// enough that a reader who closed it on the first day sees it once more.
const MONTH = 60 * 60 * 24 * 30;

/** The settings a `document.cookie` holds, for a page in `lang`. */
export function settingsIn(cookies: string, lang: Lang): Settings {
	const values = new Map(
		cookies.split('; ').map((pair) => {
			const at = pair.indexOf('=');
			return [pair.slice(0, at), pair.slice(at + 1)] as const;
		})
	);
	return readSettings((name) => values.get(name), lang);
}

/**
 * Browser only: bring the page up to the cookies. They may say something else
 * than the page does: a theme chosen in another tab, or `blur`, which until it
 * is chosen depends on the language, and turned itself off on the first reload
 * after the language was changed.
 */
export function catchUp(settings: Settings): void {
	// With cookies blocked, the choices are in the page alone
	if (!navigator.cookieEnabled) return;
	const { lang: _, ...kept } = settingsIn(document.cookie, settings.lang);
	Object.assign(settings, kept);
	mark('data-theme', kept.theme, 'system');
	paintBar(kept.theme);
	mark('data-bg', kept.background, 'plain');
	mark('data-font', kept.font, 'serif');
}

/** The settings app.css reads off <html>; the usual one is no attribute at all. */
function mark(attribute: string, value: string, usual: string): void {
	if (value === usual) document.documentElement.removeAttribute(attribute);
	else document.documentElement.setAttribute(attribute, value);
}

/** The two lines in app.html, which the server wrote for the theme of that moment. */
function paintBar(theme: Theme): void {
	for (const [phone, colour] of Object.entries(barColours(theme))) {
		document.querySelector(`meta[name="theme-color"][media*="${phone}"]`)?.setAttribute('content', colour);
	}
}

/** Browser only: remember a setting and apply it to the page at once. */
export function applySetting<K extends keyof Settings>(name: K, value: Settings[K]): void {
	if (name === 'theme') {
		mark('data-theme', value as Theme, 'system');
		paintBar(value as Theme);
		if (value === 'system') {
			document.cookie = 'theme=; path=/; max-age=0; samesite=lax';
		} else {
			document.cookie = `theme=${value}; path=/; max-age=${YEAR}; samesite=lax`;
		}
	} else if (name === 'lang') {
		document.cookie = `lang=${value}; path=/; max-age=${YEAR}; samesite=lax`;
	} else if (name === 'background') {
		// <html data-bg="field"> puts the photo behind the page (app.css).
		mark('data-bg', value as Background, 'plain');
		if (value === 'plain') {
			document.cookie = 'bg=; path=/; max-age=0; samesite=lax';
		} else {
			document.cookie = `bg=${value}; path=/; max-age=${YEAR}; samesite=lax`;
		}
	} else if (name === 'font') {
		// <html data-font="sans"> sets the reading roles in Fixel (app.css).
		mark('data-font', value as FontChoice, 'serif');
		if (value === 'serif') {
			document.cookie = 'font=; path=/; max-age=0; samesite=lax';
		} else {
			document.cookie = `font=${value}; path=/; max-age=${YEAR}; samesite=lax`;
		}
	} else if (name === 'blur') {
		document.cookie = `blur=${value}; path=/; max-age=${YEAR}; samesite=lax`;
	} else if (name === 'radio' || name === 'roman' || name === 'ipa') {
		// Nothing on <html>: the page draws these from the settings object.
		if (value !== SWITCH_DEFAULTS[name as keyof typeof SWITCH_DEFAULTS]) document.cookie = `${name}=${value}; path=/; max-age=${YEAR}; samesite=lax`;
		else document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
	} else if (name === 'seen') {
		document.cookie = `seen=${value}; path=/; max-age=${YEAR}; samesite=lax`;
	} else if (name === 'revealed') {
		document.cookie = `revealed=${value}; path=/; max-age=${YEAR}; samesite=lax`;
	} else if (name === 'closed') {
		document.cookie = `closed=${value}; path=/; max-age=${MONTH}; samesite=lax`;
	} else {
		document.cookie = `kbd=${value}; path=/; max-age=${YEAR}; samesite=lax`;
	}
}

// One reactive settings object per page, shared through Svelte context (not a
// module variable, which the server would share between visitors).
const KEY = Symbol('settings');

export function provideSettings(settings: Settings): void {
	setContext(KEY, settings);
}

export function useSettings(): Settings {
	return getContext<Settings>(KEY);
}
