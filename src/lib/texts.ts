// Stories to read (/read): the texts, their pages and sentences, and how much
// of a text a learner already knows. The rows are made by
// data/import_stories.py from the CC BY stories of Global Storybooks and the
// public-domain tales of data/folk-tales/, and
// from Nebokrai's own of data/neighbours/; each keeps its own licence, link
// and credits. Runs on D1 and on a local SQLite
// file alike (search/db.ts), so `npm test` checks it against the real rows.
//
// A text's difficulty is its Storybooks level, and what the reader is told
// is the share of its words they know (knownShare), from their own cards.
// There is no frequency band: the stories of every level needed the same one
// (children's stories, measured against film subtitles), so a band said
// nothing a learner could choose by.
import { stateOf } from './practice/round.ts';
import { readAloud } from './read-aloud.ts';
import type { ReviewCard } from './review/fsrs.ts';
import type { Db } from './search/db.ts';

/** A slug is the title in Latin letters: duzhe-vysokyi-cholovik. */
const SLUG = /^[a-z0-9-]{1,100}$/;

/**
 * The words of a text by what they are: each item is the entry words one
 * word of the text may be (води: ["вода", "водити"]) and how many times
 * the text has a word that may be those. Words the dictionary does not know
 * are left out.
 */
export type Vocab = [lemmas: string[], count: number][];

export interface Credit {
	/** As the story's colophon has it: "Written by", "Illustrated by", "Translated by", "Read by"; a tale's are "From the book", "First printed by", "Compiled by", "English by". */
	role: string;
	name: string;
}

export interface TextSummary {
	slug: string;
	/** With stress marks where the dictionary gives one spelling only. */
	title: string;
	title_en: string;
	/** The Storybooks level, 1 (easiest) to 5: it follows length and sentences, not vocabulary. */
	level: number | null;
	/** Words in the text, and how many of them the dictionary does not know. */
	tokens: number;
	unknown: number;
	pages: number;
	/** The story on Storybooks or Wikisource (siteOf), or here for Nebokrai's own (isOwn), its licence, and who made it: to be shown with it. */
	url: string;
	licence: string;
	licence_url: string;
	credits: Credit[];
	/** Where Storybooks took the story from (African Storybook), when it says. */
	origin: { title: string; url: string; site: string; site_url: string } | null;
	vocab: Vocab;
}

export interface TextSentence {
	n: number;
	/** With stress marks added. In a tale, a leading "\n" says that the sentence begins a new line: a speaker, or the telling after one. */
	uk: string;
	/** As the story has it. */
	uk_source: string;
	/**
	 * For each word of the sentence, in order, the entry words it may be; [] for
	 * a word the dictionary does not know. The words are those `tokens()` in
	 * sentence.ts finds in `uk` (and import_stories.py in `uk_source`).
	 */
	lemmas: string[][];
}

export interface TextPage {
	/** 1 is the title page: its one sentence is the title. */
	page: number;
	/** The English of the whole page. */
	en: string;
	/** The page read aloud, on this site: by a person (/audio/texts/<slug>/02.mp3), or by a computer voice for a tale (read-aloud.ts). '' where neither has. */
	audio: string;
	sentences: TextSentence[];
}

export interface Text extends TextSummary {
	cover_url: string | null;
	/** The share of words of two or more syllables left without a stress mark. */
	bare: number;
	/** The pages in order, each with its sentences. */
	contents: TextPage[];
}

interface TextRow {
	id: number;
	slug: string;
	title: string;
	title_en: string;
	level: number | null;
	tokens: number;
	unknown: number;
	bare: number;
	pages: number;
	url: string;
	licence: string;
	licence_url: string;
	credits: string;
	origin: string | null;
	cover_url: string | null;
}

const COLUMNS =
	'id, slug, title, title_en, level, tokens, unknown, bare, pages, url, licence, licence_url, credits, origin, cover_url';

/** The name of the site a story's `url` is on, for the link that credits it. */
export function siteOf(url: string): string {
	return new URL(url).hostname === 'uk.wikisource.org' ? 'Ukrainian Wikisource' : 'Storybooks Canada';
}

/** Where the stories are from, in the order /read names them; `wikisource` is for a book not named here yet. */
export const SOURCES = ['storybooks', 'bayu', 'franko', 'kotsiubynsky', 'wikisource', 'own'] as const;
export type Source = (typeof SOURCES)[number];

/** How the address of a page on Wikisource begins, by its book. */
const BOOKS: readonly (readonly [string, Source])[] = [
	['Баю-баю/', 'bayu'], ['Твори_(Франко,', 'franko'], ["П'ять_казочок", 'kotsiubynsky']
];

