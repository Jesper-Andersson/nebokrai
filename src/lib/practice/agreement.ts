// A word that takes its ending from another word in the sentence, for the
// practice page (/practice): a verb in the past tense from who did it (past.ts),
// in the future from who will (future.ts), a command from who is spoken to
// (commands.ts), an adjective from its noun (adjectives.ts,
// comparisons.ts), and мій or його from the thing or the owner (possessives.ts).
// Also a noun or a pronoun from the word that asks for its form: каву after п’ю
// (objects.ts), книги after ці (plurals.ts), мене after бачить (pronouns.ts),
// Олено after привіт (calling.ts).
//
//   Сестра ___ музику.       слухати   слухала
//   Оля: «Я ___ цей фільм».  бачити    бачила
//   Це ___ книга.            новий     нова
//
// The sentences are written by hand, not made from parts: a phrase that is
// true of a sister is often not true of the sun, and it is nouns of every
// gender that are practised, not only він and вона. Each says who is meant, as
// я читав and я читала are both right until it is known who is speaking.
//
// What the research supports (looked up 2026-12-22): many nouns rather than a
// few repeated. Norwegian students with no Slavic language picked up the
// genders of Russian nouns sooner from 32 nouns heard once than from 16 heard
// twice (Eidsvåg et al. 2015). They listened and judged, they did not fill in
// endings, and nothing found is about Ukrainian. The order of the rules is a
// guess.
//
// A rule needs MAX_GAPS sentences (gaps.ts), as many as one request may ask for.
//
// A word's forms, four or the future's six, are made by its rule, with stress,
// and a test holds them to the dictionary's. Four are offered to choose from. A round gets the word's other forms from the dictionary
// (gaps.ts), so that a typed читаю is known as a form of читати.
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it.
import { plain } from '../search/normalize.ts';
import type { Example } from './intros.ts';
import { endingOf, type Gap, type Random } from './round.ts';

/** One rule: its rows, and how a word is put in each. */
export interface AgreementRule {
	pos: 'verb' | 'adj' | 'pron' | 'det' | 'noun';
	/**
	 * Who or what each row is for, in Ukrainian, with its ending: він -в. A row's
	 * `form` is its place in `forms`. Its `stem` is there where each row has a
	 * word of its own: книг-и, ключ-і.
	 */
	rows: readonly { who: string; ending: string; form: number; stem?: string }[];
	/**
	 * For a rule whose rows are kinds of word and not forms of one (byWord):
	 * which row the headword is in. The form asked for is then always the first
	 * of its `forms`, and the rest are what may be offered beside it.
	 */
	rowOf?: (headword: string) => number;
	/** The word its card shows in every row: читати. Where each row has a word of its own, what heads their forms: ці, кого? */
	shown: string;
	/**
	 * What the lesson's page shows in place of the rows, where they are two
	 * forms of one word and the other rules' are a word each: мама beside Оля.
	 */
	onPage?: { rows: AgreementRule['rows']; shown: string };
	/** What heads the first column on the lesson's page, where that is not who does it: Це … over Оля. */
	plainAs?: string;
	/** The word's forms with stress, by its headword: чита́ти gives чита́в, чита́ла, чита́ло, чита́ли. */
	forms: (headword: string) => readonly string[];
	/** The part that stays, without stress: чита. */
	stem: (word: string) => string;
	/** Other right spellings of a form: дивилась beside дивилася. */
	also?: (form: string) => string[];
	/** What the rule half known gives, which is no word: читал, працюв. */
	mistaken: (word: string) => string[];
	/**
	 * The sentences: the word that decides in { }, the one asked for in [ ],
	 * then the English and the headword of the one asked for.
	 */
	sentences: readonly (readonly [uk: string, en: string, headword: string])[];
}

