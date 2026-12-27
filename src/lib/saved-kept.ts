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

/** The words saved now; null when this browser's list is no longer this page's account's (SavedWords.ownWords). */
type OwnWords = () => string[] | null;

/** One write after another: the slower of two would put its older list over the newer. */
let writing: Promise<void> = Promise.resolve();

/**
 * Keep what one answered request said, and let go of words no longer saved.
 * `asked` is what the request named, each word with the meaning it was asked
 * with, and nothing more: a word whose own request is still on its way or has
 * failed must not be taken for one without an entry.
 */
export function keepMeanings(asked: ReadonlyMap<string, string | undefined>, found: readonly WordSummary[], own: OwnWords): Promise<void> {
	writing = writing.then(async () => {
		const kept = await read();
		const summaries = new Map(found.map((each) => [each.word, each]));
		for (const [word, meaning] of asked) kept.set(word, { word, asked: meaning, summary: summaries.get(word) ?? null });
		// Looked at last: a log-out in another tab has emptied this meanwhile, and nothing is to be put back
		const words = own();
		if (words) await writeKept('saved', words.flatMap((word) => kept.get(word) ?? []));
	});
	return writing;
}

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
 * `coming`: the page has only just been asked for, and is not there to be found.
 */
export async function catchUpMeanings(
	own: OwnWords, meaningOf: MeaningOf, ask: (words: string[]) => Promise<WordSummary[]>, coming = false
): Promise<void> {
	if (!coming && !(await pageKept())) return;
	const kept = await read();
	const words = own();
	if (!words) return;
	const missing = words.filter((word) => !kept.has(word) || kept.get(word)!.asked !== meaningOf(word));
	if (!missing.length && kept.size !== words.length) return keepMeanings(new Map(), [], own);
	for (let i = 0; i < missing.length; i += SUMMARY_MAX) {
		const part = missing.slice(i, i + SUMMARY_MAX);
		const asked = new Map(part.map((word) => [word, meaningOf(word)]));
		// Fails without a connection: what came before it is kept, and the rest is asked for on the next page
		await keepMeanings(asked, await ask(part), own);
	}
}
