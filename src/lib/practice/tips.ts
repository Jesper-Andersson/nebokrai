// The tip over the first question of a rule never met: one easy sentence and
// one line of rule, in place of the rule's whole card (RuleCard.svelte), whose
// table of endings is a lot to read before the first thing to do. The card is
// still behind the "?". The user's pick of 2026-12-17 ("C"), on trial in three
// lessons: where, for-about and gov-dat. A rule with no tip opens its card, as
// before.
//
// The sentences are written by hand: present tense or no verb, the commonest
// words, the ending that changes in [ ], and nouns that change nothing else
// (not стіл → столі). Each rule has two, about different nouns, so that the
// one shown is never about the noun being asked for. The line of rule names
// no noun for the same reason. Explanations are English in either interface
// language (user, 2026-11-18).
//
// Nothing here imports from Svelte, so `npm test` runs it.

import { plain } from '../search/normalize.ts';

export interface TipExample {
	/** The ending in [ ], as markedParts (intros.ts) reads it: Мама в магазин[і]. */
	uk: string;
	en: string;
	/** The dictionary form of the noun whose ending is marked. */
	word: string;
}

export interface Tip {
	examples: readonly [TipExample, TipExample];
	/** One line; { } holds Ukrainian and [ ] an ending, as in intros.ts. */
	rule: string;
}

const example = (uk: string, en: string, word: string): TipExample => ({ uk, en, word });

/**
 * Put after a point's id in what /api/practice is asked for: its easiest
 * sentences (gaps.ts, `drawRound`), for a rule just met with its tip.
 */
export const EASY_MARK = ':easy';

/** The points of a round as they are asked for: those with a tip and no card yet are asked easy. */
export const askEasy = (points: readonly string[], known: (point: string) => boolean): string[] =>
	points.map((point) => (TIPS[point] && !known(point) ? point + EASY_MARK : point));

/** The lessons on trial: every rule of theirs has a tip. */
export const TIP_LESSONS: readonly string[] = ['where', 'for-about', 'gov-dat'];

export const TIPS: Readonly<Record<string, Tip>> = {
	'u-loc': {
		examples: [
			example('Мама в магазин[і].', 'Mum is in the shop.', 'магазин'),
			example('Я в школ[і].', 'I am at school.', 'школа')
		],
		rule: 'To say where, most nouns after {у} (or {в}) end in {[-і]}. Many that end in {-к} take {[-у]}.'
	},
	'na-loc': {
		examples: [
			example('Кіт на диван[і].', 'The cat is on the sofa.', 'диван'),
			example('Я на робот[і].', 'I am at work.', 'робота')
		],
		rule: 'To say where, most nouns after {на} (on, at) end in {[-і]}. Many that end in {-к} take {[-у]}.'
	},
	'dlia-gen': {
		examples: [
			example('Це для мам[и].', 'This is for Mum.', 'мама'),
			example('Подарунок для брат[а].', 'A present for my brother.', 'брат')
		],
		rule: 'After {для} (for), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}) and {-я} becomes {[-і]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'bez-gen': {
		examples: [
			example('Чай без лимон[у].', 'Tea without lemon.', 'лимон'),
			example('Кава без молок[а].', 'Coffee without milk.', 'молоко')
		],
		rule: 'After {без} (without), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}) and {-я} becomes {[-і]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'pro-acc': {
		examples: [
			example('Я читаю про Україн[у].', 'I am reading about Ukraine.', 'Україна'),
			example('Це книга про музик[у].', 'This is a book about music.', 'музика')
		],
		rule: 'After {про} (about), {-а} becomes {[-у]} and {-я} becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'za-acc': {
		examples: [
			example('Дякую за кав[у].', 'Thank you for the coffee.', 'кава'),
			example('Дякую за допомог[у].', 'Thank you for your help.', 'допомога')
		],
		rule: 'After {за} (what you thank or pay for), {-а} becomes {[-у]} and {-я} becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'podobatysia-dat': {
		examples: [
			example('Мам[і] подобається кава.', 'Mum likes coffee.', 'мама'),
			example('Брат[ові] подобається чай.', 'My brother likes tea.', 'брат')
		],
		rule: 'The person who likes it takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man. “I like it” is {мені подобається}.'
	},
	'diakuvaty-dat': {
		examples: [
			example('Я дякую мам[і] за обід.', 'I thank Mum for lunch.', 'мама'),
			example('Я дякую брат[ові] за допомогу.', 'I thank my brother for his help.', 'брат')
		],
		rule: 'The person you thank takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man.'
	},
	'viryty-dat': {
		examples: [
			example('Я вірю мам[і].', 'I believe Mum.', 'мама'),
			example('Я вірю брат[ові].', 'I believe my brother.', 'брат')
		],
		rule: 'The person you believe takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man.'
	},
	'pysaty-dat': {
		examples: [
			example('Я пишу брат[ові].', 'I am writing to my brother.', 'брат'),
			example('Я пишу мам[і].', 'I am writing to Mum.', 'мама')
		],
		rule: 'The person you write to takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man.'
	},
	'vidpovidaty-dat': {
		examples: [
			example('Я відповідаю сестр[і].', 'I am answering my sister.', 'сестра'),
			example('Я відповідаю брат[ові].', 'I am answering my brother.', 'брат')
		],
		rule: 'The person you answer takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man.'
	},
	'dopomahaty-dat': {
		examples: [
			example('Я допомагаю брат[ові].', 'I am helping my brother.', 'брат'),
			example('Я допомагаю мам[і].', 'I am helping Mum.', 'мама')
		],
		rule: 'The person you help takes {[-і]} for a woman, {[-ові]} or {[-еві]} for a man.'
	}
};

/** The tip for a rule, with the example that is not about the noun asked for; undefined for a rule that has none. */
export function tipFor(point: string, asked: string): { example: TipExample; rule: string } | undefined {
	const tip = TIPS[point];
	if (!tip) return undefined;
	const [one, two] = tip.examples;
	return { example: plain(one.word) === plain(asked) ? two : one, rule: tip.rule };
}

/** The sentence as it is read aloud, without its marks. */
export const spoken = (uk: string): string => uk.replace(/[[\]]/g, '');
