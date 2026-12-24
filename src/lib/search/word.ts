// Everything the Details page needs for one spelling. A spelling can have
// several entries (стан is a noun five times over), so the answer is a list.

import type { Db } from './db.ts';
import type { HeadForm } from './search.ts';
import { looseLatin, plain } from './normalize.ts';
import { basesOf, pointsTo, type Base } from './pointer.ts';
import { wordSlug } from './slug.ts';
import { tokens } from '../sentence.ts';
import { chosenEntry, glossFirst, meaningKey, type EntryMeaning } from '../meaning.ts';
import type { Met } from '../met.ts';
import { ownForms, recallOf, type FormRow, type Recall, type RecallGap } from '../review/recall.ts';

export interface Sense {
	n: number;
	gloss: string;
	tags: string[];
	/** Usage examples quoted in Wiktionary for this meaning. Often empty. */
	examples: { text: string; english: string | null }[];
	/** The word this meaning points to and what that means, where the entry says nothing else: ство́рений is створи́ти, "to create". */
	base?: Base;
}

/** A key form beside the headword, as the Details page gets it. */
export interface WordHeadForm extends HeadForm {
	/**
	 * True when the form is spelled like a dictionary word other than this one:
	 * the aspect partner прочитати of читати has a page of its own, the
	 * genitive книги of книга does not.
	 */
	has_entry: boolean;
}

/** `phrase`: a phrase with an entry of its own that has the word in it, ма́ти на ува́зі for ува́га (add_phrase_links in import_wiktionary.py). */
export type RelationKind = 'synonym' | 'antonym' | 'derived' | 'related' | 'phrase';

/** Another word that an entry names. */
export interface Relation {
	kind: RelationKind;
	/** The meaning it belongs to (`Sense.n`), or null for the entry as a whole. */
	sense_n: number | null;
	/** The other word, with its stress where it is known: мали́й */
	word: string;
	/** Remarks on it: ["colloquial"], ["feminine"]. Often empty. */
	tags: string[];
	/** True when the dictionary has that word: link to it with `wordPath(word)`. */
	has_entry: boolean;
	/** The first meaning of a phrase that has an entry, where the entry names it as a phrase, a derived or a related word. */
	meaning?: string;
}

/** The phrases an entry names, each once: those with a meaning to show, and those that are only named (брати до уваги had no entry). */
export function phrasesOf(relations: readonly Relation[]): { told: Relation[]; named: Relation[] } {
	const seen = new Set<string>();
	const all = relations.filter((x) => {
		const key = plain(x.word);
		if (x.kind === 'synonym' || x.kind === 'antonym' || !key.includes(' ') || seen.has(key)) return false;
		seen.add(key);
		return true;
	});
	return { told: all.filter((x) => x.meaning), named: all.filter((x) => !x.meaning) };
}

export interface WordEntry {
	id: number;
	word: string;
	headword: string;
	pos: string;
	tags: string[];
	head_forms: WordHeadForm[];
	roman: string | null;
	ipa: string | null;
	audio_url: string | null;
	etymology: string | null;
	freq_rank: number | null;
	/** Where the entry is from: Wiktionary, or written for Nebokrai (the abbreviations км, англ.). */
	source: EntrySource;
	/** A slur or a highly offensive word the page warns about (data/marked-offensive.tsv): хохол. */
	offensive: boolean;
	senses: Sense[];
	/** The declension or conjugation table, one row per cell. Empty if there is none. */
	forms: { form: string; tags: string[] }[];
	/** Tatoeba sentences that use the word, up to three. */
	examples: TatoebaSentence[];
	/** Synonyms, antonyms, derived and related words, in Wiktionary's order. Empty if it names none. */
	relations: Relation[];
}

type RelationRow = { sense_n: number | null; kind: RelationKind; word: string; plain: string; tags: string };

/** The rows of `relations` for one entry. */
async function relationRows(db: Db, entryId: number): Promise<RelationRow[]> {
	try {
		return await db.all<RelationRow>(
			'SELECT sense_n, kind, word, plain, tags FROM relations WHERE entry_id=? ORDER BY id', [entryId]);
	} catch (err) {
		// A database built before related words were stored has no such table.
		// The page then shows none, so the code and the data need not be
		// published in the same moment.
		if (/no such table/i.test(String(err))) return [];
		throw err;
	}
}

