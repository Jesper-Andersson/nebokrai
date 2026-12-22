// Which meaning of a spelling a saved word stands for. ніж is "than" and also
// "a knife", за́мок a castle and замо́к a lock, and a flashcard used to show the
// commonest of them whatever the learner had saved: ніж saved from the cooking
// words came back as "than" (2026-12-22; 1,704 of 48,794 spellings have more
// than one entry).
//
// One meaning to a card, not all of them: a word's second, unrelated meaning
// took more effort to take in while the first was new
// (https://pmc.ncbi.nlm.nih.gov/articles/PMC7381155/, 22 learners, a small
// study), and learnt on its own from flashcards it was no harder than a new
// word (https://eprints.whiterose.ac.uk/209826/, 36 learners).
//
// A saved word is still one spelling with one card. What is kept beside it is
// a line of text, noun|ніж|knife: an entry's id changes with every rebuild of
// the dictionary, and its place among the others with every new count. When
// the dictionary has reworded the meaning since, the part of speech and the
// stress still find the entry; when they do not either, the commonest is shown.
//
// Shared by the browser and the server; no imports, so `npm test` runs it.

/** One entry of a spelling, as far as telling it from the others goes. */
export interface EntryMeaning {
	/** With its stress: замо́к */
	headword: string;
	pos: string;
	/** What it means, or the one of its meanings that is meant. */
	gloss: string;
}

/** So much of the meaning is kept. The longest in the dictionary has 476 letters, and no two entries of a spelling need this many to be told apart. */
const GLOSS_KEPT = 80;
/** The longest dictionary word has 62 letters, and stress marks come on top. */
export const MAX_MEANING = 220;

type Entry = Pick<EntryMeaning, 'headword' | 'pos'>;

/** noun|ніж|knife. Undefined without a meaning to name. */
export const meaningKey = ({ headword, pos }: Entry, gloss: string | null | undefined): string | undefined =>
	gloss ? `${pos}|${headword}|${gloss.slice(0, GLOSS_KEPT)}` : undefined;

/** The part of speech and the headword of a key: noun|ніж| */
const entryPart = ({ headword, pos }: Entry) => `${pos}|${headword}|`;

/** Which of the entry's meanings `key` names; -1 for none of them. */
export const glossAt = (key: string, entry: Entry, glosses: readonly string[]): number =>
	glosses.findIndex((gloss) => meaningKey(entry, gloss) === key);

/** Whether two keys have one part of speech and one stress. ла́ска "caress" and ла́ска "weasel" do too, and are two entries. */
export const looksAlike = (a: string, b: string): boolean => {
	const part = (key: string) => key.split('|', 2).join('|');
	return part(a) === part(b);
};

/**
 * The entry that `key` names among a spelling's, commonest first, and which of
 * its meanings; the first entry when none fits or nothing was kept.
 */
export function chosenEntry<T extends Entry & { glosses: readonly string[] }>(
	entries: readonly T[], key: string | undefined
): { entry: T; at: number } {
	if (key) {
		for (const entry of entries) {
			const at = glossAt(key, entry, entry.glosses);
			if (at >= 0) return { entry, at };
		}
		const alike = entries.filter((entry) => key.startsWith(entryPart(entry)));
		if (alike.length === 1) return { entry: alike[0], at: 0 };
	}
	return { entry: entries[0], at: 0 };
}

/** The meaning named goes first: "camera" is the fourth of ка́мера's, and a card has room for three. */
export const glossFirst = (glosses: readonly string[], at: number): string[] =>
	at > 0 ? [glosses[at], ...glosses.filter((_, i) => i !== at)] : [...glosses];

/** A key sent by a browser, or undefined for anything else. */
export const parseMeaning = (value: unknown): string | undefined =>
	typeof value === 'string' && value.length <= MAX_MEANING && /^[^|]+\|[^|]+\|./u.test(value) ? value : undefined;

/** `{ "ніж": "noun|ніж|knife" }` as a browser sends it, without what is malformed. */
export function parseMeanings(value: unknown): Map<string, string> {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return new Map();
	return new Map(Object.entries(value).flatMap(([word, sent]) => {
		const key = parseMeaning(sent);
		return key ? [[word, key] as const] : [];
	}));
}
