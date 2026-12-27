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

import type { AlikeNote } from '../alike/notes.ts';
import type { HomeNote } from '../home/notes.ts';
import type { NameNote } from '../name/note.ts';
import type { Db } from './db.ts';
import type { FoundSentence } from './sentences.ts';
import {
	TYPO_MIN, byEnglishEar, deletes, editsApart, fromRussianLetters, fromWrongLayout, heardKinds, heardLatin, isCyrillic,
	looseLatin, nationalTranslit, plain, soundKey
} from './normalize.ts';
import {
	compareCodePoints, englishWords, readings, search, unfit, verbBases, type SearchOptions, type SearchResult
} from './search.ts';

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
	let heard: string | null = null; // the key of a word written down by ear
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
		heard = heardLatin(q);
	}
	const ear = heard ? heardKinds(q, heard) : [];
	const sk = latin ? soundKey(heard && byEnglishEar(q) ? heard : latin) : '';
	const typos = Boolean(latin) && options.typos !== false && sk.length >= TYPO_MIN;
	const [again, spelled, spelledForm, byEar, byEarForm, sounds, soundsForm, variants, typed] = await Promise.all([
		retyped,
		latin ? keyed(latin, 'latin') : none,
		latin ? keyed(latin, 'latin_form') : none,
		ear.includes('latin') ? keyed(heard!, 'latin') : none,
		ear.includes('latin_form') ? keyed(heard!, 'latin_form') : none,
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
		add([...spelled, ...spelledForm, ...byEar, ...byEarForm], 1);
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

/** Letters in the loose key of several Latin words before a typo is guessed at: PHRASE_TYPO_MIN in search.py. */
const PHRASE_TYPO_MIN = 8;

// How misspelled English is put right: english_guesses() in search.py, which says how each was chosen.
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];
const CORRECT_MIN = 4;
const FAR_MIN = 6;
const OTHERS_MAX = 3;
const COMMON_MIN = 3;
const TYPING_MAX = 6;

/** Every spelling one letter from `word`: one wrong, missing, extra, or two swapped. */
export function oneEdit(word: string): string[] {
	const found = new Set<string>();
	for (let i = 0; i <= word.length; i++) {
		const a = word.slice(0, i), b = word.slice(i);
		if (b) found.add(a + b.slice(1));
		if (b.length > 1) found.add(a + b[1] + b[0] + b.slice(2));
		for (const c of LETTERS) {
			if (b) found.add(a + c + b.slice(1));
			found.add(a + c + b);
		}
	}
	found.delete(word);
	return [...found];
}

/** Letters wrong, missing, extra or swapped with the next between two words. */
export function distance(a: string, b: string): number {
	let older: number[] = [], before: number[] = [], row = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		[older, before, row] = [before, row, [i]];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(before[j] + 1, row[j - 1] + 1, before[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
		}
	}
	return row[b.length];
}

type Guess = { key: string; n: number };

/** The English words `word` may be meant as, likeliest first: english_guesses() in search.py. */
async function englishGuesses(db: Db, word: string): Promise<Guess[]> {
	if (word.length < CORRECT_MIN) return [];
	const starting = async (low: string) => (await db.all<Guess>(
		"SELECT key, COUNT(*) AS n FROM search_keys WHERE key >= ? AND key < ? AND kind='english' GROUP BY key",
		[low, low + '{'])).filter((r) => !r.key.endsWith("'s"));
	const letters = (w: string) => [...w].sort().join('');
	const own = letters(word);
	const likeliest = (rows: Guess[]) => {
		const rank = (r: Guess) => (letters(r.key) === own && r.n >= COMMON_MIN ? 0 : 1);
		return [...new Map(rows.map((r) => [r.key, r])).values()]
			.sort((a, b) => rank(a) - rank(b) || b.n - a.n || compareCodePoints(a.key, b.key));
	};
	const [whole, near] = await Promise.all([
		starting(word),
		db.all<Guess>(
			'SELECT key, COUNT(*) AS n FROM search_keys WHERE key IN (SELECT value FROM json_each(?))' +
			" AND kind='english' GROUP BY key", [JSON.stringify(oneEdit(word))])
	]);
	const typing = word.length <= TYPING_MAX ? whole.filter((r) => r.n >= COMMON_MIN) : [];
	const typed = new Set(typing.map((r) => r.key));
	let found = [...likeliest(typing), ...likeliest([...near, ...whole]).filter((r) => !typed.has(r.key))];
	// Two letters wrong: only among the words that start alike, or the whole list would be read
	for (const start of [3, 2]) {
		if (found.length || word.length < FAR_MIN) break;
		found = likeliest((await starting(word.slice(0, start)))
			.filter((r) => Math.abs(r.key.length - word.length) <= 2 && distance(word, r.key) <= 2));
	}
	return found;
}

/**
 * The query with its unknown English words put right, other readings of a
 * single word, and whether the words put in are common; null when there is
 * nothing to put right. tomorow -> tomorrow. A port of corrected() in search.py.
 */
export async function corrected(
	db: Db, query: string
): Promise<{ query: string; others: string[]; common: boolean } | null> {
	const q = query.trim().toLowerCase().replaceAll('’', "'");
	if (!/^[a-z' -]+[.!?]*$/.test(q)) return null;
	const words = englishWords(q);
	const asked = new Map(words.filter((w) => w.length > 1).map((w) => [w, [...readings(w), ...verbBases(w)]]));
	const known = new Set((await db.all<{ key: string }>(
		"SELECT DISTINCT key FROM search_keys WHERE key IN (SELECT value FROM json_each(?)) AND kind='english'",
		[JSON.stringify([...asked.values()].flat())])).map((r) => r.key));
	const unknown = [...asked].filter(([, keys]) => !keys.some((k) => known.has(k))).map(([w]) => w);
	if (!unknown.length || unknown.length > 2) return null;
	const guesses = new Map(await Promise.all(
		unknown.map(async (w): Promise<[string, Guess[]]> => [w, await englishGuesses(db, w)])));
	if ([...guesses.values()].some((g) => !g.length)) return null;
	const others = words.length === 1
		? guesses.get(words[0])!.slice(1).filter((g) => g.n >= COMMON_MIN).map((g) => g.key)
		: [];
	return {
		query: words.map((w) => guesses.get(w)?.[0].key ?? w).join(' '),
		others: others.slice(0, OTHERS_MAX),
		common: [...guesses.values()].every((g) => g[0].n >= COMMON_MIN)
	};
}

/** Misspelled English put right: freind is "friend". */
export interface Corrected {
	/** The query with the words meant. */
	query: string;
	/** Other words it may have been, at most three. */
	others: string[];
	/** What `query` finds. Empty when the results for the query as typed are not. */
	results: SearchResult[];
}

export interface LookupResult {
	query: string;
	results: SearchResult[];
	/** Guesses, filled only when no result is a sure match. */
	suggestions: Suggestion[];
	/** Present when the query looks like misspelled English. */
	corrected?: Corrected;
	/** Sentences close to a whole sentence that found nothing sure (sentences.ts). */
	sentences?: FoundSentence[];
	/** `sentences` say just what was asked for, so they go first. */
	taught?: true;
	/** The word typed is Russian or Polish: one that looks like a Ukrainian one (alike/notes.ts), or an everyday Polish one (alike/polish.ts). */
	alike?: AlikeNote;
	/** The word is one people know from home: regional, an older spelling, or from Russian or English (home/notes.ts). */
	home?: HomeNote;
	/** The word is a first name, and this is how it is written in Ukrainian (name/note.ts). */
	named?: NameNote;
}

/**
 * The guesses without the typo ones that have nothing to do with a query of
 * several words, all of them Ukrainian: not_far() in search.py, which says why.
 */
async function notFar(db: Db, vesum: Db | undefined, query: string, guesses: Suggestion[]): Promise<Suggestion[]> {
	const words = [...new Set(plain(query).match(/\p{L}+(?:['-]\p{L}+)*/gu) ?? [])];
	if (words.length < 2 || !isCyrillic(query) || !guesses.some((g) => g.match === 'typo')) return guesses;
	const asked = JSON.stringify(words);
	const known = new Set((await db.all<{ key: string }>(
		`SELECT DISTINCT key FROM search_keys WHERE key IN (SELECT value FROM json_each(?))
		 AND kind IN ('word','form','head')`, [asked])).map((r) => r.key));
	if (vesum && known.size < words.length) {
		const forms = await vesum.all<{ form: string }>(
			'SELECT DISTINCT form FROM vesum_forms WHERE form IN (SELECT value FROM json_each(?))', [asked]);
		for (const { form } of forms) known.add(form);
	}
	if (known.size < words.length) return guesses;
	return guesses.filter((g) => g.match !== 'typo' || plain(g.word).split(' ').some((w) => known.has(w)));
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
	if ([...kinds].some((k) => SURE.has(k))) return { query, results, suggestions: [] };
	// Nothing, or only loose matches ("kiev" is mentioned in a few meanings but
	// the user wants Київ). Typo guesses are the least certain, so they are
	// offered only when there is nothing better to show, and not for several
	// short Latin words, where they would mostly be noise for English.
	const onlyPrefix = [...kinds].every((k) => k === 'prefix');
	const guesses = await suggest(db, query, {
		limit: options.suggestions ?? 5,
		exclude: new Set(results.map((r) => r.id)),
		typos: onlyPrefix && (!query.trim().includes(' ') || isCyrillic(query) || looseLatin(query).length >= PHRASE_TYPO_MIN)
	});
	const suggestions = await notFar(db, options.vesum, query, guesses);
	const answer: LookupResult = { query, results, suggestions };
	// "dobry den" is добрий день whatever English is near it
	if (onlyPrefix && !suggestions.some((g) => g.match === 'layout' || g.match === 'respelled')) {
		const meant = await corrected(db, query);
		// Beside Ukrainian words that fit, only a common English one is worth showing
		if (meant && (meant.common || !(results.length || suggestions.length))) {
			const found = results.length ? [] : await search(db, meant.query, options);
			if (results.length || found.length) {
				answer.corrected = { query: meant.query, others: meant.others, results: found };
			}
		}
	}
	return answer;
}
