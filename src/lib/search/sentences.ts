// Sentences close to a whole sentence that was searched for. The dictionary has
// words and set phrases, so "what is your name" and «скільки коштує» found
// nothing (17 of 30 everyday sentences, 2026-12-22), though the site teaches
// both. This looks in what it already has, closest first:
//
//   everyday sentences (sayings.ts) Де туале́т?          Where is the toilet?
//   the first phrases (/phrases)   скі́льки це ко́штує?   how much is it?
//   the dialogues (/dialogues)     А тебе́ як зва́ти?     And what’s your name?
//   the example sentences          Скільки коштує…      How much does a ticket cost…
//
// It is no translator: what it shows are sentences somebody wrote, near the one
// asked for and not always the same. Not part of search.py, whose results these
// are not. No server imports, so tests/sentences.test.ts runs it.
import { DIALOGUES, DIALOGUE_IDS, dialoguePath } from '../dialogues.ts';
import { GROUP_IDS, PHRASES, groupPath } from '../phrases.ts';
import type { Db } from './db.ts';
import { isCyrillic, plain } from './normalize.ts';
import { SAYINGS } from './sayings.ts';
import { englishWords, readings, verbBases } from './search.ts';
import { corrected, type LookupResult } from './suggest.ts';

export interface FoundSentence {
	uk: string;
	en: string;
	/** The page of this site it is taught on, for a phrase or a line of a dialogue. */
	href?: string;
	/** Its number on Tatoeba, for an example sentence. */
	tatoeba_id?: number;
	/** The example differs from Tatoeba's. */
	adapted?: true;
}

const SHOWN = 3;
/** The share of the two sentences' words that must be common to both, the small words counting less. */
const NEAR = 0.62;
/** And how much less near than the closest a sentence may be: "What is the name of your insurance company?" is far from "what is your name". */
const BEHIND = 0.2;
const SMALL_WORD = 0.3;
/** Longer than this it is a text and not a sentence to say; /read/your-text is for that. */
const WORDS_MAX = 12;
/** Example rows read for one search, at most. */
const ROWS_MAX = 1500;

// Words that alone do not make two sentences alike
const SMALL = new Set((
	'a an the i you he she it we they me him her us them my your his its our their this that these those ' +
	'am is are was were be been do does did have has had will would can could shall should may might must ' +
	'not no yes and or but to of in on at for from with by about what where when who how why which there here ' +
	'please so very too if as ' +
	'я ти він вона воно ми ви вони мене тебе його її нас вас їх мені тобі йому їй нам вам їм ' +
	'це цей ця ці той та те ті і й та або чи але а не ні так у в на з із зі до від за про для по під ' +
	'що як де хто коли чому який яка яке які є був була було були буде бути б би ж же').split(' '));

