// Dictionary search. This is a port of data/search.py, which stays the reference:
// tests/search.test.ts checks that both return the same results.
//
// How a query is matched, best first:
//   1. exact dictionary word                      калина -> калина
//   2. an inflected form                          книги  -> книга
//      a word on another entry's head line        історично -> історичний
//   3. Latin letters, spelled the standard way    kalyna -> калина
//      and English meaning that is exactly the query  good -> добрий
//   4. an inflected form in Latin letters         knyhy  -> книга
//   5. Latin letters, loosely spelled             kalina -> калина
//   6. English meaning that mentions the query    good   -> добро ("good deed")
//   7. prefix of a word, for search-as-you-type (entries made from translation
//      tables only when the others leave room)
// Within each step, more common words come first: "yes" gives так before ЄС,
// "dim" дім before тьмяний. Among equals old words (every matched meaning
// archaic, obsolete or dated) go last, then a Ukrainian query puts the words
// spelled with its capitals (or without) first, and words matched only in a
// slang or derogatory meaning and headwords in Latin letters go last. An old word stays in steps 1
// to 3; an old exact English meaning goes after the English mentions. Verbs
// found as "to train" come after step 3 when another meaning is "train"
// itself and that word is not much rarer (VERB_GAP). A later meaning counts as
// rarer (LATER_SENSE, LATER_ITEM); steps 4 and 5 are one, weighed by
// FORM_COST and LOOSE_COST, and a rare exact spelling joins them (EXACT_GAP).
// "Minsk (attributive)" goes after them, and words found only through a vulgar
// or derogatory meaning after everything. The words english.json lists for an
// everyday English search go before step 3, and word parts, for Latin letters,
// after whole words. A past or -ing form with no meaning
// of its own is its verb (went -> go). Vulgar and similar words are never
// offered as a prefix. The docstring of data/search.py says why. A result found through a
// form (steps 2 and 4) says which form in `matched_forms`; one found through
// a head-line word says how in `through`.

import type { Db } from './db.ts';
import lists from './english.json' with { type: 'json' };
import { EAR_MIN, byEnglishEar, heardKinds, heardLatin, isCyrillic, looseLatin, nationalTranslit, plain } from './normalize.ts';

export type MatchKind =
	| 'word' | 'form' | 'head' | 'latin' | 'english' | 'latin_form' | 'latin_loose' | 'english_mention' | 'prefix';

const RANK: Record<MatchKind, number> = {
	word: 0, form: 1, head: 2, latin: 3, english: 4, latin_form: 5, latin_loose: 6, english_mention: 7, prefix: 8
};
const KIND = Object.keys(RANK) as MatchKind[];

// Sense tags that make a meaning old, mildest first. Not "historical":
// хрестоно́сець (crusader) is the modern word for a thing of the past, and the
// right answer.
const OLD = ['dated', 'archaic', 'obsolete'] as const;
export type OldLabel = (typeof OLD)[number];

/**
 * How old a word is by the meanings that matched: each meaning's strongest
 * tag, and of those the mildest, so the label never overstates. Undefined when
 * a meaning has no such tag. све́йський (archaic, obsolete) is "obsolete".
 */
function oldLabel(senses: { tags: string[] }[]): OldLabel | undefined {
	const strongest = senses.map((s) => Math.max(-1, ...s.tags.map((t) => OLD.indexOf(t as OldLabel))));
	if (!strongest.length || Math.min(...strongest) < 0) return undefined;
	return OLD[Math.min(...strongest)];
}

// A meaning tagged like this goes after the plain ones among equals: the tags
// of NOT_FOR_THE_FRONT_PAGE in word-of-day.ts. MARKED in search.py.
const MARKED = new Set(['vulgar', 'offensive', 'highly-offensive', 'derogatory', 'slang', 'surzhyk']);
// Words offered as a prefix or a guess only when typed in full: UNFIT and
// NOT_OFFERED in search.py, which says why. Read from the first meaning.
const UNFIT = new Set(['vulgar', 'offensive', 'highly-offensive', 'slang', 'slur']);
const NOT_OFFERED = new Set(['лолікон', 'сьотакон', 'хентай', 'блять', 'москалота', 'москалька']);
// An entry found only through a meaning tagged like this, or marked offensive,
// goes after every plain result: RUDE in search.py.
const RUDE = new Set(['vulgar', 'offensive', 'highly-offensive', 'derogatory', 'slur']);
/** Said before a meaning not used everywhere, or not standard: LOCAL in search.py, which says why. */
const LOCAL = ['surzhyk', 'Canadian', 'Southwestern', 'regional', 'dialectal'];

/** What a card says before each rude meaning: rude_marks() in search.py, which says why. */
function rudeMarks(senses: { tags: string[] }[], offensive: unknown): (string | null)[] | undefined {
	const marks = senses.map((s) => (offensive ? 'highly-offensive' : s.tags.find((t) => RUDE.has(t)) ?? null));
	return marks.some(Boolean) ? marks : undefined;
}

/** What a card says before each regional or Surzhyk meaning: local_marks() in search.py. */
function localMarks(senses: { tags: string[] }[]): (string | null)[] | undefined {
	const marks = senses.map((s) => LOCAL.find((t) => s.tags.includes(t)) ?? null);
	return marks.some(Boolean) ? marks : undefined;
}

/**
 * True when a word is not to be offered unasked: its main meaning is tagged
 * UNFIT, the site marks it highly offensive, or it is in NOT_OFFERED.
 */
export function unfit(word: string, senses: { tags: string[] }[], offensive: number | null): boolean {
	return Boolean(offensive) || NOT_OFFERED.has(plain(word)) ||
		(senses.length > 0 && senses[0].tags.some((t) => UNFIT.has(t)));
}

// The verbs found only by their "to" come after step 3 when a word whose
// meaning is the query itself is at most this many times rarer than the
// commonest of them: VERB_GAP in search.py, which says how it was chosen.
const VERB_GAP = 2;

// How much rarer a match counts when it is not the first part of the first
// meaning, or is only a Latin form or loose spelling: search.py says how each
// was chosen.
const LATER_SENSE = 4;
const LATER_ITEM = 2;
const FORM_COST = 8;
const LOOSE_COST = 1.5;
const EXACT_GAP = 8;

/** How many times rarer a match counts: later() in search.py. */
function later(parts: string[][], sought: Set<string>): number {
	let best: number | null = null;
	parts.forEach((ps, i) => ps.forEach((p, j) => {
		if (!sought.has(p)) return;
		const cost = (i ? LATER_SENSE : 1) * (j ? LATER_ITEM : 1);
		best = best === null ? cost : Math.min(best, cost);
	}));
	return best || 1;
}

