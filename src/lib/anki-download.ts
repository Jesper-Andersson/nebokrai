// Making the Anki deck with the visitor's progress and handing it to the
// browser, for the Saved page and the flashcards page. The SQLite engine that
// writes it is fetched only when a deck is asked for, as on the Import page.
import { ankiPackage } from './anki-package.ts';
import { download } from './download.ts';
import type { ReviewCard } from './review/fsrs.ts';
import type { WordCard } from './search/word.ts';
import { sqlEngine } from './sql-engine.ts';

/** Download these words as an Anki deck named `stem` and the day. */
export async function downloadAnkiDeck(
	stem: string, words: WordCard[], progress: ReadonlyMap<string, ReviewCard>, posName: (pos: string) => string
): Promise<void> {
	const SQL = await sqlEngine();
	const now = Date.now();
	const file = await ankiPackage(SQL, words, progress, posName, now);
	download(`${stem}-${new Date(now).toISOString().slice(0, 10)}.apkg`, 'application/octet-stream', file);
}