/** Which of `spellings` (as `plain()` writes them) are dictionary words. */
async function knownWords(db: Db, spellings: string[]): Promise<Set<string>> {
	if (!spellings.length) return new Set();
	// One JSON parameter for the whole list: D1 binds at most 100.
	const rows = await db.all<{ key: string }>(
		`SELECT DISTINCT key FROM search_keys
		 WHERE kind = 'word' AND key IN (SELECT value FROM json_each(?))`,
		[JSON.stringify([...new Set(spellings)])]);
	return new Set(rows.map((r) => r.key));
}

/** The headword and first meaning of each of these phrases, by its lookup form; a few hundred at most, in one query. */
async function phraseMeanings(db: Db, phrases: string[]): Promise<Map<string, { headword: string; gloss: string }>> {
	if (!phrases.length) return new Map();
	const rows = await db.all<{ key: string; headword: string; gloss: string }>(
		`SELECT k.key, e.headword, s.gloss FROM search_keys k JOIN entries e ON e.id = k.entry_id
		 JOIN senses s ON s.entry_id = k.entry_id AND s.n = 1
		 WHERE k.kind = 'word' AND k.key IN (SELECT value FROM json_each(?)) ORDER BY k.entry_id DESC`,
		[JSON.stringify(phrases)]);
	return new Map(rows.map((row) => [row.key, row]));
}

/**
 * A sentence from Tatoeba. `adapted` when a correction changed it: a
 * hand-written one in data/tatoeba-corrections.tsv (Він пише на правильній
 * англійській became Він пише правильною англійською) or a checked one that
 * fills a gap (data/sentence-fixes.tsv: нашомі became нашому). Its credit then
 * says so, as CC BY 2.0 FR asks. `original` is Tatoeba's Ukrainian when the
 * correction changed it, else null; the word page shows it behind the mark.
 * `tatoeba_id` is 0 for a sentence written for Nebokrai (data/own-examples.tsv),
 * for a word Tatoeba has nothing fitting for: it has no page there to link to.
 */
export type TatoebaSentence = { uk: string; en: string; tatoeba_id: number; adapted: boolean; original: string | null };

/**
 * Where an entry is from: a Wiktionary page of its own; Nebokrai's own entries
 * (the abbreviations км, англ.); or the translation tables of English
 * Wiktionary pages, for a word with no page of its own (шериф, under
 * "sheriff"); or the translation tables of Ukrainian Wiktionary, for a word
 * neither has (мурал). The last two are thin: no forms, no etymology, no
 * frequency rank.
 */
export type EntrySource = 'wiktionary' | 'nebokrai' | 'wiktionary-translations' | 'ukwiktionary';

/** The `source` of an entry made from translation tables; FROM_TRANSLATIONS in import_wiktionary.py. */
export const FROM_TRANSLATIONS = 'wiktionary-translations';
/** The `source` of an entry made from Ukrainian Wiktionary; FROM_UK_WIKTIONARY in import_wiktionary.py. */
export const FROM_UK_WIKTIONARY = 'ukwiktionary';

/** An entry with no forms, etymology or frequency rank, made from translation tables. */
export const isThin = (source: EntrySource) => source === FROM_TRANSLATIONS || source === FROM_UK_WIKTIONARY;

/**
 * Runs `query(column)`, and again with `fallback` in its place when the
 * database was built before that column was added. The code and the data then
 * need not be published in the same moment.
 */
export async function withColumn<T>(column: string, fallback: string, query: (column: string) => Promise<T>): Promise<T> {
	try {
		return await query(column);
	} catch (err) {
		if (!/no such column/i.test(String(err))) throw err;
		return query(fallback);
	}
}

/** With the entries' `source` column; every entry was Wiktionary's before it was added. */
const withSource = <T>(query: (column: string) => Promise<T>) =>
	withColumn('source', "'wiktionary' AS source", query);

/**
 * With `<table>.adapted` from `examples` or `cloze`, named `table`; nothing
 * was adapted before 2026-11-16, when the column was added.
 */
export const withAdapted = <T>(table: string, query: (column: string) => Promise<T>) =>
	withColumn(`${table}.adapted AS adapted`, '0 AS adapted', query);

/**
 * With `examples.adapted` and `examples.original`; a database built before
 * `original` was added (November 2026) gives null, and the page then shows
 * the plain mark without Tatoeba's text.
 */
