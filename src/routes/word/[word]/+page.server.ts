import { error, redirect } from '@sveltejs/kit';
import { localPath } from '#lib/address.ts';
import { TURNSTILE_SECRET, TURNSTILE_SITE_KEY as OTHER_SITE_KEY } from '$app/env/private';
import { alikesOf } from '#lib/alike/notes.ts';
import { homeWord } from '#lib/home/notes.ts';
import { COMMON_PER_PAGE, COMMON_WORDS, commonPath } from '#lib/browse.ts';
import { answersWith } from '#lib/server/answers.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { commonList } from '#lib/server/common-list.ts';
import { getDatabases, type Databases } from '#lib/server/db.ts';
import { TURNSTILE_SITE_KEY } from '#lib/report.ts';
import { MAX_WORD_LENGTH } from '#lib/saved.ts';
import type { Db } from '#lib/search/db.ts';
import { wordPath, wordSlug } from '#lib/search/slug.ts';
import { vesumFormsFor, vesumWords, vesumWordsBySlug, type VesumWord } from '#lib/search/vesum-word.ts';
import { formAtSlug, isThin, wordDetails, wordDetailsBySlug, wordsSpelledLike, type FormAt, type WordEntry } from '#lib/search/word.ts';
import type { PageServerLoad } from './$types';

// /word/shvetsiia is the address; /word/Швеція still works and redirects to
// it. The eleven words whose romanisation has no letters or digits (ь, №, and
// the smiley ")))") have no slug and keep their own spelling as the address.
//
// The entries are kept in Cloudflare's cache (src/lib/server/cache.ts) under
// the address alone, so a word read again costs no database read. An empty
// answer is kept too: asking again for a word that is not here is free as well.
// The redirects and the 404 are decided outside, from the address and the answer.
//
// An address that is no word but a form of one (/word/vody, води) goes on to
// its word, or to the search when it is a form of several (води is вода́ and
// води́ти): what it is a form of is kept with the empty answer. The redirect is
// a temporary one, since a form may get an entry of its own one day.
//
// Nor is one in another Latin spelling a dead end (/word/dyakuyu, which the
// search has always understood, while the address said there was no page): it
// goes on to its word, or to the search when it may be several words or is an
// English word too.
//
// `turnstile` is the site key of the bot check for a suggested correction
// (SuggestEdit.svelte), or null when the server has no secret to check a token
// with, as on /report.
const turnstile = () => (TURNSTILE_SECRET ? (OTHER_SITE_KEY ?? TURNSTILE_SITE_KEY) : null);

/**
 * What the page shows: the dictionary's entries, or, when it has none at the
 * address, the words only VESUM knows there (книжечка), with their forms and
 * no meaning. `borrowed` lists the entries whose table is VESUM's, because
 * they had none of their own: an entry written for Nebokrai, or a thin one
 * (made from translation tables or from Ukrainian Wiktionary). Their footer
 * credits VESUM for it.
 */
interface WordPage {
	entries: WordEntry[];
	vesum: VesumWord[];
	borrowed: number[];
	/** Only when there is nothing to show: the words the address is a form of */
	formOf?: FormAt | null;
	/** And when it is no form either: the words it may spell in another way */
	like?: Awaited<ReturnType<typeof wordsSpelledLike>>;
}

async function withVesum(
	{ db, vesum }: Databases, entries: WordEntry[], others: (db: Db, vesum: Db) => Promise<VesumWord[]>
): Promise<WordPage> {
	if (!vesum) return { entries, vesum: [], borrowed: [] };
	if (!entries.length) return { entries, vesum: await others(db, vesum), borrowed: [] };
	const borrowed: number[] = [];
	await Promise.all(entries.map(async (entry) => {
		if (entry.forms.length || (entry.source !== 'nebokrai' && !isThin(entry.source))) return;
		entry.forms = await vesumFormsFor(vesum, entry.word, entry.pos);
		if (entry.forms.length) borrowed.push(entry.id);
	}));
	return { entries, vesum: [], borrowed };
}

