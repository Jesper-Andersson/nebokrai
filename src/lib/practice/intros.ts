// The grammar-point pages (/grammar/<lesson>): what each lesson of the
// practice page (lessons.ts) explains before its first round, and the page on
// the present tense that comes before the verbs' lessons. They follow the
// shape of a grammar wiki's page: a short lead, the pattern with its endings,
// examples with the part that changes marked, then what trips learners up.
//
// Why a page before the practice: explaining a rule outright helps adults
// more than leaving them to find it (Norris & Ortega 2000; Spada & Tomita
// 2010), but the practice does most of the work (VanPatten & Oikkenon 1996),
// so each page is kept short and ends in its round. A learner who has started
// a lesson goes straight to the round (lessonHref in lessons.ts).
//
// The text is English only, in either interface language (user,
// 2026-11-18): the Ukrainian a learner needs is in the examples. Ukrainian
// inside it is written in braces, and the part that changes in square brackets inside
// them: {у міст[і]} prints у місті in the reading face with і marked.
//
// Nothing here imports from Svelte, so `npm test` can run it.

import { byKey, easeKey, textEase, type Ease } from './ease.ts';
import { LESSONS, type LessonGroup } from './lessons.ts';
import { PRESENT_TENSE } from './present.ts';
import { POINTS, type PointCase } from './points.ts';
import type { PointState } from './round.ts';

/** The CEFR levels the grammar points reach: the first three of six. */
export const LEVELS = ['A1', 'A2', 'B1'] as const;
export type Level = (typeof LEVELS)[number];

/**
 * Where the levels come from: the National Commission for the Standards of
 * the State Language's standard of 2024, which lists for A1 to C2 what each
 * case means with and without each preposition, with examples.
 */
export const LEVEL_SOURCE = {
	title: 'Standard of the State Language: Ukrainian as a Foreign Language, A1–C2 (2024)',
	url: 'https://mova.gov.ua/diyalnist-i-proyekti/termini/standart-derzhavnoi-movy-ukrainska-mova-iak-inozemna-rivni-zahalnoho-volodinnia-a1-s2'
};

export interface Source {
	/** The site and the page: Wiktionary: на. */
	title: string;
	url: string;
}

export interface Note {
	/** Empty where the note goes on from the one before it. */
	title: string;
	body: string;
}

export interface Intro {
	/** The lesson's id (lessons.ts). */
	id: string;
	/** The page's heading: what the lesson lets you say. */
	title: string;
	/**
	 * The page's title in search results and the browser tab, in the words
	 * someone would search for: the topic's grammatical name and "Ukrainian".
	 * The heading on the page, "Going on foot or by transport", has neither.
	 */
	searchTitle: string;
	/**
	 * The heading in Ukrainian, for the Ukrainian interface (2026-12-21): the
	 * text stays English, but a Ukrainian page that named its lessons in
	 * English read as untranslated, in lists, links and buttons alike.
	 */
	titleUk: string;
	/** The pattern in a line, as the index of grammar points lists it. */
	pattern: string;
	/** A short example for the index, marked as the text is. */
	example: string;
	lead: string;
	notes: readonly Note[];
	/**
	 * The CEFR level of the point's core rule, from the 2024 State Standard of
	 * Ukrainian as a foreign language (LEVEL_SOURCE), where its case and
	 * preposition lists name it. A later part of the point is named in
	 * `levelNote`: до + genitive is A2 in a point that starts at A1.
	 */
	level: Level;
	/** The Standard does not list it (it has no list of verbs and their cases): a judgement from the levels around it. */
	levelEstimated?: boolean;
	levelNote?: string;
	/** One or two public pages that state the rule, for checking it and reading on. */
	sources: readonly Source[];
	/** How many notes come before the examples; the rest come after. None by default. */
	notesFirst?: number;
}

/** The page before the verbs' patterns, with a lesson of its own (endings.ts). */
export { PRESENT_TENSE };

const note = (title: string, body: string): Note => ({ title, body });

const PRESENT_NOTE = note(
	'The verb changes too',
	'The rules here give the verb in the я form, as {дивл[ю]ся} or {чека[ю]}. In the sentences its ending depends on who does it: {ти дивишся}, {вони чекають}. The page on the present tense shows how.'
);

/**
 * The references each page cites: public grammar pages a learner can read on
 * (Read Ukrainian!, Ukrainian Lessons, Wiktionary, Wikipedia). Each was opened
 * and checked against the page that cites it on 2026-11-18. Nothing is copied
 * from them; they are named so a rule can be checked.
 */
const SOURCES = {
	'euphony': { title: 'Ukrainian Lessons: у and в, з, із and зі', url: 'https://www.ukrainianlessons.com/euphony-in-ukrainian/' },
	'wikt-u': { title: 'Wiktionary: у', url: 'https://en.wiktionary.org/wiki/у' },
	'ru16-6': { title: 'Read Ukrainian! 16.6: Places and cases', url: 'https://ukrainianlanguage.org.uk/read/unit16/page16-6.htm' },
	'ul-acc': { title: 'Ukrainian Lessons: The accusative case', url: 'https://www.ukrainianlessons.com/accusativecase/' },
	'ru7-4': { title: 'Read Ukrainian! 7.4: The accusative', url: 'https://ukrainianlanguage.org.uk/read/unit07/page7-4.htm' },
	'ul-prep': { title: 'Ukrainian Lessons: Prepositions and cases', url: 'https://www.ukrainianlessons.com/prepositions-cases/' },
	'ul-gen': { title: 'Ukrainian Lessons: 10 uses of the genitive case', url: 'https://www.ukrainianlessons.com/genitive-case/' },
	'wikt-nemaie': { title: 'Wiktionary: немає', url: 'https://en.wiktionary.org/wiki/немає' },
	'wp-grammar': { title: 'Wikipedia: Ukrainian grammar', url: 'https://en.wikipedia.org/wiki/Ukrainian_grammar' },
	'ul-money': { title: 'Ukrainian Lessons: гривня, гривні, гривень', url: 'https://www.ukrainianlessons.com/ukrainian-currency/' },
	'ru16-4': { title: 'Read Ukrainian! 16.4: Cases with prepositions (1)', url: 'https://ukrainianlanguage.org.uk/read/unit16/page16-4.htm' },
	'wp-loc': { title: 'Вікіпедія: Місцевий відмінок', url: 'https://uk.wikipedia.org/wiki/Місцевий_відмінок' },
	'ru16-5': { title: 'Read Ukrainian! 16.5: Cases with prepositions (2)', url: 'https://ukrainianlanguage.org.uk/read/unit16/page16-5.htm' },
	'wikt-chekaty': { title: 'Wiktionary: чекати', url: 'https://en.wiktionary.org/wiki/чекати' },
	'wikt-na': { title: 'Wiktionary: на', url: 'https://en.wiktionary.org/wiki/на' },
	'ru14-7': { title: 'Read Ukrainian! 14.7: Verbs and cases', url: 'https://ukrainianlanguage.org.uk/read/unit14/page14-7.htm' },
	'wikt-korystuvatysia': { title: 'Wiktionary: користуватися', url: 'https://en.wiktionary.org/wiki/користуватися' },
	'wikt-diakuvaty': { title: 'Wiktionary: дякувати', url: 'https://en.wiktionary.org/wiki/дякувати' },
	'ru7-5': { title: 'Read Ukrainian! 7.5: The dative', url: 'https://ukrainianlanguage.org.uk/read/unit07/page7-5.htm' },
	'wikt-hraty': { title: 'Wiktionary: грати', url: 'https://en.wiktionary.org/wiki/грати' },
	'wikt-zustrichatysia': { title: 'Wiktionary: зустрічатися', url: 'https://en.wiktionary.org/wiki/зустрічатися' },
	'wikt-sumuvaty': { title: 'Wiktionary: сумувати', url: 'https://en.wiktionary.org/wiki/сумувати' },
	'wikt-stezhyty': { title: 'Wiktionary: стежити', url: 'https://en.wiktionary.org/wiki/стежити' },
	'dobra-27-1': { title: 'Dobra Forma 27.1: Introduction to verbal aspect', url: 'https://opentext.ku.edu/dobraforma/chapter/27-1-introduction-to-verbal-aspect-prefixed-perfective-verbs/' },
	'dobra-27-3': { title: 'Dobra Forma 27.3: Other types of aspectual pairs', url: 'https://opentext.ku.edu/dobraforma/chapter/27-3-verbal-aspect-other-types-of-aspectual-pairs/' },
	'dobra-28-1': { title: 'Dobra Forma 28.1: іти and їхати', url: 'https://opentext.ku.edu/dobraforma/chapter/28-1-verbs-of-motion-%D1%96%D1%82%D0%B8-%D1%97%D1%85%D0%B0%D1%82%D0%B8/' },
	'dobra-28-2': { title: 'Dobra Forma 28.2: ходити and їздити', url: 'https://opentext.ku.edu/dobraforma/chapter/28-2-verbs-of-motion-%D1%85%D0%BE%D0%B4%D0%B8%D1%82%D0%B8-%D1%97%D0%B7%D0%B4%D0%B8%D1%82%D0%B8/' },
	'dobra-24-1': { title: 'Dobra Forma 24.1: Past tense of verbs', url: 'https://opentext.ku.edu/dobraforma/chapter/24-1-past-tense-of-verbs/' },
	'dobra-27-4': { title: 'Dobra Forma 27.4: Verbal aspect (future tense)', url: 'https://opentext.ku.edu/dobraforma/chapter/27-4-verbal-aspect-future-tense/' },
	'dobra-29-1': { title: 'Dobra Forma 29.1: Imperatives (читай type)', url: 'https://opentext.ku.edu/dobraforma/chapter/29-1-imperatives-%D1%87%D0%B8%D1%82%D0%B0%D0%B9-type/' },
	'dobra-29-3': { title: 'Dobra Forma 29.3: Imperatives (other forms and exceptions)', url: 'https://opentext.ku.edu/dobraforma/chapter/29-3-imperatives-other-forms-and-exceptions/' },
	'dobra-21-3': { title: 'Dobra Forma 21.3: Other first conjugation verbs', url: 'https://opentext.ku.edu/dobraforma/chapter/21-3/' },
	'dobra-1-1': { title: 'Dobra Forma 1.1: Gender of nouns', url: 'https://opentext.ku.edu/dobraforma/chapter/1-1/' },
	'dobra-2': { title: 'Dobra Forma 2.1: Regular plural nouns', url: 'https://opentext.ku.edu/dobraforma/chapter/2-1/' },
	'dobra-3-1': { title: 'Dobra Forma 3.1: Vocative case, feminine nouns', url: 'https://opentext.ku.edu/dobraforma/chapter/3-1/' },
	'dobra-3-2': { title: 'Dobra Forma 3.2: Vocative case, masculine nouns', url: 'https://opentext.ku.edu/dobraforma/chapter/3-2/' },
	'dobra-5-1': { title: 'Dobra Forma 5.1: Inanimate nouns as direct objects', url: 'https://opentext.ku.edu/dobraforma/chapter/5-1/' },
	'dobra-8-1': { title: 'Dobra Forma 8.1: Accusative case of animate nouns', url: 'https://opentext.ku.edu/dobraforma/chapter/8-1/' },
	'dobra-13-3': { title: 'Dobra Forma 13.3: Personal pronouns after prepositions', url: 'https://opentext.ku.edu/dobraforma/chapter/13-3/' },
	'dobra-15-1': { title: 'Dobra Forma 15.1: Personal pronouns, dative', url: 'https://opentext.ku.edu/dobraforma/chapter/15-1/' },
	'dobra-12-1': { title: 'Dobra Forma 12.1: Possessive pronouns', url: 'https://opentext.ku.edu/dobraforma/chapter/12-1/' },
	'ru18-4': { title: 'Read Ukrainian! 18.4: Possessive pronouns', url: 'https://www.ukrainianlanguage.org.uk/read/unit18/page18-4.htm' },
	'dobra-20-1': { title: 'Dobra Forma 20.1: Comparative degree of adjectives', url: 'https://opentext.ku.edu/dobraforma/chapter/20-1' },
	'ru9-5': { title: 'Read Ukrainian! 9.5: Comparative and superlative degrees', url: 'https://ukrainianlanguage.org.uk/read/unit09/page9-5.htm' },
	'ru4-7': { title: 'Read Ukrainian! 4.7: The future imperfective', url: 'https://ukrainianlanguage.org.uk/read/unit04/page4-7.htm' },
	'dobra-28-3': { title: 'Dobra Forma 28.3: піти, прийти, поїхати, приїхати', url: 'https://opentext.ku.edu/dobraforma/chapter/28-3-verbs-of-motion-%D0%BF%D1%96%D1%82%D0%B8-%D0%BF%D1%80%D0%B8%D0%B9%D1%82%D0%B8-%D0%BF%D0%BE%D1%97%D1%85%D0%B0%D1%82%D0%B8-%D0%BF%D1%80%D0%B8%D1%97/' },
	'ul-prefixes': { title: 'Ukrainian Lessons: Verb prefixes', url: 'https://www.ukrainianlessons.com/ukrainian-verb-prefixes/' },
	'ru18-6': { title: 'Read Ukrainian! 18.6: Relative pronouns', url: 'https://ukrainianlanguage.org.uk/read/unit18/page18-6.htm' },
	'ru14-4': { title: 'Read Ukrainian! 14.4: Further conditions', url: 'https://ukrainianlanguage.org.uk/read/unit14/page14-4.htm' },
	'ru8-5': { title: 'Read Ukrainian! 8.5: The conditional', url: 'https://ukrainianlanguage.org.uk/read/unit08/page8-5.htm' },
	'ru19-3': { title: 'Read Ukrainian! 19.3: Subordinating conjunctions', url: 'https://ukrainianlanguage.org.uk/read/unit19/page19-3.htm' },
	'wikt-shchob': { title: 'Wiktionary: щоб', url: 'https://en.wiktionary.org/wiki/щоб' },
	'ru17-7': { title: 'Read Ukrainian! 17.7: Participles', url: 'https://ukrainianlanguage.org.uk/read/unit17/page17-7.htm' },
	'ru12-3': { title: 'Read Ukrainian! 12.3: More about gerunds', url: 'https://ukrainianlanguage.org.uk/read/unit12/page12-3.htm' },
	'wp-transgressive': { title: 'Wikipedia: Transgressive', url: 'https://en.wikipedia.org/wiki/Transgressive_(linguistics)' },
	'ru8-2': { title: 'Read Ukrainian! 8.2: Form of the past imperfective', url: 'https://ukrainianlanguage.org.uk/read/unit08/page8-2.htm' },
	'dobra-16-1': { title: 'Dobra Forma 16.1: Adjectives, gender and number', url: 'https://opentext.ku.edu/dobraforma/chapter/16-1/' },
	'ru9-3': { title: 'Read Ukrainian! 9.3: Case endings of adjectives', url: 'https://www.ukrainianlanguage.org.uk/read/unit09/page9-3.htm' },
	'ul-tomu': { title: 'Ukrainian Lessons: тому and тому що', url: 'https://www.ukrainianlessons.com/tomu-and-tomu-shcho/' },
	'ul-svii': { title: 'Ukrainian Lessons: твій and свій', url: 'https://www.ukrainianlessons.com/reflexive-possessive-pronoun/' },
	'ul-negation': { title: 'Ukrainian Lessons: Double negatives', url: 'https://www.ukrainianlessons.com/negation-in-ukrainian/' },
	'ru18-7': { title: 'Read Ukrainian! 18.7: Indefinite and other pronouns', url: 'https://ukrainianlanguage.org.uk/read/unit18/page18-7.htm' },
	'wikt-piat': { title: 'Wiktionary: п’ять', url: 'https://en.wiktionary.org/wiki/п%27ять' },
	'ru10-3': { title: 'Read Ukrainian! 10.3: The first conjugation', url: 'https://ukrainianlanguage.org.uk/read/unit10/page10-3.htm' },
	'ru10-4': { title: 'Read Ukrainian! 10.4: The second conjugation', url: 'https://ukrainianlanguage.org.uk/read/unit10/page10-4.htm' },
} satisfies Record<string, Source>;

