// How numbers, hours, prices and dates are said in Ukrainian, with the stress
// marked: 347 is "три́ста со́рок сім", 7:30 "пів на во́сьму", 24.08 "два́дцять
// четве́рте се́рпня". Made from tables and not written out one by one, so that
// a wrong ending or stress is one line to put right and not forty.
//
// Checked against the dictionary where it has the word (tests/numbers.test.ts).
// It lacks 13, 14, 16 to 19 and 400 to 900.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

const ONES = ['нуль', 'оди́н', 'два', 'три', 'чоти́ри', "п'ять", 'шість', 'сім', 'ві́сім', "де́в'ять", 'де́сять',
	'одина́дцять', 'двана́дцять', 'трина́дцять', 'чотирна́дцять', "п'ятна́дцять", 'шістна́дцять', 'сімна́дцять',
	'вісімна́дцять', "дев'ятна́дцять"];
const TENS = ['', '', 'два́дцять', 'три́дцять', 'со́рок', "п'ятдеся́т", 'шістдеся́т', 'сімдеся́т', 'вісімдеся́т', "дев'яно́сто"];
const HUNDREDS = ['', 'сто', 'дві́сті', 'три́ста', 'чоти́риста', "п'ятсо́т", 'шістсо́т', 'сімсо́т', 'вісімсо́т', "дев'ятсо́т"];

/** A whole number from 0 to 1,000. `feminine` before a word such as гривня: одна́, дві. */
export function cardinal(n: number, feminine = false): string {
	if (n === 1000) return 'ти́сяча';
	const last = n % 100;
	const words = [HUNDREDS[Math.floor(n / 100)]];
	const small = last < 20 ? last : last % 10;
	if (last >= 20) words.push(TENS[Math.floor(last / 10)]);
	if (small || !n) words.push(feminine && small === 1 ? 'одна́' : feminine && small === 2 ? 'дві' : ONES[small]);
	return words.filter(Boolean).join(' ');
}

/** 1 гри́вня, 2 гри́вні, 5 гри́вень: by how the number ends when it is said (practice/numbers.ts). */
export function price(n: number): string {
	const last = n % 100;
	const one = last % 10;
	const teen = last > 10 && last < 20;
	const noun = !teen && one === 1 ? 'гри́вня' : !teen && one > 1 && one < 5 ? 'гри́вні' : 'гри́вень';
	return `${cardinal(n, true)} ${noun}`;
}

// "Fifth" and the rest, up to the ending
const ORDINALS = ['', 'пе́рш', 'дру́г', 'тре́т', 'четве́рт', "п'я́т", 'шо́ст', 'сьо́м', 'во́сьм', "дев'я́т", 'деся́т',
	...ONES.slice(11).map((word) => word.slice(0, -1)), 'двадця́т'];
ORDINALS[30] = 'тридця́т';

/** An hour is a feminine ordinal: сьо́ма (is seven), на сьо́му (to seven), о сьо́мій (at seven). */
type HourForm = 'is' | 'to' | 'at';
const HOUR: Record<HourForm, [string, string]> = { is: ['а', 'я'], to: ['у', 'ю'], at: ['ій', 'ій'] };
const hour = (h: number, form: HourForm): string => {
	const at = (h + 11) % 12 + 1;
	return ORDINALS[at] + HOUR[form][at === 3 ? 1 : 0];
};

/** The ways of saying a time that are taught, each with the minutes it is for. */
export const TIME_WAYS = {
	/** 7:00 сьо́ма годи́на */
	exact: (h: number) => `${hour(h, 'is')} годи́на`,
	/** 7:20 сьо́ма два́дцять */
	figures: (h: number, min: number) => `${hour(h, 'is')} ${cardinal(min, true)}`,
	/** 7:15 чверть на во́сьму */
	quarter: (h: number) => `чверть на ${hour(h + 1, 'to')}`,
	/** 7:30 пів на во́сьму */
	half: (h: number) => `пів на ${hour(h + 1, 'to')}`,
	/** 7:45 за чверть во́сьма */
	quarterTo: (h: number) => `за чверть ${hour(h + 1, 'is')}`,
	/** 7:50 за де́сять во́сьма. Not for one or two minutes, whose number would change: за одну́, за дві. */
	minutesTo: (h: number, min: number) => `за ${cardinal(60 - min)} ${hour(h + 1, 'is')}`
} as const;

export const MONTHS = [
	{ en: 'January', is: 'сі́чень', of: 'сі́чня', in: 'сі́чні' },
	{ en: 'February', is: 'лю́тий', of: 'лю́того', in: 'лю́тому' },
	{ en: 'March', is: 'бе́резень', of: 'бе́резня', in: 'бе́резні' },
	{ en: 'April', is: 'кві́тень', of: 'кві́тня', in: 'кві́тні' },
	{ en: 'May', is: 'тра́вень', of: 'тра́вня', in: 'тра́вні' },
	{ en: 'June', is: 'че́рвень', of: 'че́рвня', in: 'че́рвні' },
	{ en: 'July', is: 'ли́пень', of: 'ли́пня', in: 'ли́пні' },
	{ en: 'August', is: 'се́рпень', of: 'се́рпня', in: 'се́рпні' },
	{ en: 'September', is: 'ве́ресень', of: 'ве́ресня', in: 'ве́ресні' },
	{ en: 'October', is: 'жо́втень', of: 'жо́втня', in: 'жо́втні' },
	{ en: 'November', is: 'листопа́д', of: 'листопа́да', in: 'листопа́ді' },
	{ en: 'December', is: 'гру́день', of: 'гру́дня', in: 'гру́дні' }
] as const;

/** Of a year that is not a leap year. */
export const daysIn = (month: number): number => (month === 2 ? 28 : [4, 6, 9, 11].includes(month) ? 30 : 31);

/** A day of the month: п'я́те, the fifth; `on` it: п'я́того. Only the last word changes. */
export function dayOfMonth(day: number, on = false): string {
	const round = day <= 20 || day === 30;
	const last = round ? day : day % 10;
	const ending = on ? (last === 3 ? 'ього' : 'ого') : last === 3 ? 'є' : 'е';
	return (round ? '' : `${TENS[Math.floor(day / 10)]} `) + ORDINALS[last] + ending;
}

/** 5 March: п'я́те бе́резня; on 5 March: п'я́того бе́резня. */
export const date = (day: number, month: number, on = false): string => `${dayOfMonth(day, on)} ${MONTHS[month - 1].of}`;
