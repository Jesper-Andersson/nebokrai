// What a search says of a first name that /your-name has: how it is written in
// Ukrainian, and where to see how its bearer is greeted. Of the 304 names there
// about half found nothing or a guess on 2026-12-27: Jennifer nothing, Jesper
// "exam". Worked out on the server, as the look-alikes' note is
// (../alike/notes.ts); the link to /your-name carries no name, as that page's
// promise is that the name typed there is not sent.
import { plain } from '../search/normalize.ts';
import type { LookupResult } from '../search/suggest.ts';
import { findNames } from './names.ts';

export interface NameNote {
	/** As it was typed, with its capital: Jesper */
	name: string;
	/** In Ukrainian, stressed; two where one spelling is two names (Jean). */
	uk: string[];
}

const LOOSE = new Set(['prefix', 'english_mention']);
/** Found as an English word or a Ukrainian one spelled exactly. */
const EXACT = new Set<string | undefined>(['word', 'form', 'head', 'latin', 'english']);
const capital = (name: string) => name.toLowerCase().replace(/(?<!\p{L})\p{L}/gu, (first) => first.toUpperCase());

/** A search's answer with the note, where the word typed is a first name and most likely meant as one. */
export function withName(answer: LookupResult): LookupResult {
	if (answer.alike || answer.home || answer.taught) return answer;
	const typed = answer.query.trim();
	const names = findNames(typed);
	if (!names.length) return answer;
	const uk = [...new Set(names.map((name) => name.uk[0]))];
	const [first] = answer.results;
	// Марія for Maria, or typed in Ukrainian: the card is the answer
	if (first && uk.some((each) => plain(each) === plain(first.word))) return answer;
	const sure = first && !LOOSE.has(first.match);
	// "rose" is the flower, and "Rose" may be somebody; "kate" only sounds like a form of кат
	if (EXACT.has(first?.match) && first.pos !== 'name' && !/^\p{Lu}/u.test(typed)) return answer;
	const named = { name: capital(typed), uk };
	if (sure || first?.pos === 'name') return { ...answer, named };
	// A name spelled right is no misspelled word
	const { corrected: _, ...rest } = answer;
	return { ...rest, suggestions: [], named };
}