export const INTROS: readonly Intro[] = [
	{
		id: 'where',
		level: 'A1',
		sources: [SOURCES['euphony'], SOURCES['wikt-u']],
		title: 'Where something is: у and на',
		searchTitle: 'Ukrainian locative case with у and на: where something is',
		titleUk: 'Де щось є: у і на',
		pattern: 'у / на + locative',
		example: '{у міст[і]}, {на стол[і]}',
		lead: 'To say where something is, use у (в) or на with the locative case: {у міст[і]}, {на стол[і]}. Use у for inside something, and на for on a surface, and for open places and events.',
		notes: [
			note(
				'у or в?',
				'They mean the same, and the choice is for sound. в usually comes after a vowel: {Вона в місті}. у comes after a consonant, and at the start of a sentence before a consonant: {Він у місті}. Before в or ф, and before clusters such as льв, св and тв, у is used either way: {Вона у Франції}, {Вона у Львові}.'
			),
			note(
				'на for places you go to do something',
				'Many places and events take на where English says at or in: {на робот[і]}, {на пошт[і]}, {на концерт[і]}.'
			)
		]
	},
	{
		id: 'where-to',
		level: 'A1',
		levelNote: 'до + genitive: A2.',
		sources: [SOURCES['ru16-6'], SOURCES['ul-acc']],
		title: 'Where something goes: у, на and до',
		searchTitle: 'Ukrainian prepositions of direction: у, на and до',
		titleUk: 'Куди йдемо: у, на і до',
		pattern: 'у / на + accusative; до + genitive',
		example: '{у школ[у]}, {до школ[и]}',
		lead: 'To say where something goes, use у (в) or на with the accusative case: {у школ[у]}, {на робот[у]}. до takes the genitive and means to, as far as, or to a person: {до школ[и]}, {до Києв[а]}, {до лікар[я]}.',
		notes: [
			note(
				'де? or куди?',
				'The same у and на answer two questions. де? (where?) takes the locative: {у міст[і]}. куди? (where to?) takes the accusative: {у місто}.'
			),
			note(
				'Many words do not change',
				'Masculine and neuter things keep their dictionary form in the accusative: {у місто}, {на стіл}. Feminine words in -а or -я change: {на робот[у]}.'
			),
			note(
				'After sitting down and hanging up',
				'With на both cases are said, and both count as right in practice: {сісти на лавк[у]} and {на лавц[і]}, {повісити на стін[у]} and {на стін[і]}.'
			)
		]
	},
	{
		id: 'who-whom',
		level: 'A1',
		sources: [SOURCES['ru7-4'], SOURCES['ul-acc']],
		title: 'Who does what to whom',
		searchTitle: 'Ukrainian accusative case: who does what to whom',
		titleUk: 'Хто кого бачить: знахідний',
		pattern: 'the one acted on takes the accusative',
		example: '{собак[у] бачить кіт}',
		lead: 'Ukrainian word order is free, so the ending shows who does what, not the order. The one the action is done to takes the accusative: {Собак[у] бачить кіт} means the cat sees the dog.',
		notes: [
			note(
				'Which words change',
				'Feminine words in -а or -я change: {мама → мам[у]}. Masculine living beings take -а or -я: {кіт → кот[а]}. Masculine things keep their form: {стіл}.'
			)
		]
	},
	{
		id: 'verb-stems',
		level: 'A1',
		levelNote: '{казати}: A2.',
		sources: [SOURCES['dobra-21-3'], SOURCES['ru10-3']],
		title: 'I write, I live: пишу, живу',
		searchTitle: 'Ukrainian verbs писати, жити, йти, хотіти: пишу, живу',
		titleUk: 'Я пишу, я живу: особлива основа',
		pattern: 'a stem of its own + -у, -еш, -е…',
		example: '{я пиш[у]}, {ти жив[еш]}',
		lead: 'Some very common verbs do not keep the stem you see in the dictionary: {писати → я пиш[у]}, {жити → я жив[у]}. Learn the {я} form together with the verb. The other persons keep its stem and take {[-еш]}, {[-е]}, {[-емо]}, {[-ете]}, {[-уть]}.',
		notes: [
			note(
				'The last consonant changes',
				'{с → ш}: {писати → я пиш[у]}. {з → ж}: {казати → я каж[у]}, {різати → я ріж[у]}. {г → ж}: {могти → я мож[у]}. {т → ч}: {хотіти → я хоч[у]}. {к → ч}: {плакати → я плач[у]}. It changes for every person, not only for {я}: {ти пиш[еш]}, {вони пиш[уть]}.'
			),
			note(
				'A stem to learn',
				'{жити → я жив[у]}, {йти → я йд[у]}, {їхати → я їд[у]}, {брати → я бер[у]}. {нести} keeps its stem: {я нес[у]}.'
			),
			note(
				'йти or іти',
				'It is one verb with two spellings: usually {йти} after a vowel, {я йду}, and {іти} after a consonant, {він іде}.'
			),
			note(
				'A short form of ми',
				'You will also hear {ми пишем}, {ми живем} without the last {о}. In writing, {ми пишемо} is the safe choice.'
			)
		]
	},
	{
		id: 'noun-gender',
		level: 'A1',
		levelNote: 'Nouns whose ending does not show it: A2.',
		sources: [SOURCES['dobra-1-1'], SOURCES['wp-grammar']],
		title: 'The gender of nouns: він, вона, воно',
		searchTitle: 'Ukrainian noun gender: masculine, feminine, neuter endings',
		titleUk: 'Рід іменників: він, вона, воно',
		pattern: 'consonant: він; -а, -я: вона; -о, -е: воно',
		example: '{книга: [вона]}, {ц[я] книга}',
		lead: 'Every Ukrainian noun is masculine, feminine or neuter, things as well as people. So a book is {[вона]} (she) and a phone is {[він]} (he). The ending usually tells you, and the words beside the noun follow it: {ц[ей] телефон}, {ц[я] книга}, {ц[е] місто}.',
		notes: [
			note(
				'By the ending',
				'A consonant or {-й}: masculine ({телефон}, {чай}). {-а} or {-я}: mostly feminine ({книга}, {пісня}). {-о} or {-е}: mostly neuter ({місто}, {море}). In the plural there is no gender: {вони}, {ц[і]}.'
			),
			note(
				'Ending in -ь',
				'These can be either, so learn them one by one. Masculine: {день}, {олівець}, {вчитель}. Feminine: {сіль}, {осінь}, {тінь}. Some feminine nouns end in a consonant: {ніч}, {подорож}, {піч}.'
			),
			note(
				'Men in -о and -а',
				'A word for a man is masculine whatever its ending: {тато}, {дядько}, {Микола}.'
			),
			note(
				'Neuter in -я',
				'Nouns in {-ння} and nearly all in {-ття} are neuter: {питання}, {життя}. So are {ім’я} (name), {волосся} (hair) and the young of animals: {кошеня}, {теля}. But {стаття} (article) and {сім’я} (family) are {[вона]}.'
			),
			note(
				'Only plural',
				'{двері} (door), {гроші} (money), {окуляри} (glasses), {ножиці} (scissors) and {штани} (trousers) are always {вони}.'
			),
			note(
				'це that does not change',
				'In This is my bag, {це} stays the same for every noun: {Це моя сумка}. It follows the noun only when it stands with it: {ц[я] сумка нова}, this bag is new.'
			)
		]
	},
	{
		id: 'plurals',
		level: 'A1',
		sources: [SOURCES['dobra-2'], SOURCES['wp-grammar']],
		title: 'More than one: книги, міста, друзі',
		searchTitle: 'Ukrainian plural nouns: endings -и, -і, -ї, -а, -я',
		titleUk: 'Множина: книги, міста, друзі',
		pattern: '-и, -і or -ї; neuter -а, -я',
		example: '{книг[и]}, {ключ[і]}, {міст[а]}',
		lead: 'To say more than one, change the ending. Most masculine and feminine nouns take {[-и]} or {[-і]}: {книга → книг[и]}, {ключ → ключ[і]}. Most neuter nouns take {[-а]} or {[-я]}: {місто → міст[а]}, {море → мор[я]}.',
		notes: [
			note(
				'-и, -і or -ї',
				'{[-и]} after a hard consonant: {парк → парк[и]}, {газета → газет[и]}. {[-і]} for most nouns in {-ь} or {-я}, and after {ж}, {ч}, {ш}, {щ}: {пісня → пісн[і]}, {ключ → ключ[і]}. {[-ї]} for nouns in {-й} or {-ія}: {музей → музе[ї]}, {станція → станці[ї]}.'
			),
			note(
				'A vowel changes or drops out',
				'{і} often becomes {о} or {е}: {стіл → стол[и]}, {ніч → ноч[і]}, {річ → реч[і]}. An {е} or {о} in the last syllable often drops out: {день → дн[і]}, {хлопець → хлопц[і]}, {будинок → будинк[и]}.'
			),
			note(
				'To learn whole',
				'{людина → [люди]}, {дитина → [діти]}, {друг → [друзі]}, {око → [очі]}. Also {ім’я → [імена]} and {кошеня → [кошенята]}.'
			),
			note(
				'The stress can move',
				'{пі́сня} but {пісні́}, {мі́сто} but {міста́}, {вікно́} but {ві́кна}. A word’s page shows it.'
			),
			note(
				'No change',
				'Nouns in {-ння} look the same: {питання} is question and questions. Borrowed nouns such as {кафе}, {метро} and {таксі} never change.'
			),
			note(
				'After numbers',
				'After 2, 3 and 4 the noun looks like this plural ({дві книги}), but after 5 it takes another form: {п’ять книг}. That has a lesson of its own.'
			)
		]
	},
	{
		id: 'objects',
		level: 'A1',
		sources: [SOURCES['dobra-5-1'], SOURCES['dobra-8-1']],
		title: 'What you eat, read and see: п’ю каву',
		searchTitle: 'Ukrainian accusative objects: п’ю каву, бачу брата',
		titleUk: 'Що і кого: п’ю каву, бачу брата',
		pattern: '-а → -у, -я → -ю; a man takes -а, -я',
		example: '{п’ю кав[у]}, {бачу брат[а]}',
		lead: 'The thing you drink, read or see takes the accusative, with no preposition. Look for one change, in feminine nouns: {-а} becomes {[-у]} and {-я} becomes {[-ю]}. {Я п’ю кав[у]}, {я співаю пісн[ю]}. Other things stay as they are: {я п’ю чай}, {я п’ю молоко}, {я маю питання}.',
		notes: [
			note(
				'People and animals',
				'A man or a male animal takes {[-а]} or {[-я]}: {я бачу брат[а]}, {я знаю вчител[я]}, {я кличу кот[а]}. Women follow the rule for {-а} and {-я}: {я бачу сестр[у]}, {бабус[ю]}.'
			),
			note(
				'Feminine nouns with no -а',
				'They stay as they are: {я люблю осінь}, {я купую сіль}.'
			),
			note(
				'Some things take -а too',
				'You will hear {я пишу листа} beside {я пишу лист}. Both are right. It happens with a few masculine things, often in everyday speech.'
			),
			note(
				'With “not”',
				'After {не} the thing often takes the genitive: {я п’ю каву}, but {я не п’ю кав[и]}. {Я не п’ю каву} is said too.'
			),
			note(
				'More than one',
				'Things look like their plural: {я читаю книг[и]}. People take the genitive plural: {я бачу друз[ів]}.'
			)
		]
	},
	{
		id: 'pronouns',
		level: 'A1',
		levelNote: 'Him, her and them, and with me ({зі мною}): A2.',
		sources: [SOURCES['dobra-13-3'], SOURCES['dobra-15-1']],
		title: 'Me, to me, with me: мене, мені, мною',
		searchTitle: 'Ukrainian pronouns in cases: мене, мені, у мене, зі мною',
		titleUk: 'Мене, мені, мною: особові займенники',
		pattern: 'я: мене, мені, мною; він: його, йому, ним',
		example: '{він бачить [мене]}, {у [нього] є брат}',
		lead: 'I, you and he change with the case, as they do in English: I see him, he sees me. Ukrainian has more forms, and four sets cover most of what you say: {він бачить [мене]} (he sees me), {він пише [мені]} (he writes to me), {у [мене] є час} (I have time), {він іде зі [мною]} (he is going with me).',
		notes: [
			note(
				'н- after a preposition',
				'Him, her and them begin with {н} after a preposition: {я бачу [його]}, but {у [нього] є брат}. {я бачу [її]}, but {я йду до [неї]}. {я бачу [їх]}, but {це для [них]}. The forms after {з} have it always: {[ним]}, {[нею]}, {[ними]}.'
			),
			note(
				'The stress moves',
				'{мене́} and {тебе́}, but after a preposition {у ме́не}, {до те́бе}.'
			),
			note(
				'It',
				'A thing takes the pronoun of its gender: {Де сумка? Я шукаю [її]}. {воно} has the same forms as {він}.'
			),
			note(
				'зі мною',
				'Before {мною}, {з} becomes {зі}: {зі [мною]}, but {з [тобою]}.'
			),
			note(
				'I have, I like, I am 20',
				'Three everyday phrases use these forms where English has I: {у [мене] є} (I have), {[мені] подобається} (I like), {[мені] двадцять років} (I am twenty).'
			),
			note(
				'його as his',
				'{його} and {її} are also his and her, and then they never take {н}: {у [його] брата}, at his brother’s, but {у [нього]}, at his place.'
			)
		]
	},
	{
		id: 'possessives',
		level: 'A1',
		sources: [SOURCES['dobra-12-1'], SOURCES['ru18-4']],
		title: 'My, your, his, her: мій, твій, його, її',
		searchTitle: 'Ukrainian possessives: мій, твій, наш, його, її',
		titleUk: 'Чиє це: мій, твій, його, її',
		pattern: 'мій, моя, моє, мої by the thing; його, її by the owner',
		example: '{м[оя] сестра}, {[його] сестра}',
		lead: 'My, your and our take their ending from the thing owned: {м[ій] телефон}, {м[оя] сестра}, {м[оє] місто}, {м[ої] друзі}. It does not matter whether you are a man or a woman. His and her go by the owner and never change: {[його] сестра} is his sister, {[її] брат} is her brother.',
		notes: [
			note(
				'твій or ваш',
				'Both are your. {твій} is for someone you call {ти}, {ваш} for several people or for someone you call {ви}: {Як тв[оє] ім’я?} to a child, {Як ва[ше] ім’я?} to a stranger.'
			),
			note(
				'Their',
				'{їхній} goes by the thing, as {мій} does: {їхн[ій] будинок}, {їхн[я] квартира}, {їхн[і] діти}. You will also meet {їх}, which never changes: {їх будинок}.'
			),
			note(
				'Often left out',
				'Where it is clear whose it is, Ukrainian usually says nothing: {Я люблю маму} is I love my mum, {Де тато?} can be Where is your dad?'
			),
			note(
				'His own: свій',
				'When the owner is the subject of the same clause and the thing is not, Ukrainian says {свій}: {Він любить свою сестру} is He loves his own sister. {Він любить його сестру} is about another man’s sister.'
			),
			note(
				'In other cases',
				'{мій}, {твій}, {наш}, {ваш} and {їхній} change like adjectives: {я бачу мо[ю] сестру}, {я бачу мо[го] брата}. {його} and {її} stay as they are: {я бачу його сестру}.'
			)
		]
	},
	{
		id: 'calling-people',
		level: 'A1',
		levelNote: 'With a changed consonant ({друже}): B1.',
		sources: [SOURCES['dobra-3-1'], SOURCES['dobra-3-2']],
		title: 'Calling someone by name: Олено, Андрію, пане Іване',
		searchTitle: 'Ukrainian vocative: names, мамо, пане Іване',
		titleUk: 'Звертання: Олено, Андрію, пане Іване',
		pattern: '-а → -о; -я → -ю, -є; a man’s name takes -е, -у, -ю',
		example: '{Привіт, Олен[о]}!, {пан[е] Іван[е]}',
		lead: 'When you greet someone, thank them or call them, their name changes: {Олена}, but {Привіт, Олен[о]}! This is the vocative case. Family words and polite titles change too: {мам[о]}, {тат[у]}, {пан[е] Іван[е]}. A comma sets the name off from the rest.',
		notes: [
			note(
				'To them, or about them',
				'Only the name of the person you speak to changes. {Олен[о], ти де?} is said to Olena. {Олен[а] вдома} is said about her, so her name stays as it is.'
			),
			note(
				'Names in -а and -я',
				'{-а} becomes {[-о]}: {Оксан[о]}, and a man’s name does the same, {Микол[о]}. {-я} becomes {[-ю]} after a consonant in short and fond names, {Ол[ю]}, {бабус[ю]}, and usually {[-є]} after a vowel, {Марі[є]}, {Зо[є]}. {Ілля} goes its own way: {Ілл[е]}.'
			),
			note(
				'Men’s names',
				'Most take {[-е]}: {Тарас[е]}, {Іван[е]}. {-й} and {-ь} become {[-ю]}: {Андрі[ю]}, {Васил[ю]}, and also {Ігор → Ігор[ю]}. Names in {-о} take {[-е]}, {Петро → Петр[е]}, but those in {-ко} take {[-у]}, {Марко → Марк[у]}. So do {тат[у]}, {син[у]} and {синок → синк[у]}. A doctor is {пан[е] лікар[ю]}.'
			),
			note(
				'пане, пані',
				'With a stranger, a teacher or a client, put {пан[е]} before a man’s first name or job and {пані} before a woman’s. {пані} never changes, but the word after it does: {пані Олен[о]}, {пан[е] доктор[е]}. English has no real match for this. Mr Ivan is only the nearest. A schoolteacher is often called by first name and patronymic, and both change: {Олен[о] Петрівн[о]}.'
			),
			note(
				'Friends',
				'In a few common words the consonant changes: {друг → дру[же]} (friend), {хлопець → хлоп[че]} (boy). Several people are called by the plain plural: {Друз[і]}!'
			),
			note(
				'Names from other languages',
				'Most men’s names that end in a consonant change like {Іван}: {Том → Том[е]}. After {-к}, {-г} or {-х} the ending is {[-у]}: {Джек → Джек[у]}. A woman’s name that ends in a consonant usually stays as it is: {Привіт, Кармен!} The page on your name in Ukrainian shows how to greet you.'
			)
		]
	},
	{
		id: 'comparisons',
		level: 'A2',
		levelNote: 'Than ({за}, {ніж}): B1.',
		sources: [SOURCES['dobra-20-1'], SOURCES['ru9-5']],
		title: 'Bigger, better, best: більший, кращий, найкращий',
		searchTitle: 'Ukrainian comparatives: більший, кращий, найкращий',
		titleUk: 'Ступені порівняння: більший, кращий, найкращий',
		pattern: '-іший, or a stem of its own; най- for the most',
		example: '{нов[іший]}, {най[більший]}',
		lead: 'To say newer or warmer, put -іш- before the ending of the adjective: {новий → нов[іший]}, {теплий → тепл[іший]}. To say newest or warmest, put {най-} in front of that: {[най]новіший}. The ending still goes by the noun: {нов[іша] книга}, {нов[іше] місто}.',
		notes: [
			note(
				'The common ones to know whole',
				'{великий → більший} (bigger), {маленький → менший} (smaller), {добрий → кращий} (better), {поганий → гірший} (worse).'
			),
			note(
				'Only -ш-, or a changed letter',
				'Some add -ш- without the і: {старий → старший}, {молодий → молодший}, {дешевий → дешевший}. In {короткий → коротший} and {довгий → довший} the end of the stem drops out, and in {високий → вищий}, {дорогий → дорожчий} and {близький → ближчий} it changes. Many are everyday words: {швидкий → швидший} (faster), {багатий → багатший} (richer).'
			),
			note(
				'Than',
				'{за} with the accusative, or {ніж} after a comma, which here leaves the dictionary form: {Брат вищий за мен[е]}, {Брат вищий, ніж я}. Both mean My brother is taller than me. You will also meet {від} with the genitive: {вищий від мене}.'
			),
			note(
				'старший or старіший',
				'{старший} is said of people: {старша сестра} is an older sister. For things it is usually {старіший}: {старіший будинок}.'
			),
			note(
				'Much bigger, more and less',
				'{набагато більший} is much bigger. {менш цікавий} is less interesting. {більш цікавий} is right too, but never {більш} with a form in -іший.'
			)
		]
	},
	{
		id: 'adjectives',
		level: 'A1',
		sources: [SOURCES['dobra-16-1'], SOURCES['ru9-3']],
		title: 'Adjectives and their nouns: новий, нова, нове',
		searchTitle: 'Ukrainian adjective endings: новий, нова, нове, нові',
		titleUk: 'Прикметники з іменниками: новий, нова, нове',
		pattern: '-ий, -а, -е, -і, by the noun',
		example: '{нов[ий] телефон}, {нов[а] книга}',
		lead: 'An adjective takes its ending from its noun. The dictionary gives the masculine, {нов[ий]}: {нов[ий] телефон}, but {нов[а] книга}, {нов[е] місто}, and {нов[і] книги} for more than one, whatever the gender.',
		notes: [
			note(
				'Which gender is the noun?',
				'The end of the noun mostly tells. A consonant is usually masculine: {телефон}, {стіл}. -а or -я is usually feminine: {книга}, {кухня}. -о or -е is neuter: {місто}, {море}. Watch for {сіль} and {ніч}, which are feminine, and {питання} and {життя}, which are neuter. Words for men are masculine whatever they end in: {мій тато висок[ий]}. A word’s page gives its gender.'
			),
			note(
				'Soft adjectives: синій',
				'A small group ends in -ій and has softer endings: {син[ій] рюкзак} (a dark blue backpack), {син[я] сукня}, {син[є] небо}, {син[і] очі}. Many say when or where: {останній} (last), {літній} (summer), {домашній} (home).'
			),
			note(
				'After я бачу, я маю',
				'When the noun is in the accusative, the adjective changes too. Feminine -а becomes -у: {читаю нов[у] книгу}. A masculine noun for a person or an animal takes -ого: {бачу нов[ого] вчителя}. Other masculine nouns, and neuter ones, keep their form: {маю нов[ий] телефон}, {бачу нов[е] місто}.'
			),
			note(
				'',
				'Soft adjectives have -ю and -ього: {син[ю] сукню}, {давн[ього] друга}. With more than one thing nothing changes: {читаю нов[і] книги}. With more than one person it is -их: {бачу нов[их] друзів}.'
			),
			note(
				'Before the noun or after it',
				'The ending is the same in both places: {холодн[а] вода} is cold water, {вода холодн[а]} is the water is cold. The other cases have endings of their own, which a word’s page shows.'
			)
		]
	},
	{
		id: 'there-is-no',
		// The Standard names sentences with немає at B1 (4.4.1.1), though its A2
		// list already has one as an example of між
		level: 'B1',
		levelNote: 'Used in an A2 example: {Між друзями немає таємниць}.',
		sources: [SOURCES['ul-gen'], SOURCES['wikt-nemaie']],
		title: 'What is not there: немає',
		searchTitle: 'немає and the genitive in Ukrainian: what is not there',
		titleUk: 'Чого немає: родовий',
		pattern: 'немає + genitive',
		example: '{немає час[у]}',
		lead: 'To say that something is not there, or that you have none, use немає with the genitive case: {Тут немає вод[и]}, {У мене немає брат[а]}. With є (there is) the noun stays as the dictionary has it: {У мене є брат}.',
		notes: [
			note('нема', 'нема means the same and is a little more casual: {Нема час[у]}.'),
			note(
				'More than one',
				'Things that come in many take the genitive plural, as after 5 and up in the lesson on counting: {немає грош[ей]} (no money).'
			)
		]
	},
	{
		id: 'aspect',
		level: 'A2',
		levelEstimated: true,
		sources: [SOURCES['dobra-27-1'], SOURCES['dobra-27-3']],
		title: 'Going on or done: читати and прочитати',
		searchTitle: 'Ukrainian verb aspect: imperfective and perfective',
		titleUk: 'Процес чи результат: читати й прочитати',
		pattern: 'imperfective: going on, repeated; perfective: done, once',
		example: '{довго [читав]}, {нарешті [прочитав]}',
		lead: 'Most Ukrainian verbs come in pairs where English has one verb. The imperfective, {читати}, is for an action going on or repeated: {Він довго [читав]}. The perfective, {прочитати}, is for one that is done: {Він нарешті [прочитав] книжку}.',
		notes: [
			note(
				'Sometimes both are right',
				'{Я [читав] цю книжку} says only that you have read it at some time, and leaves open whether you got to the end; {Я [прочитав] цю книжку} says that you finished it. The practice asks only where a word in the sentence decides.'
			),
			note(
				'For two hours, in two hours',
				'{дві години} says how long it went on: {він [читав] дві години}. {за дві години} says how long it took to finish: {він [прочитав] книжку за дві години}.'
			),
			note(
				'How the pairs look',
				'Many perfectives add a prefix: {писати → [на]писати}, {робити → [з]робити}. Others change inside: {купувати → купити}, {забувати → забути}. A few are different words: {говорити → сказати}. A verb’s page names its partner, so learn the two together.'
			),
			note(
				'No perfective present',
				'What is going on now is always imperfective: {я читаю}. The same endings on a perfective mean the future: {я прочитаю} is I will read it, to the end. Something that will go on or be repeated takes {буду} and the imperfective: {щодня [буду читати]}.'
			)
		]
	},
	{
		id: 'motion',
		level: 'A2',
		levelEstimated: true,
		sources: [SOURCES['dobra-28-1'], SOURCES['dobra-28-2']],
		title: 'Going on foot or by transport: йти, ходити, їхати, їздити',
		searchTitle: 'Ukrainian verbs of motion: йти, ходити, їхати, їздити',
		titleUk: 'Дієслова руху: йти, ходити, їхати, їздити',
		pattern: 'on foot or by transport; one trip or how often',
		example: '{завтра [йду]}, {часто [ходжу]}',
		lead: 'English “go” does not say how you travel, or whether it is one trip or a habit. Ukrainian says both. On foot it is {йти} or {ходити}: {завтра я [йду]}, {я часто [ходжу]}. By car, bus, train, bike or horse it is {їхати} or {їздити}: {завтра я [їду]}, {я часто [їжджу]}.',
		notes: [
			note(
				'One trip, one way',
				'{йти} and {їхати} are for a trip under way or planned: {Дивись, він [іде] до нас}; {Завтра я [їду] до Києва}.'
			),
			note(
				'How often, skills and moving about',
				'{ходити} and {їздити} are for how often, never included: {Він ніколи не [їздить] на таксі}. They are also for a skill, {Я вмію [їздити] на велосипеді}, and for moving about in no one direction, {Вона [ходить] по кімнаті}. You will still hear {йти} with {щодня}, when each time is one trip one way: {Щодня о восьмій я [йду] на роботу}.'
			),
			note(
				'There and back',
				'In the past, {ходити} and {їздити} also tell of one visit, there and back: {Учора я [ходила] в кіно} is I went to the cinema yesterday, said by a woman.'
			),
			note(
				'Within a town',
				'For the theatre, a class or the doctor in your own town, {йти} and {ходити} are usual even if you take a bus: {Увечері ми [йдемо] до театру}. When you name the transport it is {їхати} or {їздити}: {Ми [їдемо] до театру автобусом}. For a trip to another town it is normally {їхати} or {їздити}.'
			),
			note(
				'Buses and rain',
				'A bus or a tram can itself {йти} or {ходити}: {Автобус [іде] до центру}. Rain is always {йти}, never {ходити}: {[Іде] дощ}.'
			),
			note(
				'Spelling',
				'{йти} and {іти} are one verb: usually {йти} after a vowel, {я [йду]}, {іти} after a consonant, {він [іде]}, or at the start of a sentence, {[Іде] дощ}. In the я form of the other two the consonants change: {ходити → я [ходжу]}, {їздити → я [їжджу]}.'
			)
		]
	},
	{
		id: 'with-from',
		level: 'A2',
		levelNote: 'від + genitive: B1.',
		sources: [SOURCES['ul-prep'], SOURCES['euphony']],
		title: 'With and from: з and від',
		searchTitle: 'Ukrainian prepositions з and від: with, from, out of',
		titleUk: 'З ким і звідки: з і від',
		pattern: 'з + instrumental or genitive; від + genitive',
		example: '{з друг[ом]}, {від мам[и]}',
		lead: 'з (із, зі) with the instrumental means together with: {з друг[ом]}. With the genitive it means out of or down from: {з міст[а]}. від takes the genitive for from a person or a starting point: {від мам[и]}.',
		notes: [
			note(
				'з, із or зі?',
				'з is the usual one. із comes between two consonants, and зі before з, с, ш or щ followed by another consonant: {зі школ[и]}, and in {зі мною}.'
			)
		]
	},
	{
		id: 'numbers',
		level: 'A2',
		sources: [SOURCES['wp-grammar'], SOURCES['ul-money']],
		title: 'Counting things',
		searchTitle: 'Ukrainian numbers with nouns: 1 книга, 2 книги, 5 книг',
		titleUk: 'Лічба',
		pattern: '1 · 2–4 · 5 and up decide the noun’s form',
		example: '{2 книг[и]}, {5 книг}',
		lead: 'The number decides the form of the noun. 1, 21, 31… take the dictionary form: {1 книга}. 2, 3 and 4 take the plural: {2 книг[и]}. 5 and above take the genitive plural: {5 книг}.',
		notes: [
			note(
				'11 to 14',
				'11, 12, 13 and 14 go with 5 and above, not with 1 to 4: {12 книг}, {14 студент[ів]}. It is the last number said that counts: {22 книг[и]}, {25 книг}.'
			)
		]
	},
	{
		id: 'for-about',
		level: 'A2',
		levelNote: 'про: A1; без, and за + accusative: B1.',
		sources: [SOURCES['ru16-4'], SOURCES['ul-prep']],
		title: 'For, without and about',
		searchTitle: 'Ukrainian prepositions для, без, про: for, without, about',
		titleUk: 'Для, без і про',
		pattern: 'для, без + genitive; про, за + accusative',
		example: '{без цукр[у]}, {про книг[у]}',
		lead: 'для (for) and без (without) take the genitive: {для теб[е]}, {без цукр[у]}. про (about) and за (for, in exchange for) take the accusative: {про книг[у]}, {за кав[у]}.',
		notes: [
			note(
				'за has two meanings',
				'With the accusative, за is what you pay or thank for: {дякую за кав[у]}. With the instrumental it means behind or beyond, as in the lesson on what is nearby: {за міст[ом]}.'
			)
		]
	},
	{
		id: 'before-after',
		level: 'A2',
		levelNote: 'через: B1; після is not listed in the Standard.',
		sources: [SOURCES['ul-prep'], SOURCES['ru16-4']],
		title: 'Before, after and across',
		searchTitle: 'Ukrainian після, перед, через: after, before, across',
		titleUk: 'Перед, після й через',
		pattern: 'після + genitive; перед + instrumental; через + accusative',
		example: '{після робот[и]}',
		lead: 'після (after) takes the genitive: {після робот[и]}. перед (before, in front of) takes the instrumental: {перед дом[ом]}. через takes the accusative and means across, or after a length of time: {через міст} (across the bridge), {через годин[у]} (in an hour).',
		notes: []
	},
	{
		id: 'around',
		level: 'A2',
		levelNote: 'серед: B1.',
		sources: [SOURCES['ul-prep'], SOURCES['wp-loc']],
		title: 'What is nearby',
		searchTitle: 'Ukrainian prepositions біля, за, між: what is nearby',
		titleUk: 'Що поруч',
		pattern: 'біля, серед + genitive; за, між + instrumental; по + locative',
		example: '{біля дом[у]}',
		lead: 'біля (by) and серед (among) take the genitive: {біля дом[у]}, {серед друз[ів]}. за (behind, beyond) and між (between) take the instrumental: {за міст[ом]} (out of town), {між нам[и]}. по (around, along) takes the locative: {по вулиц[і]}.',
		notes: [
			note(
				'за in set phrases',
				'за with the instrumental also says what something goes by: {за план[ом]} (according to plan), {за розклад[ом]} (by the timetable). And it says what you go to fetch: {іти за хліб[ом]} (to go for bread).'
			),
			note(
				'After hiding and sitting down',
				'Both cases are said, and both count as right in practice: {Він сховався за дерев[ом]} and {за дерев[о]}, he hid behind the tree. So are {сісти за столик} and {сісти за столиком}. For someone who was already hiding, only the instrumental fits: {Він ховався за дерев[ом]}.'
			)
		]
	},
	{
		id: 'above-below',
		level: 'A2',
		levelNote: 'під + accusative of motion: B2; проти is not listed in the Standard.',
		sources: [SOURCES['ru16-5'], SOURCES['ul-prep']],
		title: 'Above, below and against',
		searchTitle: 'Ukrainian над, під, проти: above, below, against',
		titleUk: 'Над, під і проти',
		pattern: 'над, під + instrumental; проти + genitive',
		example: '{під стол[ом]}',
		lead: 'над (above) and під (under) take the instrumental for where something is: {над стол[ом]}, {під стол[ом]}. проти (against) takes the genitive: {проти вітр[у]}.',
		notes: [
			note(
				'під for where something goes',
				'Asked куди? (where to?), під takes the accusative, as у and на do: {Кіт заліз під стіл}, the cat crawled under the table.'
			),
			note(
				'After hiding and sitting down',
				'Both cases are said, and both count as right in practice: {Я сховався під ліжк[ом]} and {під ліжк[о]}, I hid under the bed. So are {сісти під дерев[о]} and {сісти під дерев[ом]}.'
			),
			note(
				'під час is during',
				'In {під час}, the two words together mean during, and the noun after them is in the genitive: {під час урок[у]} (during the lesson). Here {під} does not mean under.'
			)
		]
	},
	{
		id: 'gov-na-acc',
		level: 'A2',
		levelEstimated: true,
		sources: [SOURCES['wikt-chekaty'], SOURCES['wikt-na']],
		title: 'Looking, waiting, hoping: на + accusative',
		searchTitle: 'Ukrainian verbs with на + accusative: дивитися, чекати',
		titleUk: 'Дивитися, чекати, сподіватися: на + знахідний',
		pattern: 'verb + на що? на кого?',
		example: '{дивлюся на мор[е]}',
		lead: 'Some verbs need на with the accusative where English says at, for or on: {дивлюся на мор[е]}, {чекаю на автобус}, {сподіваюся на допомог[у]}. Learn each verb together with its question, на що? or на кого?',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-ins',
		level: 'A2',
		sources: [SOURCES['ru14-7'], SOURCES['wikt-korystuvatysia']],
		title: 'Jobs, transport, hobbies: the instrumental',
		searchTitle: 'Ukrainian verbs with the instrumental: jobs, transport',
		titleUk: 'Робота, транспорт, захоплення: орудний',
		pattern: 'verb + чим? ким?',
		example: '{працюю лікар[ем]}',
		lead: 'These verbs take a noun in the instrumental with no preposition: {працюю лікар[ем]}, {їду автобус[ом]}, {користуюся телефон[ом]}. English needs as or by here, or nothing at all (use a phone); Ukrainian says it with the ending alone.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-gen',
		level: 'B1',
		levelNote: 'боятися, уникати and досягати are not listed in the Standard.',
		sources: [SOURCES['ru14-7']],
		title: 'Fear, need, avoiding: the genitive',
		searchTitle: 'Ukrainian verbs with the genitive: fear, need, avoiding',
		titleUk: 'Страх, потреба, уникання: родовий',
		pattern: 'verb + чого? кого?',
		example: '{боюся темряв[и]}',
		lead: 'These verbs take the genitive: {боюся темряв[и]}, {потребую допомог[и]}, {уникаю конфлікт[у]}. English mostly puts the noun straight after the verb (need help, avoid conflict), so the case is easy to miss.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-dat',
		level: 'A2',
		sources: [SOURCES['wikt-diakuvaty'], SOURCES['ru7-5']],
		title: 'Thanking, helping, liking: the dative',
		searchTitle: 'Ukrainian verbs with the dative: thanking, helping, liking',
		titleUk: 'Дякувати, допомагати, подобатися: давальний',
		pattern: 'verb + кому?',
		example: '{дякую мам[і]}',
		lead: 'These verbs take the dative, the case for the person something is given or said to: {дякую мам[і]}, {допомагаю сусід[ові]}, {пишу брат[ові]}.',
		notes: [
			note(
				'подобатися: “it pleases me”',
				'Ukrainian says that something pleases you. The one who likes it is in the dative and usually comes first: {Мен[і] подобається музика}, I like music.'
			),
			PRESENT_NOTE
		]
	},
	{
		id: 'gov-za-acc',
		level: 'B1',
		sources: [SOURCES['ru16-5']],
		title: 'Thanking and paying for: за + accusative',
		searchTitle: 'Ukrainian verbs with за + accusative: thanking, paying',
		titleUk: 'Дякувати й платити за щось: за + знахідний',
		pattern: 'verb + за що? за кого?',
		example: '{дякую за допомог[у]}',
		lead: 'за with the accusative follows verbs of thanking, paying, voting and worrying: {дякую за допомог[у]}, {плачу за квиток}, {хвилююся за син[а]}.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-u-na',
		level: 'A2',
		levelEstimated: true,
		sources: [SOURCES['wikt-hraty'], SOURCES['ru16-5']],
		title: 'Believing and playing: у and на',
		searchTitle: 'Ukrainian verbs with у and на: вірити, грати',
		titleUk: 'Вірити й грати: у і на',
		pattern: 'вірити у + accusative; грати у + accusative, на + locative',
		example: '{граю на гітар[і]}',
		lead: 'To believe in something, use вірити у (в) and the accusative: {вірю в перемог[у]}. To play a game, use грати у and the accusative: {граю у футбол}. To play an instrument, use грати на and the locative: {граю на гітар[і]}.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-na-who',
		level: 'B1',
		levelEstimated: true,
		sources: [SOURCES['ru16-5'], SOURCES['ru7-4']],
		title: 'Feelings towards someone: на + accusative',
		searchTitle: 'Ukrainian verbs with на + accusative: feelings, complaints',
		titleUk: 'Сердитися, скаржитися, покладатися: на + знахідний',
		pattern: 'verb + на кого?',
		example: '{серджуся на брат[а]}',
		lead: 'на with the accusative also follows verbs of feeling towards someone: {серджуся на брат[а]}, {ображаюся на друг[а]}, {скаржуся на шум}. Masculine people take -а or -я here.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-z-ins',
		level: 'A2',
		levelNote: 'погоджуватися з: B1.',
		sources: [SOURCES['wikt-zustrichatysia'], SOURCES['ul-prep']],
		title: 'Doing things with someone: з + instrumental',
		searchTitle: 'Ukrainian verbs with з + instrumental: with someone',
		titleUk: 'Разом із кимось: з + орудний',
		pattern: 'verb + з ким?',
		example: '{розмовляю з мам[ою]}',
		lead: 'Some verbs say what you do with someone. They take з and the instrumental: {розмовляю з мам[ою]}, {зустрічаюся з друг[ом]}, {погоджуюся з брат[ом]}.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-dat-more',
		level: 'B1',
		levelEstimated: true,
		sources: [SOURCES['ru14-7'], SOURCES['ru7-5']],
		title: 'Trusting, phoning, envying: more of the dative',
		searchTitle: 'More Ukrainian verbs with the dative: trusting, phoning',
		titleUk: 'Довіряти, дзвонити, заздрити: ще про давальний',
		pattern: 'verb + кому?',
		example: '{телефоную мам[і]}',
		lead: 'More verbs that take the dative: {довіряю лікар[еві]}, {телефоную мам[і]}, {заважаю сусід[ові]}. English says phone someone; Ukrainian phones to someone.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'gov-za-ins',
		level: 'B1',
		levelEstimated: true,
		sources: [SOURCES['wikt-sumuvaty'], SOURCES['wikt-stezhyty']],
		title: 'Missing and watching: за + instrumental',
		searchTitle: 'Ukrainian verbs with за + instrumental: сумувати, стежити',
		titleUk: 'Сумувати й стежити: за + орудний',
		pattern: 'verb + за ким? за чим?',
		example: '{сумую за дом[ом]}',
		lead: 'за with the instrumental follows verbs of missing and watching over: {сумую за дом[ом]}, {стежу за погод[ою]}, {наглядаю за дитин[ою]}.',
		notes: [PRESENT_NOTE]
	},
	{
		id: 'past-tense',
		level: 'A1',
		sources: [SOURCES['dobra-24-1'], SOURCES['ru8-2']],
		notesFirst: 1,
		title: 'The past tense: він читав, вона читала',
		searchTitle: 'Ukrainian past tense: читав, читала, читало, читали',
		titleUk: 'Минулий час: він читав, вона читала',
		pattern: 'stem + -в, -ла, -ло, -ли',
		example: '{він чита[в]}, {вона чита[ла]}',
		lead: 'In the past, a Ukrainian verb does not change for I, you or he. It changes for gender and number. Take off -ти and add {-в} for a man or a masculine noun, {-ла} for feminine, {-ло} for neuter and {-ли} for more than one: {він чита[в]}, {вона чита[ла]}, {вони чита[ли]}.',
		notes: [
			note(
				'One past for several in English',
				'{вона чита[ла]} is she read, she was reading and she has read. No word is needed for was, has or did. Where the difference matters, Ukrainian uses another verb, as the lesson on {читати} and {прочитати} shows.'
			),
			note(
				'I and you',
				'{я} and {ти} go by who is meant. A man says {я чита[в]}, a woman says {я чита[ла]}. {ви} always takes {-ли}, also when you are being polite to one person: {Пане Іване, ви чита[ли] газету?}'
			),
			note(
				'Things have a gender too',
				'The verb goes by the gender of the noun: {автобус бу[в]}, {кава бу[ла]}, {молоко бу[ло]}. Words for men are masculine even when they end in -о or -а: {тато чита[в]}, {Микола чита[в]}. {Дитина} (child) is feminine for a boy as well: {дитина спа[ла]}.'
			),
			note(
				'Verbs ending in -увати and -ся',
				'The -ва- that drops out in the present stays in the past: {я працюю}, but {я працюва[в]}. In verbs ending in -ся, the -ся stays at the end: {він диви[вся]}, {вона диви[лася]}. You will also meet the short -сь: {вона дивилась}.'
			),
			note(
				'Going: йшов, йшла',
				'{йти} (to be going) has a past of its own: {він й[шов]}, {вона й[шла]}, {вони й[шли]}. The verbs made from it follow: {піти} (to set off) gives {він пі[шов]}, {вона пі[шла]}. So do {прийти} (to come), {вийти} (to go out) and {знайти} (to find).'
			),
			note(
				'No -в for he',
				'A few common verbs have no {-в} in the masculine, and their vowel can change: {могти → він міг, вона могла}; {нести → він ніс, вона несла}. Learn the two forms together. {їсти} (to eat) loses its с: {він їв, вона їла}. A word’s page shows all its forms.'
			)
		]
	},
	{
		id: 'future-tense',
		level: 'A1',
		levelNote: 'One word for {буду читати}, {читатиму}: B1.',
		sources: [SOURCES['ru4-7'], SOURCES['dobra-27-4']],
		notesFirst: 1,
		title: 'The future: я буду читати, я прочитаю',
		searchTitle: 'Ukrainian future tense: буду читати, прочитаю',
		titleUk: 'Майбутній час: я буду читати, я прочитаю',
		pattern: 'буду + -ти; or a perfective with -ю, -єш, -є…',
		example: '{я [буду] читати}, {я прочита[ю]}',
		lead: 'Ukrainian has two ways to say what you will do. For something that will go on or be repeated, say {[буду]} and the verb in -ти: {я [буду] читати}. For something you will get done, take the perfective verb and give it the endings of the present: {я прочита[ю]}.',
		notes: [
			note(
				'Never both together',
				'{буду} goes only with verbs like {читати}, {робити} and {писати}, the imperfectives. Their partners {прочитати}, {зробити} and {написати} never take it: {я прочита[ю]}, not буду прочитати. Which of the two fits is practised in the lesson on {читати} and {прочитати}.'
			),
			note(
				'Will be',
				'On its own, {[буду]} means will be: {я [буду] вдома}, {погода [буде] гарна}. In the present there is usually no word for am, is or are, so {я вдома} becomes {я [буду] вдома}.'
			),
			note(
				'Going somewhere',
				'{піти} (to set off on foot), {прийти} (to come), {поїхати} (to go by transport) and {приїхати} (to arrive) take the endings of {буду}: {я пі[ду]}, {ти прий[деш]}, {ми пої[демо]}. So does {забути} (to forget): {я не забу[ду]}.'
			),
			note(
				'A stem of their own',
				'Some common verbs change before the ending and take -у, -еш, -е: {написати → я напиш[у], ти напиш[еш]}; {сказати → я скаж[у]}; {взяти → я візьм[у]}. A word’s page shows all its forms.'
			),
			note(
				'An extra л',
				'After б, в, м and п, verbs in -ити put in an л for {я} and {вони}: {я купл[ю]}, {вони купл[ять]}, but {ти куп[иш]}. In the same way {зробити} gives {я зробл[ю]}. Short verbs such as {пити} do not: {я п’[ю]}.'
			),
			note(
				'читатиму',
				'{я читатиму} is one word for {я [буду] читати} and means the same. It too is only for the imperfective. You will read and hear it often. The endings are {-му}, {-меш}, {-ме}, {-мемо}, {-мете}, {-муть}, put after the verb in -ти.'
			)
		]
	},
	{
		id: 'commands',
		level: 'A1',
		levelNote: 'Let’s ({читаймо}): B1.',
		sources: [SOURCES['dobra-29-1'], SOURCES['dobra-29-3']],
		notesFirst: 1,
		title: 'Asking and telling: читай, скажіть, сядьте',
		searchTitle: 'Ukrainian imperative: commands like читай and скажіть',
		titleUk: 'Наказовий спосіб: читай, скажіть, сядьте',
		pattern: '-й, -йте; -и, -іть; -ь, -ьте',
		example: '{чита[й]}, {скаж[іть]}',
		lead: 'To ask or tell someone to do something, the verb has one form for {ти} and one for {ви}. Say {чита[й]} to a friend or a child, and {чита[йте]} to several people or to someone you call {ви}. Add {будь ласка} to be polite: {Дай[те] мені рахунок, будь ласка} (the bill).',
		notes: [
			note(
				'Which ending',
				'Start from the {ти} form and take off its ending. After a vowel, add {-й}: {чита-єш → чита[й]}. After a consonant, many verbs add {-и}: {пиш-еш → пиш[и]}, above all those stressed on the ending in the {я} form. Others add {-ь} after д, т, з, с, л and н, {стан-еш → стан[ь]}, or nothing at all: {перевір}, {замов}. A few go their own way: {стояти → стій}, {пити → пий}, {давати → давай}.'
			),
			note(
				'Useful ones to know whole',
				'{дай}, {дайте} (give), {почекай}, {почекайте} (wait), {скажи}, {скажіть} (tell), {допоможи}, {допоможіть} (help), {вибач}, {вибачте} (sorry), {їж}, {їжте} (eat).'
			),
			note(
				'Do not',
				'Put {не} in front. For what someone should not do, Ukrainian usually takes the imperfective: {скажи мамі}, but {не кажи мамі}. A warning about a slip takes the perfective: {не забудь ключі}. {не забувай} is right too, and is also said of every day.'
			),
			note(
				'Calling someone',
				'A name changes when you speak to the person: {Тарас → Тарасе}, {Олена → Олено}, {мама → мамо}. This is the vocative case.'
			),
			note(
				'Verbs ending in -ся',
				'The -ся stays at the end: {диви[ся]}, {дивіть[ся]}; {не хвилюй[ся]}, {не хвилюйте[ся]}.'
			),
			note(
				'Let’s',
				'For let’s, the ending is {-мо}: {читай[мо]}, {ході[мо]} (let’s go). In conversation people also say {давай} or {давайте} with the {ми} form of a perfective: {давай поговоримо} (let’s talk).'
			)
		]
	},
	{
		id: 'motion-prefixes',
		level: 'B1',
		sources: [SOURCES['dobra-28-3'], SOURCES['ul-prefixes']],
		notesFirst: 1,
		title: 'Coming in, going out: прийти, вийти, перейти',
		searchTitle: 'Ukrainian prefixed verbs of motion: прийти, вийти',
		titleUk: 'Дієслова руху з префіксами: прийти, вийти, перейти',
		pattern: 'a prefix + -йти, -їхати; -ходити, -їжджати',
		example: '{[ви]йти з дому}, {[за]йти в клас}',
		lead: 'English says where you are heading with a small word after the verb: come in, go out, walk up to. Ukrainian puts it in front, as a prefix: {він [за]йшов у кімнату} (he came in), {він [ви]йшов з кімнати} (he went out). The rest of the verb still says how you travel: {[ви]йти} is mostly on foot and {[ви]їхати} by transport.',
		notes: [
			note(
				'The prefix has its preposition',
				'{[при]йти до} нас (to come to us), {[ви]йти з} дому (to leave the house), {[за]йти в} магазин or {[за]йти до} магазину (to go into a shop), {[піді]йти до} вікна (to go up to the window), {[віді]йти від} вікна (to step away from it), {[пере]йти через} міст or {[пере]йти} міст (to cross a bridge), {[ді]йти до} центру (to get as far as the centre), {[обі]йти} озеро (to go round a lake).'
			),
			note(
				'прийти and піти',
				'{[при]йти} looks at the arrival, {[пі]ти} at setting off. {Він [при]йшов додому} means he is home. {Він [пі]шов додому} means he has left for home, and may still be on his way.'
			),
			note(
				'зайти and увійти',
				'{[за]йти} is also to drop in for a short while: {[За]йди до мене після роботи}. {[уві]йти} is only to enter, and is a little more formal.'
			),
			note(
				'Again and again',
				'Every one of these verbs has a partner for what is repeated or going on: {[при]йти → [при]ходити}, {[ви]йти → [ви]ходити}, {[при]їхати → [при]їжджати}. So {Він щодня [при]ходить о восьмій}, but {Він щойно [при]йшов}. In the past, the partner can also mean that someone came and has left again: {[При]ходив лікар} (the doctor was here), but {[При]йшов лікар} (the doctor is here).'
			),
			note(
				'No present for прийти',
				'{[при]йду} is the future: I will come. To say someone is coming now, take the partner, {Поїзд [при]ходить}, or say {іде}, {їде}.'
			),
			note(
				'Trains, ships and letters',
				'These often take {-йти} too: {поїзд [при]йшов}, {корабель [піді]йшов до берега}, {лист [ді]йшов}. For a train or a bus {[при]їхав} is right as well.'
			),
			note(
				'Spelling',
				'{по-} becomes {пі-} in {[пі]ти}, and {до-} becomes {ді-} in {[ді]йти}. Before {-йти} other prefixes gain an {-і}: {[піді]йти}, {[віді]йти}, {[обі]йти}, {[уві]йти}. Before {-їхати} they take an apostrophe: {[від’]їхати}, {[під’]їхати}, {[об’]їхати}.'
			)
		]
	},
	{
		id: 'relative',
		level: 'B1',
		sources: [SOURCES['ru18-6'], SOURCES['wp-grammar']],
		title: 'Who, which, that: жінка, яка… and дім, у якому…',
		searchTitle: 'Ukrainian який: who, which, that in relative clauses',
		titleUk: 'Речення зі словом «який»: жінка, яка…, дім, у якому…',
		pattern: 'gender from the noun before, case from its own part',
		example: '{жінка, [яку] я бачу}',
		lead: 'To say more about a person or thing, use {[який]}: who, which or that. It changes like an adjective, and two things decide its form. Its gender and number come from the noun before it. Its case comes from what it does in its own part of the sentence: {жінка, [яка] живе тут} (the woman who lives here), but {жінка, [яку] я бачу} (the woman I see).',
		notes: [
			note(
				'Find the case',
				'Turn the part after the comma into a sentence of its own. The woman I am helping: I am helping her, {я допомагаю їй}. That is dative, so it is {жінка, [якій] я допомагаю}. The case of the noun before does not matter: {Я живу в будинку, [який] збудував мій дідусь}.'
			),
			note(
				'The preposition goes first',
				'English can leave it at the end: the house I live in. Ukrainian never does. The preposition stands before {який} and gives it its case: {дім, [у якому] я живу}; {друг, [з яким] я працюю}; {книжка, [про яку] всі говорять}.'
			),
			note(
				'Never left out',
				'English can say the film I saw. Ukrainian always needs the word: {фільм, [який] я бачив}. A comma always stands before it, or before its preposition, and another where its part ends.'
			),
			note(
				'People and things',
				'When a masculine noun is seen, met or bought (the accusative), a man or an animal takes {[якого]} and a thing keeps {[який]}: {хлопець, [якого] я бачив}, but {фільм, [який] я бачив}. In the plural it is {[яких]} for people and {[які]} for things.'
			),
			note(
				'що, де and котрий',
				'You will also read {що} in place of {який}: {люди, [що] живуть тут}. For a place, {де} is often simpler: {місто, [де] я народився}. {котрий} means the same as {який} here and is less common.'
			)
		]
	},
	{
		id: 'conditions',
		level: 'B1',
		sources: [SOURCES['ru14-4'], SOURCES['ru8-5']],
		title: 'If: якщо буде, якби був',
		searchTitle: 'Ukrainian if sentences: якщо and якби, the conditional',
		titleUk: 'Умова: якщо буде, якби був',
		pattern: 'якщо + a real tense; якби + past, past + би',
		example: '{[якби] я мав час, я [б] прийшов}',
		lead: 'Ukrainian has two words for if. {[якщо]} is for what may well happen: {[Якщо] буде дощ, ми лишимося вдома}. {[якби]} is for what is only imagined: {[Якби] я мав час, я [б] пішов з вами} (if I had time, I would go with you). With {якби} both verbs are in the past form, and the other part has {[би]}, or {[б]} after a vowel.',
		notes: [
			note(
				'The future after якщо',
				'English says if it rains tomorrow. Ukrainian says it in the future, as it is about tomorrow: {якщо завтра [буде] дощ}.'
			),
			note(
				'One form for would and would have',
				'{Якби я знав, я б сказав} is both if I knew, I would tell you and if I had known, I would have told you. Words such as {зараз} or {вчора} and the rest of the talk show which.'
			),
			note(
				'би on its own',
				'The past form with {би} is also for wishes and polite requests: {я [хотів би] каву} or, said by a woman, {я [хотіла б] каву} (I would like a coffee). It can stand before the verb or after it: {я [б хотів]}, {я [хотів би]}.'
			),
			note(
				'Do not say би twice',
				'{якби} is {як} and {би} in one word, so its own verb takes no other: {якби я знав}, not якби я знав би.'
			),
			note(
				'When if means whether',
				'After I don’t know or ask, if is {[чи]}: {Я не знаю, [чи] він прийде}. Neither {якщо} nor {якби} fits there.'
			)
		]
	},
	{
		id: 'that-and-so-that',
		level: 'B1',
		levelNote: '{щоб} with a verb in {-ти}: A2.',
		sources: [SOURCES['ru19-3'], SOURCES['wikt-shchob']],
		title: 'That and so that: що він прийшов, щоб він прийшов',
		searchTitle: 'Ukrainian що and щоб: that, so that, want someone to',
		titleUk: '«Що» і «щоб»: факт і бажання',
		pattern: 'що + a fact; щоб + -ти, or past',
		example: '{хочу, [щоб] ти прийшов}',
		lead: 'Use {[що]} to tell a fact: {Я знаю, [що] він прийшов} (I know that he came). Use {[щоб]} for what someone wants, asks or aims at: {Я хочу, [щоб] він прийшов} (I want him to come). English has no that here, so this one takes practice.',
		notes: [
			note(
				'Which verb follows щоб',
				'If the same person does both things, the verb is in {-ти}: {Я прийшов, щоб [допомогти]} (I came to help). If someone else is to do it, it is in the past form, though nothing is past: {Я прийшов, щоб ти мені [допоміг]} (I came so that you would help me).'
			),
			note(
				'To want',
				'{Я хочу [піти]} is I want to go. {Я хочу, щоб ти [пішов]} is I want you to go. Ukrainian has no way to say it with {тебе}.'
			),
			note(
				'The same verb, two meanings',
				'{Він сказав, [що] ти прийшов} tells what happened: he said that you had come. {Він сказав, [щоб] ти прийшов} passes on a request: he told you to come.'
			),
			note(
				'The comma',
				'A comma stands before {що} and before {щоб}. English often leaves that out, but Ukrainian does not leave out {що}: {Я думаю, [що] він удома} (I think he’s at home).'
			)
		]
	},
	{
		id: 'participles',
		level: 'B1',
		levelNote: '{-но} and {-то}: not found in the Standard up to B1.',
		sources: [SOURCES['ru17-7'], SOURCES['wp-grammar']],
		notesFirst: 1,
		title: 'Written, opened, sold: написаний and написано',
		searchTitle: 'Ukrainian participles: написаний, and -но, -то forms',
		titleUk: 'Дієприкметники та форми на -но, -то',
		pattern: '-ний, -тий, like an adjective; -но, -то, with no subject',
		example: '{книжка напис[ана]}, {книжку напис[ано]}',
		lead: 'A word such as {написа[ний]} (written), {відчине[ний]} (open) or {розби[тий]} (broken) is made from a verb and changes like an adjective: {лист напис[аний]}, {книжка напис[ана]}, {у листі, напис[аному] вчора}. News and notices use another form, in {-но} or {-то}, which never changes: {Книжку напис[ано]} (the book has been written).',
		notes: [
			note(
				'How it is made',
				'Most verbs in {-ати} take {-аний}: {написати → напис[аний]}. Verbs in {-увати} take {-ований}: {організувати → організ[ований]}. Verbs in {-ити} take {-ений}, often with a changed consonant: {зробити → зробл[ений]}, {купити → купл[ений]}. Some short verbs take {-тий}: {відкрити → відкри[тий]}, {розбити → розби[тий]}. They mostly come from the perfective.'
			),
			note(
				'Who did it',
				'The one who did it is in the instrumental: {книжка, написана [цим лікарем]}. The comma stands when the participle comes after its noun with words of its own.'
			),
			note(
				'The woman who wrote',
				'A participle in {-ний} or {-тий} is only for what something was done to. For the one who does it, use {який} and the verb: {жінка, [яка написала] книжку}; {студент, [який читає]}. Forms such as читаючий are best avoided: style guides count them as copied from Russian.'
			),
			note(
				'книжка or книжку',
				'With {-но} and {-то} there is no subject. The thing stays in the accusative, as if someone unnamed did it: {[Книжку] написано}, {[Роботу] закінчено}. With {-на} it is the subject: {[Книжка] написана}. The first tells what was done, the second more often what state it is in.'
			),
			note(
				'Do not name the doer with -но, -то',
				'If you want to say who did it, use an ordinary sentence: {Лікар написав книжку}. Officials sometimes write {книжку написано лікарем}, but style guides advise against it.'
			),
			note(
				'In everyday talk',
				'People more often say it with {вони} left out: {Тут [збудували] школу} (they’ve built a school here).'
			)
		]
	},
	{
		id: 'verbal-adverbs',
		level: 'B1',
		sources: [SOURCES['ru12-3'], SOURCES['wp-transgressive']],
		notesFirst: 1,
		title: 'While doing, having done: читаючи, прочитавши',
		searchTitle: 'Ukrainian verbal adverbs: читаючи and прочитавши',
		titleUk: 'Дієприслівники: читаючи, прочитавши',
		pattern: 'imperfective + -чи; perfective + -вши',
		example: '{чита[ючи]}, {прочита[вши]}',
		lead: 'When one person does two things, the less important one can be a verbal adverb, a form that never changes. For something going on at the same time, take the imperfective: {Чита[ючи] лист, вона сміялася} (while reading the letter, she laughed). For something done first, take the perfective: {Прочита[вши] лист, вона заплакала} (having read the letter, she started to cry).',
		notes: [
			note(
				'How it is made',
				'For the first, take the {вони} form and change {-ть} to {-чи}: {читають → читаю[чи]}, {сидять → сидя[чи]}. For the second, take the {він} form of the past and add {-ши}: {прочитав → прочитав[ши]}, {приніс → приніс[ши]}. {прийшов} gives {прийшов[ши]}. Verbs in {-ся} end in {-сь}: {повертаючи[сь]}, {повернувши[сь]}.'
			),
			note(
				'One person for both',
				'The verbal adverb does not say who, so it is always the subject of the main part: {Повертаючись додому, [я] зустрів сусіда}. English lets you write walking home, it started to rain. In Ukrainian that would mean that the rain was walking home.'
			),
			note(
				'When the subject changes',
				'Say it with {коли}: {[Коли] я повертався додому, почався дощ}. The same goes for sentences with no subject, such as {мені стало сумно} (I felt sad): {[Коли] я прочитав листа, мені стало сумно}.'
			),
			note(
				'Without doing',
				'With {не} it often means without: {Він пішов, [не попрощавшись]} (he left without saying goodbye).'
			),
			note(
				'Mostly in writing',
				'You will read these far more often than you hear them. In conversation people mostly say {коли} and an ordinary verb.'
			)
		]
	},
	{
		id: PRESENT_TENSE,
		level: 'A1',
		levelNote: 'Consonant changes such as ходжу: A2.',
		sources: [SOURCES['ru10-3'], SOURCES['ru10-4']],
		notesFirst: 2,
		title: 'The present tense',
		searchTitle: 'Ukrainian present tense: verb endings by person',
		titleUk: 'Теперішній час',
		pattern: 'stem + -ю, -єш / -иш…',
		example: '{я чита[ю]}, {ти говор[иш]}',
		lead: 'A Ukrainian verb changes its ending to say who does it: {я чита[ю]}, {ти чита[єш]}. There are two sets of endings. Most verbs ending in -ати take the first set, and most verbs ending in -ити take the second.',
		notes: [
			note(
				'Verbs ending in -увати and -ся',
				'In most verbs ending in -увати or -ювати, the -ва- disappears. The rest takes the first set: {працювати → я працю[ю], ти працю[єш]}; {дякувати → я дяку[ю]}. A few keep it: {бувати → я бува[ю]}.'
			),
			note(
				'',
				'In verbs ending in -ся, the -ся moves to after the ending: {дивитися → я дивл[ю]ся, ти див[иш]ся, ми див[имо]ся}. After -ть it is spelt -ться: {він див[ить]ся}. After a vowel you will also meet the short -сь: {я дивлюсь}.'
			),
			note(
				'Verbs with a stem of their own',
				'{писати}, {жити}, {йти}, {хотіти} and {могти} do not follow these rules: {я пиш[у], ти пиш[еш]}; {я жив[у], ти жив[еш]}. They have a page of their own, right after this one.'
			),
			note(
				'Consonant changes',
				'Some verbs change their last consonant in the я form only: {ходити → ход[жу]}, {просити → про[шу]}, but {ти ход[иш]}. After б, в, м, п or ф an л is added, in the вони form too: {дивитися → я див[лю]ся, вони див[лять]ся}.'
			),
			note(
				'',
				'A few verbs ending in -ати or -яти take the second set: {спати → сп[лю], сп[иш]}; {стояти → сто[ю], сто[їш]}. A word’s page shows all its forms.'
			)
		]
	},
	{
		id: 'because-although',
		level: 'A1',
		levelNote: '{хоча}: not found in the Standard up to B1.',
		sources: [SOURCES['ul-tomu'], SOURCES['ru19-3']],
		title: 'Because, so and although: бо, тому, хоча',
		searchTitle: 'Ukrainian because and although: бо, тому що, тому, хоча',
		titleUk: 'Бо, тому, хоча: як поєднати речення',
		pattern: 'бо / тому що + reason; тому + result',
		example: '{сплю, [бо] втомився}',
		lead: 'Use {[бо]} or {[тому що]} before a reason: {Я взяв парасольку, [бо] йшов дощ} (I took an umbrella because it was raining). Use {[тому]} before a result: {Ішов дощ, [тому] я взяв парасольку} (it was raining, so I took an umbrella). Use {[хоча]} where one thing happens in spite of another: {Він гуляє, [хоча] йде дощ} (he is out walking, although it is raining).',
		notes: [
			note(
				'тому or тому що?',
				'One little word turns the sentence round. {тому} is so, or that’s why; {тому що} is because. {Я втомився, [тому] спав} is I was tired, so I slept. {Я спав, [тому що] втомився} is I slept because I was tired.'
			),
			note(
				'бо or тому що?',
				'They mean the same. {бо} is shorter and very common in talk. It stands between the two parts, and does not usually open a sentence. To begin with the reason, take {оскільки}: {[Оскільки] йде дощ, ми вдома}.'
			),
			note(
				'The comma',
				'A comma stands before {бо}, {тому що}, {тому} and {хоча} when they join two parts: {Я вдома, [бо] йде дощ}. If {хоча} comes first, the comma stands where its part ends: {[Хоча] йде дощ, ми гуляємо}.'
			),
			note(
				'To answer a why',
				'{Чому ти вчиш українську?} can be answered with {[Бо] вона мені подобається} or {[Тому що] вона мені подобається}. An answer is the main place where {бо} often comes first.'
			)
		]
	},
	{
		id: 'ones-own',
		level: 'B1',
		levelEstimated: true,
		sources: [SOURCES['ul-svii'], SOURCES['ru18-4']],
		title: 'My own, your own, her own: свій',
		searchTitle: 'Ukrainian свій: my own, his own, or його and її',
		titleUk: 'Свій чи його: чиє це?',
		pattern: 'свій = the subject’s own; його, її = someone else’s',
		example: '{вона любить [свою] роботу}',
		lead: 'When a thing belongs to the one who does the action, Ukrainian says {[свій]}, whoever that is: {Марія любить [свою] роботу} (Mariia loves her job). {Марія любить [її] роботу} is about some other woman’s work. English says her for both.',
		notes: [
			note(
				'For every person',
				'{свій} is my, your, his, her, our and their: {я люблю [свою] роботу}, {ти любиш [свою] роботу}, {вони люблять [свою] роботу}. With I and you, people also say {мою} and {твою} here, and grammars advise {свою}. With he, she and they, the choice changes the meaning.'
			),
			note(
				'Not with the subject',
				'{свій} points back to the subject, so it is not normally part of it. {[Її] син живе тут} (her son lives here), but {Вона любить [свого] сина} (she loves her son). The same goes after {що}: {Вона каже, що [її] син удома}.'
			),
			note(
				'It changes like мій',
				'{свій} takes the gender, number and case of the thing: {сво[ю] сестру}, {сво[го] брата}, {у сво[єму] місті}, {зі сво[їми] друзями}. {його} and {її} never change, but {їхній} (their) does: {їхн[ього] кота}.'
			),
			note(
				'To have one’s own',
				'In some sentences {свій} does stand with the subject. It then means of one’s own: {У нього є [своя] машина} (he has a car of his own).'
			)
		]
	},
	{
		id: 'nobody-somebody',
		level: 'B1',
		sources: [SOURCES['ul-negation'], SOURCES['ru18-7']],
		title: 'Somebody and nobody: хтось, ніхто',
		searchTitle: 'Ukrainian ніхто and хтось: nobody, somebody, nothing',
		titleUk: 'Хтось і ніхто: подвійне заперечення',
		pattern: 'ніхто + не + verb; хтось + verb',
		example: '{[ніхто не] знає}',
		lead: 'After {[ніхто]} (nobody), {[нічого]} (nothing) and {[ніколи]} (never) the verb still takes {[не]}: {Ніхто [не] знає} is nobody knows. English allows one negative, and Ukrainian needs both. {[хтось]} (somebody) and {[щось]} (something) stand with a plain verb: {Хтось стукає}. {Хтось не прийшов} is good Ukrainian too, but means that one person did not come.',
		notes: [
			note(
				'Two rows of words',
				'{-сь} makes some-, and {ні-} makes no-: {хтось, ніхто}; {щось, ніщо}; {десь, ніде} (where); {кудись, нікуди} (where to); {колись, ніколи} (when).'
			),
			note(
				'More than one',
				'As many as you like can stand in one sentence, with one {не}: {[Ніхто] [ніколи] [нічого] не каже} (nobody ever says anything).'
			),
			note(
				'They change by case',
				'As {хто} and {що} do: {[нікого] не бачу}, {[нікому] не кажу}, {[нічого] не бачу}, {[нічим] не цікавлюся}. The object is {нічого}, not {ніщо}.'
			),
			note(
				'A preposition goes inside',
				'It is then written as three words: {[ні з ким] не говорю}, {[ні про що] не думаю}, {[ні до кого] не йду}. {хтось} stays whole: {говорю [з кимось]}.'
			)
		]
	},
	{
		id: 'numbers-in-cases',
		level: 'B1',
		sources: [SOURCES['wp-grammar'], SOURCES['wikt-piat']],
		notesFirst: 1,
		title: 'With two, after five: двома, п’яти',
		searchTitle: 'Ukrainian numbers in the cases: двох, двом, двома, п’яти',
		titleUk: 'Числівники у відмінках: двома, п’яти',
		pattern: 'двох, двом, двома; п’яти, п’ятьма',
		example: '{з [двома] дітьми}',
		lead: 'A number changes with the case too. After {біля} (near), which asks for the genitive, two is {[двох]}: {біля [двох] парків}. After {з} (with), which asks for the instrumental, it is {[двома]}: {з [двома] дітьми}. The noun beside it takes the same case.',
		notes: [
			note(
				'The endings',
				'Genitive and locative: {дв[ох]}, {трь[ох]}, {чотирь[ох]}. Dative: {дв[ом]}, {трь[ом]}, {чотирь[ом]}. Instrumental: {дв[ома]}, {трь[ома]}, {чотир[ма]}. From five to twenty, and in thirty, there are only two: {п’ят[и]} in the genitive, dative and locative, and {п’ять[ма]} in the instrumental.'
			),
			note(
				'The noun',
				'While the number keeps its dictionary form, it decides the noun’s form: {два [друзі]}, {п’ять [друзів]}, {за п’ять [хвилин]}. When the number changes, the two go together: {з п’ятьма [друзями]}, {у трьох [містах]}. So {з п’ятьма друзів} is wrong.'
			),
			note(
				'People you see',
				'When two, three or four people are seen or met, the accusative is like the genitive: {я бачу [двох] друзів}, but {я бачу [два] будинки}.'
			),
			note(
				'Longer forms',
				'From five up you will also meet {п’ять[ох]}, {п’ять[ом]} and {п’ять[ома]}. They are just as right. Six, seven and eight change inside: {ш[е]сти}, {шістьма}; {с[е]ми}, {сьома}; {в[о]сьми}, {вісьма}.'
			)
		]
	}
];

