// What a phrase group or a dialogue keeps in this browser as it is opened, to
// be there without a connection: the text of them all, in one page
// (offline.ts), and the sound of the one that was opened.
//
// Not the sound of all of them. The text is about 10 KB, the 89 files 1.3 MB,
// and each new dialogue adds to that; a dialogue's own are about 150 KB. The
// advice is to keep what is small without asking and to ask before fetching
// much (https://web.dev/articles/offline-ux-design-guidelines), and this way
// there is nothing to ask. Nor any at all for a visitor whose browser is set to
// save data. Recordings are Wikimedia's and are not kept, as with the
// flashcards (review/kept.ts).
import { askToKeep } from './keep-page.ts';
import { KEEP_PHRASES, SOUNDS_CACHE } from './offline.ts';
import { SPOKEN } from './spoken.ts';

const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Keep the page, and the sound of these lines. Nothing is said when it fails: the next visit tries again. */
export async function keepPhrases(texts: readonly string[]): Promise<void> {
	try {
		await askToKeep(KEEP_PHRASES);
		if (savesData()) return;
		const cache = await caches.open(SOUNDS_CACHE);
		// A line worded anew has a file of another name: the old one is of no use
		const files = new Set(Object.values(SPOKEN));
		for (const request of await cache.keys()) if (!files.has(new URL(request.url).pathname)) await cache.delete(request);
		for (const text of texts) {
			const file = SPOKEN[text];
			if (!file || (await cache.match(file))) continue;
			// After whatever the visitor asks for meanwhile
			const answer = await fetch(file, { priority: 'low' });
			if (answer.status === 200) await cache.put(file, answer);
		}
	} catch {
		// offline already, or storage blocked or full
	}
}

/** The lines whose sound is kept here, as SPOKEN has them. */
export async function keptSpoken(): Promise<Record<string, string>> {
	try {
		const kept = new Set((await (await caches.open(SOUNDS_CACHE)).keys()).map(({ url }) => new URL(url).pathname));
		return Object.fromEntries(Object.entries(SPOKEN).filter(([, file]) => kept.has(file)));
	} catch {
		return {};
	}
}
