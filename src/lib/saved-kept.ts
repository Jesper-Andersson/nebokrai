// What the saved words keep in this browser to be read without a connection
// (/saved/offline): what each word means. The words themselves, their lists and
// how far they have got are in localStorage already (saved.svelte.ts,
// review.svelte.ts), and the page is kept by the service worker.
//
// Until 2026-12-27 /saved said "You are offline" with every word in the browser.
//
// Kept beside the flashcards' cards and forgotten with them (review/kept.ts
// dropKept), as they say what someone is learning. 5,000 words, the most that can
// be saved, are about 700 KB. Everything here may fail, in a browser that blocks
// storage, and then the words are shown without their meanings.
import { OFFLINE_SAVED } from './offline.ts';
import { readKept, writeKept } from './review/kept.ts';
import { SUMMARY_MAX } from './saved.ts';
import type { WordSummary } from './search/word.ts';

/** A word saved without a meaning is asked for without one. */
type MeaningOf = (word: string) => string | undefined;

interface KeptMeaning {
	word: string;
	/** The meaning it was asked for with (meaning.ts): with another since, this summary is of the wrong one. */
	asked?: string;
	/** Null for a word the dictionary has no entry for, not to ask for it on every page. */
	summary: WordSummary | null;
}

async function read(): Promise<Map<string, KeptMeaning>> {
	const kept = await readKept<KeptMeaning[]>('saved');
	return new Map((Array.isArray(kept) ? kept : []).map((each) => [each.word, each]));
}

/** What these words mean, as far as it is kept. */
export async function keptMeanings(words: readonly string[], meaningOf: MeaningOf): Promise<Map<string, WordSummary>> {
	const kept = await read();
	return new Map(words.flatMap((word) => {
		const each = kept.get(word);
		return each?.summary && each.asked === meaningOf(word) ? [[word, each.summary] as const] : [];
	}));
}

/** Keep what the Saved page has just been told about all of its words, and nothing else. */
export const keepMeanings = (words: readonly string[], found: ReadonlyMap<string, WordSummary>, meaningOf: MeaningOf): Promise<void> =>
	writeKept('saved', words.map((word): KeptMeaning => ({ word, asked: meaningOf(word), summary: found.get(word) ?? null })));

/** Whether the page is kept: whoever has not opened /saved yet needs no meanings kept either. */
async function pageKept(): Promise<boolean> {
	try {
		return !!(await caches.match(OFFLINE_SAVED, { ignoreVary: true }));
	} catch {
		return false;
	}
}

/**
 * Bring what is kept in line with the words saved now, from any page: a word is
 * looked up and saved in the evening and read on the train the next morning,
 * with no visit to /saved in between. Only what is missing is asked for.
 */
export async function catchUpMeanings(
	words: readonly string[], meaningOf: MeaningOf, ask: (words: string[]) => Promise<WordSummary[]>
): Promise<void> {
	if (!(await pageKept())) return;
	const kept = await read();
	const have = (word: string) => kept.has(word) && kept.get(word)!.asked === meaningOf(word);
	const missing = words.filter((word) => !have(word));
	if (!missing.length && kept.size === words.length) return;
	try {
		for (let i = 0; i < missing.length; i += SUMMARY_MAX) {
			const part = missing.slice(i, i + SUMMARY_MAX);
			const asked = new Map(part.map((word) => [word, meaningOf(word)]));
			const found = new Map((await ask(part)).map((each) => [each.word, each]));
			for (const word of part) kept.set(word, { word, asked: asked.get(word), summary: found.get(word) ?? null });
		}
	} catch {
		// offline: those that came are kept, and the rest are asked for on the next page
	}
	await writeKept('saved', words.flatMap((word) => kept.get(word) ?? []));
}