const BY_ID = new Map(INTROS.map((intro) => [intro.id, intro]));

export const introOf = (id: string): Intro | undefined => BY_ID.get(id);

/** A lesson's page title in the interface language. */
export const introTitle = (intro: Intro, lang: 'en' | 'uk'): string => (lang === 'uk' ? intro.titleUk : intro.title);

/**
 * A lesson's name where there is room for only a few words: its page's title
 * up to the colon, which says what it lets you say ("Looking, waiting,
 * hoping"); the form after the colon is shown beside it as the lesson's
 * words (на що? на кого?). One name for a lesson everywhere (user,
 * 2026-11-18), in the interface language since 2026-12-21.
 */
export const lessonName = (id: string, lang: 'en' | 'uk' = 'en'): string => {
	const intro = introOf(id);
	return intro ? introTitle(intro, lang).split(':')[0] : id;
};

/** The address of a grammar-point page. */
export const introPath = (id: string): string => `/grammar/${id}`;

/** The lesson a rule is taught in, and so the page that explains it. */
export const lessonOfPoint = (id: string): string | undefined =>
	LESSONS.find((lesson) => lesson.points.includes(id))?.id;

/**
 * What a preposition asks for, as its word page says it: each case it takes
 * in the practice, with the lesson that explains it, in the order of the
 * rules. у gives the locative (where) and the accusative (where-to); з gives
 * two cases taught in one lesson. Any spelling counts: в as у, зі as з.
 */
