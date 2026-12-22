// Numbers, days, months, dates, the time and prices (/numbers): seven pages,
// each a list to hear, a few lines on how it works, and a round of ten that is
// heard and answered in figures or picked from four.
//
// Why hearing and figures: a number has to be caught at once at a till or on a
// platform, and that is what a second language is slow at. Of 99 pupils and
// adults in Luxembourg who heard a number and picked its figures from four, the
// youngest were slower in the language they had learnt second, and everybody
// was with number words that follow no pattern
// (https://pmc.ncbi.nlm.nih.gov/articles/PMC9423630/). So the irregular ones and
// the near misses (12 and 20, 15 and 50) are asked. No study of this exercise,
// or of numbers in Ukrainian, was found (2026-12-22); ten to a round and what
// is offered beside the right date are the site's own guesses.
//
// What can be asked is a fixed list and not drawn afresh each time, so every line can
// be read by a checker and given a recording. NUMBER_LINES has them all.
//
// Left out on purpose:
// - kopiykas: parliament passed a bill to call them шаги at its first reading in
//   December 2025, and prices are mostly said in whole hryvnias;
// - 24 February among the dates.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { offered, phraseLines, roundOf, type Phrase, type Random, type Round } from '../phrases.ts';
import { returning, type Progress as Returns } from '../returns.ts';
import { MONTHS, TIME_WAYS, cardinal, date, dayOfMonth, daysIn, price } from './say.ts';

export const NUMBER_SET_IDS = ['to-20', 'to-1000', 'days', 'months', 'dates', 'time', 'prices'] as const;
export type NumberSetId = (typeof NUMBER_SET_IDS)[number];

export const NUMBER_PARTS = ['numbers', 'tens', 'hundreds', 'week', 'on-day', 'around', 'months', 'in-month', 'ordinals', 'dates', 'hours', 'clock', 'prices', 'paying'] as const;
export type NumberPart = (typeof NUMBER_PARTS)[number];

/** Something asked in a round. `meaning` is the answer as it is shown. */
export interface Item extends Phrase {
	/** Typed: the number itself, or for a time its minutes since twelve o'clock. */
	value?: number;
	/** Picked: the three offered beside it are of the same group. */
	group?: string;
	/** A date: its day and month, from which the three others are made. */
	on?: { day: number; month: number };
}

export interface NumberSet {
	/** The lists to hear, each under a heading of its own where there are several. */
	parts: readonly { id: NumberPart; items: readonly Phrase[] }[];
	/** How a round is answered. */
	answer: 'number' | 'time' | 'price' | 'pick';
	/** What a round draws from. */
	pool: readonly Item[];
}

const STRESS = '́';
const item = (text: string, meaning: string, rest: Omit<Item, keyof Phrase> = {}): Item =>
	({ word: text.replaceAll(STRESS, ''), text, meaning, ...rest });

const figures = (n: number): string => n.toLocaleString('en-GB');
const numberItem = (n: number): Item => item(cardinal(n), figures(n), { value: n });
const priceItem = (n: number): Item => item(price(n), `${figures(n)}\u00a0₴`, { value: n });

type TimeWay = keyof typeof TIME_WAYS;
const timeItem = (way: TimeWay, h: number, min: number): Item =>
	item(TIME_WAYS[way](h, min), `${h}:${String(min).padStart(2, '0')}`, { value: (h % 12) * 60 + min });

const dateItem = (day: number, month: number, on = false): Item =>
	item(date(day, month, on), `${on ? 'on ' : ''}${day} ${MONTHS[month - 1].en}`, { on: { day, month } });

const upTo = (from: number, to: number, step = 1): number[] =>
	Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const HOURS = upTo(1, 12);
const group = (name: string, items: readonly Phrase[]): Item[] => items.map((each) => ({ ...each, group: name }));

const TO_20 = upTo(0, 20).map(numberItem);

const WEEK = phraseLines(`
	понеді́лок = Monday
	вівто́рок = Tuesday
	середа́ = Wednesday
	четве́р = Thursday
	п'я́тниця = Friday
	субо́та = Saturday
	неді́ля = Sunday
`);
const ON_DAY = phraseLines(`
	у понеді́лок = on Monday
	у вівто́рок = on Tuesday
	у се́реду = on Wednesday
	у четве́р = on Thursday
	у п'я́тницю = on Friday
	у субо́ту = on Saturday
	у неді́лю = on Sunday
`);

const MONTH_NAMES = MONTHS.map((month) => item(month.is, month.en));
const IN_MONTH = MONTHS.map((month) => item(`у ${month.in}`, `in ${month.en}`));

const ordinal = (n: number): string => `the ${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n > 10 && n < 20) ? 0 : n % 10]}`;

