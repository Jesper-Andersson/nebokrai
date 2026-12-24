// What a page says, which pages say something else than they did, and since
// when: the part of note-pages.ts and tell-bing.ts that needs neither the site
// nor the network.
import { createHash } from 'node:crypto';

/** A page's path, a short hash of what it says and when a release last changed that. */
export type PageTexts = Record<string, { text: string; changed: string }>;

/**
 * The first lists held the hash alone. Every page in them was new or had been
 * rewritten between 21 and 24 December 2026, so none is dated too late by this.
 */
export const BEFORE_DATES = '2026-12-21';

/** The list a release left, whichever way it was written. */
export function readTexts(json: string): PageTexts {
	const list = JSON.parse(json) as Record<string, string | PageTexts[string]>;
	return Object.fromEntries(Object.entries(list).map(([path, page]) =>
		[path, typeof page === 'string' ? { text: page, changed: BEFORE_DATES } : page]));
}

/** What the pages say now, each with the date it had if it says the same as before, and `now` if not. */
export function datedPages(before: PageTexts, hashes: Record<string, string>, now: string): PageTexts {
	return Object.fromEntries(Object.entries(hashes).map(([path, text]) =>
		[path, before[path]?.text === text ? before[path] : { text, changed: now }]));
}

/**
 * What a reader and a search result see of a page: its title, its description
 * and the words in <main>. Not the markup, the scripts or the header and
 * footer. Those change with most releases, and a page whose text is the same
 * is not news: IndexNow asks for pages whose content changed, and counts the
 * others against the site.
 *
 * An element marked data-by-itself is left out too: the word of the day, and
 * the card with a GitHub profile on /about, which is shorter whenever GitHub
 * does not answer. Such an element holds no other of its own kind (a section
 * in a section), or it would be cut off at the end of the inner one.
 */
export function pageText(html: string): string {
	const title = /<title>([^<]*)/.exec(html)?.[1] ?? '';
	const description = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
	const main = /<main\b[\s\S]*<\/main>/.exec(html)?.[0];
	if (!title || !description || main === undefined) throw new Error('a page without a title, a description or <main>');
	const words = main
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<(\w+)\b[^>]*\sdata-by-itself\b[\s\S]*?<\/\1>/g, ' ')
		.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
		.replace(/<[^>]*>/g, ' ');
	return [title, description, words].map((part) => part.replace(/\s+/g, ' ').trim()).join('\n');
}

export const textHash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** The paths that are new, say something else or are gone. IndexNow wants to hear of all three. */
export function changedPages(before: PageTexts, after: PageTexts): string[] {
	const paths = new Set([...Object.keys(after), ...Object.keys(before)]);
	return [...paths].filter((path) => before[path]?.text !== after[path]?.text);
}

/** The message IndexNow takes: https://www.indexnow.org/documentation */
export function indexNowMessage(origin: string, key: string, paths: string[]) {
	return {
		host: new URL(origin).host,
		key,
		// At the root, so it speaks for every address of the site
		keyLocation: `${origin}/indexnow.txt`,
		urlList: paths.map((path) => origin + path)
	};
}