/** A sentence without its marks, and where the marked words stand. */
export function readMarked(uk: string): { text: string; start: number; answer: string; cue: number; by: string } {
	const text = uk.replace(/[[\]{}]/g, '');
	const at = (open: string) => uk.slice(0, uk.indexOf(open)).replace(/[[\]{}]/g, '').length;
	return {
		text,
		start: at('['),
		answer: /\[(.+?)\]/.exec(uk)![1],
		cue: at('{'),
		by: /\{(.+?)\}/.exec(uk)![1]
	};
}

/** A word's stem and ending, книг|и, and its other forms to offer, which are all wrong in its sentences. */
export type OwnForms = readonly [row: number, answer: string, others: string];

/**
 * A rule whose rows are kinds of word: книга -и, ключ -і, місто -а. Each word
 * says its own forms, as no ending can be made from the headword alone: стіл
 * gives столи, день дні. A test holds them to the dictionary's.
 */
export function byWord(words: Readonly<Record<string, OwnForms>>): Pick<AgreementRule, 'forms' | 'stem' | 'rowOf'> {
	const stems = new Map(Object.entries(words).map(([headword, [, answer]]) => [plain(headword), plain(answer.split('|')[0])]));
	return {
		forms: (headword) => [words[headword][1].replace('|', ''), ...words[headword][2].split(' ')],
		stem: (word) => stems.get(plain(word)) ?? '',
		rowOf: (headword) => words[headword][0]
	};
}

/** учитель beside вчитель: one word with two spellings, by the sound before it, and either is right when typed. */
export const eitherV = (form: string): string[] =>
	/^[ув]ч/.test(form) ? [(form.startsWith('у') ? 'в' : 'у') + form.slice(1)] : [];

/** Which of the rule's rows a sentence asks for, by its place in `forms` or by its word. */
export const rowAsked = (rule: AgreementRule, headword: string, at: number): number =>
	rule.rowOf ? rule.rowOf(headword) : rule.rows.findIndex(({ form }) => form === at);

/** A headword without its stress, as the dictionary's `word` has it: чита́ти is читати, and Оле́на keeps its capital. */
export const wordOf = (headword: string): string => {
	const word = plain(headword);
	return headword.charAt(0) === word.charAt(0) ? word : headword.charAt(0) + word.slice(1);
};

/** What the dictionary calls a rule's words: мама is a noun there, and Олена a name. */
export const posOf = (rule: AgreementRule): readonly string[] => (rule.pos === 'noun' ? ['noun', 'name'] : [rule.pos]);

/** How many forms are offered to choose from. */
const CHOICES = 4;

/** What a round has asked so far: how often each ending of a rule, each sentence and each word. */
export type AgreementAsked = Map<string, number>;

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** The question for one sentence. */
export function agreementGap(point: string, rule: AgreementRule, sentence: AgreementRule['sentences'][number], random: Random): Gap {
	const [uk, en, headword] = sentence;
	const { text, start, answer, cue, by } = readMarked(uk);
	const word = wordOf(headword);
	const forms = rule.forms(headword);
	const own = [plain(headword), ...forms.map(plain)];
	const at = forms.findIndex((form) => plain(form) === plain(answer));
	const others = shuffled(forms.filter((_, i) => i !== at), random).slice(0, CHOICES - 1);
	return {
		point,
		uk: text,
		en,
		start,
		length: answer.length,
		answer: forms[at],
		also: rule.also?.(plain(answer)) ?? [],
		number: /вони|книги/.test(rule.rows[rowAsked(rule, headword, at)]?.who ?? '') ? 'plural' : 'singular',
		word,
		headword,
		choices: shuffled([forms[at], ...others], random),
		forms: [...new Set(own)],
		tatoeba_id: 0,
		// The word that decides stands in bold, as a pattern's verb does
		cue_start: cue,
		cue_length: by.length,
		stem: rule.stem(word).length,
		mistaken: rule.mistaken(word).filter((form) => !own.includes(form))
	};
}

/**
 * A sentence of the rule. The endings asked least so far come first, then the
 * sentences, then the words, so no ending can be guessed from being the usual
 * one and a round repeats no sentence before it must.
 */