export const NUMBER_SETS: Readonly<Record<NumberSetId, NumberSet>> = {
	'to-20': { answer: 'number', parts: [{ id: 'numbers', items: TO_20 }], pool: TO_20 },
	'to-1000': {
		answer: 'number',
		parts: [
			{ id: 'tens', items: upTo(20, 90, 10).map(numberItem) },
			{ id: 'hundreds', items: upTo(100, 1000, 100).map(numberItem) }
		],
		pool: [
			...upTo(20, 90, 10), 21, 34, 47, 52, 58, 63, 66, 76, 79, 85, 91, 98,
			100, 105, 112, 120, 130, 150, 200, 217, 240, 300, 313, 352, 400, 419, 481, 500, 515, 550, 600, 629,
			700, 736, 800, 890, 900, 918, 1000
		].map(numberItem)
	},
	days: {
		answer: 'pick',
		parts: [
			{ id: 'week', items: WEEK },
			{ id: 'on-day', items: ON_DAY },
			{
				id: 'around',
				items: phraseLines(`
					яки́й сього́дні день? = what day is it today?
					сього́дні = today
					за́втра = tomorrow
					вчо́ра = yesterday
					ти́ждень = week
					вихідни́й = day off
				`)
			}
		],
		pool: [...group('week', WEEK), ...group('on-day', ON_DAY)]
	},
	months: {
		answer: 'pick',
		parts: [{ id: 'months', items: MONTH_NAMES }, { id: 'in-month', items: IN_MONTH }],
		pool: [...group('months', MONTH_NAMES), ...group('in-month', IN_MONTH)]
	},
	dates: {
		answer: 'pick',
		parts: [
			{ id: 'ordinals', items: [...upTo(1, 13), 20, 21, 30].map((n) => item(dayOfMonth(n), ordinal(n))) },
			{
				id: 'dates',
				items: [
					...phraseLines(`
						яке́ сього́дні число́? = what’s the date today?
						коли́ у вас день наро́дження? = when’s your birthday? (polite)
					`),
					dateItem(1, 9), dateItem(5, 3), dateItem(24, 8), dateItem(1, 9, true), dateItem(5, 3, true), dateItem(24, 8, true)
				]
			}
		],
		pool: [
			...([[1, 1], [22, 1], [16, 2], [3, 2], [8, 3], [15, 3], [5, 4], [20, 4], [9, 5], [18, 5], [12, 6], [28, 6],
				[7, 7], [30, 7], [24, 8], [13, 8], [1, 9], [19, 9], [4, 10], [16, 10], [21, 11], [11, 11], [6, 12], [25, 12]
			] as const).map(([day, month]) => dateItem(day, month)),
			...([[17, 1], [2, 2], [23, 3], [10, 4], [31, 5], [3, 6], [15, 7], [6, 8], [12, 9], [20, 10], [9, 11], [30, 12]
			] as const).map(([day, month]) => dateItem(day, month, true))
		]
	},
	time: {
		answer: 'time',
		parts: [
			{ id: 'hours', items: HOURS.map((h) => timeItem('exact', h, 0)) },
			{
				id: 'clock',
				items: [
					...phraseLines('котра́ годи́на? = what time is it?'),
					timeItem('figures', 7, 20), timeItem('quarter', 7, 15), timeItem('half', 7, 30),
					timeItem('quarterTo', 7, 45), timeItem('minutesTo', 7, 50),
					...phraseLines(`
						о котрі́й годи́ні? = at what time?
						о сьо́мій = at seven
						об одина́дцятій = at eleven
						о пів на во́сьму = at half past seven
						о во́сьмій ра́нку = at eight in the morning
						о во́сьмій ве́чора = at eight in the evening
					`)
				]
			}
		],
		pool: [
			...HOURS.map((h) => timeItem('exact', h, 0)),
			...HOURS.map((h) => timeItem('half', h, 30)),
			...([[1, 15], [2, 20], [3, 40], [4, 10], [5, 25], [6, 50], [7, 45], [9, 35], [10, 30], [11, 55], [12, 20]
			] as const).map(([h, min]) => timeItem('figures', h, min)),
			...[2, 4, 6, 7, 9, 11].map((h) => timeItem('quarter', h, 15)),
			...[1, 3, 5, 8, 10, 12].map((h) => timeItem('quarterTo', h, 45)),
			...([[2, 50], [4, 55], [7, 50], [8, 40], [9, 55], [11, 50]] as const).map(([h, min]) => timeItem('minutesTo', h, min))
		]
	},
	prices: {
		answer: 'price',
		parts: [
			{ id: 'prices', items: [1, 2, 5, 12, 21, 34, 100].map(priceItem) },
			{
				id: 'paying',
				items: phraseLines(`
					скі́льки це ко́штує? = how much is it?
					скі́льки з ме́не? = how much do I owe?
					мо́жна ка́рткою? = can I pay by card?
					готі́вка = cash
					ре́шта = change
					зни́жка = discount
					раху́нок = the bill
				`)
			}
		],
		pool: [
			12, 14, 18, 22, 25, 31, 35, 40, 42, 45, 52, 60, 64, 70, 73, 81, 85, 90, 99, 100, 110, 115, 120, 150, 160,
			180, 200, 215, 240, 250, 300, 320, 350, 400, 450, 500, 600, 750, 900, 1000
		].map(priceItem)
	}
};

