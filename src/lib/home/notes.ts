// What is said of a word from home (words.ts) outside its page: on its own page
// in the dictionary, and in a search for it. Worked out on the server, as the
// look-alikes' notes are (alike/notes.ts), so that the list is not sent to
// every visitor. Not part of search.py, whose results these are not.
import type { LookupResult } from '../search/suggest.ts';
import { plain } from '../search/normalize.ts';
import { HOME_WORDS, type HomeWord } from './words.ts';

export type HomeNote = Pick<HomeWord, 'word' | 'means' | 'say' | 'entry' | 'kind'>;

/** Spelled like a standard word that means something else: кара is also a punishment, бульба a bubble, тета a Greek letter. */
const ALSO_STANDARD = new Set(['кара', 'бульба', 'тета']);

const BY_WORD = new Map(HOME_WORDS.filter(({ word }) => !ALSO_STANDARD.has(word)).map(
	({ word, means, say, entry, kind }): [string, HomeNote] => [plain(word), { word, means, say, entry, kind }]));

/** For a word as typed or as the dictionary has it. */
export const homeWord = (word: string): HomeNote | null => BY_WORD.get(plain(word.trim())) ?? null;

/** Found as the word typed, one of its forms or its Latin spelling: цьоцю, tsyotsya. Not by an English meaning. */
const ITSELF = new Set(['word', 'form', 'latin', 'latin_form', 'latin_loose']);

/**
 * A search's answer with the note, where the word typed or the first card's
 * word is one from home. Not where that card says already that the word is not
 * standard, or beside the note of a look-alike.
 */
export function withHome(answer: LookupResult): LookupResult {
	const first = answer.results[0];
	if (answer.alike || first?.through?.kind === 'nonstandard') return answer;
	const home = homeWord(answer.query) ?? (first && ITSELF.has(first.match) ? homeWord(first.word) : null);
	return home ? { ...answer, home } : answer;
}