const SHORT: [RegExp, string][] = [
	[/\bcan't\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bcannot\b/g, 'can not'], [/n't\b/g, ' not'],
	[/\b(what|where|who|how|when|it|that|there|here|he|she)'s\b/g, '$1 is'],
	[/'m\b/g, ' am'], [/'re\b/g, ' are'], [/'ll\b/g, ' will'], [/'ve\b/g, ' have']
];

/** The words of a sentence as they are compared: "Where’s the toilet?" is where, is, toilet. */
function wordsOf(text: string, cyrillic: boolean): string[] {
	if (cyrillic) return plain(text).match(/[\p{L}]+(?:['-][\p{L}]+)*/gu) ?? [];
	const long = SHORT.reduce((t, [short, full]) => t.replace(short, full), text.toLowerCase().replaceAll('’', "'"));
	return englishWords(long).filter((w) => !['a', 'an', 'the'].includes(w));
}

/** How alike two sentences are, from 0 to 1: 1 when they have the same words. */
export function alike(asked: string[], said: string[], cyrillic: boolean): number {
	const weight = (w: string) => (SMALL.has(w) ? SMALL_WORD : 1);
	const total = (words: string[]) => words.reduce((sum, w) => sum + weight(w), 0);
	const forms = (w: string) => (cyrillic || SMALL.has(w) ? [w] : [w, ...readings(w), ...verbBases(w)]);
	const left = said.map((w) => ({ w, forms: forms(w) }));
	let both = 0;
	for (const w of asked) {
		const own = forms(w);
		const i = left.findIndex((other) => other.forms.some((f) => own.includes(f)));
		if (i < 0) continue;
		both += weight(w) + weight(left[i].w);
		left.splice(i, 1);
	}
	return both / (total(asked) + total(said));
}

/** What the site has to say: everyday sentences, its phrases, then the lines of its dialogues. */
const TAUGHT: FoundSentence[] = [
	...SAYINGS,
	...GROUP_IDS.flatMap((id) => PHRASES[id].map(({ text, meaning }) => ({ uk: text, en: meaning, href: groupPath(id) }))),
	...DIALOGUE_IDS.flatMap((id) => DIALOGUES[id].map(({ text, meaning }) => ({ uk: text, en: meaning, href: dialoguePath(id) })))
];

// "hi, hello (to a friend)" is two things to say, and "Yes. And you?" too
const said = (text: string) => {
	const bare = text.replace(/\([^)]*\)/g, '');
	return [bare, ...bare.split(/[.?!;,/](?:\s|$)/)].filter((part) => /\p{L}/u.test(part));
};

/** The example sentences with the rarest of the words asked for. */
async function examples(db: Db, words: string[], cyrillic: boolean): Promise<FoundSentence[]> {
	const kinds = cyrillic ? "('word', 'form')" : "('english')";
	const keysOf = new Map([...new Set(words)].map((w) => [w, cyrillic ? [w] : [...readings(w), ...verbBases(w)]]));
	const counts = new Map((await db.all<{ key: string; n: number }>(
		`SELECT key, COUNT(*) AS n FROM search_keys WHERE key IN (SELECT value FROM json_each(?)) AND kind IN ${kinds} GROUP BY key`,
		[JSON.stringify([...keysOf.values()].flat())])).map((r) => [r.key, r.n]));
	const rare = [...keysOf.values()]
		.map((keys) => ({ keys, n: keys.reduce((sum, k) => sum + (counts.get(k) ?? 0), 0) }))
		.filter(({ n }) => n).sort((a, b) => a.n - b.n).slice(0, 2);
	if (!rare.length) return [];
	const rows = await db.all<{ uk: string; en: string; tatoeba_id: number; adapted: number }>(
		`SELECT uk, en, tatoeba_id, adapted FROM examples WHERE entry_id IN
		 (SELECT entry_id FROM search_keys WHERE key IN (SELECT value FROM json_each(?)) AND kind IN ${kinds})
		 LIMIT ${ROWS_MAX}`, [JSON.stringify(rare.flatMap(({ keys }) => keys))]);
	return rows.map(({ adapted, ...row }) => (adapted ? { ...row, adapted: true } : row));
}

/** Whether a taught line is just what was asked for, whatever the marks and capitals: ДО СЕБЕ is «До себе». */
export function taughtAsAsked(query: string): boolean {
	const cyrillic = isCyrillic(query);
	const asked = wordsOf(query, cyrillic).sort().join(' ');
	return TAUGHT.some(({ uk, en }) =>
		said(cyrillic ? uk : en).some((part) => wordsOf(part, cyrillic).sort().join(' ') === asked));
}

/** The sentences closest to `query`, at most three; none when nothing is near. */
export async function sentencesFor(db: Db, query: string): Promise<FoundSentence[]> {
	const cyrillic = isCyrillic(query);
	const asked = wordsOf(query, cyrillic);
	if (asked.length < 2 || asked.length > WORDS_MAX) return [];
	const telling = asked.filter((w) => !SMALL.has(w));
	const pool = [...TAUGHT, ...(telling.length ? await examples(db, telling, cyrillic) : [])];
	const seen = new Set<string>();
	const taught = TAUGHT.length;
	const near = pool
		.map((sentence, i) => {
			const text = cyrillic ? sentence.uk : sentence.en;
			// Part of a taught line will do; an example is compared whole
			const parts = i < taught ? said(text) : [text];
			const score = Math.max(...parts.map((part, j) =>
				alike(asked, wordsOf(part, cyrillic), cyrillic) - (j ? 0.05 : 0)));
			return { sentence, score, i };
		})
		.filter(({ score }) => score >= NEAR)
		.sort((a, b) => b.score - a.score || a.i - b.i);
	return near
		.filter(({ score }) => score >= near[0].score - BEHIND)
		.filter(({ sentence }) => {
			const key = wordsOf(sentence.uk, true).join(' ');
			return !seen.has(key) && Boolean(seen.add(key));
		})
		.slice(0, SHOWN)
		.map(({ sentence }) => sentence);
}

/** The answer with sentences beside it, when a search of several words has no sure result. */
export async function withSentences(db: Db, answer: LookupResult): Promise<LookupResult> {
	const loose = (match: string) => match === 'prefix' || match === 'english_mention';
	if (!answer.query.trim().includes(' ') || answer.corrected ||
		!answer.results.every((r) => loose(r.match))) return answer;
	// «Без вихідних» ("open every day") read as one word is безвихідний
	// "hopeless": the sign itself is the answer, and guesses beside it mislead
	const exact = taughtAsAsked(answer.query);
	if (!exact && !answer.suggestions.every((g) => g.match === 'typo')) return answer;
	const meant = isCyrillic(answer.query) ? null : await corrected(db, answer.query);
	const sentences = await sentencesFor(db, meant?.query ?? answer.query);
	if (!sentences.length) return answer;
	return { ...answer, sentences, suggestions: exact ? [] : answer.suggestions };
}