export function prepositionCases(word: string): { case: PointCase; lesson: string }[] {
	const spelling = word.toLocaleLowerCase('uk');
	const out: { case: PointCase; lesson: string }[] = [];
	for (const point of POINTS) {
		if (point.kind !== 'preposition' || !point.cue.split(' / ').includes(spelling)) continue;
		const lesson = lessonOfPoint(point.id);
		if (lesson && point.case && !out.some((each) => each.case === point.case)) out.push({ case: point.case, lesson });
	}
	return out;
}

/**
 * The prepositions the points teach, each with the lessons that teach it, in
 * the order of the rules: the index's "by word" row. Learners come with a
 * word (у, до), not a case's name; у / в are one entry, as the rules print it.
 */
export function prepositionIndex(): { word: string; lessons: string[] }[] {
	const out: { word: string; lessons: string[] }[] = [];
	for (const point of POINTS) {
		if (point.kind !== 'preposition') continue;
		const lesson = lessonOfPoint(point.id);
		if (!lesson) continue;
		const entry = out.find((each) => each.word === point.cue);
		if (!entry) out.push({ word: point.cue, lessons: [lesson] });
		else if (!entry.lessons.includes(lesson)) entry.lessons.push(lesson);
	}
	return out;
}

/** The lessons with a rule that asks for this case, in the order of the lessons: the glossary's "Used in". */
export const lessonsWithCase = (kase: string): string[] =>
	LESSONS.filter((lesson) => lesson.points.some((id) => POINTS.find((point) => point.id === id)?.case === kase))
		.map((lesson) => lesson.id);

