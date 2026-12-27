// Where the note of a first name (note.ts) stands among a search's cards. Apart
// from note.ts because the pages need this, and not the whole list of names.
import type { LookupResult } from '../search/suggest.ts';

/** Whether it comes after the first card: Іва́н for John, or the flower for Rose. */
export const nameFollows = ({ results: [first] }: LookupResult): boolean =>
	Boolean(first) && (first.pos === 'name' || (first.match !== 'prefix' && first.match !== 'english_mention'));
