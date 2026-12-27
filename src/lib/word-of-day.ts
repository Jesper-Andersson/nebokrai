// The word of the day on the home page: one entry, the same for everyone all
// day, chosen from the words a learner is likely to meet. No SvelteKit imports,
// so tests/word-of-day.test.ts runs it on the local database.
import type { Db } from './search/db.ts';
import { plain } from './search/normalize.ts';
import type { HeadForm } from './search/search.ts';
import { wordDetails, type Sense, type TatoebaSentence, type WordEntry } from './search/word.ts';
import { tokens } from './sentence.ts';

/** What the home page shows of the entry: enough for a card, not the form tables. */
export interface WordOfDay {
	word: string;
	headword: string;
	pos: string;
	tags: string[];
	head_forms: HeadForm[];
	roman: string | null;
	ipa: string | null;
	freq_rank: number | null;
	/** The first meanings, at most three. */
	senses: Pick<Sense, 'gloss' | 'tags'>[];
	example: TatoebaSentence;
	/**
	 * The words of the example that are forms of the day's word, as `plain()`
	 * writes them: they stand out and open no card, which would give away the
	 * meaning the page keeps hidden (На щастя, він уникнув **травми**).
	 */
	own: string[];
}

// Ranks 300 to 6000: past я, не and що, which nobody needs to be shown, and
// short of the words too rare to be worth a beginner's day.
const FIRST = 300;
const LAST = 6000;
// 5701 ranks, a prime number: multiplying the day by anything that is not a
// multiple of it visits every rank once before any comes round again, and
// this multiplier throws neighbouring days far apart.
const SPREAD = 2654435761;

/** The frequency rank the search for the day's word starts from. `day` counts days since 1970. */
export function rankForDay(day: number): number {
	return FIRST + ((day * SPREAD) % (LAST - FIRST + 1));
}

/** Days since 1970 in UTC: the word changes at the same moment for everyone. */
export function today(now = Date.now()): number {
	return Math.floor(now / 86_400_000);
}

// The frequency list comes from film subtitles, and so лайно́ and ку́рва are
// common words. They have entries, and no place on the front page.
const NOT_FOR_THE_FRONT_PAGE = ['vulgar', 'offensive', 'highly-offensive', 'derogatory', 'slang', 'surzhyk']
	.map((tag) => `tags LIKE '%"${tag}"%'`).join(' OR ');

// A word whose main meaning is marked like this is not one to learn today:
// шпита́ль is "(archaic) hospital", and the word a learner needs is лікарня.
// Only the first meaning counts, so a current word with one old sense stays in.
const NOT_IN_USE_NOW = ['archaic', 'obsolete', 'dated', 'rare', 'dialectal']
	.map((tag) => `tags LIKE '%"${tag}"%'`).join(' OR ');

// Nor are these: killing and dying, war and its weapons, torture, and what is
// sexual. They are words to know, and search, the lists and the flashcards have
// them all the same. But nobody asked for the word of the day, a newcomer may see
// it before anything else, and some who open the page have fled the war. By hand,
// as the English cannot tell: "to kill" is also a meaning of вали́ти, to topple,
// and "execute" of викона́ти, to carry out. A soldier, blood, a hospital or a
// prison stay: the line is what the word itself is about. (2026-12-27)
export const GRIM: readonly string[] = [
	// Killing and dying
	'мертвий', 'мрець', 'труп', 'труна', 'гріб', 'могила', 'похорон', 'поховати', 'цвинтар', 'померлий', 'самогубство', 'смертельний', 'смертний',
	'убити', 'вбити', 'убивати', 'вбивати', 'вбивство', 'убивство', 'вбивця', 'убивця', 'задушити', 'душити', 'страта',
	'умерти', 'вмерти', 'умирати', 'вмирати', 'помирати', 'гинути', 'загинути', 'загиблий', 'отрута', 'отруїти',
	// War and weapons
	'війна', 'воювати', 'ворог', 'ворожий', 'вторгнення', 'зброя', 'озброєний', 'бомба', 'ракета', 'танк', 'куля', 'набій', 'патрон',
	'пістолет', 'рушниця', 'гвинтівка', 'курок', 'стріляти', 'постріл', 'вибух', 'вибухнути', 'вибухати', 'вибухівка',
	'револьвер', 'ствол', 'снаряд', 'порох', 'підірвати', 'БЛА', 'битва', 'бій', 'облога', 'засідка', 'атакувати',
	'поранити', 'поранений', 'поранення', 'полон', 'терорист', 'заручник', 'нацист',
	// Cruelty
	'насильство', 'катувати', 'мучити', 'раб', 'рабство',
	// Sex and the body
	'сексуальний', 'статевий', 'пеніс', 'грудь', 'коханка', 'коханець', 'презерватив', 'збоченець', 'сідниця', 'аборт'
];
const NOT_GRIM = `word NOT IN (${GRIM.map((word) => `'${word}'`).join(', ')})`;

