// What search engines are told about the site: the title and description of a
// word's page, and the sitemap that lists the pages to put forward. The other
// word pages are reached through the lists by letter (/words).
//
// Nothing here imports from SvelteKit, so `npm test` can run it.
import {
	ALPHABET, COMMON_PER_PAGE, COMMON_WORDS, OTHER, WORDS_PER_PAGE, commonPath, letterOf, letterPath, listGloss
} from './browse.ts';
import { EXTENSION_LIVE } from './extension.ts';
import { posLabel, type Messages, type WordFacts } from './i18n.ts';
import { headwordLatin } from './latin.ts';
import { DIALOGUE_IDS, dialoguePath } from './dialogues.ts';
import { CHECK_IDS, checkPath } from './check/ids.ts';
import { HUBS } from './learn/features.ts';
import { CASES, CASES_PATH, casePath } from './grammar.ts';
import { TEXT_IDS, textPath } from './modern-texts.ts';
import { MOVING_IDS, MOVING_PATH, repliesPath } from './moving.ts';
import { POEM_IDS, poemPath } from './poems.ts';
import { GROUP_IDS, groupPath } from './phrases.ts';
import { NUMBER_SET_IDS, numberPath } from './numbers/sets.ts';
import { WORD_TOPIC_IDS, topicPath } from './word-topics.ts';
import { INTROS, POINTS_PATH, introPath } from './practice/intros.ts';
import { ANSWERS_PATH, ANSWER_IDS, answerPath } from './in-ukrainian/list.ts';
import { localPath } from './address.ts';
import type { Lang } from './settings.ts';
import type { Db } from './search/db.ts';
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

/** The pages for everyone, apart from the words. /saved and /report are left out on purpose. */
export const PAGES = [
	'/', '/learn', '/alphabet', '/grammar', '/practice', '/read', '/read/your-text', '/resources', '/support', '/about', '/teachers', '/sources', '/privacy',
	'/words', '/updates', '/placement', '/stress', '/look-alikes', '/from-home', '/spelling', '/typing', '/listening', '/build', '/your-name',
	// The pages that lead on to several others (learn/features.ts)
	...Object.values(HUBS).map((hub) => hub.href),
	// For those who have not decided yet
	'/is-ukrainian-hard', '/russian-or-ukrainian',
	// The checks of the path's stages, the list and a page each
	'/check', ...CHECK_IDS.map(checkPath),
	// The first phrases, a page for each group
	...GROUP_IDS.map(groupPath),
	// The everyday dialogues, the list and a page each
	'/dialogues', ...DIALOGUE_IDS.map(dialoguePath),
	// Moving to Ukraine, the way through and a page of replies each
	MOVING_PATH, ...MOVING_IDS.map(repliesPath),
	// The poems, the same way
	'/poems', ...POEM_IDS.map(poemPath),
	// The modern texts, the same way
	'/modern-texts', ...TEXT_IDS.map(textPath),
	// What an English word is in Ukrainian, the list and a page each
	ANSWERS_PATH, ...ANSWER_IDS.map(answerPath),
	// The words by topic, the list and a page each
	'/topics', ...WORD_TOPIC_IDS.map(topicPath),
	// Numbers, days, months, dates, the time and prices, the same way
	'/numbers', ...NUMBER_SET_IDS.map(numberPath),
	// The grammar points, a page each (practice/intros.ts)
	POINTS_PATH, ...INTROS.map((intro) => introPath(intro.id)),
	// The seven cases, their tables and a page each (practice/cases.ts)
	CASES_PATH, ...CASES.map(casePath),
	// The browser extension's page, once a store has it
	...(EXTENSION_LIVE ? ['/extension'] : [])
];

const xml = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * The most addresses in one part of the sitemap. A file may hold 50,000; half
 * of that leaves room and is quicker to make.
 */
export const SITEMAP_PART = 25_000;

/** A word this common is in the sitemap even without an example sentence. */
export const SITEMAP_COMMON = 10_000;

