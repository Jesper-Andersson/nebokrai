// Where the note of a first name (note.ts) stands among a search's cards. Apart
// from note.ts because the pages need this, and not the whole list of names.
import type { LookupResult } from '../search/suggest.ts';

/**
 * Whether it comes after the first card: that is the flower for Rose, or the
 * Ukrainian name for this one, Васи́ль for Basil. Not a name found by its first
 * letters (Анди́жан for Andy) or that only mentions it (Бі́дон for Joe), nor a
 * word found by ear: Lisa showed ли́сий, "bald".
 */
export const nameFollows = ({ query, results: [first] }: LookupResult): boolean => {
	if (!first || first.match === 'prefix') return false;
	if (first.match === 'latin_form' || first.match === 'latin_loose') return first.pos === 'name';
	if (first.match !== 'english_mention') return true;
	const name = query.toLowerCase().match(/[a-z]+/)?.[0];
	return first.glosses.some((gloss) => gloss.includes('given name') && Boolean(name) && gloss.toLowerCase().split(/[^a-z]+/).includes(name!));
};
