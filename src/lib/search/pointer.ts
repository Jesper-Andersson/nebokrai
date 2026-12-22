// Entries that say what they are a form of and not what they mean. ство́рений
// was "adjectival past passive participle of створи́ти pf" and nothing more, on
// its page and on the card over a word, so a reader who pressed it had to press
// again to learn that it means "created" (review of 2026-12-22). The page and
// the card now add the first meaning of the word pointed to.
import type { Db } from './db.ts';
import { plain } from './normalize.ts';

/** The word an entry points to, with its first meaning: створи́ти, "to create". */
export interface Base {
	word: string;
	headword: string;
	meaning: string;
}

// "past passive participle of зроби́ти", "alternative form of упе́ртий". A note
// with a meaning of its own after it ("… of ви́рішити: decided, solved") or in
// quotes ("abbreviation of кіломе́тр (“kilometre”)") says enough already.
const POINTER = /^[a-z][a-z/ -]* of ([Ѐ-ӿ\u0301'’ʼ-]+(?: [Ѐ-ӿ\u0301'’ʼ-]+)*)(?=$|[\s,(])/i;

/** The word a meaning points to, when that is all it says; null for a meaning. */
export function pointsTo(gloss: string): string | null {
	const found = POINTER.exec(gloss);
	return found && !/[:“"]/.test(gloss) ? found[1] : null;
}

/** For each of `glosses` that points to a word, that word and its first meaning, by the gloss. One query. */
export async function basesOf(db: Db, glosses: readonly string[]): Promise<Map<string, Base>> {
	const targets = new Map(glosses.flatMap((gloss) => {
		const word = pointsTo(gloss);
		return word ? [[gloss, word] as const] : [];
	}));
	const found = new Map<string, Base>();
	if (!targets.size) return found;
	const rows = await db.all<{ key: string; word: string; headword: string; gloss: string }>(
		`SELECT k.key, e.word, e.headword, s.gloss
		 FROM search_keys k JOIN entries e ON e.id = k.entry_id JOIN senses s ON s.entry_id = e.id
		 WHERE k.kind = 'word' AND k.key IN (SELECT value FROM json_each(?))
		 ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id, s.n`,
		[JSON.stringify([...new Set([...targets.values()].map(plain))])]);
	const meant = rows.filter((row) => pointsTo(row.gloss) === null);
	for (const [gloss, target] of targets) {
		const same = meant.filter((row) => row.key === plain(target));
		// впе́рти before another word with its letters and another stress
		const row = same.find((r) => r.headword === target) ?? same[0];
		if (row) found.set(gloss, { word: row.word, headword: row.headword, meaning: row.gloss });
	}
	return found;
}
