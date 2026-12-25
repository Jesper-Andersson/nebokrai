// What is said of a look-alike outside its page (words.ts): on the page of the
// Ukrainian word, and in a search for the Russian or Polish one. Until
// 2026-12-22 a search for город showed "vegetable garden" and one for sklep
// "burial vault", and nothing said that those are not the city and the shop.
//
// Worked out on the server, so the list is not sent to every visitor. Not part
// of search.py, whose results these are not. No Svelte, so `npm test` runs this.
import type { LookupResult } from '../search/suggest.ts';
import { isCyrillic, plain } from '../search/normalize.ts';
import { KNOWN, LOOK_ALIKES, RUSSIAN_SPELLINGS, type Foreign, type Known } from './words.ts';

export interface AlikeNote extends Foreign {
	lang: Known;
}

/** krzesło as it is typed without Polish keys: krzeslo */
export const unmarked = (word: string) =>
	word.toLowerCase().replaceAll('ł', 'l').normalize('NFD').replace(/\p{M}/gu, '');

/**
 * Also how уро́к, про́сто or за́раз is typed in Latin letters, by many more
 * visitors than mean the Polish word. Typed as Poles write it, miło still
 * gets its note.
 */
const LATIN_TOO = new Set(['urok', 'prosto', 'zaraz', 'istota', 'milo', 'portfel', 'lis', 'zakon', 'meta', 'rada', 'obraz']);

/** For the page of a Ukrainian word: what those who know Russian or Polish may take it for. */
export function alikesOf(word: string): AlikeNote[] {
	const key = plain(word);
	const listed = LOOK_ALIKES.find((each) => plain(each.word) === key);
	if (listed) return KNOWN.flatMap((lang) => (listed[lang] ? [{ lang, ...listed[lang] }] : []));
	// Only the word itself: городе and году have no page
	const spelled = RUSSIAN_SPELLINGS.find(([spellings]) => spellings.split(' ')[0] === key);
	return spelled ? [{ lang: 'ru', word: key, means: spelled[1], say: spelled[2], also: Boolean(spelled[3]) }] : [];
}

/** For a search: the word typed, if it is a Russian or Polish one with a look-alike here. */
export function alikeTyped(query: string): AlikeNote | null {
	const typed = query.trim();
	if (isCyrillic(typed)) {
		const key = plain(typed);
		const listed = LOOK_ALIKES.find((each) => each.ru && plain(each.ru.word) === key)?.ru;
		if (listed) return { lang: 'ru', ...listed };
		const spelled = RUSSIAN_SPELLINGS.find(([spellings]) => spellings.split(' ').includes(key));
		return spelled ? { lang: 'ru', word: key, means: spelled[1], say: spelled[2], also: Boolean(spelled[3]) } : null;
	}
	const key = typed.toLowerCase();
	const listed = LOOK_ALIKES.find(({ pl }) => pl && (pl.word === key || unmarked(pl.word) === key));
	if (!listed?.pl || LATIN_TOO.has(key)) return null;
	return { lang: 'pl', ...listed.pl };
}

/** A search's answer with the note, unless its first card says already that the word is not standard Ukrainian (неделя). */
export function withAlike(answer: LookupResult): LookupResult {
	const alike = answer.results[0]?.through?.kind === 'nonstandard' ? null : alikeTyped(answer.query);
	return alike ? { ...answer, alike } : answer;
}
