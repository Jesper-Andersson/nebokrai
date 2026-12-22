// "Did you mean ...?" Guesses for a query that found no sure match. A port of
// suggest() and lookup() in data/search.py, which stays the reference.
//
// Tried in this order, most certain first:
//   layout     typed on the wrong keyboard layout   ghbdsn  -> привіт
//   respelled  same word, another spelling habit    привит  -> привіт
//              (also spaces: "dobra nich", and Russian letters: книгы)
//   sound      letters that sound alike             превіт  -> привіт
//   typo       one letter wrong, missing or extra   привфт  -> привіт
// Within one kind, more common words come first. Typo guesses cover dictionary
// words only; the other kinds also recognise inflected forms (кнегу -> книга).

import type { Db } from './db.ts';
import {
	TYPO_MIN, deletes, editsApart, fromRussianLetters, fromWrongLayout, isCyrillic,
	looseLatin, nationalTranslit, plain, soundKey
} from './normalize.ts';
import { compareCodePoints, search, unfit, type SearchOptions, type SearchResult } from './search.ts';

export type GuessKind = 'layout' | 'respelled' | 'sound' | 'typo';
const GUESS: GuessKind[] = ['layout', 'respelled', 'sound', 'typo'];

export interface Suggestion extends Omit<SearchResult, 'match' | 'id' | 'vesum_only' | 'matched_forms' | 'kind' | 'use' | 'through'> {
	id: number;
	/** How the guess was made. */
	match: GuessKind;
}

export interface SuggestOptions {
	limit?: number;
	/** Entry ids already shown as results. */
	exclude?: Set<number | null>;
	/** Set to false to leave out the least certain guesses. */
	typos?: boolean;
}

type IdRow = { entry_id: number };