const withExampleColumns = <T>(query: (columns: string) => Promise<T>) =>
	withAdapted('examples', (adapted) =>
		withColumn('examples.original AS original', 'NULL AS original', (original) => query(`${adapted}, ${original}`)));

/** Where one entry is from; 'wiktionary' when there is no such entry. */
export async function entrySource(db: Db, id: number): Promise<EntrySource> {
	const rows = await withSource((column) =>
		db.all<{ source: EntrySource }>(`SELECT ${column} FROM entries WHERE id = ?`, [id]));
	return rows[0]?.source ?? 'wiktionary';
}

/** With `entries.offensive`; a database built before 2026-11-17 marks nothing. */
const withOffensive = <T>(query: (column: string) => Promise<T>) =>
	withColumn('offensive', 'NULL AS offensive', query);

export async function wordDetails(db: Db, word: string): Promise<WordEntry[]> {
	const rows = await withSource((source) => withOffensive((offensive) => db.all<Record<string, any>>(
		`SELECT id, word, headword, pos, tags, head_forms, roman, ipa, audio_url, etymology, freq_rank, ${source},
		        ${offensive}
		 FROM entries WHERE id IN (SELECT entry_id FROM search_keys WHERE key = ? AND kind = 'word')
		 ORDER BY freq_rank IS NULL, freq_rank, id`, [plain(word)])));
	// Every entry at once: each question is a trip to the database, 0.15 s of it
	// from the other side of the Atlantic, and замок has several entries.
	const loaded = await Promise.all(rows.map(async (r) => {
		const [senses, forms, examples, relations] = await Promise.all([
			db.all<Record<string, any>>(
				'SELECT n, gloss, tags, examples FROM senses WHERE entry_id=? ORDER BY n', [r.id]),
			db.all<Record<string, any>>('SELECT form, tags FROM forms WHERE entry_id=? ORDER BY id', [r.id]),
			withExampleColumns((columns) => db.all<TatoebaSentence>(
				`SELECT uk, en, tatoeba_id, ${columns} FROM examples WHERE entry_id=? ORDER BY id`, [r.id])),
			relationRows(db, r.id)
		]);
		return { r, senses, forms, examples, relations, headForms: JSON.parse(r.head_forms) as HeadForm[] };
	}));

	// Which of the words these entries point at have a page of their own: one
	// question for the whole page.
	const known = await knownWords(db, loaded.flatMap((e) =>
		[...e.relations.map((x) => x.plain), ...e.headForms.map((f) => plain(f.form))]));

	// What the phrases among them mean, and the words that an entry only points to
	const phrases = [...new Set(loaded.flatMap((e) => e.relations)
		.filter((x) => x.kind !== 'synonym' && x.kind !== 'antonym' && x.plain.includes(' ') && known.has(x.plain))
		.map((x) => x.plain))];
	const pointing = loaded.filter((e) => e.senses.length > 0 && e.senses.every((s) => pointsTo(s.gloss) !== null));
	const [meanings, bases] = await Promise.all([
		phraseMeanings(db, phrases),
		basesOf(db, pointing.flatMap((e) => e.senses.map((s) => s.gloss as string)))
	]);

	return loaded.map(({ r, senses, forms, examples, relations, headForms }): WordEntry => ({
		id: r.id, word: r.word, headword: r.headword, pos: r.pos,
		tags: JSON.parse(r.tags),
		head_forms: headForms.map((f) => {
			const spelling = plain(f.form);
			return { ...f, has_entry: spelling !== plain(r.word) && known.has(spelling) };
		}),
		roman: r.roman, ipa: r.ipa, audio_url: r.audio_url, etymology: r.etymology,
		freq_rank: r.freq_rank,
		source: r.source,
		offensive: r.offensive === 1,
		senses: senses.map((s) => ({
			n: s.n, gloss: s.gloss, tags: JSON.parse(s.tags), examples: JSON.parse(s.examples),
			...(pointing.some((e) => e.r.id === r.id) && bases.has(s.gloss) ? { base: bases.get(s.gloss) } : {})
		})),
		forms: forms.map((f) => ({ form: f.form, tags: JSON.parse(f.tags) })),
		examples: examples.map((x) => ({ ...x, adapted: Boolean(x.adapted) })),
		relations: relations.map((x) => {
			const phrase = x.kind !== 'synonym' && x.kind !== 'antonym' ? meanings.get(x.plain) : undefined;
			return {
				kind: x.kind, sense_n: x.sense_n, tags: JSON.parse(x.tags), has_entry: known.has(x.plain),
				// Wiktionary names many a phrase without its stress, which the phrase's own entry has
				word: phrase && !x.word.includes('\u0301') ? phrase.headword : x.word,
				...(phrase ? { meaning: phrase.gloss } : {})
			};
		})
	}));
}