/** The book, writer or site a story is from, to be named beside it. */
export function sourceOf(text: Pick<TextSummary, 'url'>): Source {
	if (isOwn(text)) return 'own';
	const { hostname, pathname } = new URL(text.url);
	if (hostname !== 'uk.wikisource.org') return 'storybooks';
	const page = decodeURIComponent(pathname).replace('/wiki/', '');
	return BOOKS.find(([start]) => page.startsWith(start))?.[1] ?? 'wikisource';
}

/** Whether Nebokrai wrote the story: one of the easy ones of data/neighbours/, which follow each other. */
export const isOwn = (text: Pick<TextSummary, 'url'>): boolean => new URL(text.url).hostname === 'nebokrai.app';

/** Whether a person reads the story aloud: a computer voice reads some of the tales, and Nebokrai's own have no sound. */
export function isReadAloud(text: Pick<TextSummary, 'credits'>): boolean {
	return text.credits.some((c) => c.role === 'Read by');
}

/** The words of a text counted by what they may be, most frequent first. */
export function vocabOf(sentences: readonly (readonly (readonly string[])[])[]): Vocab {
	const counts = new Map<string, [string[], number]>();
	for (const words of sentences) {
		for (const lemmas of words) {
			if (!lemmas.length) continue;
			const key = lemmas.join('\n');
			const item = counts.get(key);
			if (item) item[1] += 1;
			else counts.set(key, [[...lemmas], 1]);
		}
	}
	return [...counts.values()].sort((a, b) => b[1] - a[1] || (a[0][0] < b[0][0] ? -1 : 1));
}

/**
 * The share of a text's known words (0 to 1) that the learner knows: a word
 * counts when one of the entries it may be has a card that `stateOf` calls
 * known. Words the dictionary does not know count neither way. 0 for a text
 * with no known words.
 */
export function knownShare(
	vocab: Vocab,
	cards: ReadonlyMap<string, ReviewCard>,
	now: number
): number {
	let all = 0;
	let known = 0;
	for (const [lemmas, count] of vocab) {
		all += count;
		if (lemmas.some((w) => stateOf(cards.get(w), now) === 'known')) known += count;
	}
	return all ? known / all : 0;
}

/**
 * The share of a text's words that have a card and are not known yet, 0 to 1:
 * said beside the known ones. After two weeks and 140 words begun a story whose
 * words were 41% on cards said "you know 0%" (2026-12-22), as a word counts as
 * known only once it holds for three weeks.
 */
export function learningShare(vocab: Vocab, cards: ReadonlyMap<string, ReviewCard>, now: number): number {
	let all = 0;
	let met = 0;
	for (const [lemmas, count] of vocab) {
		all += count;
		if (hasCard(lemmas, cards)) met += count;
	}
	return all ? met / all - knownShare(vocab, cards, now) : 0;
}

/** Whether a word of a text, by the entries it may be, is among the flashcards, known or not. */
export const hasCard = (lemmas: readonly string[], cards: ReadonlyMap<string, ReviewCard>): boolean =>
	lemmas.some((word) => cards.has(word));

function summary(row: TextRow, vocab: Vocab): TextSummary {
	return {
		slug: row.slug,
		title: row.title,
		title_en: row.title_en,
		level: row.level,
		tokens: row.tokens,
		unknown: row.unknown,
		pages: row.pages,
		url: row.url,
		licence: row.licence,
		licence_url: row.licence_url,
		credits: JSON.parse(row.credits) as Credit[],
		origin: row.origin ? JSON.parse(row.origin) : null,
		vocab
	};
}

/** How many texts there are: 0 on a database without their tables (data/import_stories.py not yet run on it). */
export async function countTexts(db: Db): Promise<number> {
	try {
		const [row] = await db.all<{ n: number }>('SELECT count(*) AS n FROM texts');
		return row?.n ?? 0;
	} catch {
		return 0;
	}
}

/** Every text, those people wrote before Nebokrai's own, and each of the two easiest first (easiestFirst). */
export async function listTexts(db: Db): Promise<TextSummary[]> {
	const [rows, lemmas] = await Promise.all([
		db.all<TextRow>(`SELECT ${COLUMNS} FROM texts`),
		db.all<{ text_id: number; lemmas: string }>('SELECT text_id, lemmas FROM text_sentences ORDER BY text_id, page, n')
	]);
	const byText = new Map<number, string[][][]>();
	for (const { text_id, lemmas: json } of lemmas) {
		const list = byText.get(text_id) ?? [];
		list.push(JSON.parse(json));
		byText.set(text_id, list);
	}
	return rows
		.sort(easiestFirst)
		.map((row) => summary(row, vocabOf(byText.get(row.id) ?? [])));
}

