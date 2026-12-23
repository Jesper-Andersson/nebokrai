// Phrases with entries of their own, found in a running text in whatever form
// it has them. має рацію opened ра́ція, "reason", though ма́ти ра́цію, "to be
// right", has an entry: only the dictionary's own form was looked for. So was
// мати на увазі, which is three words where two were read together (review of
// 2026-12-22). Read by the card over a word (gloss.ts).
import type { Db } from './db.ts';
import { plain } from './normalize.ts';

/** The most words read on either side of the one pressed. */
export const PHRASE_SIDE = 2;

/** `words[at]` with its neighbours, as runs of three and two words, the longest first. */
export function runsAround(words: readonly string[], at: number): string[][] {
	const runs: string[][] = [];
	for (const length of [3, 2]) {
		for (let from = at - length + 1; from <= at; from++) {
			if (from >= 0 && from + length <= words.length) runs.push(words.slice(from, from + length));
		}
	}
	return runs;
}

/**
 * The phrase that `word` is part of, as its key, or null. Only a verb may
 * stand in another form (взяла участь, маю рацію): the rest of a phrase does
 * not change with the sentence, and with every word free to change two
 * neighbours became phrases they are not. A phrase that is itself declined
 * (дитя́чого садка́) is found by its own forms.
 */
export async function phraseAt(db: Db, word: string, before = '', after = ''): Promise<string | null> {
	const left = before.split(/\s+/).filter(Boolean).map(plain).slice(-PHRASE_SIDE);
	const right = after.split(/\s+/).filter(Boolean).map(plain).slice(0, PHRASE_SIDE);
	if (!left.length && !right.length) return null;
	const words = [...left, plain(word), ...right];
	const runs = runsAround(words, left.length);

	const verbs = await db.all<{ key: string; word: string }>(
		`SELECT DISTINCT k.key, e.word FROM search_keys k JOIN entries e ON e.id = k.entry_id
		 WHERE k.kind = 'form' AND e.pos = 'verb' AND k.key IN (SELECT value FROM json_each(?))`,
		[JSON.stringify(words)]);
	const infinitives = new Map<string, string[]>();
	for (const { key, word } of verbs) {
		if (!word.includes(' ')) infinitives.set(key, [...(infinitives.get(key) ?? []), plain(word)]);
	}

	// Each run as it stands, then with one of its verbs in the infinitive
	const tried: { key: string; asWritten: boolean }[] = runs.flatMap((run) => [
		{ key: run.join(' '), asWritten: true },
		...run.flatMap((w, i) => (infinitives.get(w) ?? []).map((verb) => ({ key: run.with(i, verb).join(' '), asWritten: false })))
	]);
	const rows = await db.all<{ key: string; kind: string }>(
		`SELECT DISTINCT k.key, k.kind FROM search_keys k JOIN entries e ON e.id = k.entry_id
		 WHERE k.kind IN ('word', 'form') AND instr(e.word, ' ') > 0 AND k.key IN (SELECT value FROM json_each(?))`,
		[JSON.stringify(tried.map(({ key }) => key))]);
	const hit = tried.find(({ key, asWritten }) => rows.some((row) => row.key === key && (asWritten || row.kind === 'word')));
	return hit?.key ?? null;
}
