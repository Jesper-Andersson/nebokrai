// The languages one by one, for a browser (`#messages`, ../i18n.ts). The page
// names the file of its own language, so that it comes with the page's other
// scripts and is kept with them for use without a connection
// (scripts/text-files.ts).
import type { Lang } from '../settings.ts';
import type { Messages } from './en.ts';

const files: Record<Lang, () => Promise<Messages>> = {
	en: async () => (await import('./en.ts')).en,
	uk: async () => (await import('./uk.ts')).uk
};
const loaded: Partial<Record<Lang, Messages>> = {};

export function textsIn(lang: Lang): Messages {
	const texts = loaded[lang];
	if (!texts) throw new Error(`The texts in ${lang} are not loaded`);
	return texts;
}

/** Fetch a language's texts, if they are not here yet. Fails without a connection. */
export async function loadTexts(lang: Lang): Promise<void> {
	loaded[lang] ??= await files[lang]();
}
