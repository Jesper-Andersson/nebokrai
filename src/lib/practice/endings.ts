// The endings of the present tense, for the practice page (/practice): a
// verb to be put in the form its subject asks for.
//
//   Я ___ книжку.          читати     читаю      first set, -ати
//   Вона ___ в школі.      працювати  працює     first set, -ва- dropped
//   Ти ___ українською?    говорити   говориш    second set, -ити
//
// There are no sentences to find for these. Of the dictionary's short
// examples with a pronoun right before a verb in the present, 686 have я and
// 35 have вони (December 2026), and it is the person that is practised. So
// one is made here from a phrase and a person. The person is always said,
// because nothing else decides the ending. With ти and ви it is a question:
// people are seldom told what they are doing. The verbs' forms come from the
// dictionary (gaps.ts).
//
// What the research supports (looked up 2026-12-21): rounds that mix the three
// rules and come back days later (Pan et al. 2019 and 2024: Spanish and French
// verbs practised mixed were remembered better a week on, not after a single
// session), and several verbs to a pattern, not one drilled (a study of
// Norwegian learners' Russian present tense: how many verbs share a pattern
// shapes how it is carried to new ones). None of it is about Ukrainian, and
// changing the person from sentence to sentence is our own guess.
//
// Left out, for lessons of their own: verbs in -ся, verbs whose consonant
// changes (ходжу, люблю) or whose я form ends in -у (бачу), and чекати, which
// the dictionary has twice, stressed че́кати and чека́ти.
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it.
import { FIRST_SET, PERSONS, SECOND_SET, type Conjugation } from './intros.ts';
import { agreementRows } from './agreement.ts';
import { agreementRule } from './agreement-rules.ts';
import type { NounForm } from './numbers.ts';
import { plain } from '../search/normalize.ts';
import type { Gap, Random } from './round.ts';

const CHOICES = 4;

/** Each point's own verb, laid out for its card as the lesson's page lays out читати and говорити. */
const CONJUGATIONS: Readonly<Record<string, Conjugation>> = {
	'present-aty': FIRST_SET,
	'present-uvaty': { infinitive: 'працювати', stem: 'працю', cut: 'вати', endings: FIRST_SET.endings },
	'present-yty': SECOND_SET
};

export const isEndingsPoint = (point: string): boolean => point in CONJUGATIONS;

export const conjugationOf = (point: string): Conjugation | undefined => CONJUGATIONS[point];

/** Every ending of a point beside who it is for: я -ю, ти -єш; in the past він -в (agreement.ts). */
export const endingRows = (point: string): { person: string; stem: string; ending: string }[] => {
	const agrees = agreementRule(point);
	if (agrees) return agreementRows(agrees);
	const of = CONJUGATIONS[point];
	return of ? of.endings.map((ending, i) => ({ person: PERSONS[i], stem: of.stem, ending })) : [];
};

/** Who does it: the pronoun, its row in PERSONS, and its English with "to be" for "I'm reading". */
interface Subject {
	uk: string;
	row: number;
	en: string;
	being: string;
}

const SUBJECTS: readonly Subject[] = [
	{ uk: 'я', row: 0, en: 'I', being: 'I’m' },
	{ uk: 'ти', row: 1, en: 'you', being: 'are you' },
	{ uk: 'він', row: 2, en: 'he', being: 'he’s' },
	{ uk: 'вона', row: 2, en: 'she', being: 'she’s' },
	{ uk: 'ми', row: 3, en: 'we', being: 'we’re' },
	{ uk: 'ви', row: 4, en: 'you', being: 'are you' },
	{ uk: 'вони', row: 5, en: 'they', being: 'they’re' }
];

/** A verb and what follows it, true of anyone; its English either "reading a book" or "know/knows the answer". */
interface Phrase {
	point: string;
	verb: string;
	/** Written with в; у is put for it after a consonant (працюєш у школі). */
	rest: string;
	en: string;
}

