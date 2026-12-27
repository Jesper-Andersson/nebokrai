// What a flashcard of each word holds, asked for a list of any length: for the exports.
import { SEND_WAIT_MS, askJson, posting } from './ask.ts';
import { SUMMARY_MAX } from './saved.ts';
import type { WordCard } from './search/word.ts';

/**
 * The cards of `words`, by word. A word with no entry any more is not among
 * them. Throws when any part could not be fetched: half a deck would look like
 * a finished one.
 */
export async function fetchWordCards(
	words: string[], meaningsOf: (words: string[]) => Record<string, string>
): Promise<Map<string, WordCard>> {
	const cards = new Map<string, WordCard>();
	for (let i = 0; i < words.length; i += SUMMARY_MAX) {
		const part = words.slice(i, i + SUMMARY_MAX);
		const { words: found } = await askJson<{ words: WordCard[] }>(
			'/api/words/cards', posting({ words: part, meanings: meaningsOf(part) }), SEND_WAIT_MS);
		for (const card of found) cards.set(card.word, card);
	}
	return cards;
}
