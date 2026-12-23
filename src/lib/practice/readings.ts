// What a wrong answer is, for the practice page (/practice) to say once it is
// given: допомо́гу after без is the accusative singular. The names are found
// here, beside the sentences, as the browser has no table of forms; given.ts
// puts them in words.
//
// Being told the rule did more than hearing the right form again, on tests two
// weeks later (Ellis, Loewen & Erlam 2006, on the English past tense). That
// study never named the wrong form, so naming it is our own guess: a learner
// then sees which two cases they mix up.
//
// Only a form that exists, of the word asked for, gets a name, and only where
// the name says something: not which of two verbs, nor його for її, which are
// words of their own.
import { plain } from '../search/normalize.ts';
import type { AgreementRule } from './agreement.ts';
import type { Gap } from './round.ts';

/** One form of a word, as the `forms` table has it. */
interface TaggedForm {
	form: string;
	plain: string;
	tags: string;
}

/**
 * Wrong forms by their stressed spelling, each with what it can be:
 * `{ "допомо́гу": ["accusative singular"] }`. By stress, since руки́ and ру́ки
 * are not the same forms.
 */
export type Readings = Record<string, string[]>;

/** In the order they are named: the dictionary's own. */
export const CASE_NAMES = ['nominative', 'genitive', 'dative', 'accusative', 'instrumental', 'locative', 'vocative'];

const NUMBERS = ['singular', 'plural'];
const PERSONS = ['first-person', 'second-person', 'third-person'];
const GENDERS = ['masculine', 'feminine', 'neuter'];
const KINDS = ['infinitive', 'imperative', 'past', 'present', 'future'];
/** чи́таний and чита́ючи are tagged past and present, and are neither. */
const NOT_FINITE = ['adverbial', 'participle', 'passive', 'active', 'impersonal'];

const one = (list: readonly string[], tags: readonly string[]) => list.find((each) => tags.includes(each));

/** The forms that are wrong in the gap, each with what `name` says of its rows, those with nothing left out. */
function wrongForms(gap: Gap, forms: readonly TaggedForm[], name: (tags: string[]) => string | undefined): Readings {
	const right = new Set([plain(gap.answer), ...gap.also]);
	const out: Readings = {};
	for (const { form: written, plain: spelling, tags } of forms) {
		if (right.has(spelling)) continue;
		// The dictionary has the polite Вас beside вас: one word here
		const form = plain(gap.word) === gap.word ? written.toLowerCase() : written;
		const named = name(JSON.parse(tags) as string[]);
		if (named && !out[form]?.includes(named)) (out[form] ??= []).push(named);
	}
	return out;
}

/**
 * A noun's or a pronoun's wrong forms, by case and number. The vocative is
 * named only where a form is nothing else (до́ню): it follows no preposition
 * and no verb, so it is never what was meant by ру́ки. A pronoun's number is
 * the pronoun's own and says nothing of the form, so it has its case alone.
 */
export function caseReadings(gap: Gap, forms: readonly TaggedForm[]): Readings {
	const all = wrongForms(gap, forms, (tags) => {
		const kase = one(CASE_NAMES, tags);
		return kase && [kase, tags.includes('personal') ? undefined : one(NUMBERS, tags)].filter(Boolean).join(' ');
	});
	for (const [form, readings] of Object.entries(all)) {
		const others = readings.filter((reading) => !reading.startsWith('vocative'));
		if (others.length) all[form] = others;
	}
	return all;
}

/**
 * A verb's wrong forms: whom one goes with where it is of the tense asked for
 * (`third-person singular`, чита́є), in the past its gender or the plural, and
 * else what it is instead (`past`). A form that is both is taken for the
 * tense asked for, as the learner most likely meant that. The twelve forms of
 * чита́тиму are left out unless they are what is asked or offered: a
 * learner of this rule hardly writes them, and they were a third of what was sent.
 */
export function verbReadings(gap: Gap, forms: readonly TaggedForm[]): Readings {
	const kindOf = (tags: string[]) => (one(NOT_FINITE, tags) ? undefined : one(KINDS, tags));
	const own = forms.filter((form) => form.plain === plain(gap.answer)).map((form) => kindOf(JSON.parse(form.tags)));
	// Never the infinitive, though some have a short one spelt like the answer: соли́ть beside со́лить
	const wanted = own.find((kind) => kind !== undefined && kind !== 'infinitive');
	const offered = new Set(gap.choices.map(plain));
	const useful = forms.filter((form) =>
		wanted === 'future' || offered.has(form.plain) || kindOf(JSON.parse(form.tags)) !== 'future'
	);
	const all = wrongForms(gap, useful, (tags) => {
		const kind = kindOf(tags);
		if (kind !== wanted) return kind;
		if (kind !== 'past') return [one(PERSONS, tags), one(NUMBERS, tags)].filter(Boolean).join(' ');
		return tags.includes('plural') ? 'plural' : one(GENDERS, tags);
	});
	for (const [form, readings] of Object.entries(all)) {
		const meant = readings.filter((reading) => !KINDS.includes(reading));
		if (meant.length) all[form] = meant;
	}
	return all;
}

/** What each of a rule's four forms is: нови́й, нова́, нове́, нові́. */
const BY_GENDER = [...GENDERS, 'plural'];
/** The accusative's: нови́й for a thing, ново́го for a friend, нову́, нове́. */
const BY_GENDER_ACCUSATIVE = ['masculine inanimate', 'masculine animate', 'feminine', 'neuter'];

/** The names of the wrong answers of a rule whose words agree with another (agreement.ts). `forms` are the word's rows in the dictionary. */
export function agreementReadings(gap: Gap, rule: AgreementRule, forms: readonly TaggedForm[]): Readings {
	if (rule.pos === 'verb') return verbReadings(gap, forms);
	if (rule.rowOf) {
		if (rule.pos !== 'pron') return caseReadings(gap, forms);
		const own = pronounRow(gap.word, forms);
		const named = caseReadings(gap, own);
		// його where у ньо́го is wanted is the right case without its н-: the case would explain nothing
		const asked = own.filter((form) => form.plain === plain(gap.answer)).map((form) => one(CASE_NAMES, JSON.parse(form.tags)));
		return Object.fromEntries(Object.entries(named).filter(([, readings]) => !readings.every((reading) => asked.includes(reading))));
	}
	// його and її go by the owner and are no forms of one word
	if (gap.point === 'poss-his') return {};
	const names = gap.point === 'adj-acc' ? BY_GENDER_ACCUSATIVE : BY_GENDER;
	return Object.fromEntries(
		rule.forms(gap.headword).flatMap((form, i): [string, string[]][] => (plain(form) === plain(gap.answer) ? [] : [[form, [names[i]]]]))
	);
}

/** A personal pronoun's own forms, as its page has the table of all of them: those tagged like its nominative but for the case. */
function pronounRow(word: string, forms: readonly TaggedForm[]): TaggedForm[] {
	const rest = (form: TaggedForm) => (JSON.parse(form.tags) as string[]).filter((tag) => !CASE_NAMES.includes(tag)).sort().join(' ');
	const self = forms.find((form) => form.plain === word && (JSON.parse(form.tags) as string[]).includes('nominative'));
	return self ? forms.filter((form) => rest(form) === rest(self)) : [];
}
