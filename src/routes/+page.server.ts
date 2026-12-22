import { sayingWords, type CommonWord } from '#lib/browse.ts';
import { FIRST_TO_SAY } from '#lib/review/decks.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { MAX_QUERY_LENGTH } from '#lib/limits.ts';
import type { LookupResult } from '#lib/search/suggest.ts';
import { today, wordOfDay, type WordOfDay } from '#lib/word-of-day.ts';
import type { PageServerLoad } from './$types';

// The day's word is the same for every visitor, so a running server asks the
// database for it once a day, not once a page. Cloudflare starts new servers all
// day long, so it is kept in its cache too: finding the word is eleven queries,
// and a visitor who met a new server waited for them.
let kept: { day: number; entry: WordOfDay | null } | undefined;

async function dayWord(origin: string): Promise<WordOfDay | null> {
	const day = today();
	if (kept?.day !== day) {
		try {
			const entry = await cachedJson(`${origin}/cache/day-word/${day}`, __ANSWER_CODE__, async () =>
				wordOfDay((await getDatabases()).db, day));
			kept = { day, entry };
		} catch {
			// The search page must open even when the database does not answer:
			// no word this time, and the next visit asks again.
			return null;
		}
	}
	return kept.entry;
}

/** How many words "Words to start with" lists under the word of the day. */
const FIRST_WORDS = 8;

/**
 * The first of the words a beginner meets first (decks.ts FIRST_TO_SAY:
 * привіт, дякую, так, ні…), as /common-words lists them: the stressed
 * headword, its parts of speech and its meanings, the one said to someone
 * first (browse.ts sayingWords: так is "yes; so, thus"). The same for
 * everyone, so kept in Cloudflare's cache like that page's list.
 */
async function firstWords(origin: string): Promise<CommonWord[]> {
	try {
		return await cachedJson(`${origin}/cache/first-words`, __ANSWER_CODE__, async () => {
			return (await sayingWords((await getDatabases()).db, FIRST_TO_SAY)).slice(0, FIRST_WORDS);
		});
	} catch {
		// As for the day's word: the page opens without them
		return [];
	}
}

// /?q=kava opens the page with the search already made, so a search has an
// address: one to send to someone, to keep as a bookmark, or to give to a
// browser's address bar (static/opensearch.xml) or a reading tool as "look
// this word up here". Without `q` the page is the empty search box.
export const load: PageServerLoad = async ({ url, fetch }) => {
	// A longer query is cut where the search box itself stops typing
	const query = (url.searchParams.get('q') ?? '').slice(0, MAX_QUERY_LENGTH).trim();

	// Asked of /api/search, not of the database, so the answer is the one the
	// page gets while typing, and comes from Cloudflare's cache when it is there.
	const search = async (): Promise<LookupResult | null> => {
		if (!query) return null;
		try {
			const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
			return res.ok ? await res.json() : null;
		} catch {
			return null;
		}
	};

	const [entry, found, first] = await Promise.all([dayWord(url.origin), search(), firstWords(url.origin)]);
	// With no answer the page says so, and asks again from the browser
	return { wordOfDay: entry, firstWords: first, query, found, failed: Boolean(query) && !found };
};