const phrases = (point: string, list: readonly (readonly [verb: string, rest: string, en: string])[]): Phrase[] =>
	list.map(([verb, rest, en]) => ({ point, verb, rest, en }));

/** Written for Nebokrai, not found: each has to read naturally with every subject above. */
export const PHRASES: readonly Phrase[] = [
	...phrases('present-aty', [
		['читати', 'книжку', 'reading a book'],
		['знати', 'відповідь', 'know/knows the answer'],
		['думати', 'про відпустку', 'thinking about a holiday'],
		['слухати', 'музику', 'listening to music'],
		['грати', 'у футбол', 'playing football'],
		['шукати', 'ключі', 'looking for the keys'],
		['снідати', 'вдома', 'have/has breakfast at home'],
		['гуляти', 'в парку', 'walking in the park'],
		['співати', 'пісню', 'singing a song']
	]),
	...phrases('present-uvaty', [
		['працювати', 'в школі', 'work/works at a school'],
		['дякувати', 'мамі', 'thanking Mum'],
		['купувати', 'хліб', 'buying bread'],
		['малювати', 'квіти', 'drawing flowers'],
		['готувати', 'вечерю', 'making dinner'],
		['танцювати', 'на вечірці', 'dancing at the party'],
		['святкувати', 'день народження', 'celebrating a birthday'],
		['подорожувати', 'Україною', 'travelling around Ukraine']
	]),
	...phrases('present-yty', [
		['говорити', 'українською', 'speak/speaks Ukrainian'],
		['дзвонити', 'мамі', 'calling Mum'],
		['варити', 'суп', 'making soup'],
		['вірити', 'в дива', 'believe/believes in miracles'],
		['хвалити', 'учнів', 'praising the pupils'],
		['ділити', 'торт', 'dividing the cake'],
		['солити', 'суп', 'salting the soup']
	])
];

/** How many different sentences a point has: each phrase with each subject. */
export const endingsCount = (point: string): number =>
	PHRASES.filter((phrase) => phrase.point === point).length * SUBJECTS.length;

/** A sentence drawn, before the verb's forms are known. */
export interface EndingsDraw {
	point: string;
	phrase: Phrase;
	subject: Subject;
}

/** What a round has asked so far: how often each verb, and each person. */
export type EndingsAsked = Map<string, number>;

/**
 * A phrase and a subject for `point`. Those asked least so far come first, so
 * a round goes round the verbs and the persons before it repeats one. The
 * second-set point has fewer verbs than a round has sentences, so a verb
 * can come twice; the same sentence cannot.
 */