/** What a list of words (the Saved page) shows for one word. */
export interface WordSummary {
	word: string;
	headword: string;
	/** noun, verb, adj, … */
	pos: string;
	/** The first meanings, at most three; the one asked for leads. */
	glosses: string[];
	/** Every entry of a spelling that has several, the commonest first, by its first meaning: what a saved word can stand for. */
	entries?: EntryMeaning[];
}

/**
 * A short summary for each of `words` (the `word` field of an entry, exact
 * spelling), in the order given. Words with no entry are left out. A spelling
 * with several entries (стан) is summarised by its most common one, or by the
 * one that `meanings` names for it (meaning.ts).
 */
export async function wordSummaries(
	db: Db, words: string[], meanings?: ReadonlyMap<string, string>
): Promise<WordSummary[]> {
	const best = await bestEntries(db, words, meanings);
	return words.flatMap((w) => {
		const found = best.get(w);
		return found
			? [{
					word: found.word, headword: found.headword, pos: found.pos, glosses: found.glosses,
					...(found.entries ? { entries: found.entries } : {})
				}]
			: [];
	});
}

/** What a flashcard made from a saved word holds (src/lib/export.ts). */
export interface WordCard extends WordSummary {
	pos: string;
	tags: string[];
	ipa: string | null;
	/**
	 * The word in Latin letters with its stress, vodá. The review page shows it
	 * under the word as a word's own page does; no export uses it. Absent from
	 * a card made before it was sent.
	 */
	roman?: string | null;
	/** A recording of the word on Wikimedia Commons, where there is one. The review page plays it; no export uses it. */
	audio_url: string | null;
	/** The first Tatoeba sentence that uses the word, if there is one. */
	example: TatoebaSentence | null;
	/** Asked for by the review page alone: what typing the word needs (review/recall.ts). */
	recall?: Recall;
	/** With `recall`: the word's other sentences, each with its own gap, for the turns after the first (review/turns.ts). Absent when there are none. */
	more?: { example: TatoebaSentence; gap: RecallGap }[];
	/** With `recall`, for a word saved from a text of the site: the line it was met in (met.ts). Null when the text no longer has it. */
	met?: Met | null;
}

/**
 * A card for each of `words`, chosen and ordered as `wordSummaries` does: the
 * two share `bestEntries`, so a list and its export never show different
 * entries for one spelling. With `recall`, each card also carries its forms
 * and where its sentence has the word, for typing it on /review, and the
 * spelling's other entries; the exports do without, as they would only carry them.
 */
