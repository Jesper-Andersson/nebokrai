// Apart from gloss.ts, which brings the whole search with it, so that a page
// can use it in the browser (PhraseList.svelte).

/** A further meaning is cut at a word past this many characters: the card is a glance, and the word's page has the rest. */
const MORE_LENGTH = 60;

/** A later meaning as the card and the list of phrases name it: without its remarks in brackets, unless there is nothing else. */
export function shortMeaning(gloss: string): string {
	const bare = gloss.replace(/\s*\([^()]*\)/g, '').replace(/\s+([,;:.])/g, '$1').trim();
	const text = /[\p{L}\p{N}]/u.test(bare) ? bare : gloss;
	if (text.length <= MORE_LENGTH) return text;
	return `${text.slice(0, MORE_LENGTH).replace(/[\s,;:]+\S*$/, '')}…`;
}
