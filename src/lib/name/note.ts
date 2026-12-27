// What a search says of a first name that /your-name has: how it is written in
// Ukrainian, and where to see how its bearer is greeted. Of the 348 names there
// about half found nothing or a guess on 2026-12-27: Jennifer nothing, Jesper
// "exam". Worked out on the server, as the look-alikes' note is
// (../alike/notes.ts); the link to /your-name carries no name, as that page's
// promise is that the name typed there is not sent.
import { isCyrillic, plain } from '../search/normalize.ts';
import { englishWords } from '../search/search.ts';
import type { LookupResult } from '../search/suggest.ts';
import { nameFollows } from './follows.ts';
import { findNames } from './names.ts';

export interface NameNote {
	/** As it was typed, with its capital: Jesper */
	name: string;
	/** In Ukrainian, stressed; two where one spelling is two names (Jean). */
	uk: string[];
}

/** Found as an English word or a Ukrainian one spelled exactly. */
const EXACT = new Set<string | undefined>(['word', 'form', 'head', 'latin', 'english']);
const capital = (name: string) => name.toLowerCase().replace(/(?<![\p{L}'’])\p{L}/gu, (first) => first.toUpperCase());

/** A search's answer with the note, where the word typed is a first name and most likely meant as one. */
export function withName(answer: LookupResult): LookupResult {
	if (answer.alike || answer.home || answer.taught) return answer;
	const typed = answer.query.replace(/[\s.,…!?]+$/, '').trim();
	// Typed in Ukrainian it is written already, and Давид is not Де́від
	const names = isCyrillic(typed) ? [] : findNames(typed);
	if (!names.length) return answer;
	const uk = [...new Set(names.map((name) => name.uk[0]))];
	const [first] = answer.results;
	// Марія for Maria: the card is the answer, and for Sonia the sleepyhead (со́ня) is not
	if (first?.pos === 'name' && uk.some((each) => plain(each) === plain(first.word))) return answer;
	// "rose" is the flower, and "Rose" may be somebody. "kate" only sounds like a form
	// of кат, and "james" found jam, whose meaning does not have the word
	const isWord = EXACT.has(first?.match) && first.pos !== 'name' &&
		(first.match !== 'english' || first.glosses.some((gloss) => englishWords(gloss.toLowerCase()).includes(typed)));
	if (isWord && !/^\p{Lu}/u.test(typed)) return answer;
	const named = { name: capital(typed), uk };
	if (nameFollows(answer)) return { ...answer, named };
	// A name spelled right is no misspelled word, but Сергі́й is a good guess for Sergey
	const { corrected: _, ...rest } = answer;
	return { ...rest, suggestions: answer.suggestions.filter(({ pos }) => pos === 'name'), named };
}