/**
 * The page of the common words that lists one of these entries, or null. The
 * list is the one /common-words keeps, so all its words share one reading of
 * it, and a word too rare to be in it asks for nothing.
 */
async function commonPageOf(entries: WordEntry[], origin: string): Promise<string | null> {
	// The list ends within the first 1,500 entries (commonSpellings in browse.ts)
	if (!entries.some((entry) => entry.freq_rank !== null && entry.freq_rank <= COMMON_WORDS * 1.5)) return null;
	try {
		const list = await commonList(origin);
		const at = list.findIndex((common) => entries.some((entry) => entry.word === common.word));
		return at < 0 ? null : commonPath(Math.floor(at / COMMON_PER_PAGE) + 1);
	} catch (err) {
		// A link to a list is not worth failing the word's page for
		console.error('Common words failed:', err);
		return null;
	}
}

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const asked = params.word;
	/** A path of the site in the language of this address */
	const at = (path: string) => localPath(path, locals.settings.lang);
	// No address is this long (the longest slug has 62 letters): no need to ask the database.
	if (asked.length > MAX_WORD_LENGTH) error(404, 'No dictionary entry at this address.');
	// Not /cache/word/: that held a bare list of entries before VESUM words had pages.
	const pageFor = (find: (dbs: Databases) => Promise<WordPage>) =>
		cachedJson(`${url.origin}/cache/word-page/${encodeURIComponent(asked)}`, __ANSWER_CODE__, async () =>
			find(await getDatabases()));
	const found = (page: WordPage) => page.entries.length > 0 || page.vesum.length > 0;

	const slug = wordSlug(asked);
	if (!slug) {
		const page = await pageFor(async (dbs) =>
			withVesum(dbs, await wordDetails(dbs.db, asked), (db, vesum) => vesumWords(db, vesum, asked)));
		if (!found(page)) error(404, `No dictionary entry for “${asked}”.`);
		return { ...page, alikes: [], home: homeWord(asked), answers: [], common: null, turnstile: turnstile() };
	}
	if (/[^\x00-\x7f]/.test(asked)) redirect(301, at(`/word/${slug}`));

	// Encoded, because the address can hold anything: /word/A%3Fb must not redirect to /word/a?b.
	if (asked !== asked.toLowerCase()) redirect(301, at(`/word/${encodeURIComponent(asked.toLowerCase())}`));
	const { formOf, like, ...page } = await pageFor(async (dbs) => {
		const page = await withVesum(
			dbs, await wordDetailsBySlug(dbs.db, asked), (db, vesum) => vesumWordsBySlug(db, vesum, asked));
		if (found(page)) return page;
		const formOf = await formAtSlug(dbs.db, asked);
		return formOf ? { ...page, formOf } : { ...page, like: await wordsSpelledLike(dbs.db, asked) };
	});
	if (!found(page)) {
		if (formOf?.words.length === 1) redirect(302, at(wordPath(formOf.words[0])));
		if (formOf) redirect(302, at(`/?q=${encodeURIComponent(formOf.form)}`));
		if (like?.words.length === 1 && !like.english) redirect(302, at(wordPath(like.words[0])));
		if (like) redirect(302, at(`/?q=${encodeURIComponent(asked)}`));
		error(404, `No dictionary entry for “${asked}”.`);
	}
	// None for a word only VESUM knows
	const alikes = page.entries.length ? alikesOf(page.entries[0].word) : [];
	const home = homeWord(page.entries[0]?.word ?? page.vesum?.[0]?.word ?? '');
	// Not kept with the page: they change with a release, not with the dictionary
	const answers = [...new Set(page.entries.flatMap((entry) => answersWith(entry.word)))];
	return { ...page, alikes, home, answers, common: await commonPageOf(page.entries, url.origin), turnstile: turnstile() };
};
