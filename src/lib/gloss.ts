// What the small card over a word in a sentence shows (GlossWord.svelte),
// asked for by `GET /api/gloss` (docs/api.md). In "Дайте, будь ласка, склянку
// води." a press on склянку gives
//
//   скля́нка · noun, feminine · скля́нку: accusative singular · glass (drinking vessel)
//
// The word is first read together with its neighbours, because some phrases are
// entries of their own: ласка after будь is будь ла́ска, "please", before it
// is ла́ска, "caress" (search/phrase-at.ts). Only `search()` is asked, not
// `lookup()`, whose typo guesses cost far more than the answer is worth.
//
// No server imports, so tests/gloss.test.ts runs it on the local database.
import { groupMatched, type MatchedForm } from '#lib/forms.ts';
import type { Chosen } from '#lib/chosen-meanings.ts';
import { glossAt, glossFirst } from '#lib/meaning.ts';
import type { Db } from '#lib/search/db.ts';
import { plain } from '#lib/search/normalize.ts';
import { phraseAt } from '#lib/search/phrase-at.ts';
import { shortMeaning } from '#lib/short-meaning.ts';
import { basesOf, type Base } from '#lib/search/pointer.ts';
import { search, type SearchResult, type Through, type UseInstead, type VesumKind } from '#lib/search/search.ts';

/** Longest word or neighbour asked about; the longest word in the dictionary is shorter. */
export const MAX_GLOSS_WORD = 40;
/** Readings of one spelling shown on the card: води is вода and водити. */
const READINGS = 3;
/** Further meanings of a word named on the card, after its first. */
const MORE = 4;
/** A name goes before a word of the same spelling only while the word is at most this many times commoner. */
const NAME_GAP = 10;

export interface Gloss {
	/** Plain spelling, for `wordPath()` and saving. */
	word: string;
	/** With its stress: скля́нка */
	headword: string;
	pos: string;
	tags: string[];
	/** Which forms of the word the sentence has: скля́нку, accusative singular. Empty for the word itself. */
	forms: MatchedForm[];
	/** The first meaning; null when only VESUM knows the word. */
	meaning: string | null;
	/**
	 * Its next meanings, shortened, at most four: через is "through", "via",
	 * "through, with" and "because of" after its first, "across".
	 */
	more?: string[];
	/** How many meanings are on neither line, when there are any. */
	left?: number;
	/** The word its meaning points to, when it says nothing else: створи́ти, "to create", for ство́рений. */
	base?: Base;
	/** Its place among the most frequent words (вода is 286); null for a word too rare to be ranked. */
	freq_rank: number | null;
	vesum_only?: true;
	/** What a VESUM-only word is, when VESUM says: a surname, an abbreviation, not standard Ukrainian. */
	kind?: VesumKind;
	/** With `kind: 'distorted'`, the Ukrainian words to say instead: дах for криша. */
	use?: UseInstead[];
	/**
	 * The word in the sentence, when the card is for another word: the verb a
	 * reflexive verb is made from, or the entry whose head line names it.
	 */
	through?: Through;
}

export interface GlossAnswer {
	/** The word and a neighbour read as one entry: будь ла́ска. */
	phrase: Gloss | null;
	/** The word alone, most likely first. Empty when the dictionary does not know it. */
	readings: Gloss[];
}

// What a word standing in a sentence never is: у there is the preposition,
// not the letter У, and -ка is not a suffix in "склянка".
const NOT_A_WORD = new Set(['character', 'symbol', 'punct', 'suffix', 'prefix', 'interfix', 'combining_form']);

// A word or one of its forms, or a word its head line names (історично for
// істори́чний), never a word that only starts with it (ласкаво for ласка) or
// mentions it in a meaning.
const exact = (r: SearchResult) =>
	(r.match === 'word' || r.match === 'form' || r.match === 'head') && !NOT_A_WORD.has(r.pos);

// Wiktionary keeps some inflected forms as entries of their own, whose only
// meaning names the form: вихідних is "genitive/locative plural of вихідни́й".
// Beside the word it points to (вихідні, "weekend") such an entry says
// nothing, so it is left out when the word has another reading. A synonym
// or a verbal noun ("synonym of холоди́льник") is a word, and stays.
const FORM_NOTE =
	/^[a-z/ -]*\b(?:nominative|genitive|dative|accusative|instrumental|locative|vocative|singular|plural|person|infinitive|imperative|indicative|participle|present|past|future)\b[a-z/ -]* of [Ѐ-ӿ]/i;
const onlyNamesAForm = (r: SearchResult) => r.glosses.length > 0 && r.glosses.every((g) => FORM_NOTE.test(g));

/**
 * The readings with a name put after the words it is spelled like. того opened
 * as То́го, a country in West Africa, because an entry's own spelling comes
 * before a form of another in the search (2026-12-22). `written` is the word
 * as the text has it: in small letters it is no name, and with a capital it is
 * the name (Ві́ра), unless the word is far commoner (Того at the start of a sentence).
 *
 * With another word before it (`inside`) the capital does not come from the
 * start of a sentence, so there the name is first: "у Києві" opened as кий,
 * "stick", which is a little commoner than the city (2026-12-25). A text all
 * in capitals says nothing of the kind.
 */
