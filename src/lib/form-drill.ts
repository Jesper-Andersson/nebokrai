// Typing the forms of a word (FormDrill.svelte, the "Type them" of a word's
// table): which forms a round asks, how a typed one is marked, and what a
// wrong one is, if it is another form of the word. The marking is the site's
// own (review/recall.ts checkTyped). Nothing here is kept: the round is gone
// with the page. No Svelte and no browser, so `npm test` runs this file.
import { cellKey, type CellItem, type Form, type FormTable } from './forms.ts';
import { HINTS, termOfLabel } from './grammar.ts';
import type { Random } from './practice/round.ts';
import { checkTyped, typedWord, type Typed } from './review/recall.ts';
import { cyrillicTwins, plain } from './search/normalize.ts';

/** The most forms one round asks. */
export const ROUND = 10;

/** One form to type: a cell of the table. */
export interface Ask {
	key: string;
	/** Its row and column as the table names them, in English: "Genitive", "Plural". i18n.ts formLabel says them. */
	labels: string[];
	/** The Ukrainian cue the table shows beside them: кого? чого?, and вона over an adjective's column. */
	hint?: string;
	/** The pronoun before a verb's form: ти. */
	lead?: string;
	/** Every form the cell holds. Any of them is right. */
	items: CellItem[];
}

const GENDERS = ['Masculine', 'Feminine', 'Neuter'];

/** The forms of one table that can be asked: every filled cell but the dictionary form's own (coverable in forms.ts). */
export function asksOf(table: FormTable, given: string | null): Ask[] {
	const hintOf = (label: string) => HINTS[termOfLabel(label) ?? 'declension'];
	const gendered = table.columns.some((column) => GENDERS.includes(column));
	return table.rows.flatMap((row) => row.cells.flatMap((items, c) => {
		const key = cellKey(table.title, row.label, c);
		if (!items.length || key === given) return [];
		const lead = row.leads?.[c];
		// As in the table: a verb's cue is its pronoun, and a noun's Plural has none ("вони" explains nothing there)
		const hints = lead ? [] : [table.asks ? table.asks[row.label] : hintOf(row.label), gendered ? hintOf(table.columns[c]) : undefined];
		return [{
			key,
			labels: [row.label, table.columns[c]].filter(Boolean),
			hint: hints.filter(Boolean).join(' · ') || undefined,
			lead,
			items
		}];
	}));
}

/**
 * The forms of one round, in no order: asked down the column, each would be
 * read off the one before it.
 *
 * Each spelling is asked once before any is asked twice. Most of an
 * adjective's 28 cells repeat another (но́вого is four of them), and a round
 * drawn blindly had the same word typed three times. Which of its cells a
 * spelling is asked for changes from round to round.
 */
export function pickRound(asks: readonly Ask[], random: Random, size = ROUND): Ask[] {
	const mixed = shuffled(asks, random);
	const seen = new Set<string>();
	const repeats: Ask[] = [];
	const fresh = mixed.filter((ask) => {
		const spelling = plain(ask.items[0].form);
		if (seen.has(spelling)) return void repeats.push(ask);
		return seen.add(spelling);
	});
	return shuffled([...fresh, ...repeats].slice(0, size), random);
}

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** Every form in the tables, and a verb's infinitive, which its tables do not hold. */
export function formsIn(tables: FormTable[], headword: string): Form[] {
	const forms = tables.flatMap((table) => table.rows.flatMap((row) => row.cells.flat())).map(({ form, tags }) => ({ form, tags }));
	const verb = tables.some((table) => table.rows.some((row) => row.leads));
	return verb ? [...forms, { form: headword, tags: ['infinitive'] }] : forms;
}

export interface Marked {
	/** checkTyped's verdict, or `two`: a verb's future said right, in two words (бу́ду чита́ти) where the table has one. */
	as: Typed | 'two';
	/** What the typed word is, when it is another form of the word: groupMatched in forms.ts names it. */
	found: Form[];
}

const WILL: Record<string, string> = {
	я: 'буду', ти: 'будеш', 'він/вона': 'буде', ми: 'будемо', ви: 'будете', вони: 'будуть'
};

/**
 * What may stand before the form and is no part of it: the cue itself typed
 * along, я читаю, or на книзі for "на кому? на чому?".
 */
function bare(ask: Ask, given: string): string {
	const lead = ask.lead?.replace(/[()]/g, '').split('/') ?? [];
	const before = [
		...lead, ...(lead.length > 1 ? ['воно'] : []),
		...(ask.labels[0] === 'Locative' ? ['на', 'у', 'в', 'о', 'об', 'по', 'при'] : [])
	];
	const [first, ...rest] = given.trim().split(/\s+/);
	return rest.length && before.includes(plain(cyrillicTwins(first))) ? rest.join(' ') : given;
}

/** Marks a typed form. `forms` is every form of the word (formsIn), `headword` its dictionary form. */
export function mark(ask: Ask, forms: readonly Form[], headword: string, given: string): Marked {
	const typed = bare(ask, given);
	const [answer, ...also] = ask.items.map((item) => plain(item.form));
	// IP-адреса is written in both alphabets, which a try in Latin letters is not
	if ([answer, ...also].includes(plain(typed.trim()))) return { as: 'right', found: [] };
	const as = checkTyped(answer, also, forms.map((form) => plain(form.form)), typed);
	if (as === 'form') return { as, found: forms.filter((form) => checkTyped(form.form, [], [], typed) === 'right') };
	const future = ask.key.startsWith('Future|') && ask.lead && WILL[ask.lead];
	if (as !== 'right' && future && typedWord(typed).replace(/\s+/g, ' ') === `${future} ${plain(headword)}`) {
		return { as: 'two', found: [] };
	}
	return { as, found: [] };
}

/** The practice in sentences that goes with a table, where one lesson is about the whole of it (practice/lessons.ts). */
export const LESSON_OF: Record<string, string> = {
	Present: 'present-tense', Past: 'past-tense', Future: 'future-tense', Imperative: 'commands'
};
