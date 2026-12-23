// A text the learner brings (/read/your-text): a news story, a song, a
// message from a friend. The text may be private, so it never leaves the
// browser. The server is asked only which dictionary words its words are
// (POST /api/words/lemmas), and gets them once each and in alphabetical
// order, which says little about what was written. Here is everything that
// can be worked out without the page: the cleaning, the words to ask about,
// and what of the text the learner knows.
import type { ReviewCard } from './review/fsrs.ts';
import { MAX_WORD_LENGTH } from './saved.ts';
import { MATCH_MAX, type WordLemmas } from './search/match.ts';
import { cyrillicTwins, plain } from './search/normalize.ts';
import { tokens } from './sentence.ts';
import { hasCard, knownShare, learningShare, vocabOf, type Vocab } from './texts.ts';

/**
 * The most of a text that is read, in characters: about 1,700 words, a long
 * news article. It bounds what one text costs the dictionary (two or three
 * requests) and the page (each word is a button of its own).
 */
export const TEXT_MAX = 10_000;

/** What the dictionary says about the words of a text, by their `plain` spelling. */
export type Lookup = Record<string, WordLemmas>;

// Soft hyphens, zero-width characters and the byte order mark, which come
// along when a web page is copied and cut a word in two without showing.
const INVISIBLE = /[\u00AD\u200B-\u200D\u2060\uFEFF]/g;
// "Мама i тато" with a Latin i, the commonest slip of a mixed keyboard. The
// twins above need a Cyrillic letter in the word itself; this one has only its neighbours.
const LONE_I = /([Ѐ-ӿ][,;:»”"]?\s+)i(?=\s+[«„“"]?[Ѐ-ӿ])/g;
// Three more marks written for the apostrophe, which the word pattern of the
// sentences (sentence.ts) does not know: п`ять became the words п and ять.
const APOSTROPHE = /(?<=[Ѐ-ӿ]\u0301?)[`‘´](?=[Ѐ-ӿ])/g;
// A hyphen that keeps a word on one line, as word processors write по‑перше
const HYPHEN = /\u2011/g;
const MIXED_WORD = /[A-Za-zЀ-ӿ\u0301]+/g;

/** The text as it is read: one spelling of each letter, nothing invisible in it, at most one empty line in a row. */
export function cleanText(raw: string): string {
	return raw
		.normalize('NFC')
		.replace(INVISIBLE, '')
		.replace(/\r\n?|\u2028|\u2029/g, '\n')
		.replace(MIXED_WORD, cyrillicTwins)
		.replace(APOSTROPHE, '’')
		.replace(HYPHEN, '-')
		.replace(LONE_I, '$1і')
		.replace(/[^\S\n]+/g, ' ')
		.replace(/ ?\n ?/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/** The part of a cleaned text that is read, ended at a space so that no word is cut, and whether anything was left out. */
export function fitText(text: string): { text: string; cut: boolean } {
	if (text.length <= TEXT_MAX) return { text, cut: false };
	const space = text.slice(0, TEXT_MAX + 1).search(/\s\S*$/);
	return { text: text.slice(0, space > 0 ? space : TEXT_MAX).trimEnd(), cut: true };
}

/** Its paragraphs, parted by empty lines. A single line break stays inside one: a song's lines, a list. */
export function paragraphsOf(text: string): string[] {
	return text.split(/\n{2,}/).filter((p) => p.trim());
}

/** The words of a piece of text in order, as the dictionary's keys have them. */
export function wordsIn(text: string): string[] {
	return tokens(text).filter((t) => t.word).map((t) => plain(t.text));
}

/** An abbreviation with its full stop is seldom longer: просп. */
const SHORT_MAX = 6;

/**
 * The words that stand before a full stop every time they are in the text, and
 * are short enough to be an abbreviation. «буд. 12» is a building's number,
 * and without its full stop буд is "of the doghouses".
 */
function maybeShort(text: string): string[] {
	const parts = tokens(text);
	const dotted = new Map<string, boolean>();
	parts.forEach((token, i) => {
		if (!token.word || token.text.length > SHORT_MAX) return;
		const key = plain(token.text);
		dotted.set(key, (dotted.get(key) ?? true) && Boolean(parts[i + 1]?.text.startsWith('.')));
	});
	return [...dotted].filter(([, always]) => always).map(([word]) => word);
}

/** The answer with буд. for буд, where the dictionary has the abbreviation: what was asked with a full stop is taken out again. */
export function settleShort(text: string, lookup: Lookup): Lookup {
	const out = { ...lookup };
	for (const word of maybeShort(text)) {
		const short = out[`${word}.`];
		if (short?.lemmas.length) out[word] = short;
		delete out[`${word}.`];
	}
	return out;
}

/** The words to ask the server about, each once, in alphabetical order, in as many requests as they need. */
export function requestsFor(text: string): string[][] {
	const words = [...new Set([...wordsIn(text), ...maybeShort(text).map((w) => `${w}.`)])].filter((w) => w.length <= MAX_WORD_LENGTH).sort();
	const out: string[][] = [];
	for (let i = 0; i < words.length; i += MATCH_MAX) out.push(words.slice(i, i + MATCH_MAX));
	return out;
}

/**
 * The answer with each word that may be a name settled by how this text writes
 * it. Україна is a country and україна an old word for a borderland; a word is
 * taken for the name when the text has it with a capital every time, and at
 * least once not at the start of a sentence, where any word has one.
 */
export function settleNames(text: string, lookup: Lookup): Lookup {
	const small = new Set<string>();
	const inside = new Set<string>();
	let start = true;
	for (const token of tokens(text)) {
		if (!token.word) {
			// A space alone, a comma, a closing quote: the sentence goes on
			if (/[.!?…:«“„"—–\n]/.test(token.text)) start = true;
			continue;
		}
		const key = plain(token.text);
		if (token.text[0] === token.text[0].toLowerCase()) small.add(key);
		else if (!start) inside.add(key);
		start = false;
	}
	const out: Lookup = {};
	for (const [w, found] of Object.entries(lookup)) {
		out[w] = found.name === 'also' && inside.has(w) && !small.has(w) ? { ...found, name: 'only' } : found;
	}
	return out;
}

const vocabFor = (text: string, lookup: Lookup): Vocab =>
	vocabOf([wordsIn(text).map((w) => (lookup[w] && lookup[w].name !== 'only' ? lookup[w].lemmas : []))]);

/**
 * The share of the text the learner knows, 0 to 1, counted as a story's is
 * (knownShare in texts.ts), except that names count neither way: a news story
 * is full of them, and nobody learns Київ from a flashcard. Null for a text
 * with no word to count.
 */
export function shareKnown(text: string, lookup: Lookup, cards: ReadonlyMap<string, ReviewCard>, now: number): number | null {
	const vocab = vocabFor(text, lookup);
	return vocab.length ? knownShare(vocab, cards, now) : null;
}

/** The share of it on flashcards and not known yet, counted the same way. */
export const shareLearning = (text: string, lookup: Lookup, cards: ReadonlyMap<string, ReviewCard>, now: number): number =>
	learningShare(vocabFor(text, lookup), cards, now);

/** For each word of a piece of text, in order: is it one to underline, as on no flashcard yet? */
export function unknownWords(text: string, lookup: Lookup, cards: ReadonlyMap<string, ReviewCard>): boolean[] {
	return wordsIn(text).map((w) => {
		const found = lookup[w];
		return !!found?.lemmas.length && found.name !== 'only' && !hasCard(found.lemmas, cards);
	});
}

/** How many different words the dictionary does not have. */
export function missingWords(lookup: Lookup): number {
	return Object.values(lookup).filter((w) => !w.lemmas.length).length;
}

/**
 * The entry words worth learning for this text: not on a card, not saved, no
 * names. The ones the text uses most come first, and of those used equally
 * often the commonest in Ukrainian, so that the first few help the most.
 */
export function wordsToLearn(
	text: string, lookup: Lookup, cards: ReadonlyMap<string, ReviewCard>, isSaved: (word: string) => boolean
): string[] {
	const counts = new Map<string, { count: number; rank: number }>();
	for (const w of wordsIn(text)) {
		const found = lookup[w];
		if (!found?.lemmas.length || found.name === 'only' || hasCard(found.lemmas, cards) || found.lemmas.some(isSaved)) continue;
		const word = found.lemmas[0];
		const had = counts.get(word);
		if (had) had.count += 1;
		else counts.set(word, { count: 1, rank: found.rank ?? Infinity });
	}
	return [...counts]
		.sort(([a, x], [b, y]) => y.count - x.count || (x.rank === y.rank ? 0 : x.rank - y.rank) || (a < b ? -1 : 1))
		.map(([word]) => word);
}