export function namesInPlace<T extends { pos: string; freq_rank: number | null }>(
	readings: readonly T[],
	written: string,
	inside = false
): T[] {
	const names = readings.filter((r) => r.pos === 'name');
	const words = readings.filter((r) => r.pos !== 'name');
	if (!names.length || !words.length) return [...readings];
	const small = written[0] === written[0].toLowerCase();
	const rank = (r: T) => r.freq_rank ?? Infinity;
	const commonest = Math.min(...words.map(rank));
	const late = (r: T) => r.pos === 'name' && (small || rank(r) > commonest * NAME_GAP);
	const early = (r: T) => r.pos === 'name' && inside && written !== written.toUpperCase() && !late(r);
	return [...readings.filter(early), ...readings.filter((r) => !early(r) && !late(r)), ...readings.filter(late)];
}

/** "[with accusative]" only heads the meanings under it, and says nothing by itself. */
const onlyHeads = (gloss: string) => /^\[[^\]]*\]$/.test(gloss);

function toGloss(r: SearchResult): Gloss {
	// за opened on "[with genitive]", and on nothing else (2026-12-25)
	const meant = r.glosses.filter((g) => !onlyHeads(g));
	const [first, ...rest] = meant.length ? meant : r.glosses;
	const gloss: Gloss = {
		word: r.word,
		headword: r.headword,
		pos: r.pos,
		tags: r.tags,
		forms: r.match === 'form' && r.matched_forms ? groupMatched(r.matched_forms).groups : [],
		meaning: first ?? null,
		freq_rank: r.freq_rank
	};
	const later = [...new Set(rest.map(shortMeaning))].filter((g) => g !== shortMeaning(first));
	if (later.length) gloss.more = later.slice(0, MORE);
	if (later.length > MORE) gloss.left = later.length - MORE;
	if (r.vesum_only) gloss.vesum_only = true;
	if (r.kind) gloss.kind = r.kind;
	if (r.use) gloss.use = r.use;
	if (r.through) gloss.through = r.through;
	return gloss;
}

/**
 * Which of the reading's meanings was chosen by hand for this text; -1 for
 * none. By the form itself where one was named (ту is "that", and та in the
 * same tale is "and"), or else by the word: сі́сти for every сів and сі́ли. An
 * entry that is itself a form (їх, "them") is chosen for that form alone:
 * вони́ and ни́ми find it too, and are not "them" and "genitive".
 */
function chosenAt(r: SearchResult, form: string, meant: Chosen | undefined): number {
	if (onlyNamesAForm(r) && r.word !== form) return -1;
	const key = [form, r.word].find((name) => meant && Object.hasOwn(meant, name));
	return key ? glossAt(meant![key], r, r.glosses) : -1;
}

/**
 * The reading with the meaning chosen for this text goes first, and that
 * meaning first in it. Only a reading the form has can be moved: in a tale
 * about a mother, має is still "has".
 */
function fitting(found: SearchResult[], form: string, meant: Chosen | undefined): SearchResult[] {
	for (const r of found) {
		const at = chosenAt(r, form, meant);
		if (at >= 0) return [{ ...r, glosses: glossFirst(r.glosses, at) }, ...found.filter((other) => other !== r)];
	}
	return found;
}

/**
 * The card for `word`, as the text has it, read with up to two words before
 * and after it when they are separated from it by spaces only (the caller
 * decides that: never across a comma, as in "ласка, склянку"). `stop` says
 * that a full stop follows: then тис. is ти́сяча before it is тис, "yew".
 * `meant` has the meanings chosen by hand for the text it stands in
 * (text-meanings.ts), which go before everything else, and `apart` the
 * phrases that this text does not have.
 */
export async function glossFor(
	db: Db,
	vesum: Db | undefined,
	word: string,
	before?: string,
	after?: string,
	{ stop = false, meant, apart }: { stop?: boolean; meant?: Chosen; apart?: readonly string[] } = {}
): Promise<GlossAnswer> {
	const w = word.trim();
	if (!w) return { phrase: null, readings: [] };
	const form = plain(w);

	const [key, single] = await Promise.all([
		phraseAt(db, w, before, after, apart),
		search(db, w, { limit: 10, vesum })
	]);
	const whole = key ? (await search(db, key, { limit: 3 })).find((r) => exact(r) && r.word.includes(' ')) : undefined;

	const found = single.filter(exact);
	// їх names a form of вони́, and is the reading that fits in "he saw them"
	const words = found.filter((r) => !onlyNamesAForm(r) || chosenAt(r, form, meant) >= 0);
	const ordered = namesInPlace(words.length ? words : found, w, Boolean(before?.trim()));
	const short = stop ? ordered.filter((r) => r.word.toLowerCase() === `${w.toLowerCase()}.`) : [];
	const readings = fitting([...short, ...ordered.filter((r) => !short.includes(r))], form, meant).slice(0, READINGS).map(toGloss);

	const bases = await basesOf(db, readings.flatMap(({ meaning }) => meaning ?? []));
	for (const reading of readings) {
		const base = bases.get(reading.meaning ?? '');
		if (base) reading.base = base;
	}
	return { phrase: whole ? toGloss(fitting([whole], form, meant)[0]) : null, readings };
}