// "of Kyiv", "in Poland": a meaning that says where something is
const PLACING = /\b(?:of|in|from|near|on)\s+[A-Z]/;

// "comparative degree of вели́кий: bigger, larger" is "bigger": DERIVED in search.py
const DERIVED = /^(?:comparative degree|superlative degree) of [^:]*:[\s;]*/;

/**
 * The parts of a meaning a query can be exactly, lowercased, each with whether
 * it is the first of its list: exact_parts() in search.py, which says why.
 */
function exactParts(gloss: string): [string, boolean][] {
	const found: [string, boolean][] = [];
	// "Croatia (a country in Europe (capital Zagreb))": brackets inside brackets
	for (let bare = ''; bare !== gloss;) [bare, gloss] = [gloss, gloss.replace(/\([^()]*\)/g, '')];
	gloss = gloss.replace(DERIVED, '');
	for (const segment of gloss.split(';')) {
		const items = segment.split(',').map((p) => p.trim());
		const listed = !PLACING.test(segment) &&
			items.every((p) => (p.startsWith('to ') ? p.slice(3) : p).split(/\s+/).filter(Boolean).length <= 4);
		(listed ? items : items.slice(0, 1)).forEach((p, i) => {
			const part = p.toLowerCase().replace(/[.…!?]+$/, '').trim();
			// "male cat" is "cat" as well, and first
			const sexless = part.replace(/^(?:fe)?male\s+/, '');
			if (sexless !== part) found.push([sexless, i === 0]);
			found.push([part, i === 0]);
		});
	}
	return found;
}

/**
 * What a word with no entry is, where VESUM says so; `distorted` (not standard
 * Ukrainian: таможня, криша) also where Nebokrai's own list says so.
 */
export type VesumKind = 'distorted' | 'given-name' | 'patronymic' | 'surname' | 'abbreviation';
// The likeliest first: Іванович is a patronymic far more often than the surname it also is,
// and таракан, typed in lower case, is the Russian word for тарган before it is anybody's surname.
const KINDS: VesumKind[] = ['distorted', 'given-name', 'patronymic', 'surname', 'abbreviation'];
const REFLEXIVE = ['ся', 'сь'];
/** Ukrainian words offered instead of a non-standard one, at most. */
const USE_MAX = 3;

/** A Ukrainian word offered instead of a non-standard one: при́суд for приговор. */
export interface UseInstead {
	/** The stressed headword where one entry has the spelling, else the plain spelling. */
	word: string;
	/** Whether it has an entry to link to (with `wordPath(word)`). */
	has_entry: boolean;
}

/**
 * What a head-line word is to the entry that lists it, from Wiktionary's tags,
 * the first that applies. A word tagged with none of these (a genitive the
 * table lacks) is simply one of its forms.
 */
export const HEAD_KINDS = [
	'alternative', 'adverb', 'adjective', 'abstract-noun', 'perfective', 'imperfective',
	'feminine', 'diminutive', 'augmentative', 'comparative', 'superlative'
] as const;
export type HeadKind = (typeof HEAD_KINDS)[number] | 'form';

/** The word that led to an entry without being one of its forms. */
export interface Through {
	/** утворюватися, for the entry утворювати; істори́чно, for істори́чний; криша, for дах */
	word: string;
	/** `nonstandard`: the word searched for is not standard Ukrainian, and this is what to say instead */
	kind: 'reflexive' | 'nonstandard' | HeadKind;
}

export interface HeadForm {
	form: string;
	tags: string[];
}

/** `through` for an entry found by a head-line word: the word as the head line writes it and what it is. */
function headThrough(headForms: HeadForm[], key: string): Through | undefined {
	for (const f of headForms) {
		if (plain(f.form) !== key) continue;
		return { word: f.form, kind: HEAD_KINDS.find((k) => f.tags.includes(k)) ?? 'form' };
	}
	return undefined;
}

export interface SearchResult {
	/** Entry id, or null for a word that only VESUM knows. */
	id: number | null;
	/** Plain spelling: калина */
	word: string;
	/** With the stress mark: кали́на */
	headword: string;
	pos: string;
	tags: string[];
	head_forms: HeadForm[];
	glosses: string[];
	/** 1 = most common word. null when the word is too rare to rank. */
	freq_rank: number | null;
	/** Why this entry matched the query. */
	match: MatchKind;
	/**
	 * Set when every meaning that matched is tagged dated, archaic or obsolete:
	 * the mildest of those meanings' strongest tags. све́йський is "obsolete".
	 */
	old?: OldLabel;
	/**
	 * The forms of the word that the query spells, when `match` is `form` or
	 * `latin_form`: книги is кни́ги, genitive singular and nominative plural.
	 * Empty when only VESUM knew the form; absent on VESUM-only results.
	 */
	matched_forms?: HeadForm[];
	/**
	 * On a result found by an English word, the places in `glosses` of the
	 * meanings that have it: 3 for `camera`, the fourth meaning of ка́мера.
	 * Absent when none does (known only from a translation table).
	 */
	matched_glosses?: number[];
	/**
	 * Set when a meaning is rude: for each of `glosses`, the tag to say before
	 * it (vulgar, derogatory, highly-offensive…), or null for a plain one.
	 */
	rude?: (string | null)[];
	/**
	 * Set when a meaning is regional or Surzhyk: for each of `glosses`, the tag
	 * to say before it (Southwestern, dialectal, surzhyk…), or null.
	 */
	local?: (string | null)[];
	/** True when there is no dictionary entry, only a known spelling. */
	vesum_only?: true;
	/** On a VESUM-only result, what the word is, when VESUM says: a surname, an abbreviation. */
	kind?: VesumKind;
	/**
	 * The Ukrainian words to say instead of a non-standard word, at most three,
	 * Nebokrai's own first. On the entry that answers it (`through.kind` is
	 * `nonstandard`: дах for криша), this word included; on a VESUM-only result
	 * with `kind: 'distorted'` when none has an entry. May be empty there.
	 */
	use?: UseInstead[];
	/**
	 * Set when the query is a reflexive verb with no entry and this is the verb
	 * it is made from: утворюватися leads to утворювати. `match` is `form` and
	 * `matched_forms` is empty. Also set when the query is a word this entry
	 * lists on its head line (`match` is `head`), or one of that word's forms
	 * found through VESUM (`match` is `form`): історично is the adverb of істори́чний.
	 */
	through?: Through;
}

