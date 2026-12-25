// What the practice page says of a wrong answer, from the names that came with
// the sentence (readings.ts):
//
//   допомо́гу is the accusative singular.      допомо́гу — це знахідний відмінок однини.
//   чита́є goes with він, вона.                чита́є — це форма для «він» і «вона».
import type { Messages } from '../i18n/en.ts';
import { typedWord } from '../review/recall.ts';
import { plain } from '../search/normalize.ts';
import { CASE_NAMES, type Readings } from './readings.ts';

export interface GivenIs {
	/** The answer as the dictionary has it, with stress where only one is possible. */
	form: string;
	/** What it is, in the reader's language, to follow the form: "is the accusative singular". */
	says: string;
	/** Whom a verb's form goes with, in Ukrainian, to follow `says`. */
	who?: string;
}

/** Whom each of a verb's forms goes with. */
const WHO: Readonly<Record<string, readonly string[]>> = {
	'first-person singular': ['я'],
	'second-person singular': ['ти'],
	'third-person singular': ['він', 'вона'],
	'first-person plural': ['ми'],
	'second-person plural': ['ви'],
	'third-person plural': ['вони']
};

/** What is said of a wrong answer, or null where it has no name: no form of the word, or a rule whose names say nothing. */
export function givenIs(m: Messages, readings: Readings | undefined, given: string): GivenIs | null {
	const typed = typedWord(given);
	const spelt = Object.keys(readings ?? {}).filter((form) => plain(form) === typed);
	// A form chosen has its stress, and is that one: ру́ки, not руки́. One typed can be either.
	const meant = spelt.includes(given) ? [given] : spelt;
	if (!readings || !meant.length) return null;
	const form = meant.length === 1 ? meant[0] : typed;
	const names = [...new Set(meant.flatMap((each) => readings[each]))];

	const people = names.flatMap((name) => WHO[name] ?? []);
	if (people.length) return { form, says: m.practice.given.goesWith, who: m.practice.given.people(people) };

	const kinds = names.flatMap((name) => m.practice.given.kinds[name] ?? []);
	if (kinds.length) return { form, says: m.practice.given.is(kinds) };

	// The cases that share a number are named together: accusative or locative singular
	const groups = ['singular', 'plural', undefined].flatMap((number) => {
		const cases = CASE_NAMES.filter((kase) => names.includes(number ? `${kase} ${number}` : kase));
		if (!cases.length) return [];
		return [m.practice.given.cases(
			cases.map((kase) => m.grammar.terms[kase as keyof typeof m.grammar.terms].name.toLowerCase()),
			number as 'singular' | 'plural' | undefined
		)];
	});
	return groups.length ? { form, says: m.practice.given.is(groups) } : null;
}
