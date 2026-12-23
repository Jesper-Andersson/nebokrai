// немає with the genitive, for the practice page (/practice): saying that
// something is not there, or that you have none.
//
//   У мене є брат.      I have a brother.     the dictionary form
//   У мене немає брата. I have no brother.    the genitive
//
// Tatoeba's sentences with немає are mostly long, and many are about grim
// things, so a short one is made here, as the numbers' are (numbers.ts):
// a frame (У мене немає ___) and a noun that fits it, in the singular, whose
// forms come from the dictionary (gaps.ts). Every frame has немає right
// before the gap, so nothing but немає decides the form.
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it.
import { plain } from '../search/normalize.ts';
import type { Gap, Random } from './round.ts';

const STRESS = '́';
const CHOICES = 4;

/** The rule's id (points.ts). */
export const ABSENCE_POINT = 'nemaie-gen';

export const isAbsencePoint = (point: string): boolean => point === ABSENCE_POINT;

/** A sentence with `___` for the noun, and its English with `{noun}`. */
const FRAMES = {
	have: { uk: 'У мене немає ___.', en: 'I have no {noun}.' },
	here: { uk: 'Тут немає ___.', en: 'There is no {noun} here.' },
	home: { uk: 'Вдома немає ___.', en: 'There is no {noun} at home.' }
} satisfies Record<string, { uk: string; en: string }>;

export interface Missing {
	word: string;
	frame: keyof typeof FRAMES;
	en: string;
}

const missing = (frame: Missing['frame'], nouns: Record<string, string>): Missing[] =>
	Object.entries(nouns).map(([word, en]) => ({ word, frame, en }));

/**
 * Common nouns a beginner says are missing. Left out: nouns with a plural
 * only (гроші, двері), which take the genitive plural (немає грошей), and
 * those that do not change (метро, кафе).
 */
export const MISSING: readonly Missing[] = [
	...missing('have', {
		брат: 'brother', сестра: 'sister', машина: 'car', квиток: 'ticket', ручка: 'pen', паспорт: 'passport',
		велосипед: 'bicycle', ключ: 'key', час: 'time', словник: 'dictionary', парасолька: 'umbrella', собака: 'dog'
	}),
	...missing('here', {
		вода: 'water', магазин: 'shop', аптека: 'chemist’s', лікар: 'doctor', банк: 'bank', туалет: 'toilet',
		вокзал: 'station', школа: 'school', стіл: 'table', світло: 'light'
	}),
	...missing('home', {
		хліб: 'bread', молоко: 'milk', кава: 'coffee', чай: 'tea', цукор: 'sugar', сир: 'cheese',
		риба: 'fish', олія: 'cooking oil', сіль: 'salt'
	})
];

/** The nouns above that are not counted: «немає цукрів» says nothing. */
const UNCOUNTED = new Set(['час', 'вода', 'світло', 'хліб', 'молоко', 'кава', 'чай', 'цукор', 'сир', 'риба', 'олія', 'сіль']);

/** How many different questions the rule has: one for each noun. */
export const absenceCount = (): number => MISSING.length;

/** A question drawn, before the noun's forms are known. */
export interface AbsenceDraw {
	point: string;
	absent: Missing;
	/** The same noun as `absent`, under the name gaps.ts looks nouns up by. */
	noun: Missing;
}

/**
 * A noun for the rule. One in `taken` (by its place in MISSING) is passed
 * over while others are left, so a round does not ask the same noun twice.
 */
export function drawAbsence(random: Random, taken: Set<number>): AbsenceDraw {
	const all = MISSING.map((_, i) => i);
	const free = all.filter((i) => !taken.has(i));
	const from = free.length ? free : all;
	const at = from[Math.floor(random() * from.length)];
	taken.add(at);
	return { point: ABSENCE_POINT, absent: MISSING[at], noun: MISSING[at] };
}

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** One form of a noun, as the `forms` table has it. */
interface NounForm {
	form: string;
	plain: string;
	tags: string;
}

/**
 * The question as a round asks it, or null where the dictionary's noun has
 * no genitive singular, or it is spelt as the dictionary form. The wrong
 * choices are the forms a learner hesitates among: the dictionary form (as
 * after є) and the accusative (as after маю), then others of its table.
 *
 * Never the genitive plural: «У мене немає ключів» (I have no keys) is as good
 * a sentence, and until 2026-12-22 it was struck out as wrong in nearly every
 * question. Typed, it is right too, where the thing can be counted.
 */
export function absenceGap(
	draw: AbsenceDraw, entry: { word: string; headword: string }, forms: readonly NounForm[], random: Random
): Gap | null {
	const tagged = forms.map((form) => ({ ...form, tags: JSON.parse(form.tags) as string[] }));
	const of = (kase: string, num: string) =>
		tagged.filter((form) => form.tags.includes(kase) && form.tags.includes(num)).map((form) => form.form);

	const right = of('genitive', 'singular');
	if (!right.length) return null;
	const answer = right[0];
	const rightSpellings = new Set(right.map(plain));
	const several = new Set(of('genitive', 'plural').map(plain));
	const nominative = of('nominative', 'singular')[0];
	if (!nominative || rightSpellings.has(plain(nominative))) return null;

	const others = shuffled(tagged.filter((form) => !form.tags.includes('vocative')).map((form) => form.form), random);
	const tempting = [nominative, of('accusative', 'singular')[0]];
	const wrong = new Map<string, string>();
	for (const form of [...tempting, ...others]) {
		if (form && !rightSpellings.has(plain(form)) && !several.has(plain(form)) && !wrong.has(plain(form))) wrong.set(plain(form), form);
	}

	const frame = FRAMES[draw.absent.frame];
	const shown = answer.replaceAll(STRESS, '');
	return {
		point: draw.point,
		uk: frame.uk.replace('___', shown),
		en: frame.en.replace('{noun}', draw.absent.en),
		start: frame.uk.indexOf('___'),
		length: shown.length,
		answer,
		also: [...new Set([...rightSpellings, ...(UNCOUNTED.has(draw.absent.word) ? [] : several)])]
			.filter((spelling) => spelling !== plain(answer)),
		number: 'singular',
		word: entry.word,
		headword: entry.headword,
		choices: shuffled([answer, ...[...wrong.values()].slice(0, CHOICES - 1)], random),
		forms: [...new Set(tagged.map((form) => form.plain))],
		tatoeba_id: 0
	};
}
