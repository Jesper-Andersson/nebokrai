// Which dictionary word each word of an imported list is (POST /api/words/match).
// A list says вода́, Київ or зламатися as its author wrote them; a saved word
// and a flashcard are keyed by an entry's `word` exactly. This finds that
// spelling: by the word itself first, then as an inflected form of one
// (автобусом → автобус), then both again with у and в (і and й) swapped at
// the start (вміти → уміти), and failing all of those, offers a few guesses.
// вміти has an entry too, but one that only says "alternative form of уміти":
// where the other spelling has the meanings, that one is the word to learn.
// It only reads search_keys and entries; the search itself is untouched.
import type { Db } from './db.ts';
import { plain } from './normalize.ts';
import { suggest } from './suggest.ts';
import { vesumLemmas, type LemmaRow } from './vesum-lemmas.ts';
import { initialVariant } from './variants.ts';

export interface WordMatch {
	/** The entry's `word`, or null if none is this word or a form of it. */
	word: string | null;
	/** Words it may have been meant as, most likely first; only when asked for and `word` is null. */
	suggestions: string[];
}

/** The most words in one request. */
export const MATCH_MAX = 500;
/** The most words to guess for in one request: each guess is several queries. */
export const SUGGEST_MAX = 20;

/** For each of `written`, the dictionary word it is. */
export async function matchWords(
	db: Db, written: string[], options: { suggest?: boolean } = {}
): Promise<Record<string, WordMatch>> {
	// Each word's other spelling (уміти for вміти) is asked for too, used only when the word itself is not found
	const keys = [...new Set(written.flatMap((w) => [plain(w), initialVariant(w) ?? []].flat()))];
	const rows = keys.length
		? await db.all<{ key: string; kind: string; word: string; pointer: number }>(
			`SELECT k.key, k.kind, e.word,
			        EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id) AND
			        NOT EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id AND s.tags NOT LIKE '%"alt-of"%') AS pointer
			 FROM search_keys k JOIN entries e ON e.id = k.entry_id
			 WHERE k.kind IN ('word', 'form') AND k.key IN (SELECT value FROM json_each(?))
			 ORDER BY k.kind = 'form', e.freq_rank IS NULL, e.freq_rank, e.id`,
			[JSON.stringify(keys)])
		: [];
	const byKey = new Map<string, typeof rows>();
	for (const row of rows) byKey.set(row.key, [...(byKey.get(row.key) ?? []), row]);

	const matches: Record<string, WordMatch> = {};
	for (const w of new Set(written)) {
		const variant = initialVariant(w);
		const own = byKey.get(plain(w)) ?? [];
		const other = (variant ? byKey.get(variant) : undefined) ?? [];
		// The word as written, unless all it has is a pointer to another spelling and the у/в twin is a full entry
		const full = other.filter((r) => !r.pointer);
		const found = own.length && !(own.every((r) => r.pointer) && full.length) ? own : full.length ? full : other;
		// The spelling as written wins where letter case tells two words apart
		const asWritten = w.normalize('NFC').replaceAll('́', '');
		const exact = found.find((r) => r.kind === 'word' && r.word === asWritten);
		matches[w] = { word: (exact ?? found[0])?.word ?? null, suggestions: [] };
	}

	if (options.suggest) {
		const missing = Object.keys(matches).filter((w) => !matches[w].word).slice(0, SUGGEST_MAX);
		for (const w of missing) {
			const guesses = await suggest(db, w, { limit: 5 });
			matches[w].suggestions = [...new Set(guesses.map((g) => g.word))].slice(0, 3);
		}
	}
	return matches;
}

/** What one word of a running text may be. */
export interface WordLemmas {
	/** The entry words it is a form of, most common first and names last: води is вода and водити. Empty when the dictionary has none. */
	lemmas: string[];
	/** The rank of the first of them among the most common words; null for a rare one. */
	rank: number | null;
	/** `only`: every entry it may be is a name (Києва). `also`: some are, so letter case has to tell (роман, Роман). */
	name?: 'only' | 'also';
}

// An entry that a word standing in a text never is, as in import_wiktionary.py
// (NOT_VOCABULARY): у there is the preposition, not the letter У.
const NOT_VOCABULARY = ['character', 'symbol', 'punct', 'suffix', 'prefix', 'interfix', 'combining_form'];

/**
 * For each word of a text a learner brings (/read/your-text), every entry it
 * may be. The stories' words are read the same way when they are imported
 * (form_index and Words.lemmas in data/), so a word counts as known by one
 * rule in both: a page that only says "genitive of він" gives way to він.
 * matchWords() is not enough here, because it picks one entry, and a learner
 * who knows водити should not see води marked as new.
 *
 * One query, whatever the number of words, and two more for those it does not
 * find: an entry without a table of forms (топтати) has them in VESUM only.
 * Until 2026-12-22 these were counted as not in the dictionary, though
 * pressing топтали opened "to trample": 58 of 119 such words in six texts. No
 * guesses for a word that is not found: they cost several queries each, and a
 * text has many such words.
 */
export async function lemmasOf(db: Db, written: string[], vesum?: Db): Promise<Record<string, WordLemmas>> {
	const keys = [...new Set(written.flatMap((w) => [plain(w), initialVariant(w) ?? []].flat()))];
	const rows = keys.length
		? await db.all<LemmaRow>(
			`SELECT k.key, e.word, e.pos, e.freq_rank AS rank,
			        EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id) AND
			        NOT EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id
			                    AND s.tags NOT LIKE '%"form-of"%' AND s.tags NOT LIKE '%"alt-of"%') AS pointer
			 FROM search_keys k JOIN entries e ON e.id = k.entry_id
			 WHERE k.kind IN ('word', 'form') AND k.key IN (SELECT value FROM json_each(?))
			   AND e.pos NOT IN (SELECT value FROM json_each(?))
			 ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id`,
			[JSON.stringify(keys), JSON.stringify(NOT_VOCABULARY)])
		: [];
	if (vesum) {
		const have = new Set(rows.map((row) => row.key));
		const missing = [...new Set(written)]
			.filter((w) => !have.has(plain(w)) && !have.has(initialVariant(w) ?? '')).map(plain);
		if (missing.length) rows.push(...await vesumLemmas(db, vesum, missing));
	}
	const byKey = new Map<string, typeof rows>();
	for (const row of rows) {
		const list = byKey.get(row.key);
		if (list) list.push(row);
		else byKey.set(row.key, [row]);
	}

	const found: Record<string, WordLemmas> = {};
	for (const w of new Set(written)) {
		const own = byKey.get(plain(w)) ?? [];
		const twin = byKey.get(initialVariant(w) ?? '') ?? [];
		const full = own.filter((r) => !r.pointer);
		// вміти has only "alternative form of уміти": уміти comes first, and a card for either counts
		const readings = full.length ? full : [...twin.filter((r) => !r.pointer), ...own];
		// роман is a novel before it is the name Роман, though the name ranks higher
		const words = readings.filter((r) => r.pos !== 'name');
		const ordered = [...words, ...readings.filter((r) => r.pos === 'name')];
		found[w] = { lemmas: [...new Set(ordered.map((r) => r.word))], rank: ordered[0]?.rank ?? null };
		if (words.length < ordered.length) found[w].name = words.length ? 'also' : 'only';
	}
	return found;
}
