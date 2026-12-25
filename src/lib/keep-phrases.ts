// What a phrase group, a dialogue, a page of replies or of numbers keeps in this browser as it is opened, to
// be there without a connection: the text of them all, in one page
// (offline.ts), and the sound of the one that was opened.
//
// Not the sound of all of them. The text is small, the sound 5.7 MB,
// and each new dialogue adds to that; a dialogue's own is about 200 KB, and the
// longest page of numbers has 670 KB. The
// advice is to keep what is small without asking and to ask before fetching
// much (https://web.dev/articles/offline-ux-design-guidelines), and this way
// there is nothing to ask. Nor any at all for a visitor whose browser is set to
// save data. Recordings are Wikimedia's and are not kept, as with the
// flashcards (review/kept.ts).
import { askToKeep } from './keep-page.ts';
import { KEEP_PHRASES, KEPT_BUILD, OFFLINE_PHRASES, SOUNDS_CACHE } from './offline.ts';
import { SPOKEN } from './spoken.ts';

const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/**
 * The numbers have a list of files of their own (numbers/spoken.ts), 15 KB that
 * the pages of phrases do without: it is fetched only where it is needed.
 */
const numbersSpoken = async () => (await import('./numbers/spoken.ts')).NUMBERS_SPOKEN;

/**
 * Keep the page, and the sound of these lines, whose files are in `spoken`.
 * Nothing is said when it fails: the next visit tries again.
 */
export async function keepPhrases(texts: readonly string[], spoken: Readonly<Record<string, string>> = SPOKEN): Promise<void> {
	try {
		await askToKeep(KEEP_PHRASES);
		if (savesData()) return;
		const cache = await caches.open(SOUNDS_CACHE);
		// A line worded anew has a file of another name: the old one is of no use
		const files = new Set(Object.values(SPOKEN));
		const others = (await cache.keys()).filter(({ url }) => !files.has(new URL(url).pathname));
		if (others.length) {
			const numbers = new Set(Object.values(await numbersSpoken()));
			for (const request of others) if (!numbers.has(new URL(request.url).pathname)) await cache.delete(request);
		}
		for (const text of texts) {
			const file = spoken[text];
			if (!file || (await cache.match(file))) continue;
			// After whatever the visitor asks for meanwhile
			const answer = await fetch(file, { priority: 'low' });
			if (answer.status === 200) await cache.put(file, answer);
		}
	} catch {
		// offline already, or storage blocked or full
	}
}

/** Whether the page of this build (`version` of $app/env) is kept in this browser: an older one may lack a part that this one has. */
export async function phrasesKept(build: string): Promise<boolean> {
	try {
		return (await caches.match(OFFLINE_PHRASES, { ignoreVary: true }))?.headers.get(KEPT_BUILD) === build;
	} catch {
		return false;
	}
}

/** The lines whose sound is kept here, as SPOKEN and the numbers' list have them. */
export async function keptSpoken(): Promise<Record<string, string>> {
	try {
		const kept = new Set((await (await caches.open(SOUNDS_CACHE)).keys()).map(({ url }) => new URL(url).pathname));
		return Object.fromEntries(Object.entries({ ...SPOKEN, ...(await numbersSpoken()) }).filter(([, file]) => kept.has(file)));
	} catch {
		return {};
	}
}