type Place = Pick<TextSummary, 'slug' | 'title' | 'level' | 'tokens' | 'url'> & { id: number };

/**
 * What people wrote comes first, then Nebokrai's own: the owner wants those to
 * fill in, not to lead (2026-12-24). Until then they stood first at level 3 and
 * ran on from the fifth story of level 1. The others go by level (none last),
 * then length, then title; the own ones in the order they were written to be
 * read, which goes up through the levels.
 */
const easiestFirst = (a: Place, b: Place): number =>
	Number(isOwn(a)) - Number(isOwn(b)) ||
	(isOwn(a) ? a.id - b.id
		: (a.level ?? Infinity) - (b.level ?? Infinity) || a.tokens - b.tokens || a.title.localeCompare(b.title, 'uk'));

/** Where a story stands in a series: its number, how many there are, and the first of them to begin with. */
export interface Series {
	n: number;
	total: number;
	first: { slug: string; title: string };
}

/**
 * What stands around a story. `next` is the one to go on to at its end: the next
 * in the order of /read, among those people wrote or among Nebokrai's own,
 * whichever this is, and null after the last of either: the hardest tale does not
 * lead to the easiest story. `series` is its place in one (seriesOf).
 */
export async function aroundText(db: Db, slug: string): Promise<{ next: { slug: string; title: string } | null; series: Series | null }> {
	const rows = (await db.all<Place>('SELECT id, slug, title, level, tokens, url FROM texts')).sort(easiestFirst);
	const at = rows.findIndex((row) => row.slug === slug);
	if (at < 0) return { next: null, series: null };
	const next = rows[at + 1];
	return {
		next: next && isOwn(next) === isOwn(rows[at]) ? { slug: next.slug, title: next.title } : null,
		series: seriesOf(rows, slug)
	};
}

/**
 * The place of a story in its series, from all the stories in the order of /read;
 * null for one that stands alone. Only Olia's are a series. The others share a book
 * or a site and no more: compared by their people, beginnings and ends on
 * 2026-12-25, no two have the same people or go on from each other.
 */
export function seriesOf(texts: readonly Pick<TextSummary, 'slug' | 'title' | 'url'>[], slug: string): Series | null {
	const own = texts.filter(isOwn);
	const at = own.findIndex((text) => text.slug === slug);
	return at < 0 ? null : { n: at + 1, total: own.length, first: { slug: own[0].slug, title: own[0].title } };
}

/** One text with its pages and sentences, or null when no text has this slug. */
export async function textBySlug(db: Db, slug: string): Promise<Text | null> {
	if (!SLUG.test(slug)) return null;
	// Its pages and sentences are asked for by the slug too, not by the id the
	// first answer gives: the three go together, in one trip to the database.
	const [[row], pages, sentences] = await Promise.all([
		db.all<TextRow>(`SELECT ${COLUMNS} FROM texts WHERE slug = ?`, [slug]),
		db.all<{ page: number; en: string; audio: string }>(
			'SELECT page, en, audio FROM text_pages WHERE text_id = (SELECT id FROM texts WHERE slug = ?) ORDER BY page',
			[slug]
		),
		db.all<{ page: number; n: number; uk: string; uk_source: string; lemmas: string }>(
			`SELECT page, n, uk, uk_source, lemmas FROM text_sentences
			 WHERE text_id = (SELECT id FROM texts WHERE slug = ?) ORDER BY page, n`,
			[slug]
		)
	]);
	if (!row) return null;
	const byPage = new Map<number, TextSentence[]>();
	for (const s of sentences) {
		const list = byPage.get(s.page) ?? [];
		list.push({ n: s.n, uk: s.uk, uk_source: s.uk_source, lemmas: JSON.parse(s.lemmas) });
		byPage.set(s.page, list);
	}
	// The database has '' for a tale. The computer voice's files start at page 2,
	// as page 1 is the title
	const voice = readAloud(slug);
	const pagesList = pages.map((p) => ({ ...p, audio: p.audio || (voice[p.page - 2] ?? ''), sentences: byPage.get(p.page) ?? [] }));
	return {
		...summary(row, vocabOf(pagesList.flatMap((p) => p.sentences.map((s) => s.lemmas)))),
		cover_url: row.cover_url,
		bare: row.bare,
		contents: pagesList
	};
}