/** The index of every grammar point, for reading in any order. */
export const POINTS_PATH = '/grammar/points';

export type TopicId = 'verbs' | 'verb-cases' | 'nouns' | 'adjectives' | 'prepositions' | 'sentences' | 'numbers';

/**
 * The grammar points as the index groups them, by what they are about, as a
 * grammar wiki groups by part of speech: the verbs' own forms, the cases verbs
 * ask for, the adjectives, the prepositions, how a sentence shows who does what, and the
 * numbers. Each point is in one group (a test holds this).
 */
const RAW_TOPICS: readonly { id: TopicId; points: readonly string[] }[] = [
	{ id: 'verbs', points: [PRESENT_TENSE, 'verb-stems', 'past-tense', 'future-tense', 'commands', 'aspect', 'motion', 'motion-prefixes', 'participles', 'verbal-adverbs'] },
	{ id: 'verb-cases', points: LESSONS.filter((lesson) => lesson.group === 'government').map((lesson) => lesson.id) },
	{ id: 'nouns', points: ['noun-gender', 'calling-people', 'plurals', 'objects', 'pronouns', 'ones-own', 'nobody-somebody'] },
	{ id: 'adjectives', points: ['possessives', 'adjectives', 'comparisons'] },
	{
		id: 'prepositions',
		points: LESSONS.filter((lesson) => lesson.group === 'preposition' && !['who-whom', 'there-is-no', 'numbers'].includes(lesson.id))
			.map((lesson) => lesson.id)
	},
	{ id: 'sentences', points: ['who-whom', 'there-is-no', 'relative', 'conditions', 'that-and-so-that', 'because-although'] },
	{ id: 'numbers', points: ['numbers', 'numbers-in-cases'] }
];