// яйце́ is an egg, and in the next meaning "balls, testicles": the word stays,
// and that meaning is left to its page.
const UNFIT_MEANING = /\b(?:testicles|buttocks)\b/i;

// однаково was the word of the day as an "adjective": Wiktionary files the
// word said of a state (однаково, чудово, шкода: "it is all the same") as a
// predicative adjective, and the sentences went to that entry, not to the
// adverb beside it. Neither label suits a learner's first look at the word,
// so an adjective whose main meaning is predicative is left to its page.
const PREDICATIVE = `tags LIKE '%"predicative"%'`;

// The sentences are Tatoeba's, and some are not what a newcomer should meet
// first: ordinary колишній showed Твій колишній наречений кретин, "Your
// ex-fiancé is an idiot", on 25 December 2026. Read in the English, for
// insults and curses, killing and sex: about one in fifty of the words that
// qualify opened with such a sentence. War, weapons and death since 2026-12-27:
// уника́ти, to avoid, had "Nobody can escape death". The word's page shows them all the same.
const UNFIT = /\b(?:idiot\w*|stupid\w*|dumb|fools?|morons?|losers?|jerks?|bastards?|bitch\w*|damn\w*|bloody|hell|crap|shit\w*|fuck\w*|ass(?:hole\w*)?|piss\w*|poop\w*|whores?|prostitut\w*|penis|sex\w*|naked|rap(?:e[ds]?|ing|ist\w*)|kill\w*|murder\w*|suicid\w*|corpses?|to death|shot dead|hang(?:ed)? (?:him|her|my|your)self|shut up|wars?|weapons?|guns?|rifles?|bomb\w*|hostages?|terroris\w*|tortur\w*|execution|massacre\w*|slaughter\w*|violen\w*|dead|deaths?|die[sd]?|dying|funerals?|buried|bullets?|pistols?|revolvers?|shot (?:him|her|my|your)self|assassin\w*|poison\w*|enem(?:y|ies)|battles?|invaded|attackers|explosi(?:ons?|ves?)|chok(?:ed|ing)|condoms?|breasts?)\b/i;
/** Whether an example may stand on the front page, by its English. */
export const isFitForHome = (en: string): boolean => !UNFIT.test(en);

/** So many entries are looked at for one with a sentence fit to show: two in a row without one are rare. */
const TRIED = 8;

/**
 * The entry for `day`: the first noun, verb, adjective or adverb at or after
 * the day's rank that has a meaning (переходити has none) and a Tatoeba
 * sentence to show, is fit for the front page, is not grim and is in use now. The sentence
 * is its first that is fit too, and an entry with none is passed over. About
 * 4,300 entries qualify. Null if none
 * of the TRIED entries from there on has one.
 */
export async function wordOfDay(db: Db, day: number): Promise<WordOfDay | null> {
	const found = await db.all<{ id: number; word: string }>(
		`SELECT id, word FROM entries
		 WHERE freq_rank >= ? AND pos IN ('noun', 'verb', 'adj', 'adv') AND ${NOT_GRIM}
		   AND EXISTS (SELECT 1 FROM examples WHERE entry_id = entries.id)
		   AND EXISTS (SELECT 1 FROM senses WHERE entry_id = entries.id)
		   AND NOT EXISTS (SELECT 1 FROM senses WHERE entry_id = entries.id AND (${NOT_FOR_THE_FRONT_PAGE}))
		   AND NOT EXISTS (SELECT 1 FROM senses WHERE entry_id = entries.id AND n = 1 AND (${NOT_IN_USE_NOW}))
		   AND NOT (pos = 'adj' AND EXISTS (SELECT 1 FROM senses WHERE entry_id = entries.id AND n = 1 AND ${PREDICATIVE}))
		 ORDER BY freq_rank LIMIT ${TRIED}`, [rankForDay(day)]);
	for (const { id, word } of found) {
		// A spelling can have several entries (стан has six); the day's is the ranked one.
		const entry = (await wordDetails(db, word)).find((e) => e.id === id);
		const example = entry?.examples.find(({ en }) => isFitForHome(en));
		if (entry && example) return shown(entry, example);
	}
	return null;
}

function shown(entry: WordEntry, example: TatoebaSentence): WordOfDay {
	return {
		word: entry.word, headword: entry.headword, pos: entry.pos, tags: entry.tags,
		head_forms: entry.head_forms, roman: entry.roman, ipa: entry.ipa, freq_rank: entry.freq_rank,
		senses: entry.senses.filter(({ gloss }) => !UNFIT_MEANING.test(gloss)).slice(0, 3).map(({ gloss, tags }) => ({ gloss, tags })),
		example,
		own: ownWords(example.uk, [entry.word, ...entry.forms.map((f) => f.form)])
	};
}

/** The words of `sentence` that are among `forms`, each once. */
function ownWords(sentence: string, forms: string[]): string[] {
	const all = new Set(forms.map(plain));
	return [...new Set(tokens(sentence).filter((t) => t.word).map((t) => plain(t.text)))].filter((w) => all.has(w));
}