export async function wordCards(db: Db, words: string[], options: { recall?: boolean; meanings?: ReadonlyMap<string, string> } = {}): Promise<WordCard[]> {
	const best = await bestEntries(db, words, options.meanings);
	const ids = JSON.stringify([...best.values()].map((e) => e.id));
	const examples = new Map<number, NonNullable<WordCard['example']>>();
	const forms = new Map<number, FormRow[]>();
	if (best.size) {
		const rows = await withExampleColumns((columns) => db.all<TatoebaSentence & { entry_id: number }>(
			`SELECT entry_id, uk, en, tatoeba_id, ${columns} FROM examples WHERE id IN (
			   SELECT MIN(id) FROM examples WHERE entry_id IN (SELECT value FROM json_each(?)) GROUP BY entry_id)`,
			[ids]));
		for (const { entry_id, ...example } of rows) examples.set(entry_id, { ...example, adapted: Boolean(example.adapted) });
	}
	if (best.size && options.recall) {
		const rows = await db.all<{ entry_id: number; form: string; plain: string; tags: string }>(
			'SELECT entry_id, form, plain, tags FROM forms WHERE entry_id IN (SELECT value FROM json_each(?)) ORDER BY id',
			[ids]);
		for (const { entry_id, tags, ...row } of rows) {
			const list = forms.get(entry_id) ?? [];
			list.push({ ...row, tags: JSON.parse(tags) });
			forms.set(entry_id, list);
		}
	}
	// Every sentence the words have, for the review page to take in turn
	const all = new Map<number, TatoebaSentence[]>();
	if (best.size && options.recall) {
		const rows = await withExampleColumns((columns) => db.all<TatoebaSentence & { entry_id: number }>(
			`SELECT entry_id, uk, en, tatoeba_id, ${columns} FROM examples
			 WHERE entry_id IN (SELECT value FROM json_each(?)) ORDER BY id`, [ids]));
		for (const { entry_id, ...example } of rows) {
			const list = all.get(entry_id) ?? [];
			list.push({ ...example, adapted: Boolean(example.adapted) });
			all.set(entry_id, list);
		}
	}
	// A pronoun's sentences were found by the table of every pronoun, so its
	// first may not have it: Ми з вами однієї крові stands under ти.
	const pronouns = options.recall ? [...best.values()].filter((e) => e.pos === 'pron' && examples.has(e.id)) : [];
	for (const { id, word } of pronouns) {
		const own = new Set([plain(word), ...ownForms(word, forms.get(id) ?? []).map((form) => form.plain)]);
		const has = all.get(id)?.find((row) => tokens(row.uk).some((t) => t.word && own.has(plain(t.text))));
		if (has) examples.set(id, has);
		else examples.delete(id);
	}
	return words.flatMap((w) => {
		const found = best.get(w);
		if (!found) return [];
		const example = examples.get(found.id) ?? null;
		const card: WordCard = {
			word: found.word, headword: found.headword, glosses: found.glosses,
			pos: found.pos, tags: JSON.parse(found.tags), ipa: found.ipa, roman: found.roman, audio_url: found.audio_url,
			example
		};
		if (options.recall && found.entries) card.entries = found.entries;
		if (options.recall) {
			const table = forms.get(found.id) ?? [];
			card.recall = recallOf(found.word, found.headword, example?.uk ?? null, table);
			// Only those that have the word in a form we know: the first is shown without one, but there is no need to turn to such
			const more = (all.get(found.id) ?? []).flatMap((other) => {
				if (!example || other.uk === example.uk) return [];
				const { gap } = recallOf(found.word, found.headword, other.uk, table);
				return gap ? [{ example: other, gap }] : [];
			});
			if (more.length) card.more = more;
		}
		return [card];
	});
}

interface BestEntry {
	id: number;
	word: string;
	headword: string;
	pos: string;
	/** A JSON list, as stored. */
	tags: string;
	ipa: string | null;
	roman: string | null;
	audio_url: string | null;
	glosses: string[];
	entries?: EntryMeaning[];
}

/** Letters and parts of words, which nobody saves a word for: у there is the preposition, not the letter. */
const NOT_A_WORD = new Set(['character', 'symbol', 'punct', 'suffix', 'prefix', 'interfix', 'combining_form']);

/** What a saved word can stand for: a spelling's entries by their first meanings, or undefined when there is one. */
function entriesOf(rows: readonly BestEntry[]): EntryMeaning[] | undefined {
	const seen = new Map<string, EntryMeaning>();
	for (const { headword, pos, glosses } of rows) {
		const key = meaningKey({ headword, pos }, glosses[0]);
		if (key && !NOT_A_WORD.has(pos) && !seen.has(key)) seen.set(key, { headword, pos, gloss: glosses[0] });
	}
	return seen.size > 1 ? [...seen.values()] : undefined;
}

/**
 * The entry for each spelling in `words`, with three of its meanings: the one
 * that `meanings` names, or else the most common.
 */
async function bestEntries(
	db: Db, words: string[], meanings?: ReadonlyMap<string, string>
): Promise<Map<string, BestEntry>> {
	const best = new Map<string, BestEntry>();
	if (!words.length) return best;
	// One JSON parameter for the whole list: D1 binds at most 100.
	const rows = await db.all<Omit<BestEntry, 'glosses'>>(
		`SELECT id, word, headword, pos, tags, ipa, roman, audio_url FROM entries WHERE word IN (SELECT value FROM json_each(?))
		 ORDER BY freq_rank IS NULL, freq_rank, id`, [JSON.stringify(words)]);
	const byId = new Map(rows.map((r) => [r.id, { ...r, glosses: [] } as BestEntry]));
	const senses = await db.all<{ entry_id: number; gloss: string }>(
		`SELECT entry_id, gloss FROM senses WHERE entry_id IN (SELECT value FROM json_each(?))
		 ORDER BY entry_id, n`, [JSON.stringify([...byId.keys()])]);
	for (const s of senses) byId.get(s.entry_id)!.glosses.push(s.gloss);
	for (const [word, entries] of Map.groupBy(byId.values(), (entry) => entry.word)) {
		const { entry, at } = chosenEntry(entries, meanings?.get(word));
		best.set(word, { ...entry, glosses: glossFirst(entry.glosses, at).slice(0, 3), entries: entriesOf(entries) });
	}
	return best;
}