export const isNumberSet = (id: string): id is NumberSetId => (NUMBER_SET_IDS as readonly string[]).includes(id);
export const numberPath = (id: NumberSetId): string => `/numbers/${id}`;

/** The set after this one, or null after the last. */
export const numbersAfter = (id: NumberSetId): NumberSetId | null => NUMBER_SET_IDS[NUMBER_SET_IDS.indexOf(id) + 1] ?? null;

const listed = (id: NumberSetId): Phrase[] => NUMBER_SETS[id].parts.flatMap((part) => [...part.items]);
/** Every line of a set that can be heard, by its `word`, each once. */
export const linesOf = (id: NumberSetId): string[] =>
	[...new Set([...listed(id), ...NUMBER_SETS[id].pool].map(({ word }) => word))];
/** And of all the sets. */
export const NUMBER_LINES: readonly string[] = [...new Set(NUMBER_SET_IDS.flatMap(linesOf))];

// --- Which sets have been practised, and when each comes back (review/progress.ts keeps it) ---

export type NumberProgress = Returns<NumberSetId>;
export const numberReturns = returning(NUMBER_SET_IDS);

// --- A round ---

export const ROUND = 10;

/** Ten of a set, those not `asked` yet on this visit first. */
export function newNumberRound(id: NumberSetId, asked: ReadonlySet<string>, random: Random): Round {
	const { queue } = roundOf(NUMBER_SETS[id].pool, random);
	const fresh = queue.filter(({ word }) => !asked.has(word));
	return roundOf([...fresh, ...queue.filter(({ word }) => asked.has(word))].slice(0, ROUND), random);
}

/**
 * Whether what was typed is the number or time asked, or null when it is
 * neither: "7:30", "7.30", "730", "07:30" and "19:30" are one time, and
 * "1000", "1,000" and "1 000" one number.
 */
export function typedRight(kind: 'number' | 'time' | 'price', typed: string, asked: Item): boolean | null {
	const text = typed.trim();
	if (kind === 'time') {
		const [, h, min = '00'] = /^(\d{1,2})(?:\D?(\d{2}))?$/.exec(text) ?? [];
		if (h === undefined || +h > 24 || +min > 59) return null;
		return (+h % 12) * 60 + +min === asked.value;
	}
	const digits = text.replace(kind === 'price' ? /[.,]00(?=\D*$)/ : /$^/, '').replace(/[\s.,₴]|грн/g, '');
	return /^\d{1,7}$/.test(digits) ? +digits === asked.value : null;
}

/** By month, January first: the one it is taken for (бе́резень and ве́ресень, че́рвень and се́рпень), and another for a day that one lacks. */
const LIKE_MONTH: readonly (readonly [number, number])[] =
	[[8, 7], [7, 5], [9, 1], [5, 1], [4, 3], [8, 7], [11, 1], [6, 1], [3, 5], [12, 1], [7, 1], [10, 1]];

/** Days taken for each other: the fifth, the fifteenth and the twenty-fifth. */
export const likeDays = (day: number): number[] =>
	[day - 20, day - 10, day + 10, day + 20].filter((other) => other >= 1 && other <= 31);

/**
 * Four answers in a random order. For a date two days and two months in every
 * pairing, so that both words have to be caught; otherwise three others of
 * its group.
 */
export function numberChoices(id: NumberSetId, asked: Item, random: Random): string[] {
	const { pool } = NUMBER_SETS[id];
	if (!asked.on) return offered(pool.filter((each) => each.group === asked.group), asked, random).map(({ meaning }) => meaning);
	const { day, month } = asked.on;
	const near = likeDays(day);
	// Never the 31st of September
	const otherMonth = LIKE_MONTH[month - 1].find((m) => day <= daysIn(m))!;
	const days = near.filter((d) => d <= Math.min(daysIn(month), daysIn(otherMonth)));
	const otherDay = days[Math.floor(random() * days.length)];
	const say = (d: number, m: number) => `${asked.meaning.startsWith('on ') ? 'on ' : ''}${d} ${MONTHS[m - 1].en}`;
	const four = [say(day, month), say(otherDay, month), say(day, otherMonth), say(otherDay, otherMonth)];
	// Shuffled as a round is
	return roundOf(four.map((meaning) => ({ word: meaning, text: meaning, meaning })), random).queue.map(({ meaning }) => meaning);
}
