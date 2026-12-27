// Where the note of a look-alike (notes.ts) stands among a search's cards. Apart
// from notes.ts because the pages need this, and not the whole list with it.
import type { LookupResult } from '../search/suggest.ts';

/**
 * Whether the note goes before the first card. After it is the rule, so that
 * whoever means the Ukrainian word has it at the top. But нож is none, and the
 * scissors stood first only because но́жиці starts with the same letters.
 */
export const alikeLeads = ({ alike, results }: LookupResult): boolean =>
	Boolean(alike) && (!results.length || results[0].match === 'prefix');