export interface SearchOptions {
	limit?: number;
	/** The separate VESUM database. Leave out to search Wiktionary data only. */
	vesum?: Db;
}

type KeyRow = { entry_id: number; kind: MatchKind };
type EntryRow = {
	id: number; word: string; headword: string; pos: string;
	tags: string; head_forms: string; freq_rank: number | null; offensive: number | null;
};

const UNRANKED = 1e9;

/**
 * 'surname' for шевченко, or undefined. A vesum.db built before kinds were
 * stored has no such table, and then no word has a kind.
 */
async function vesumKind(vesum: Db, lemma: string): Promise<VesumKind | undefined> {
	const rows = await rowsOrNone<{ kind: string }>(vesum, 'SELECT kind FROM vesum_kinds WHERE lemma=?', [lemma]);
	const found = new Set(rows.map((row) => row.kind));
	return KINDS.find((kind) => found.has(kind));
}

/** The rows of a query on a table an older database may not have yet. */
async function rowsOrNone<T>(db: Db, sql: string, params: unknown[]): Promise<T[]> {
	try {
		return await db.all<T>(sql, params);
	} catch (err) {
		if (/no such table/i.test(String(err))) return [];
		throw err;
	}
}

/**
 * Nebokrai's own note on a spelling that is not standard Ukrainian
 * (data/nonstandard.tsv): its suggestions in order, [] when it lists none, or
 * null when the spelling is not listed.
 */
async function nonstandard(db: Db, word: string): Promise<string[] | null> {
	const rows = await rowsOrNone<{ n: number; use: string }>(
		db, 'SELECT n, use FROM nonstandard WHERE word=? ORDER BY n', [word]);
	return rows.length ? rows.filter((r) => r.n > 0).map((r) => r.use) : null;
}

/** A Ukrainian word to offer: the stressed headword where one entry has the spelling. */
async function offered(db: Db, word: string): Promise<UseInstead> {
	const rows = await db.all<{ headword: string }>(
		'SELECT e.headword FROM search_keys k JOIN entries e ON e.id = k.entry_id' +
		" WHERE k.key=? AND k.kind='word'", [word]);
	const heads = [...new Set(rows.map((r) => r.headword))];
	return { word: heads.length === 1 ? heads[0] : word, has_entry: heads.length > 0 };
}

/**
 * What to say instead of a non-standard word: Nebokrai's own suggestions in
 * their order, then VESUM's, those with an entry to link to before those
 * without; USE_MAX at most. криша -> дах, приговор -> присуд, вирок, осуд.
 * VESUM's order is kept otherwise: it is chosen, and the commonest word is
 * not always the right one (суд, "court", is commoner than вирок).
 */
async function useInstead(db: Db, vesum: Db | undefined, lemma: string, ours: string[]): Promise<UseInstead[]> {
	const theirs = vesum
		? (await rowsOrNone<{ use: string }>(vesum, 'SELECT use FROM vesum_suggest WHERE lemma=? ORDER BY n', [lemma]))
			.map((r) => r.use)
		: [];
	const mine = await Promise.all(ours.map((w) => offered(db, w)));
	const others = await Promise.all(theirs.filter((w) => !ours.includes(w)).map((w) => offered(db, w)));
	const found: UseInstead[] = [];
	const seen = new Set([lemma]);
	for (const o of [...mine, ...others.filter((o) => o.has_entry), ...others.filter((o) => !o.has_entry)]) {
		if (seen.has(o.word)) continue;
		seen.add(o.word);
		found.push(o);
	}
	return found.slice(0, USE_MAX);
}

/**
 * What to answer a word with no entry: the entry id and `use` when it is not
 * standard Ukrainian and one of the words to say instead has an entry, so
 * криша is answered with дах's own card (its most common entry, when the
 * spelling has several); else the bare result.
 */
async function instead(
	db: Db, vesum: Db | undefined, lemma: string, pos: string, ours: string[] | null
): Promise<{ stub: SearchResult } | { id: number; use: UseInstead[] }> {
	const stub = await stubFor(db, vesum, lemma, pos, ours);
	const first = stub.use?.find((u) => u.has_entry);
	if (!first) return { stub };
	const [row] = await db.all<{ entry_id: number }>(
		'SELECT k.entry_id FROM search_keys k JOIN entries e ON e.id = k.entry_id' +
		" WHERE k.key=? AND k.kind='word' ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id LIMIT 1",
		[plain(first.word).replace(/ \.\.\.$/, '')]); // мене́ зва́ти ... is keyed without its dots
	return { id: row.entry_id, use: stub.use! };
}

/**
 * A result for a word that has no entry: only VESUM knows it, or it is in
 * Nebokrai's list of non-standard words (`ours` is not null).
 */
async function stubFor(
	db: Db, vesum: Db | undefined, lemma: string, pos: string, ours: string[] | null
): Promise<SearchResult> {
	const stub: SearchResult = {
		id: null, word: lemma, headword: lemma, pos, tags: [], head_forms: [],
		glosses: [], freq_rank: null, match: 'form', vesum_only: true
	};
	const kind = ours !== null ? 'distorted' : vesum ? await vesumKind(vesum, lemma) : undefined;
	if (kind) stub.kind = kind;
	if (kind === 'distorted') stub.use = await useInstead(db, vesum, lemma, ours ?? []);
	return stub;
}

/**
 * What search would say about a word only VESUM knows: its kind and, for a
 * distorted word, what to say instead. The word's own page (vesum-word.ts)
 * asks this, so the page and the search result never disagree.
 */
export async function vesumNote(
	db: Db, vesum: Db, lemma: string, pos: string
): Promise<Pick<SearchResult, 'kind' | 'use'>> {
	const { kind, use } = await stubFor(db, vesum, lemma, pos, await nonstandard(db, lemma));
	return { kind, use };
}

/** Whether a word is a surname and nothing else: is_surname() in search.py. */
const isSurname = (glosses: string[]) => glosses.length > 0 && glosses.every((g) => /^(?:an? )?(?:[A-Za-z-]+ ){0,3}surname\b/.test(g));

/** What may end a sentence or a sign, and is no part of its last word. */
const ENDING = /[\s.,…!?]+$/;

const ENGLISH_FILLER = new Set(['to', 'a', 'an', 'the']);