/**
 * Every address the sitemap names, in groups that never share a part, so that
 * Search Console (which can count each part by itself) tells the pages for
 * learners from the words.
 *
 * First the pages for everyone and the stories. Then the pages that list the
 * words (browse.ts): the ten of the common words, and each letter's, as many
 * as its words fill. A letter is a Cyrillic address, written here the way a
 * browser sends it (%D0%BF for п). After them the words, most common first.
 *
 * Not every word: those with an example sentence and the SITEMAP_COMMON
 * commonest, 15,700 of 48,300 pages. All were listed until December 2026. On 24
 * November Google dropped about 17,000 of the 22,000 pages it had indexed,
 * and it left 26,600 more unread. Half the words have neither an example nor
 * a rank, and many of those pages are a headword and one line. The rest keep
 * their pages, may be indexed, and are reached from the lists by letter; they
 * are only not put forward. Several words can share a page (а, А and -а are
 * all /word/a); it is listed once, when any of them qualifies.
 */
async function sitemapGroups(db: Db): Promise<string[][]> {
	const rows = await db.all<{ word: string; shown: number }>(
		`SELECT word, max(coalesce(freq_rank, 1e9) <= ${SITEMAP_COMMON}
		   OR EXISTS (SELECT 1 FROM examples WHERE entry_id = entries.id)
		   OR EXISTS (SELECT 1 FROM senses WHERE entry_id = entries.id AND examples <> '[]')) AS shown
		 FROM entries GROUP BY word ORDER BY min(coalesce(freq_rank, 1e9)), word`);
	// The Ukrainian addresses of the pages whose text is in Ukrainian there. Not of
	// the words: those pages differ in their labels alone, and a search engine learns
	// of them from the page in English (hreflang, routes/+layout.svelte).
	const pages = new Set([...PAGES, ...PAGES.map((path) => localPath(path, 'uk'))]);
	// The stories, once the database has them (data/import_stories.py)
	try {
		for (const { slug } of await db.all<{ slug: string }>('SELECT slug FROM texts ORDER BY id')) pages.add(`/read/${slug}`);
	} catch {
		// no stories' tables in this database yet
	}
	const words = new Set<string>();
	for (let page = 1; page <= COMMON_WORDS / COMMON_PER_PAGE; page++) words.add(commonPath(page));
	const under = new Map<string, number>();
	for (const { word } of rows) {
		const letter = letterOf(word) ?? OTHER;
		under.set(letter, (under.get(letter) ?? 0) + 1);
	}
	for (const letter of [...ALPHABET, OTHER]) {
		const count = Math.ceil((under.get(letter) ?? 0) / WORDS_PER_PAGE);
		for (let page = 1; page <= count; page++) words.add(encodeURI(letterPath(letter, page)));
	}
	for (const { word, shown } of rows) if (shown) words.add(wordPath(word));
	return [[...pages], [...words]];
}

/** The groups cut into parts of at most SITEMAP_PART addresses. */
async function sitemapParts(db: Db): Promise<string[][]> {
	return (await sitemapGroups(db)).flatMap((group) =>
		Array.from({ length: Math.ceil(group.length / SITEMAP_PART) }, (_, i) =>
			group.slice(i * SITEMAP_PART, (i + 1) * SITEMAP_PART)));
}

const HEAD = '<?xml version="1.0" encoding="UTF-8"?>';
const NAMESPACE = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';

/** sitemap.xml: the list of the sitemap's parts, /sitemap/1.xml and on. */
export async function sitemapIndex(db: Db, origin: string): Promise<string> {
	const parts = (await sitemapParts(db)).length;
	const maps = Array.from({ length: parts }, (_, i) => `<sitemap><loc>${xml(`${origin}/sitemap/${i + 1}.xml`)}</loc></sitemap>`);
	return [HEAD, `<sitemapindex ${NAMESPACE}>`, ...maps, '</sitemapindex>', ''].join('\n');
}

/**
 * One part of the sitemap, counted from 1, or null when there is no such part.
 * `dates` says when a page's text last changed (server/page-dates.ts); a page
 * it does not name, such as every word, is listed without a date.
 */
export async function sitemapPart(db: Db, origin: string, part: number, dates: Record<string, string> = {}): Promise<string | null> {
	const paths = (await sitemapParts(db))[part - 1];
	if (!paths) return null;
	const urls = paths.map((path) => `<url><loc>${xml(origin + path)}</loc>${dates[path] ? `<lastmod>${xml(dates[path])}</lastmod>` : ''}</url>`);
	return [HEAD, `<urlset ${NAMESPACE}>`, ...urls, '</urlset>', ''].join('\n');
}
