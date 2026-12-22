// The entries that VESUM's forms lead to, for many words at once: what
// search() does for one word it has no form of (search.ts), without its
// answers for a word that has no entry.
import type { Db } from './db.ts';

/** An entry a written word may be, as lemmasOf (match.ts) reads them. */
export interface LemmaRow {
	key: string;
	word: string;
	pos: string;
	rank: number | null;
	/** 1 when the entry only names another word. */
	pointer: number;
}

/**
 * For each of `keys` (as `plain()` writes them), the entries of the words
 * VESUM says it is a form of: топтали is топтати. A reflexive verb with no
 * entry (утворюватися) is the verb it is made from, as on the card.
 */
export async function vesumLemmas(db: Db, vesum: Db, keys: readonly string[]): Promise<LemmaRow[]> {
	const forms = await vesum.all<{ form: string; lemma: string; pos: string }>(
		'SELECT form, lemma, pos FROM vesum_forms WHERE form IN (SELECT value FROM json_each(?))', [JSON.stringify(keys)]);
	if (!forms.length) return [];
	const base = ({ lemma, pos }: { lemma: string; pos: string }) =>
		pos === 'verb' && /с[яь]$/.test(lemma) ? lemma.slice(0, -2) : null;
	const wanted = [...new Set(forms.flatMap((f) => [f.lemma, base(f) ?? []].flat()))];
	const entries = await db.all<LemmaRow>(
		`SELECT k.key, e.word, e.pos, e.freq_rank AS rank,
		        EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id) AND
		        NOT EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id
		                    AND s.tags NOT LIKE '%"form-of"%' AND s.tags NOT LIKE '%"alt-of"%') AS pointer
		 FROM search_keys k JOIN entries e ON e.id = k.entry_id
		 WHERE k.kind = 'word' AND k.key IN (SELECT value FROM json_each(?))
		 ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id`, [JSON.stringify(wanted)]);
	return forms.flatMap((f) => {
		const own = entries.filter((e) => e.key === f.lemma);
		const verb = base(f);
		const found = own.length || !verb ? own : entries.filter((e) => e.key === verb && e.pos === 'verb');
		return found.map((e) => ({ ...e, key: f.form }));
	});
}