const rank = (id: string): number => LEVELS.indexOf(introOf(id)?.level ?? 'B1');

/** Each group's points from the easiest level up, the lessons' order kept within a level (sort is stable). */
export const TOPICS: readonly { id: TopicId; points: readonly string[] }[] = RAW_TOPICS.map((topic) => ({
	id: topic.id,
	points: [...topic.points].sort((a, b) => rank(a) - rank(b))
}));

/** A lesson as the path and the lesson lists know it. */
export interface LinkedLesson {
	id: string;
	group: LessonGroup;
	points: readonly { state: PointState }[];
	placed?: boolean;
}

/** Whether a lesson has been begun: a rule of it met, or the placement test passed it. */
export const begun = (lesson: LinkedLesson): boolean =>
	!!lesson.placed || lesson.points.some(({ state }) => state !== 'new');

/**
 * Where a lesson's button leads. A lesson not yet begun opens its page first;
 * a verb's lesson, while none of them nor the present tense is begun, opens the
 * present tense, which then leads on to it (?next=). Once begun, the round starts at once:
 * an explanation helps a learner meeting the rule and slows one who knows it.
 */
export function lessonHref(lesson: LinkedLesson, lessons: readonly LinkedLesson[]): string {
	if (begun(lesson)) return `/practice?lesson=${lesson.id}`;
	const firstVerbs = lesson.group === 'government'
		&& !lessons.some((other) => (other.group === 'government' || other.id === PRESENT_TENSE) && begun(other));
	return firstVerbs ? `${introPath(PRESENT_TENSE)}?next=${lesson.id}` : introPath(lesson.id);
}

