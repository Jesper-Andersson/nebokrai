// What a word means in one of the site's own texts, for the card over it
// (gloss.ts). «Садо́к вишне́вий» is an orchard, and the card said "fish pond"
// first and "small garden" under Also (a reader's picture, 2026-12-22): of
// ten Polish students looking words up, 35 of 50 wrong choices were the first
// meaning on the page (https://lexikos.journals.ac.za/pub/article/view/1213/724,
// a small study), so the one that fits goes first.
//
// The meanings are the ones already chosen by hand for saving a word
// (chosen-meanings.ts, story-meanings.ts). A page of the site names its text. The browser
// extension does not, and its card opens on any page: there the word is known
// by its neighbours, which must both be the poem's. Server only: it reads
// every poem.
import { MODERN_MEANINGS, POEM_MEANINGS, type Chosen } from './chosen-meanings.ts';
import { isTextId } from './modern-texts.ts';
import { isPoem, POEMS } from './poems.ts';
import { plain } from './search/normalize.ts';
import { tokens } from './sentence.ts';
import { NOT_A_PHRASE, STORY_MEANINGS } from './story-meanings.ts';

const placed = (word: string, before = '', after = '') => `${before}|${word}|${after}`;

/** Every word of the poems with the words either side: |садок|вишневий. One with no neighbour, as геть before a comma, says nothing. */
const IN_POEMS: ReadonlySet<string> = new Set(Object.values(POEMS).flatMap((poem) =>
	[poem.title, ...poem.stanzas.flat().map((line) => line.text)].flatMap((line) => {
		const parts = tokens(line);
		const beside = (i: number, step: -2 | 2) =>
			parts[i + step]?.word && /^\s+$/.test(parts[i + step / 2].text) ? plain(parts[i + step].text) : undefined;
		return parts.flatMap((part, i) => {
			const before = beside(i, -2);
			const after = beside(i, 2);
			return part.word && (before || after) ? [placed(plain(part.text), before, after)] : [];
		});
	})));

/** The meanings chosen for the text a word stands in: `text` is the id of a poem or a modern text, or a story's slug, when the page says. */
export function meaningsAround(text: string | undefined, word: string, before?: string, after?: string): Chosen | undefined {
	if (text && isPoem(text)) return POEM_MEANINGS;
	if (text && isTextId(text)) return MODERN_MEANINGS;
	if (text && Object.hasOwn(STORY_MEANINGS, text)) return STORY_MEANINGS[text];
	// The nearest word of each side, should a caller send more than one
	const near = [before && plain(before).split(/\s+/).at(-1), after && plain(after).split(/\s+/)[0]] as const;
	return IN_POEMS.has(placed(plain(word), ...near)) ? POEM_MEANINGS : undefined;
}

/** Two or three neighbours that are no phrase in the story `text`, though the dictionary has them as one. */
export const apartIn = (text: string | undefined): readonly string[] | undefined =>
	text && Object.hasOwn(NOT_A_PHRASE, text) ? NOT_A_PHRASE[text] : undefined;
