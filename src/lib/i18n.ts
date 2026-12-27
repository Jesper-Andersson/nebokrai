// Interface text in English and Ukrainian: the texts are in i18n/en.ts and
// i18n/uk.ts, and this is how the site reads them. The meanings stay in English: they
// come from English Wiktionary. Its grammar tags ("feminine", "genitive") are
// named and explained here in both languages (`grammar`); a tag with no name
// here is shown as it is stored.
//
// A browser is sent the language being read and not the other. Both came with
// every page until 2026-12-23, 97 KB of the 420 KB of scripts. `#messages` is
// the file that has them (package.json): i18n/both.ts on the server and in the
// tests, i18n/one.ts in a browser.
import { textsIn } from '#messages';
import { termOf } from './grammar.ts';
import type { Messages } from './i18n/en.ts';
import type { Lang } from './settings.ts';

export type { Messages, WordFacts } from './i18n/en.ts';

/** The texts in a language. In a browser it has to be there: src/routes/+layout.ts and `readIn` in link.ts see to it. */
export function messagesFor(lang: Lang): Messages {
	return textsIn(lang);
}

/** A label from forms.ts in the interface language (English if untranslated). */
export function formLabel(m: Messages, label: string): string {
	return m.forms[label] ?? label;
}

/** Part-of-speech display name. */
export function posLabel(m: Messages, pos: string): string {
	return m.pos[pos] ?? pos.charAt(0).toUpperCase() + pos.slice(1);
}

/** A grammar tag as a reader sees it: "animal-not-person" is "animal", or «тварина». */
export function tagLabel(m: Messages, lang: Lang, tag: string): string {
	const term = termOf(tag);
	if (term) return m.grammar.terms[term].name.toLocaleLowerCase(lang);
	return m.grammar.tags[tag] ?? tag.replace(/-/g, ' ');
}

/** A form's name with what it does not cover after it in brackets: "also (dialectal)". */
export function formName(m: Messages, lang: Lang, name: string | null, extra: string[]): string {
	const rest = extra.map((tag) => tagLabel(m, lang, tag)).join(', ');
	if (!name) return rest;
	return rest ? `${name} (${rest})` : name;
}

/** The line about a word from home as a screen reader is told it: кобіта “woman” is heard mostly in some regions. Across Ukraine: жі́нка. */
export function homeSaid(m: Messages, note: { word: string; means: string; say: string; kind: 'region' | 'older' | 'russian' | 'english' }): string {
	return `${note.word} ${m.alike.quoted(note.means)}${m.fromHome.is[note.kind]} ${m.fromHome.instead[note.kind]} ${note.say}.`;
}

/** The line about a look-alike as a screen reader is told it: In Russian, город means “city”. In Ukrainian that is місто. */
export function alikeSaid(m: Messages, note: { lang: 'ru' | 'pl'; word: string; means: string; say: string; also: boolean }): string {
	return `${m.alike.inLang[note.lang]} ${note.word} ${note.also ? m.alike.alsoMeans : m.alike.means} ${m.alike.quoted(note.means)}. ${m.alike.say} ${note.say}.`;
}

/** The line about a first name as a screen reader is told it: As a first name, Jesper is Є́спер in Ukrainian. */
export function nameSaid(m: Messages, note: { name: string; uk: string[] }): string {
	return `${m.nameNote.before} ${note.name} ${m.nameNote.is} ${note.uk.join(m.nameNote.or)}${m.nameNote.after}`;
}