export function drawAgreement(point: string, rule: AgreementRule, random: Random, asked: AgreementAsked): Gap {
	const times = (key: string) => asked.get(key) ?? 0;
	type Sentence = AgreementRule['sentences'][number];
	const keys = [
		([uk, , headword]: Sentence) => `${point} ${rowAsked(rule, headword, rule.forms(headword).findIndex((form) => plain(form) === plain(readMarked(uk).answer)))}`,
		([uk]: Sentence) => `s ${uk}`,
		([, , headword]: Sentence) => `w ${headword}`
	];
	let from = rule.sentences;
	for (const key of keys) {
		const fewest = Math.min(...from.map((each) => times(key(each))));
		from = from.filter((each) => times(key(each)) === fewest);
	}
	const sentence = from[Math.floor(random() * from.length)];
	for (const key of keys) asked.set(key(sentence), times(key(sentence)) + 1);
	return agreementGap(point, rule, sentence, random);
}

/** A rule's rows as its card shows them: він читав, the ending apart. */
export const agreementRows = (rule: AgreementRule): { person: string; stem: string; ending: string }[] =>
	rule.rows.map(({ who, ending, stem }) => ({ person: who, stem: stem ?? rule.stem(rule.shown), ending }));

/**
 * Letters across a table, at most, for a phone 390px wide: the four verbs of
 * the future (future.ts) ran 90px off it, and новіший, більший and найкращий
 * side by side, 30 letters with their nouns, stood on the panel's edge.
 */
const ACROSS = 27;
const longest = (words: readonly string[]) => Math.max(...words.map((word) => word.length));
const letters = (who: readonly string[], columns: readonly { word: string; cells: { stem: string; ending: string }[] }[]) =>
	longest(who) + columns.reduce((sum, { word, cells }) => sum + longest([word, ...cells.map(({ stem, ending }) => stem + ending)]), 0);

/**
 * A lesson's tables: the rules whose rows are for the same people share one, a
 * column to a rule, as far as a phone has room. Lists of words under the
 * same heading go on in one table: until 2026-12-24 each had its own, and the
 * page said Привіт, …! three times, each at another place across.
 */
export function agreementTables(rules: readonly AgreementRule[]): { plainAs?: string; who: readonly string[]; columns: { word: string; cells: { stem: string; ending: string }[] }[] }[] {
	const out: ReturnType<typeof agreementTables> = [];
	for (const each of rules) {
		const rule = each.onPage ? { ...each, ...each.onPage } : each;
		const who = rule.rows.map((row) => row.who);
		const column = { word: rule.shown, cells: agreementRows(rule).map(({ stem, ending }) => ({ stem, ending })) };
		const table = out.find((each) => each.who.join() === who.join() && letters(who, [...each.columns, column]) <= ACROSS);
		if (table) table.columns.push(column);
		else {
			const last = out.at(-1);
			// Only where a row is a word of its own: він читав and я читала stay two tables
			if ((rule.rowOf || rule.onPage) && last?.columns.length === 1 && last.columns[0].word === column.word && last.plainAs === rule.plainAs && !who.some((one) => last.who.includes(one))) {
				last.who = [...last.who, ...who];
				last.columns[0].cells.push(...column.cells);
			} else out.push({ plainAs: rule.plainAs, who, columns: [column] });
		}
	}
	return out;
}

/** The examples of a lesson's page: two sentences of each rule, with different endings. */
export const agreementExamples = (points: readonly (readonly [id: string, rule: AgreementRule])[]): Example[] =>
	points.flatMap(([point, rule]) => {
		const [first, ...rest] = rule.sentences.map((sentence) => agreementGap(point, rule, sentence, () => 0));
		const second = rest.find((gap) => endingOf(gap).ending !== endingOf(first).ending)!;
		return [first, second].map(({ uk, en, start, length, word, stem }) => ({ point, uk, en, start, length, word, stem, tatoeba_id: 0 }));
	});