// --- The present tense's table ---

export interface Conjugation {
	/** The infinitive, and its stem with the part taken off: чита|ти. */
	infinitive: string;
	stem: string;
	cut: string;
	endings: readonly string[];
}

/** Who each row of the table is for, in the order of the endings. */
export const PERSONS = ['я', 'ти', 'він, вона', 'ми', 'ви', 'вони'] as const;

export const FIRST_SET: Conjugation = {
	infinitive: 'читати', stem: 'чита', cut: 'ти', endings: ['ю', 'єш', 'є', 'ємо', 'єте', 'ють']
};

export const SECOND_SET: Conjugation = {
	infinitive: 'говорити', stem: 'говор', cut: 'ити', endings: ['ю', 'иш', 'ить', 'имо', 'ите', 'ять']
};

/** The present tense's examples, in reading order. */
export const PRESENT_EXAMPLES: readonly { uk: string; en: string }[] = [
	{ uk: 'Я чита[ю] книжку.', en: 'I’m reading a book.' },
	{ uk: 'Ти говор[иш] українською?', en: 'Do you speak Ukrainian?' },
	{ uk: 'Вона працю[є] в школі.', en: 'She works at a school. (працювати: -ва- dropped)' },
	{ uk: 'Ми див[имо]ся фільм.', en: 'We’re watching a film. (дивитися: -ся on the end)' }
];