// IRREGULAR_VERBS in search.py; a test checks the two are the same.
export const IRREGULAR_VERBS: Record<string, string> = {
	was: 'be', were: 'be', been: 'be', had: 'have', did: 'do', done: 'do', went: 'go', gone: 'go', said: 'say',
	made: 'make', knew: 'know', known: 'know', thought: 'think', took: 'take', taken: 'take', saw: 'see',
	seen: 'see', came: 'come', gave: 'give', given: 'give', told: 'tell', felt: 'feel', ate: 'eat', eaten: 'eat',
	drank: 'drink', drunk: 'drink', slept: 'sleep', bought: 'buy', wrote: 'write', written: 'write',
	spoke: 'speak', spoken: 'speak', ran: 'run', swam: 'swim', flew: 'fly', flown: 'fly', sang: 'sing',
	sung: 'sing', taught: 'teach', brought: 'bring', began: 'begin', begun: 'begin', forgot: 'forget',
	forgotten: 'forget', understood: 'understand', sat: 'sit', stood: 'stand', paid: 'pay', heard: 'hear',
	got: 'get', gotten: 'get', found: 'find', left: 'leave', met: 'meet', lost: 'lose', sent: 'send',
	built: 'build', spent: 'spend', kept: 'keep', held: 'hold', broke: 'break', broken: 'break', chose: 'choose',
	chosen: 'choose', drove: 'drive', driven: 'drive', fell: 'fall', fallen: 'fall', wore: 'wear', worn: 'wear',
	won: 'win', threw: 'throw', thrown: 'throw', grew: 'grow', grown: 'grow', drew: 'draw', drawn: 'draw',
	caught: 'catch', fought: 'fight', sold: 'sell', hid: 'hide', hidden: 'hide', rode: 'ride', ridden: 'ride',
	rose: 'rise', risen: 'rise', shook: 'shake', stole: 'steal', stolen: 'steal', woke: 'wake', woken: 'wake',
	led: 'lead', fed: 'feed', dying: 'die', lying: 'lie', tying: 'tie', became: 'become', bit: 'bite',
	bitten: 'bite', blew: 'blow', blown: 'blow', dug: 'dig', forgave: 'forgive', froze: 'freeze',
	frozen: 'freeze', hung: 'hang', laid: 'lay', lent: 'lend', meant: 'mean', sank: 'sink', shot: 'shoot',
	shut: 'shut', slid: 'slide', smelt: 'smell', spun: 'spin', struck: 'strike', swore: 'swear', swept: 'sweep',
	tore: 'tear', torn: 'tear', wept: 'weep',
	learnt: 'learn', burnt: 'burn', dreamt: 'dream', spelt: 'spell', spoilt: 'spoil', leapt: 'leap',
	leant: 'lean', fled: 'flee', dealt: 'deal', knelt: 'kneel', bent: 'bend', bred: 'breed', clung: 'cling',
	crept: 'creep', flung: 'fling', swung: 'swing', sprang: 'spring', shone: 'shine', spat: 'spit', shown: 'show',
	rang: 'ring', rung: 'ring', sought: 'seek', shaken: 'shake', shrank: 'shrink', shrunk: 'shrink',
	sworn: 'swear', woven: 'weave', misunderstood: 'misunderstand', overheard: 'overhear', overslept: 'oversleep',
	withdrew: 'withdraw', lit: 'light'
};

/** The verbs an English past or -ing form may be: verb_bases() in search.py. */
export function verbBases(word: string): string[] {
	if (Object.hasOwn(IRREGULAR_VERBS, word)) return [IRREGULAR_VERBS[word]];
	let stem: string;
	let found: string[];
	if (word.endsWith('ing') && word.length >= 5) {
		stem = word.slice(0, -3);
		found = [stem, stem + 'e'];
	} else if (word.endsWith('ed') && word.length >= 4) {
		stem = word.slice(0, -2);
		found = [stem, word.slice(0, -1)];
		if (word.endsWith('ied')) found.push(word.slice(0, -3) + 'y');
	} else {
		return [];
	}
	if (stem.length >= 3 && stem.at(-1) === stem.at(-2) && !'aeiouyls'.includes(stem.at(-1)!)) {
		found.push(stem.slice(0, -1)); // running -> run, stopped -> stop; not called -> cal
	}
	return found;
}

/** The adjectives an English comparative or superlative may be of: degree_bases() in search.py. */
export function degreeBases(word: string): string[] {
	const end = ['est', 'er'].find((e) => word.endsWith(e) && word.length >= e.length + 3);
	if (!end) return [];
	const stem = word.slice(0, -end.length);
	const found = [stem, stem + 'e'];
	if (stem.endsWith('i')) found.push(stem.slice(0, -1) + 'y');
	if (stem.at(-1) === stem.at(-2)) found.push(stem.slice(0, -1));
	return found;
}

// "I" is я: PRONOUNS in search.py
const PRONOUNS: Record<string, string> = { I: 'я' };

// Meanings are written in the singular ("sibling"), so an English query in the
// plural ("siblings") also looks for the words it may be the plural of.
// IRREGULAR_PLURALS and NOT_PLURALS in search.py.
const IRREGULAR_PLURALS: Record<string, string> = {
	men: 'man', women: 'woman', children: 'child', people: 'person', feet: 'foot',
	teeth: 'tooth', mice: 'mouse', geese: 'goose'
};
// Words that end in -s but are no plural of a word without it: news is not
// more than one new
const NOT_PLURALS = new Set((
	'news series species means thanks always perhaps sometimes besides towards afterwards ' +
	'politics physics mathematics economics ethics athletics clothes scissors trousers ' +
	'glasses jeans pyjamas measles diabetes').split(' '));

/**
 * The English words `word` may be the plural or the possessive of, in order:
 * siblings -> sibling; boxes -> boxe, box; cities -> citie, city; knives ->
 * knive, knif, knife; children -> child; mother's -> mother. Empty for a word
 * that is no plural. A candidate that is no word finds nothing.
 */
export function singulars(word: string): string[] {
	if (word.endsWith("'s")) return [word.slice(0, -2)];
	if (Object.hasOwn(IRREGULAR_PLURALS, word)) return [IRREGULAR_PLURALS[word]];
	if (word.endsWith('men') && word.length > 4) return [word.slice(0, -3) + 'man']; // policemen -> policeman
	if (word.length < 4 || !word.endsWith('s') || NOT_PLURALS.has(word) || /(ss|us|is)$/.test(word)) return [];
	const found = [word.slice(0, -1)];
	if (word.endsWith('es')) found.push(word.slice(0, -2));
	if (word.endsWith('ies')) found.push(word.slice(0, -3) + 'y');
	if (word.endsWith('ves')) found.push(word.slice(0, -3) + 'f', word.slice(0, -3) + 'fe');
	return found;
}