/** An inflected form typed as an address, and the words it is a form of. */
export interface FormAt {
	/** The form in Ukrainian letters, without stress: води */
	form: string;
	/** The words it belongs to, the commonest first: вода, водити */
	words: string[];
}

/**
 * The words that have a form at the address `slug`, for an address with no
 * word of its own: /word/vody, or /word/води, which redirects to it, is a form
 * of вода́, and it answered "There is no page here" to a learner who had
 * copied the word out of a sentence. As in `wordDetailsBySlug`, the loose
 * romanisation finds the candidates and the exact slug picks among them.
 * Null when no word has such a form.
 */
export async function formAtSlug(db: Db, slug: string): Promise<FormAt | null> {
	const rows = await db.all<{ word: string; plain: string }>(
		`SELECT DISTINCT e.word, f.plain FROM search_keys k
		 JOIN entries e ON e.id = k.entry_id JOIN forms f ON f.entry_id = k.entry_id
		 WHERE k.key = ? AND k.kind = 'latin_form'
		 ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id`, [looseLatin(slug)]);
	const fitting = rows.filter((r) => wordSlug(r.plain) === slug);
	if (!fitting.length) return null;
	return { form: fitting[0].plain, words: [...new Set(fitting.map((r) => r.word))] };
}

/**
 * The words that `asked` may spell in another way of writing Ukrainian in
 * Latin letters, for an address that is no word and no form of one:
 * /word/dyakuyu for дякую, whose address is /word/diakuiu. The loose
 * romanisation, which the search goes by, finds them. The commonest first,
 * one for each address. `english` says that it is also an English word for
 * something else: "good" loosely spells год, and whoever typed it did not mean that.
 */
export async function wordsSpelledLike(db: Db, asked: string): Promise<{ words: string[]; english: boolean } | null> {
	const key = looseLatin(asked);
	// zzzz comes down to z, which spells nothing in particular
	if (key.length < 2) return null;
	const [rows, english] = await Promise.all([
		db.all<{ id: number; word: string }>(
			`SELECT e.id, e.word FROM search_keys k JOIN entries e ON e.id = k.entry_id
			 WHERE k.key = ? AND k.kind = 'latin' ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id`, [key]),
		db.all<{ entry_id: number }>("SELECT entry_id FROM search_keys WHERE key = ? AND kind = 'english'", [asked])
	]);
	if (!rows.length) return null;
	// Любо́в the name means "Lyubov", which is no other word
	const spelled = new Set(rows.map((row) => row.id));
	const byAddress = new Map<string, string>();
	for (const { word } of rows) if (!byAddress.has(wordSlug(word))) byAddress.set(wordSlug(word), word);
	return { words: [...byAddress.values()], english: english.some((meant) => !spelled.has(meant.entry_id)) };
}

/**
 * Details for every word whose page address is `slug` (see slug.ts). The
 * "latin" search key is the loose form of the same romanisation, so it finds
 * the candidates; the exact slug then picks the right ones.
 */
export async function wordDetailsBySlug(db: Db, slug: string): Promise<WordEntry[]> {
	const candidates = await db.all<{ word: string }>(
		`SELECT DISTINCT e.word FROM search_keys k JOIN entries e ON e.id = k.entry_id
		 WHERE k.key = ? AND k.kind = 'latin'`, [looseLatin(slug)]);
	const words = candidates.map((r) => r.word).filter((w) => wordSlug(w) === slug);
	// wordDetails ignores case, so А and а return the same entries: keep each once.
	const seen = new Set<number>();
	const entries: WordEntry[] = [];
	for (const list of await Promise.all(words.map((w) => wordDetails(db, w)))) {
		for (const e of list) if (!seen.has(e.id)) { seen.add(e.id); entries.push(e); }
	}
	return entries.sort((a, b) =>
		(a.freq_rank ?? Infinity) - (b.freq_rank ?? Infinity) || a.id - b.id);
}
