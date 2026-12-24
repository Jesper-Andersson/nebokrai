// The sitemap: the pages the site puts forward to search engines. The other
// word pages are reached through the lists by letter (/words). What is said of
// a word's page is in word-seo.ts. Server only: it reads every list of pages.
//
// Nothing here imports from SvelteKit, so `npm test` can run it.
import {
	ALPHABET, COMMON_PER_PAGE, COMMON_WORDS, OTHER, WORDS_PER_PAGE, commonPath, letterOf, letterPath
} from './browse.ts';
import { EXTENSION_LIVE } from './extension.ts';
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
import type { Db } from './search/db.ts';
import { wordPath } from './search/slug.ts';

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