// Which words answer an everyday English search, best first, where commonness
// alone gives another (chair: стілець, not голова), and the pairs of spellings
// that are one word (colour, color): ENGLISH_FIRST and SPELLINGS in search.py,
// which reads the same file and says how it is written.
type Listed = { word: string; pos: string; form: string };
const ENGLISH_FIRST = new Map<string, Listed[]>(Object.entries(lists.first).map(([q, items]) =>
	[q, items.map((item) => {
		const [word, pos = '', form = ''] = item.split('/');
		return { word, pos, form };
	})]));
const SPELLINGS = new Map<string, string[]>();
for (const [a, b] of lists.spellings) {
	SPELLINGS.set(a, [...(SPELLINGS.get(a) ?? []), b]);
	SPELLINGS.set(b, [...(SPELLINGS.get(b) ?? []), a]);
}

/** The words of an English text, lowercase: ENGLISH_WORD in search.py. */
export const englishWords = (text: string): string[] => text.match(/[a-z]+(?:[-'][a-z]+)*/g) ?? [];

/** An English word as typed, in the singular, and each in its other spelling: colours -> colours, colour, color. */
export function readings(word: string): string[] {
	const found = [word, ...singulars(word)];
	return [...found, ...found.flatMap((w) => SPELLINGS.get(w) ?? [])];
}

/** The `source` of the thin entries (THIN_SOURCES in word.ts): no forms, no frequency rank. */
const THIN = ['wiktionary-translations', 'ukwiktionary'];

/**
 * The entries a word starting with the query may be, for search-as-you-type.
 *
 * The window is the first limit * 3 keys in alphabetical order; the common
 * words among them are sorted first afterwards. The thin entries (from
 * translation tables or Ukrainian Wiktionary) would crowd it (кал has more
 * than a hundred words), and they sort last anyway, so the window is filled
 * from the others, and from those only while the results are still short:
 * шер finds шериф.
 */
async function prefixed(
	db: Db, kind: 'word' | 'latin', low: string, high: string, limit: number, hits: Map<number, number>
): Promise<KeyRow[]> {
	const sql = (op: string) =>
		'SELECT k.entry_id, k.kind FROM search_keys k JOIN entries e ON e.id = k.entry_id' +
		` WHERE k.kind=? AND k.key >= ? AND k.key < ? AND e.source ${op} (?, ?) ORDER BY k.key LIMIT ?`;
	const rows = await db.all<KeyRow>(sql('NOT IN'), [kind, low, high, ...THIN, limit * 3]);
	const found = new Set([...rows.map((row) => row.entry_id), ...hits.keys()]);
	if (found.size < limit) rows.push(...await db.all<KeyRow>(sql('IN'), [kind, low, high, ...THIN, limit * 3]));
	return rows;
}

export async function search(db: Db, query: string, options: SearchOptions = {}): Promise<SearchResult[]> {
	const limit = options.limit ?? 20;
	const cyrillic = isCyrillic(query);
	// A phone types don’t, and the keys say don't
	const q = cyrillic ? query.trim() : query.trim().replaceAll('’', "'");
	if (!q) return [];
	const lower = q.toLowerCase().replace(/[.…!?]+$/, '').trim();

	const hits = new Map<number, number>(); // entry id -> best rank
	const add = (rows: KeyRow[], rank?: number) => {
		for (const row of rows) {
			const r = rank ?? RANK[row.kind];
			const old = hits.get(row.entry_id);
			if (old === undefined || r < old) hits.set(row.entry_id, r);
		}
	};

	const stubs: SearchResult[] = []; // words only VESUM knows
	const english = new Set<number>(); // entries whose meanings have every word of the query
	let bases: string[] = []; // the verbs a past or -ing form may be
	let byDegree = false; // `bases` are the adjectives a comparative may be of
	let byBase = new Set<number>(); // the entries only they find
	// entry id -> the word that led to it; kind 'head' until the entry's head line says what it is
	const through = new Map<number, { word: string; kind: Through['kind'] | 'head' }>();
	// entry id -> the Ukrainian words offered, when it answers a non-standard word
	const useOf = new Map<number, UseInstead[]>();
	/** A word with no entry: the Ukrainian word's entry, or a bare result (none with `entryOnly`). */
	const answer = async (lemma: string, pos: string, ours: string[] | null, entryOnly = false) => {
		const found = await instead(db, options.vesum, lemma, pos, ours);
		if ('stub' in found) {
			if (!entryOnly) stubs.push(found.stub);
			return;
		}
		add([{ entry_id: found.id, kind: 'form' }]);
		if (!through.has(found.id)) through.set(found.id, { word: lemma, kind: 'nonstandard' });
		if (!useOf.has(found.id)) useOf.set(found.id, found.use);
	};

	let first: Listed[] = []; // the words ENGLISH_FIRST puts first for this query
	let keys: string[][] = []; // for each English word of the query, the keys that answer it

	// The query as it is looked up, which also tells which form of a word it is.
	let key = cyrillic ? plain(q) : looseLatin(q);
	// Ukrainian letters ask for the words spelled with their capitals, or without
	let typed = q.normalize('NFC').replaceAll('\u0301', '');

	if (cyrillic) {
		// A head-line word has a key only where no entry or form of Wiktionary's
		// own has the spelling, so it adds to the others only beside an entry
		// made from translation tables: походити is one, and ходити names it.
		add(await db.all<KeyRow>(
			"SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('word','form','head')", [key]));
		// A sign or an order carries its mark: Стій! is стій. Only when nothing is
		// spelled with it, as the abbreviation вул. is.
		const bare = key.replace(ENDING, '');
		if (hits.size === 0 && bare && bare !== key) {
			key = bare;
			typed = typed.replace(ENDING, '');
			add(await db.all<KeyRow>(
				"SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('word','form','head')", [key]));
		}
		// Nebokrai's own answer comes before VESUM's forms: меня is a form of the
		// surname Мень there, and парень of a rare noun парня, but whoever types
		// them means мене and хлопець.
		const own = hits.size === 0 ? await nonstandard(db, key) : null;
		if (own?.length) await answer(key, '', own, true);
		if (hits.size === 0 && options.vesum) {
			const lemmas = await options.vesum.all<{ lemma: string; pos: string }>(
				'SELECT DISTINCT lemma, pos FROM vesum_forms WHERE form=? ORDER BY lemma, pos', [key]);
			for (const { lemma, pos } of lemmas) {
				const found = await db.all<KeyRow>(
					"SELECT entry_id, 'form' AS kind FROM search_keys WHERE key=? AND kind='word'", [lemma]);
				if (found.length) {
					add(found);
					continue;
				}
				// мінеральних is a form of мінеральний, which мінера́л lists on its head line
				const listed = await db.all<KeyRow>(
					"SELECT entry_id, 'form' AS kind FROM search_keys WHERE key=? AND kind='head'", [lemma]);
				if (listed.length) {
					add(listed);
					for (const row of listed) {
						if (!through.has(row.entry_id)) through.set(row.entry_id, { word: lemma, kind: 'head' });
					}
					continue;
				}
				// утворюватися has no entry, утворювати has: the reflexive verb
				// leads to the verb it is made from, and the result says so.
				if (pos === 'verb' && REFLEXIVE.some((end) => lemma.endsWith(end))) {
					const base = await db.all<KeyRow>(
						"SELECT k.entry_id, 'form' AS kind FROM search_keys k JOIN entries e ON e.id = k.entry_id" +
						" WHERE k.key=? AND k.kind='word' AND e.pos='verb'", [lemma.slice(0, -2)]);
					if (base.length) {
						add(base);
						for (const row of base) {
							if (!through.has(row.entry_id)) through.set(row.entry_id, { word: lemma, kind: 'reflexive' });
						}
						continue;
					}
				}
				await answer(lemma, pos, await nonstandard(db, lemma));
			}
		}
		// криша without vesum.db, or бебісіттер, which VESUM does not know:
		// Nebokrai's own list still says what to write instead.
		if (hits.size === 0 && stubs.length === 0) {
			if (own !== null) await answer(key, '', own);
		}
		if (hits.size < limit) add(await prefixed(db, 'word', key, key + '￿', limit, hits), RANK.prefix);
	} else {
		const words = englishWords(q.toLowerCase());
		const oneWord = !q.includes(' ');
		// English: every word of the query must appear in the entry's meanings,
		// as typed or, for a plural, in the singular (siblings, sibling).
		const meaningful = words.filter((w) => !ENGLISH_FILLER.has(w));
		// One-letter words have no key, so "I love you" asks for love and you.
		const asked = [...new Set(meaningful.length ? meaningful : words)];
		const long = asked.filter((w) => w.length > 1);
		const content = long.length ? long : asked;
		keys = content.map(readings);
		const listedAs = readings(lower.replace(/^(?:an?|the) /, '')).find((w) => ENGLISH_FIRST.has(w));
		if (listedAs) first = ENGLISH_FIRST.get(listedAs)!;
		const listed = new Set(first.map((l) => l.word));
		if (content.length === 1) {
			bases = verbBases(content[0]);
			if (!bases.length) {
				bases = degreeBases(content[0]);
				byDegree = bases.length > 0;
			}
		}
		if (Object.hasOwn(PRONOUNS, q) && keys.length) keys[0].push(PRONOUNS[q]);
		// One query for every key: the words, their singulars and their verbs. It is
		// asked together with the romanised word, which it does not depend on.
		const pronouns = new Set(Object.values(PRONOUNS));
		const [latin, named] = await Promise.all([
			key && oneWord
				? db.all<KeyRow>("SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('latin','latin_form')", [key])
				: [],
			content.length
				? db.all<{ entry_id: number; key: string; kind: string }>(
						"SELECT entry_id, key, kind FROM search_keys WHERE key IN (SELECT value FROM json_each(?))" +
						" AND kind IN ('english', 'word')", [JSON.stringify([...keys.flat(), ...bases, ...listed])])
				: []
		]);
		add(latin);
		add(named.filter((r) => r.kind === 'word' && listed.has(r.key))
			.map(({ entry_id }) => ({ entry_id, kind: 'english' as const })));
		const rows = named
			.filter((r) => r.kind === 'english' || pronouns.has(r.key));
		let common: number[] | null = null; // entries whose meanings have every word of the query
		for (const ks of keys) {
			const ids = new Set(rows.filter((r) => ks.includes(r.key)).map((r) => r.entry_id));
			common = common === null ? [...ids] : common.filter((id: number) => ids.has(id));
		}
		if (common) {
			for (const id of common) english.add(id);
			add(common.map((entry_id: number) => ({ entry_id, kind: 'english' as const })));
			byBase = new Set(rows.filter((r) => bases.includes(r.key) && !hits.has(r.entry_id)).map((r) => r.entry_id));
			add([...byBase].map((entry_id) => ({ entry_id, kind: 'english' as const })));
		}
		// dyakooyu is дякую and not дякою, tsyotsya is цьоця: heard_latin() in search.py
		const heard = oneWord && !english.size && !byBase.size && (byEnglishEar(q) || !latin.length) ? heardLatin(q) : null;
		if (heard) {
			const byEar = await db.all<KeyRow>(
				`SELECT entry_id, kind FROM search_keys WHERE key=?
				 AND kind IN (SELECT value FROM json_each(?))`, [heard, JSON.stringify(heardKinds(q, heard))]);
			if (byEar.length || (!latin.length && heard.length >= EAR_MIN)) {
				for (const row of latin) hits.delete(row.entry_id);
				add(byEar);
				key = heard;
			}
		}
		if (hits.size < limit && key && oneWord && key.length >= 3) {
			add(await prefixed(db, 'latin', key, key + '{', limit, hits), RANK.prefix);
		}
	}

	// Load every matched entry and its meanings in two queries, asked together so
	// the visitor waits for one trip to the database. The ids travel as one JSON
	// parameter, because D1 allows only 100 bound parameters per query.
	const ids = JSON.stringify([...hits.keys()]);
	const [entries, senseRows] = hits.size === 0 ? [[], []] : await Promise.all([
		db.all<EntryRow>(
			`SELECT id, word, headword, pos, tags, head_forms, freq_rank, offensive FROM entries
			 WHERE id IN (SELECT value FROM json_each(?))`, [ids]),
		db.all<{ entry_id: number; gloss: string; tags: string }>(
			`SELECT entry_id, gloss, tags FROM senses
			 WHERE entry_id IN (SELECT value FROM json_each(?)) ORDER BY entry_id, n`, [ids])
	]);
	const sensesOf = new Map<number, { gloss: string; tags: string[] }[]>();
	for (const { entry_id, gloss, tags } of senseRows) {
		const sense = { gloss, tags: JSON.parse(tags) as string[] };
		const list = sensesOf.get(entry_id);
		if (list) list.push(sense);
		else sensesOf.set(entry_id, [sense]);
	}

	// A meaning that is exactly the query, or the query with its last word in
	// the singular: "sibling" is exactly what "siblings" asks for. A verb's
	// meaning is written "to hurt", and that is what "hurt" asks for too.
	const parts = lower.split(' ');
	const last = parts.pop()!;
	const wanted = new Set([lower, ...singulars(last).map((s) => [...parts, s].join(' '))]);
	for (const phrase of [...wanted]) {
		const words = phrase.split(' ');
		words.forEach((w, i) => {
			for (const other of SPELLINGS.get(w) ?? []) wanted.add(words.with(i, other).join(' '));
		});
	}
	const asVerb = new Set([...wanted].filter((w) => !w.startsWith('to ')).map((w) => 'to ' + w));
	const surnameLast = (id: number) => Number(isSurname((sensesOf.get(id) ?? []).map((s) => s.gloss)));
	// The entry each listed word is: the commonest of those with its spelling and part of speech
	const putFirst = new Map<number, { place: number; form: string }>();
	first.forEach(({ word, pos, form }, place) => {
		const same = entries.filter((e) => plain(e.word) === word && (!pos || e.pos === pos))
			.sort((a, b) => (a.freq_rank ?? UNRANKED) - (b.freq_rank ?? UNRANKED) || surnameLast(a.id) - surnameLast(b.id) || a.id - b.id);
		if (same.length && !putFirst.has(same[0].id)) putFirst.set(same[0].id, { place, form });
	});
	// "went" means nothing of its own, so it is "go"; "thought" is ду́мка
	if (byBase.size) {
		const own = [...english].some((id) => (sensesOf.get(id) ?? [])
			.some((s) => exactParts(s.gloss).some(([p]) => wanted.has(p) || asVerb.has(p))));
		if (own) byBase = new Set();
		else {
			// "safer" is безпе́чний, and "speaker" is no "speak"
			if (byDegree) byBase = new Set(entries.filter((e) => byBase.has(e.id) && ['adj', 'adv'].includes(e.pos)).map((e) => e.id));
			for (const b of bases) {
				wanted.add(b);
				if (!byDegree) asVerb.add('to ' + b);
			}
			for (const id of byBase) english.add(id);
		}
	}
	let defining = UNRANKED; // the commonest ranked word whose meaning is the query itself, or starts its list
	const ranked = entries.flatMap((e) => {
		let rank = hits.get(e.id)!;
		const listed = putFirst.get(e.id);
		if (listed) rank = RANK.english;
		// Found only by a verb the query is not, or a namesake of a listed word
		else if (!english.has(e.id) && rank === RANK.english) return [];
		const senses = sensesOf.get(e.id) ?? [];
		const common = e.freq_rank ?? UNRANKED;
		let score = common; // commonness, weighed by how the word was found
		if (rank === RANK.prefix && unfit(e.word, senses, e.offensive)) return []; // лол is not to offer лоліко́н
		const glosses = senses.map((s) => s.gloss);
		let matched = senses;
		const loose = rank === RANK.latin && nationalTranslit(e.word) !== q.toLowerCase();
		if (loose) {
			// "good" loosely matches год ("hod"), but the user most likely means
			// English; "my" loosely spells мій, which may mean "my" (below).
			rank = english.has(e.id) ? RANK.english : RANK.latin_loose;
		}
		let verb = false; // found only as "to hurt"
		if (rank === RANK.english) {
			// A word whose meaning *is* the query ("mother") beats one that merely
			// mentions it ("mother-in-law"). Case is ignored: "English" is the
			// meaning of англійський, and the query arrives lowercased.
			const split = senses.map((s) => ({ sense: s, parts: exactParts(s.gloss) }));
			matched = split.filter(({ parts }) => parts.some(([p]) => wanted.has(p) || asVerb.has(p)))
				.map(({ sense }) => sense);
			verb = !split.some(({ parts }) => parts.some(([p]) => wanted.has(p)));
			if (e.freq_rank !== null && split.some(({ parts }) => parts.some(([p, first]) => first && wanted.has(p)))) {
				defining = Math.min(defining, e.freq_rank);
			}
			if (!matched.length && byBase.has(e.id) && !listed) return []; // "went" asks for "to go" only
			if (!matched.length && listed) {
				matched = senses.slice(0, 1);
			} else if (!matched.length) {
				matched = senses;
				rank = loose ? RANK.latin_loose : RANK.english_mention;
			} else {
				// A later meaning, or a later item of a list, counts as rarer
				const sought = new Set([...wanted, ...asVerb]);
				score = common * later(split.map(({ parts }) => parts.map(([p]) => p)), sought);
			}
		}
		// Which meanings the English words are in, for the card to show: "camera" is
		// the fourth of ка́мера's. Every word of the query, or any of them where no
		// one meaning has them all.
		let meant: number[] = [];
		const places = (test: (gloss: string) => boolean) => glosses.flatMap((g, i) => (test(g) ? [i] : []));
		if (rank === RANK.english) {
			meant = places((g) => exactParts(g).some(([p]) => wanted.has(p) || asVerb.has(p)));
		}
		if ((rank === RANK.english || rank === RANK.english_mention) && !meant.length) {
			const said = (gloss: string, asked: string[]) => {
				const words = englishWords(gloss.toLowerCase());
				return asked.some((k) => words.includes(k));
			};
			meant = places((g) => keys.every((ks) => said(g, ks)));
			if (!meant.length) meant = places((g) => [...keys, bases].some((ks) => said(g, ks)));
		}
		const result: SearchResult = {
			id: e.id, word: e.word, headword: e.headword, pos: e.pos,
			tags: JSON.parse(e.tags), head_forms: JSON.parse(e.head_forms),
			glosses, freq_rank: e.freq_rank, match: KIND[rank]
		};
		if (meant.length) result.matched_glosses = meant;
		const rude = rudeMarks(senses, e.offensive);
		if (rude) result.rude = rude;
		const local = localMarks(senses);
		if (local) result.local = local;
		const led = through.get(e.id);
		if (led && rank === RANK.form) {
			result.through = led.kind === 'head' ? headThrough(result.head_forms, led.word) : { word: led.word, kind: led.kind };
			const use = useOf.get(e.id);
			if (use) result.use = use;
		}
		if (rank === RANK.head) result.through = headThrough(result.head_forms, key);
		// An old word goes after the modern ones. The commonness count is of
		// spellings, so an old homograph borrows its rank: світ "light" (archaic)
		// has the count of світ "world", ум (dated) that of the Russian word.
		// In steps 1 to 3 it stays in its step, last: whoever types свейський
		// means that word, and whoever types україна most likely the country.
		const label = oldLabel(matched);
		if (label) result.old = label;
		const old = label !== undefined && rank > RANK.latin;
		let place = rank;
		// An exact English meaning and an exact Latin spelling are one step
		if (rank === RANK.english) {
			place = old ? RANK.english_mention : RANK.latin;
			// "Minsk (attributive)" is мі́нський: the place comes first
			if (matched.every((s) => s.gloss.includes('attributive'))) place = RANK.latin_loose;
			if (listed) place = RANK.head + (1 + listed.place) / 100;
		} else if (rank === RANK.english_mention && !meant.length) {
			// Known only from a translation table, and no meaning shown says why, as
			// те́мний "dark" for "blue": counts as rarer
			score = common * LATER_SENSE;
		} else if (rank === RANK.latin_form || rank === RANK.latin_loose) {
			// A form and a loose spelling are one step, the commoner first
			place = RANK.latin_form;
			score = common * (rank === RANK.latin_form ? FORM_COST : LOOSE_COST);
		}
		// A meaning marked slang, derogatory and so on goes after the plain
		// ones: Мо́рдор is "Russia" too, but only in its derogatory meaning.
		// Not slang where the word itself was typed: чувак is "dude" before the shoe
		// of the Crimean mountains, by how common each is (2026-12-25).
		const marked = matched.length > 0 &&
			matched.every((s) => s.tags.some((t) => MARKED.has(t) && !(t === 'slang' && rank === RANK.word)));
		// Found only through a vulgar or derogatory meaning: after every plain result
		// (not one english.json names: лайно́ is what "shit" asks for)
		if (!listed && rank >= RANK.english && rank !== RANK.latin_form && (e.offensive ||
			(matched.length > 0 && matched.every((s) => s.tags.some((t) => RUDE.has(t)))))) {
			place = RANK.prefix + 1;
		}
		// ja is я before the suffixes -ей, -ь and -ій, whose forms it spells
		const affix = e.word.startsWith('-') || e.word.endsWith('-');
		// "am" and "is" gave suffixes first: with Latin letters a word part goes
		// after every whole word, unless its hyphen was typed
		if (affix && !cyrillic && !q.startsWith('-') && !q.endsWith('-')) place = Math.max(place, RANK.prefix);
		const tie = [label !== undefined, cyrillic && e.word !== typed, affix, marked, !isCyrillic(e.word)]
			.map((b) => (b ? 1 : 0));
		return [{ rank, place, verb, tie, common, score, result }];
	});
	// "train" is по́їзд before it is готува́ти, "to train (somebody)", but "see"
	// is ба́чити before ич, "see!" (VERB_GAP; search.py says why)
	const verbs = ranked.filter((r) => r.verb && r.place === RANK.latin).map((r) => r.common);
	if (verbs.length && defining <= VERB_GAP * Math.min(...verbs)) {
		for (const r of ranked) if (r.verb && r.place === RANK.latin) r.place = RANK.english;
	}
	// vino is вино́, loosely spelled, before the rare ві́но spelled exactly (EXACT_GAP)
	const other = ranked.filter((r) => r.rank === RANK.latin_form || r.result.match === 'latin_loose')
		.map((r) => r.score);
	if (other.length) {
		const best = Math.min(...other);
		for (const r of ranked) {
			if (r.place === RANK.latin && r.result.match === 'latin' && r.score > EXACT_GAP * best) r.place = RANK.latin_form;
		}
	}
	const ties = (a: number[], b: number[]) => a.reduce((d, x, i) => d || x - b[i], 0);
	ranked.sort((a, b) =>
		a.place - b.place || ties(a.tie, b.tie) || a.score - b.score ||
		compareCodePoints(a.result.word, b.result.word) ||
		// Хмельницький was "a surname" before it was the city: is_surname() in search.py
		Number(isSurname(a.result.glosses)) - Number(isSurname(b.result.glosses)) || a.result.id! - b.result.id!);

	// Which form of the word the query is, for results found through a form.
	const viaForm = ranked.filter((r) => r.rank === RANK.form || r.rank === RANK.latin_form);
	if (viaForm.length) {
		const matched = await matchedForms(db, viaForm.map((r) => r.result.id!), key, cyrillic);
		for (const { result } of viaForm) result.matched_forms = matched.get(result.id!) ?? [];
	}

	// "me" is я, and the card says which form of it: мене́
	const forms = await Promise.all([...putFirst].filter(([, { form }]) => form)
		.map(([id, { form }]) => matchedForms(db, [id], form, true)));
	for (const found of forms) {
		for (const { result } of ranked) {
			if (found.has(result.id!)) result.matched_forms = found.get(result.id!);
		}
	}

	const exact = ranked.filter((r) => r.rank <= RANK.head).map((r) => r.result);
	const rest = ranked.filter((r) => r.rank > RANK.head).map((r) => r.result);
	return [...exact, ...stubs, ...rest].slice(0, limit);
}

/**
 * The forms of each entry in `ids` that the query spells, in the order of the
 * entry's table. "руки" is руки́ (genitive singular) and also ру́ки (nominative,
 * accusative and vocative plural), so there can be several, stressed
 * differently. `key` is the query as search() looked it up: plain() of a
 * Cyrillic query, or looseLatin() of a Latin one ("ruky"). An entry found
 * through VESUM gets no forms: VESUM knows the dictionary word but not which
 * form it is.
 */
async function matchedForms(
	db: Db, ids: number[], key: string, cyrillic: boolean
): Promise<Map<number, HeadForm[]>> {
	const rows = await db.all<{ entry_id: number; form: string; plain: string; tags: string }>(
		`SELECT entry_id, form, plain, tags FROM forms
		 WHERE entry_id IN (SELECT value FROM json_each(?)) ORDER BY id`, [JSON.stringify(ids)]);
	const found = new Map<number, HeadForm[]>();
	const seen = new Set<string>();
	for (const row of rows) {
		if ((cyrillic ? row.plain : looseLatin(nationalTranslit(row.plain))) !== key) continue;
		const once = `${row.entry_id} ${row.form} ${row.tags}`;
		if (seen.has(once)) continue;
		seen.add(once);
		const list = found.get(row.entry_id) ?? [];
		list.push({ form: row.form, tags: JSON.parse(row.tags) });
		found.set(row.entry_id, list);
	}
	return found;
}

/** Order strings the way Python does, so both searches break ties identically. */
export function compareCodePoints(a: string, b: string): number {
	const x = [...a], y = [...b];
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
		if (d) return d;
	}
	return x.length - y.length;
}
