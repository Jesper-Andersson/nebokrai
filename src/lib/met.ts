// Where a saved word was met: a line of one of the site's own texts, shown on
// the back of its flashcard. Someone who pressed ріпку in the tale of the
// turnip had it come back months later under a sentence about a stranger, and
// the tale was nowhere on the card.
//
// Only a reference is kept, never a text: story/ripka/3.1/ріпку is the kind of
// text, its name, the place in it and the word as the text has it. The
// sentence is looked up when the card is made (server/met.ts), so a corrected
// text corrects the card too. A text the learner pastes (/read/your-text) gives
// no place: that page promises that the text is not kept.
//
// What the research says: no trial of exactly this was found. A sentence
// around a word helps to understand it, and recalling the meaning helps to
// remember it (https://pmc.ncbi.nlm.nih.gov/articles/PMC9285746/), so the line
// is on the back, after the answer, and gives nothing away. That one's own
// text helps more than another sentence is our guess.
//
// Shared by the browser and the server; `npm test` runs it.
import { tokens } from './sentence.ts';

/** poem: a line of /poems; text: a paragraph of /modern-texts; story: a sentence of /read, as page.sentence. */
export type MetKind = 'poem' | 'text' | 'story';

export interface Place {
	kind: MetKind;
	id: string;
	at: string;
	/** The word as the text has it, without its stress mark. */
	word: string;
}

/** A line as a flashcard shows it. */
export interface Met {
	/** The reference it was found by (parsePlace), so that a kept card can tell whether it is this word's still. */
	place: string;
	/** With stress marks, as the text has it. */
	uk: string;
	/** Where the word stands in `uk`. */
	start: number;
	length: number;
	/** The English of the line, for a poem. The others have English only for a whole page or paragraph. */
	en?: string;
	title: string;
	/** The text's own page, without the language: /poems/hope */
	path: string;
}

/** Longer than any the site makes: a slug has at most 100 letters and a word 62. */
const MAX_PLACE = 200;
const PLACE = /^(poem|text|story)\/([a-z0-9-]{1,100})\/(\d{1,4}(?:\.\d{1,4})?)\/([^/\s]+)$/u;

const bare = (text: string) => text.normalize('NFC').replaceAll('\u0301', '');

/** `line` is what the page says of the line it shows: poem/hope/4 */
export const placeOf = (line: string, word: string): string => `${line}/${bare(word)}`;

/** A place sent by a browser, or undefined for anything else. */
export const checkedPlace = (value: unknown): string | undefined =>
	typeof value === 'string' && value.length <= MAX_PLACE && PLACE.test(value) ? value : undefined;

export function parsePlace(value: string): Place | null {
	const found = value.length <= MAX_PLACE ? PLACE.exec(value) : null;
	return found && { kind: found[1] as MetKind, id: found[2], at: found[3], word: found[4] };
}

/** `{ "ріпка": "story/ripka/3.1/ріпку" }` as a browser sends it, without what is malformed. */
export function parsePlaces(value: unknown): Map<string, string> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return new Map();
	return new Map(Object.entries(value).flatMap(([word, sent]) => {
		const place = checkedPlace(sent);
		return place ? [[word, place] as const] : [];
	}));
}

/** Where `word` stands in the text, stress marks aside; null when it is not there. */
export function findWord(text: string, word: string): { start: number; length: number } | null {
	let start = 0;
	for (const token of tokens(text)) {
		if (token.word && bare(token.text) === word) return { start, length: token.text.length };
		start += token.text.length;
	}
	return null;
}

/** A paragraph can fill a phone's screen: the card has room for the sentence the word is in. */
export function sentenceWith(paragraph: string, word: string): string | null {
	// Ukrainian sentences here end in . ! ? or …, perhaps inside a closing quote
	const sentences = paragraph.split(/(?<=[.!?…][»”)]?)\s+(?=[«“(—–-]?\s*\p{Lu})/u);
	return sentences.find((sentence) => findWord(sentence, word)) ?? null;
}
