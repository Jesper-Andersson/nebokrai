// The tables of /grammar/cases: three nouns, an adjective and the personal
// pronouns in all seven cases, to look up or to print. Searches for "Ukrainian
// cases" go on to "table", "chart" and "cheat sheet" (Google's suggestions,
// 2026-12-23), and until then the site had a page a case and none with them
// side by side. It is a reference: the lessons and the case's own pages teach.
//
// [ ] holds the ending. The words are ones whose stem stays the same, so the
// endings stand out: сестра́ has сесте́р, кни́га has кни́зі. Stress marks are the
// dictionary's; tests/cases.test.ts looks up every form.
//
// Nothing here imports from Svelte, so `npm test` can run it.
import type { CaseId, TermId } from '../grammar.ts';

export interface CaseTable {
	id: 'one' | 'many' | 'adjective' | 'speakers' | 'others';
	/** What heads each column: a grammar term, a word, or both. */
	columns: readonly { term?: TermId; word?: string }[];
	/** By case, a cell for each column; two forms are parted by a comma. */
	rows: Readonly<Partial<Record<CaseId, readonly string[]>>>;
}

const cells = (line: string): string[] => line.split('|').map((cell) => cell.trim());

const GENDERS = [{ term: 'masculine' }, { term: 'feminine' }, { term: 'neuter' }] as const;

export const NOUN_TABLES: readonly CaseTable[] = [
	{
		id: 'one',
		columns: GENDERS,
		rows: {
			nominative: cells('брат | ма́м[а] | мі́ст[о]'),
			genitive: cells('бра́т[а] | ма́м[и] | мі́ст[а]'),
			dative: cells('бра́т[ові], бра́т[у] | ма́м[і] | мі́ст[у]'),
			accusative: cells('бра́т[а] | ма́м[у] | мі́ст[о]'),
			instrumental: cells('бра́т[ом] | ма́м[ою] | мі́ст[ом]'),
			locative: cells('бра́т[ові], бра́т[і] | ма́м[і] | мі́ст[і]'),
			vocative: cells('бра́т[е] | ма́м[о] | мі́ст[о]')
		}
	},
	{
		id: 'many',
		columns: GENDERS,
		rows: {
			nominative: cells('брат[и́] | ма́м[и] | міст[а́]'),
			genitive: cells('брат[і́в] | мам | міст'),
			dative: cells('брат[а́м] | ма́м[ам] | міст[а́м]'),
			accusative: cells('брат[і́в] | мам | міст[а́]'),
			instrumental: cells('брат[а́ми] | ма́м[ами] | міст[а́ми]'),
			locative: cells('брат[а́х] | ма́м[ах] | міст[а́х]'),
			vocative: cells('брат[и́] | ма́м[и] | міст[а́]')
		}
	}
];

export const ADJECTIVE_TABLE: CaseTable = {
	id: 'adjective',
	columns: [...GENDERS, { term: 'plural' }],
	rows: {
		nominative: cells('нов[и́й] | нов[а́] | нов[е́] | нов[і́]'),
		genitive: cells('нов[о́го] | нов[о́ї] | нов[о́го] | нов[и́х]'),
		dative: cells('нов[о́му] | нов[і́й] | нов[о́му] | нов[и́м]'),
		accusative: cells('нов[и́й], нов[о́го] | нов[у́] | нов[е́] | нов[і́], нов[и́х]'),
		instrumental: cells('нов[и́м] | нов[о́ю] | нов[и́м] | нов[и́ми]'),
		locative: cells('нов[о́му], нов[і́м] | нов[і́й] | нов[о́му], нов[і́м] | нов[и́х]'),
		vocative: cells('нов[и́й] | нов[а́] | нов[е́] | нов[і́]')
	}
};

/** No vocative: nobody is called by one but ти and ви, which stay as they are. */
export const PRONOUN_TABLES: readonly CaseTable[] = [
	{
		id: 'speakers',
		columns: [{ word: 'я' }, { word: 'ти' }, { word: 'ми' }, { word: 'ви' }],
		rows: {
			nominative: cells('я | ти | ми | ви'),
			genitive: cells('мене́ | тебе́ | нас | вас'),
			dative: cells('мені́ | тобі́ | нам | вам'),
			accusative: cells('мене́ | тебе́ | нас | вас'),
			instrumental: cells('мно́ю | тобо́ю | на́ми | ва́ми'),
			locative: cells('мені́ | тобі́ | нас | вас')
		}
	},
	{
		id: 'others',
		columns: [{ word: 'він' }, { word: 'вона́' }, { word: 'воно́' }, { word: 'вони́' }],
		rows: {
			nominative: cells('він | вона́ | воно́ | вони́'),
			genitive: cells('його́ | її́ | його́ | їх'),
			dative: cells('йому́ | їй | йому́ | їм'),
			accusative: cells('його́ | її́ | його́ | їх'),
			instrumental: cells('ним | не́ю | ним | ни́ми'),
			locative: cells('ньо́му | ній | ньо́му | них')
		}
	}
];

export const CASE_TABLES: readonly CaseTable[] = [...NOUN_TABLES, ADJECTIVE_TABLE, ...PRONOUN_TABLES];

/** бра́т[ові] in its parts: the stem, then the ending. */
export const formParts = (form: string): { text: string; ending: boolean }[] =>
	form.split(/(\[[^\]]*\])/).filter(Boolean).map((text) =>
		(text.startsWith('[') ? { text: text.slice(1, -1), ending: true } : { text, ending: false }));