// --- Text with Ukrainian in it ---

export interface Part {
	text: string;
	/** Ukrainian, set in the reading face. */
	uk?: boolean;
	/** The part that changes, inside Ukrainian. */
	mark?: boolean;
	/** A case's name in English, by its glossary id (grammar.ts): shown as a term to open. */
	term?: string;
}

/**
 * A text cut into its parts: {у міст[і]} is Ukrainian, with і marked.
 * Brackets outside braces are kept as they are.
 */
export function parts(text: string): Part[] {
	const out: Part[] = [];
	const push = (part: Part) => part.text && out.push(part);
	for (const [i, piece] of text.split(/[{}]/).entries()) {
		if (i % 2 === 0) {
			push({ text: piece });
			continue;
		}
		for (const [j, bit] of piece.split(/[[\]]/).entries()) push(j % 2 ? { text: bit, uk: true, mark: true } : { text: bit, uk: true });
	}
	return out;
}

const CASE_NAMES = /\b(nominative|genitive|dative|accusative|instrumental|locative|imperfective|perfective)\b/i;

/**
 * The English parts with each case's name, and each aspect's, cut out as a glossary term (its id
 * in grammar.ts), so the page can explain "locative" where it is read, as the
 * dictionary does (GOV.UK: explain a term where it is first met).
 */
export function withTerms(list: readonly Part[]): Part[] {
	const out: Part[] = [];
	for (const part of list) {
		if (part.uk || part.mark) {
			out.push(part);
			continue;
		}
		for (const [i, bit] of part.text.split(CASE_NAMES).entries()) {
			if (bit) out.push(i % 2 ? { text: bit, term: bit.toLowerCase() } : { text: bit });
		}
	}
	return out;
}

/** Ukrainian marked with [ ] alone, as an example sentence is written: Я чита[ю] книжку. */
export const markedParts = (text: string): Part[] => parts(`{${text}}`);

// --- The examples from real sentences ---

/** How the present tense's panel says to find the stem. */
export const PRESENT_HOW =
	'For an -ати verb take off -ти; for an -ити verb take off -ити. Then add the ending for the person: {читати → чита + [ю]}, {говорити → говор + [ю]}.';

/**
 * An example on a lesson's page: a sentence of the practice, the noun in it
 * marked. A sentence from Tatoeba (an id above 0) is credited and linked, as
 * its licence asks; one made from a frame has the id 0 and no credit.
 */
export interface Example {
	point: string;
	uk: string;
	en: string;
	start: number;
	length: number;
	/** The noun's dictionary form, to find the ending that changed: дім in біля дому. */
	word: string;
	/** How many of its letters stay, where a rule says so (agreement.ts): прий in прийшов. */
	stem?: number;
	tatoeba_id: number;
	/** Corrected here (data/tatoeba-corrections.tsv): its credit says so. */
	adapted?: boolean;
}

/** How many sentences a page shows for each rule, and in all. */
export const PER_RULE = 2;
export const MOST_EXAMPLES = 8;

/**
 * How many sentences a page draws for each rule to pick its examples from:
 * as many as one request asks for (MAX_GAPS, gaps.ts), so a rule's are drawn
 * together and never repeat one another. Ten left the hardest rules (через,
 * a third of its sentences short and in the present) with none easy enough.
 */
export const CANDIDATES = 20;

/**
 * The examples of a page from the sentences drawn for its rules, the
 * easiest first (ease.ts): short, present tense, real before made, common
 * words. Every rule gets one before any gets a second, so a lesson of six
 * rules shows all six within MOST_EXAMPLES; a rule's second is about
 * another noun where one was drawn, so the page shows more than one ending.
 * No sentence twice, and the rules stay in the lesson's order. The same
 * sentences drawn give the same examples, so a page stays as it was.
 */
export function examplesOf(drawn: readonly Example[], eases: ReadonlyMap<string, Ease> = new Map()): Example[] {
	const key = (gap: Example) => easeKey(eases.get(gap.uk) ?? textEase(gap.uk), gap.tatoeba_id === 0);
	const byPoint = new Map(drawn.map((gap) => [gap.point, [] as Example[]]));
	const seen = new Set<string>();
	// A stable sort: of two as easy, the one drawn first, as the draw is seeded
	for (const gap of [...drawn].sort((a, b) => byKey(key(a), key(b)))) {
		if (seen.has(gap.uk)) continue;
		seen.add(gap.uk);
		byPoint.get(gap.point)!.push(gap);
	}
	const picked = new Map([...byPoint.keys()].map((point) => [point, [] as Example[]]));
	let count = 0;
	for (let round = 0; round < PER_RULE; round++) {
		for (const [point, ranked] of byPoint) {
			if (count >= MOST_EXAMPLES) break;
			const mine = picked.get(point)!;
			const left = ranked.filter((gap) => !mine.includes(gap));
			const next = left.find((gap) => mine.every((had) => had.word !== gap.word)) ?? left[0];
			if (!next) continue;
			mine.push(next);
			count++;
		}
	}
	return [...picked.values()].flat().map(({ point, uk, en, start, length, word, tatoeba_id, adapted }) => ({
		point, uk, en, start, length, word, tatoeba_id, ...(adapted ? { adapted } : {})
	}));
}

/**
 * The same numbers from the same text, so a page shows the same sentences
 * each time it is drawn and can be cached (mulberry32 over the text's hash).
 */
export function seededRandom(text: string): () => number {
	let seed = 0;
	for (const char of text) seed = (Math.imul(seed, 31) + char.codePointAt(0)!) | 0;
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
		return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
	};
}

/** The stress mark, U+0301 after the stressed vowel: left out when forms are compared. */
const STRESS = String.fromCharCode(0x301);

/**
 * Where the changed ending starts in a noun as a sentence has it: after the
 * letters it shares with its dictionary form, so дому (дім) marks ому and
 * школи (школа) marks и, as the rest of the page marks endings. A form the
 * same as the dictionary's (у місто) has no ending to mark: its length.
 */
export function endingStart(form: string, word: string): number {
	const a = form.toLocaleLowerCase('uk').replaceAll(STRESS, '');
	const b = word.toLocaleLowerCase('uk').replaceAll(STRESS, '');
	if (a === b) return form.length;
	let n = 0;
	while (n < a.length && n < b.length && a[n] === b[n]) n++;
	return n;
}

/** The lessons that have a page, which is every lesson: a test holds the two lists together. */
export const LESSON_INTROS = LESSONS.map((lesson) => lesson.id);
