// How easy an example sentence is for someone starting out, so that a
// lesson's page (/grammar/<lesson>) and a rule's card show the easiest of the
// sentences drawn for them, not whichever came first: a beginner's first
// lesson opened with a ten-word sentence on Polish and Portuguese
// pronunciation.
//
// Three things count, in this order: a sentence of SHORT words or fewer, one
// in the present tense (the only tense the lessons teach), then one of
// common words. The tense and how common a word is come from the dictionary:
// the forms' tags say чита́в is past and прочита́ю future, and `freq_rank`
// says how common the word is. A page reads them in one query for all its
// sentences (easeOf). A rule's card runs in the browser with no dictionary,
// so it goes by length alone (textEase).
//
// Nothing here imports from Svelte, so `npm test` can run it.
import type { Db } from '../search/db.ts';
import { plain } from '../search/normalize.ts';

/** The most words in a sentence counted as short. */
export const SHORT = 8;

/** Where a word's rank puts it: the commonest 1,000 words, then 3,000, then 10,000, then the rest. */
const BANDS = [1000, 3000, 10000];

export type Tense = 'present' | 'past' | 'future';

export interface Ease {
	words: number;
	/** The rank of its rarest word, the verb of a pattern left out (1 is the commonest); 0 when not known. */
	rarest: number;
	/** Present also where nothing says otherwise: a sentence with no verb (Я на канікулах). */
	tense: Tense;
}

/** A sentence as easeOf reads it: a drawn gap has these. */
export interface Sentence {
	uk: string;
	/** Where the verb of a pattern stands (дякую мамі): every sentence of the pattern has it, so it ranks none. */
	cue_start?: number;
	cue_length?: number;
}

/** A word and where it starts: letters, digits, the stress mark, an apostrophe or a hyphen within (п'ять, по-моєму). */
export function wordsOf(uk: string): { text: string; start: number }[] {
	return [...uk.matchAll(/[\p{L}\p{N}\u0301'‘’ʼ`´-]+/gu)]
		.filter((match) => /[\p{L}\p{N}]/u.test(match[0]))
		.map((match) => ({ text: match[0], start: match.index }));
}

/** What a sentence's text alone says: its length. */
export const textEase = (uk: string): Ease => ({ words: wordsOf(uk).length, rarest: 0, tense: 'present' });

/**
 * What a sentence is sorted by, the easiest lowest: long ones last, then
 * those not in the present tense, then made ones (a frame of a pattern, a
 * tatoeba_id of 0) after real ones, then by how common the rarest word is,
 * then by length.
 */
export function easeKey(ease: Ease, made: boolean): number[] {
	const band = BANDS.findIndex((most) => ease.rarest <= most);
	return [
		ease.words > SHORT ? 1 : 0,
		ease.tense === 'present' ? 0 : 1,
		made ? 1 : 0,
		band < 0 ? BANDS.length : band,
		ease.words
	];
}

/** Two keys of easeKey compared, for a sort. */
export function byKey(a: readonly number[], b: readonly number[]): number {
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
	return 0;
}

interface WordRow {
	word: string;
	entry_id: number;
	tags: string;
	freq_rank: number | null;
}

/**
 * How easy each sentence is, by its text. A spelling can belong to several
 * words: its tense is that of the commonest of them, when all that word's
 * forms so spelt have it. сів is the past of сісти (rank 578) and a form of
 * the noun сів (4,267), so past; бу́ду is бути's future, not буда's
 * accusative; встав is past before it is an imperative. A word the
 * dictionary does not have is rare, unless it has a capital, which is most
 * likely a name (Том, Бостон).
 */
export async function easeOf(db: Db, sentences: readonly Sentence[]): Promise<Map<string, Ease>> {
	const read = sentences.map((sentence) => ({
		sentence,
		words: wordsOf(sentence.uk).map((word) => ({ ...word, key: plain(word.text) }))
	}));
	const keys = [...new Set(read.flatMap(({ words }) => words.map((word) => word.key)))];
	const rows = keys.length
		? await db.all<WordRow>(
				// The forms (чита́в, past) and the headwords themselves (мало, the adverb), which have no form of their own.
				// The forms are reached through search_keys: the live database has no index on forms.plain
				// (data/export_sql.py), so asking by it read all 570,000 forms for every lesson and every
				// beginner's round, up to three seconds when Cloudflare had to fetch them (2026-12-24).
				`SELECT f.plain AS word, f.entry_id, f.tags, e.freq_rank, 0 AS headword, f.id AS at
				 FROM (SELECT DISTINCT key, entry_id FROM search_keys
				       WHERE key IN (SELECT value FROM json_each(?)) AND kind IN ('word', 'form')) k
				 CROSS JOIN forms f ON f.entry_id = k.entry_id AND f.plain = k.key JOIN entries e ON e.id = f.entry_id
				 UNION ALL
				 SELECT word, id, '[]', freq_rank, 1, id FROM entries WHERE word IN (SELECT value FROM json_each(?))
				 ORDER BY headword, at`,
				[JSON.stringify(keys), JSON.stringify(keys)]
			)
		: [];
	const byWord = new Map<string, WordRow[]>();
	for (const row of rows) byWord.set(row.word, [...(byWord.get(row.word) ?? []), row]);
	const known = new Map<string, { rank: number; past: boolean; future: boolean }>();
	for (const [key, own] of byWord) {
		const rank = Math.min(...own.map((row) => row.freq_rank ?? Infinity));
		// The first entry of the commonest rank, as the dictionary orders them
		const commonest = own.find((row) => (row.freq_rank ?? Infinity) === rank)!.entry_id;
		const its = own.filter((row) => row.entry_id === commonest);
		const tagged = (tag: string) => its.every((row) => (JSON.parse(row.tags) as string[]).includes(tag));
		known.set(key, { rank, past: tagged('past'), future: tagged('future') });
	}

	const out = new Map<string, Ease>();
	for (const { sentence, words } of read) {
		const cue = sentence.cue_start ?? -1;
		const cueEnd = cue + (sentence.cue_length ?? 0);
		let rarest = 0;
		let tense: Tense = 'present';
		for (const word of words) {
			const found = known.get(word.key);
			if (found?.past) tense = 'past';
			else if (found?.future && tense === 'present') tense = 'future';
			if (word.start >= cue && word.start < cueEnd) continue;
			// A digit is no word to learn, and a name is read, not learnt
			if (!/\p{L}/u.test(word.text) || (!found && word.text[0] !== word.text[0].toLowerCase())) continue;
			rarest = Math.max(rarest, found?.rank ?? Infinity);
		}
		out.set(sentence.uk, { words: words.length, rarest, tense });
	}
	return out;
}