export function drawEndings(point: string, random: Random, asked: EndingsAsked): EndingsDraw | null {
	const own = PHRASES.filter((phrase) => phrase.point === point);
	if (!own.length) return null;
	const times = (key: string) => asked.get(key) ?? 0;
	const least = <T>(list: readonly T[], key: (item: T) => string): T[] => {
		const fewest = Math.min(...list.map((item) => times(key(item))));
		return list.filter((item) => times(key(item)) === fewest);
	};
	const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
	const sentence = (phrase: Phrase, subject: Subject) => `${subject.uk} ${phrase.verb}`;

	const phrase = pick(least(own, ({ verb }) => verb));
	const fresh = least(SUBJECTS, (subject) => sentence(phrase, subject));
	const subject = pick(least(fresh, ({ row }) => `row ${row}`));
	for (const key of [phrase.verb, `row ${subject.row}`, sentence(phrase, subject)]) asked.set(key, times(key) + 1);
	return { point, phrase, subject };
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const isQuestion = (subject: Subject) => subject.uk === 'ти' || subject.uk === 'ви';

/** The sentence in English: "I’m reading a book.", "Do you know the answer?", "She knows the answer." */
function english({ phrase, subject }: EndingsDraw): string {
	const [base, third] = /^\S+\/\S+/.test(phrase.en)
		? [phrase.en.replace(/\/\S+/, ''), phrase.en.replace(/^[^/]+\//, '')]
		: [];
	if (isQuestion(subject)) return base ? `Do you ${base}?` : `Are you ${phrase.en}?`;
	if (!base) return `${capital(subject.being)} ${phrase.en}.`;
	return `${capital(subject.en)} ${subject.row === 2 ? third : base}.`;
}

/** в after a vowel, у after a consonant: працюю в школі, працюєш у школі. */
const euphonic = (rest: string, before: string) =>
	rest.startsWith('в ') && !/[аеєиіїоуюя]$/.test(before) ? `у ${rest.slice(2)}` : rest;

/**
 * What a learner makes of the verb with the rule half known: the other set's
 * endings (читаиш, говорєш), and the -ва- left in (працюваєш). No such word
 * exists, and one letter off as they are they would pass for typing slips.
 */
function mistaken(point: string, stem: string): string[] {
	const other = point === 'present-yty' ? FIRST_SET.endings : SECOND_SET.endings;
	const out = other.map((ending) => stem + ending);
	// говореш and говоруть beside говорєш and говорють; читаїш beside читаиш
	if (point === 'present-yty') out.push(...['еш', 'е', 'емо', 'ете', 'уть'].map((ending) => stem + ending));
	else out.push(...['їш', 'їть', 'їмо', 'їте'].map((ending) => stem + ending));
	if (point === 'present-uvaty') {
		out.push(...[...FIRST_SET.endings, ...SECOND_SET.endings].map((ending) => `${stem}ва${ending}`));
	}
	return out;
}

/**
 * The question as a round asks it, or null where the dictionary lacks one of
 * the verb's six forms. Each is found by its spelling, stem and ending, so
 * the one asked for is читаємо and the shorter читаєм, which the dictionary
 * has beside it, is taken as right when typed. The wrong choices are the
 * verb's forms for other persons: a form that does not exist is never shown.
 */
export function endingsGap(
	draw: EndingsDraw, entry: { word: string; headword: string }, forms: readonly NounForm[], random: Random
): Gap | null {
	const { cut, endings } = CONJUGATIONS[draw.point];
	if (!entry.word.endsWith(cut)) return null;
	const stem = entry.word.slice(0, -cut.length);
	const present = forms.filter((form) => (JSON.parse(form.tags) as string[]).includes('present'));
	const six = endings.map((ending) => present.find((form) => form.plain === stem + ending)?.form);
	if (six.some((form) => form === undefined)) return null;

	const { row } = draw.subject;
	const answer = six[row]!;
	const others = six.filter((_, i) => i !== row) as string[];
	const shuffled = (list: readonly string[]): string[] => {
		const out = [...list];
		for (let i = out.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1));
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	};

	const shown = plain(answer);
	const subject = capital(draw.subject.uk);
	const all = [...new Set(forms.map((form) => form.plain))];
	const short = shown.replace(/о$/, '');
	return {
		point: draw.point,
		uk: `${subject} ${shown} ${euphonic(draw.phrase.rest, shown)}${isQuestion(draw.subject) ? '?' : '.'}`,
		en: english(draw),
		start: subject.length + 1,
		length: shown.length,
		answer,
		also: PERSONS[row] === 'ми' && present.some((form) => form.plain === short) ? [short] : [],
		number: row < 3 ? 'singular' : 'plural',
		word: entry.word,
		headword: entry.headword,
		choices: shuffled([answer, ...shuffled(others).slice(0, CHOICES - 1)]),
		forms: all,
		tatoeba_id: 0,
		// The subject is what decides, so it stands in bold as a pattern's verb does
		cue_start: 0,
		cue_length: subject.length,
		stem: stem.length,
		mistaken: mistaken(draw.point, stem).filter((form) => !all.includes(form))
	};
}