export async function suggest(db: Db, query: string, options: SuggestOptions = {}): Promise<Suggestion[]> {
	const limit = options.limit ?? 5;
	const q = query.trim();
	if (!q) return [];

	const found = new Map<number, number>(); // entry id -> index into GUESS
	const add = (ids: number[], kind: number) => {
		for (const id of ids) {
			if (!options.exclude?.has(id) && !found.has(id)) found.set(id, kind);
		}
	};
	const keyed = async (key: string, kind: string) =>
		(await db.all<IdRow>('SELECT entry_id FROM search_keys WHERE key=? AND kind=?', [key, kind]))
			.map((r) => r.entry_id);
	const exact = async (key: string) =>
		(await db.all<IdRow>(
			"SELECT entry_id FROM search_keys WHERE key=? AND kind IN ('word','form')", [key]))
			.map((r) => r.entry_id);

	// The kinds of guess do not depend on each other, so they are all asked for at
	// once and the visitor waits for one trip to the database, not seven. They are
	// added in their own order below: the first kind to find an entry names it.
	const none: Promise<number[]> = Promise.resolve([]);
	let latin: string;
	let retyped: Promise<number[]>;
	let retypedKind: number;
	if (isCyrillic(q)) {
		const key = plain(q);
		const fixed = fromRussianLetters(key);
		retyped = fixed !== key ? exact(fixed) : none;
		retypedKind = 1;
		latin = looseLatin(nationalTranslit(fixed));
	} else {
		retyped = exact(plain(fromWrongLayout(q)));
		retypedKind = 0;
		latin = looseLatin(q);
	}
	const sk = latin ? soundKey(latin) : '';
	const typos = Boolean(latin) && options.typos !== false && sk.length >= TYPO_MIN;
	const [again, spelled, spelledForm, sounds, soundsForm, variants, typed] = await Promise.all([
		retyped,
		latin ? keyed(latin, 'latin') : none,
		latin ? keyed(latin, 'latin_form') : none,
		latin ? keyed(sk, 'sound') : none,
		latin ? keyed(sk, 'sound_form') : none,
		typos
			? db.all<IdRow>(
					`SELECT entry_id FROM search_keys WHERE kind IN ('sound','typo')
					 AND key IN (SELECT value FROM json_each(?))`, [JSON.stringify([...deletes(sk), sk])])
					.then((rows) => rows.map((r) => r.entry_id))
			: none,
		typos ? keyed(sk, 'typo') : none
	]);
	add(again, retypedKind);

	if (latin) {
		add([...spelled, ...spelledForm], 1);
		add([...sounds, ...soundsForm], 2);
		if (typos) {
			const near = new Set<number>([...variants, ...typed]);
			for (const id of found.keys()) near.delete(id);
			if (near.size) {
				const rows = await db.all<{ entry_id: number; key: string }>(
					`SELECT entry_id, key FROM search_keys WHERE kind='sound'
					 AND entry_id IN (SELECT value FROM json_each(?))`, [JSON.stringify([...near])]);
				const close = new Set(rows.filter((r) => editsApart(sk, r.key)).map((r) => r.entry_id));
				add([...close].sort((a, b) => a - b), 3);
			}
		}
	}
	if (found.size === 0) return [];

	const ids = JSON.stringify([...found.keys()]);
	const [entries, senseRows] = await Promise.all([
		db.all<Record<string, any>>(
			`SELECT id, word, headword, pos, tags, head_forms, freq_rank, offensive FROM entries
			 WHERE id IN (SELECT value FROM json_each(?))`, [ids]),
		db.all<{ entry_id: number; gloss: string; tags: string }>(
			`SELECT entry_id, gloss, tags FROM senses
			 WHERE entry_id IN (SELECT value FROM json_each(?)) ORDER BY entry_id, n`, [ids])
	]);
	const sensesOf = new Map<number, { gloss: string; tags: string[] }[]>();
	for (const { entry_id, gloss, tags } of senseRows) {
		sensesOf.set(entry_id, [...(sensesOf.get(entry_id) ?? []), { gloss, tags: JSON.parse(tags) }]);
	}

	return entries
		// not guessed: a guess is never the word typed in full
		.filter((e) => !unfit(e.word, sensesOf.get(e.id) ?? [], e.offensive))
		.map((e) => ({
			kind: found.get(e.id)!,
			tie: (e.freq_rank as number | null) ?? 1e9,
			guess: {
				id: e.id, word: e.word, headword: e.headword, pos: e.pos,
				tags: JSON.parse(e.tags), head_forms: JSON.parse(e.head_forms),
				glosses: (sensesOf.get(e.id) ?? []).map((s) => s.gloss), freq_rank: e.freq_rank,
				match: GUESS[found.get(e.id)!]
			} as Suggestion
		}))
		.sort((a, b) =>
			a.kind - b.kind || a.tie - b.tie ||
			compareCodePoints(a.guess.word, b.guess.word) || a.guess.id - b.guess.id)
		.slice(0, limit)
		.map((r) => r.guess);
}

export interface LookupResult {
	query: string;
	results: SearchResult[];
	/** Guesses, filled only when no result is a sure match. */
	suggestions: Suggestion[];
}

const SURE = new Set(['word', 'form', 'head', 'latin', 'english', 'latin_form', 'latin_loose']);

/** What the search endpoint returns: results, plus guesses when no result is a sure match. */
export async function lookup(
	db: Db, query: string, options: SearchOptions & { suggestions?: number } = {}
): Promise<LookupResult> {
	const results = await search(db, query, options);
	// A word only VESUM knows is no sure match: імя is a VESUM spelling, and ім'я
	// the guess the reader wants
	const kinds = new Set<string>(results.filter((r) => !r.vesum_only).map((r) => r.match));
	let suggestions: Suggestion[] = [];
	if (![...kinds].some((k) => SURE.has(k))) {
		// Nothing, or only loose matches ("kiev" is mentioned in a few meanings but
		// the user wants Київ). Typo guesses are the least certain, so they are
		// offered only when there is nothing better to show, and not for several
		// Latin words, where they would mostly be noise for English.
		const onlyPrefix = [...kinds].every((k) => k === 'prefix');
		const typos = onlyPrefix && (!query.trim().includes(' ') || isCyrillic(query));
		suggestions = await suggest(db, query, {
			limit: options.suggestions ?? 5,
			exclude: new Set(results.map((r) => r.id)),
			typos
		});
	}
	return { query, results, suggestions };
}
