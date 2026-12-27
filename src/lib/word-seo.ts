// What a search engine shows of a word's page: its title, its description and
// where it stands among the lists. The sitemap is in seo.ts. The two were one
// file until 2026-12-24, and since the sitemap names every page there is, each
// word's page brought the visitor all the poems, modern texts and dialogues.
//
// Nothing here imports from SvelteKit, so `npm test` can run it.
import { OTHER, letterOf, letterPath, listGloss } from './browse.ts';
import { posLabel, type Messages, type WordFacts } from './i18n.ts';
import { headwordLatin } from './latin.ts';
import { localPath } from './address.ts';
import type { Lang } from './settings.ts';
import { wordPath } from './search/slug.ts';
import type { VesumWord } from './search/vesum-word.ts';
import type { WordEntry } from './search/word.ts';

const STRESS = '́';
/** Search results cut a description off at about this many characters. */
const DESCRIPTION_LENGTH = 160;

/** Only what the page really has is promised: 6% of entries have no stress mark, 43% no recording. */
function facts(entry: WordEntry): WordFacts {
	return {
		stress: entry.headword.includes(STRESS),
		audio: Boolean(entry.audio_url),
		table: entry.forms.length === 0 ? null : entry.pos === 'verb' ? 'conjugation' : 'declension',
		examples: entry.examples.length > 0
	};
}

/** Search results cut a title off at about this many characters. */
const TITLE_LENGTH = 65;
/** The most of them a meaning may take. */
const TITLE_MEANING = 40;
/** The longest word or phrase whose Latin spelling is given beside it. */
const TITLE_LATIN = 30;

/**
 * The word in Latin letters, as a title shows it: knyha, Kyyiv. Spelt as on
 * every page (latin.ts), but without the stress, which nobody types into a
 * search. Empty for what is partly in Latin letters already (QR-код) or has
 * no letters (№).
 */
export function titleLatin(word: string): string {
	return /[a-z]/i.test(word) ? '' : (headwordLatin(word) ?? '');
}

/**
 * The first meaning, short: "in, at" of "in, at [with locative] (used to
 * express…)", "Kyiv" of "Kyiv (the capital city of Ukraine)". The bracket at
 * the end is for the page, except where it is the meaning itself: "abbreviation
 * of кілометр (“kilometre”)".
 */
function titleMeaning(entry: WordEntry): string {
	const gloss = entry.senses.map((sense) => listGloss(sense.gloss)).find(Boolean) ?? '';
	const first = gloss.replaceAll(STRESS, '').split(/;(?![^(]*\))/)[0].trim();
	const bare = first.replace(/\s*\((?:[^()]|\([^()]*\))*\)$/, '');
	const text = (/[а-яіїєґ]/i.test(bare) ? first : bare || first).replace(/[.:]$/, '');
	if (text.length <= TITLE_MEANING) return text;
	const cut = text.slice(0, TITLE_MEANING).replace(/[\s,;(]+\S*$/, '');
	// Not in the middle of a bracket: "synonym of навколо", not "synonym of навколо (navkólo, “around…"
	const whole = cut.replace(/\s*\([^)]*$/, '');
	return whole !== cut && whole ? whole : `${cut}…`;
}

/**
 * книга (knyha): book · stress and declension · Nebokrai. The word, its Latin
 * spelling and its meaning are what people search for, so they come first, and
 * what else the page has is left out where the whole would be cut off.
 */
export function wordTitle(m: Messages, entry: WordEntry): string {
	// A proverb in Latin letters would leave no room for what it means
	const latin = entry.word.length <= TITLE_LATIN ? titleLatin(entry.word) : '';
	const meaning = titleMeaning(entry);
	const start = `${entry.word}${latin && ` (${latin})`}${meaning && `: ${meaning}`}`;
	const shows = m.meta.wordTitleShows(facts(entry));
	const full = [start, shows, m.meta.site].filter(Boolean).join(' · ');
	return full.length <= TITLE_LENGTH ? full : `${start} · ${m.meta.site}`;
}

/** “Friend” in Ukrainian: друг (druh), подруга (podruha). As many of the words as a search result shows, the first always. */
export function answerTitle(m: Messages, term: string, words: readonly string[]): string {
	const room = TITLE_LENGTH - ` · ${m.meta.site}`.length;
	const each = words.map((word) => `${word.replaceAll(STRESS, '')} (${titleLatin(word.replaceAll(STRESS, ''))})`);
	let title = `${m.answers.title(term)}: ${each[0]}`;
	for (const next of each.slice(1)) {
		if (`${title}, ${next}`.length > room) break;
		title += `, ${next}`;
	}
	return title;
}

/** Where a word stands among the lists: each step's name and address, the outermost first. */
export interface Crumb {
	name: string;
	path: string;
}

/** All words › К, the way down to a word through the lists by letter (browse.ts). */
export function wordTrail(m: Messages, word: string): Crumb[] {
	const letter = letterOf(word);
	return [
		{ name: m.browse.wordsTitle, path: '/words' },
		{ name: letter?.toUpperCase() ?? m.browse.otherTitle, path: letterPath(letter ?? OTHER) }
	];
}

/**
 * The same way down, and the word at its end, as a search engine reads it
 * (schema.org BreadcrumbList): Google can show it in place of the address. A
 * whole script element, because Svelte does not fill in one written in a page.
 * It is data, so the Content-Security-Policy does not stop it. No "<" is left
 * in it, or an entry spelled "</script>" would end it.
 */
export function trailData(origin: string, trail: Crumb[], word: string, lang: Lang): string {
	const steps = [...trail, { name: word, path: wordPath(word) }];
	const data = {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: steps.map(({ name, path }, i) => (
			{ '@type': 'ListItem', position: i + 1, name, item: origin + localPath(encodeURI(decodeURI(path)), lang) }))
	};
	return `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
}

/**
 * кни́га (noun): book. With the stress marked, audio, a full declension table and example sentences.
 * The meanings are shortened to keep the whole within what a search result shows.
 */
export function wordDescription(m: Messages, entry: WordEntry): string {
	const start = `${entry.headword} (${posLabel(m, entry.pos).toLowerCase()}): `;
	const shows = m.meta.wordShows(facts(entry));
	const room = Math.max(40, DESCRIPTION_LENGTH - start.length - shows.length - 2);
	let meanings = entry.senses.map((sense) => sense.gloss).join('; ');
	// Cut at the last whole word that fits
	if (meanings.length > room) meanings = meanings.slice(0, room).replace(/[\s,;(]+\S*$/, '') + '…';
	return `${start}${meanings}${meanings.endsWith('…') ? '' : '.'} ${shows}`.trim();
}

const tableOf = (word: VesumWord): WordFacts['table'] =>
	word.forms.length === 0 ? null : word.pos === 'verb' ? 'conjugation' : 'declension';

/**
 * книжечка: declension · Nebokrai. For a word only VESUM knows; such pages
 * are kept out of search engines (noindex) until the word has a meaning.
 */
export function vesumTitle(m: Messages, word: VesumWord): string {
	return `${m.meta.vesumTitle(word.word, tableOf(word))} · ${m.meta.site}`;
}

export function vesumDescription(m: Messages, word: VesumWord): string {
	return m.meta.vesumDescription(word.word, posLabel(m, word.pos).toLowerCase(), tableOf(word));
}
