// The page of each case (/grammar/cases/<case>): what the case is for, its
// endings, the words that ask for it and what is easy to mix up. The lessons
// explain one use at a time, so the genitive was spread over nine of them, and
// a learner who met the word "genitive" had three sentences in the glossary.
//
// When a case is used comes before its endings, each under its own heading:
// adults learning Lithuanian made two kinds of mistake, the wrong case and the
// right case with the wrong ending, and got better at the one without the
// other (Udes 2026, 18 learners, so a hint and no proof). Every use has its
// examples beside it, as in the lessons (intros.ts). The prepositions, verbs
// and numbers are not written here: the page takes them from the practice's
// own rules (points.ts), so a rule added there is on its case's page too.
//
// The text is English in either interface language, and marked as in
// intros.ts: { } holds Ukrainian and [ ] the ending. A word that keeps its
// dictionary form, or loses its ending, is marked whole. A test looks up every
// word marked in an example.
//
// Nothing here imports from Svelte, so `npm test` can run it.

import type { CaseId } from '../grammar.ts';
import { introOf, lessonOfPoint, type Note, type Source } from './intros.ts';
import { POINTS, type Point } from './points.ts';

export interface CaseExample {
	uk: string;
	en: string;
}

export interface CaseUse extends Note {
	examples: readonly CaseExample[];
}

export interface CasePage {
	id: CaseId;
	lead: string;
	uses: readonly CaseUse[];
	/** Under the table of endings: which of them to choose. */
	endings: readonly string[];
	/** What is easy to mix up. */
	notes: readonly Note[];
	/** The lesson the page's button starts. */
	practise?: string;
	/** Public pages that state the rules; each was opened and read on 2026-12-22. */
	sources: readonly Source[];
}

const use = (title: string, body: string, ...examples: [uk: string, en: string][]): CaseUse =>
	({ title, body, examples: examples.map(([uk, en]) => ({ uk, en })) });
const note = (title: string, body: string): Note => ({ title, body });
const read = (page: number, name: string): Source =>
	({ title: `Read Ukrainian! 7.${page}: ${name}`, url: `https://www.ukrainianlanguage.org.uk/read/unit07/page7-${page}.htm` });
const dobra = (chapter: string, name: string): Source =>
	({ title: `Dobra Forma ${chapter}: ${name}`, url: `https://opentext.ku.edu/dobraforma/chapter/${chapter.replace('.', '-')}/` });

export const CASE_PAGES: readonly CasePage[] = [
	{
		id: 'nominative',
		practise: 'who-whom',
		sources: [
			read(1, 'The nominative case'),
			{ title: 'Ukrainian Lessons: Introduction to Ukrainian cases', url: 'https://www.ukrainianlessons.com/intro-cases/' }
		],
		lead: 'The nominative is the form you find in a dictionary. It names who or what the sentence is about: {[Брат] читає}, my brother is reading. The other cases usually change this form.',
		uses: [
			use(
				'Who or what does it',
				'The subject of a sentence is in the nominative, whether it comes first or last.',
				['[Мама] читає.', 'Mum is reading.'],
				['Тут працює [брат].', 'My brother works here.']
			),
			use(
				'What something is',
				'Ukrainian usually has no word for “is” here. Between two nouns it writes a dash. After {це} (this is) or a word such as {він} (he) it does not.',
				['Це [кава].', 'This is coffee.'],
				['Мій брат — [лікар].', 'My brother is a doctor.']
			),
			use(
				'What there is, and what you have',
				'With {є} (there is) the thing is in the nominative. So it is with {у мене є} (I have), which says “there is by me”.',
				['Тут є [парк].', 'There is a park here.'],
				['У мене є [сестра].', 'I have a sister.']
			),
			use(
				'What someone likes',
				'With {подобатися} (to be liked) the thing you like is the subject, and you are in the dative.',
				['Мені подобається [музика].', 'I like music.']
			)
		],
		endings: [
			'The end of the word mostly tells its gender: a consonant for masculine, {-а} or {-я} for feminine, {-о} or {-е} for neuter. A few words for men end in {-о} or {-а}, such as {тато} (dad).'
		],
		notes: [
			note(
				'After a verb, look for the object',
				'What you read, see or buy is not the subject, so it is not in the nominative: {Я читаю книг[у]}. That is the accusative.'
			),
			note(
				'He is a doctor, he was a doctor',
				'{Він [лікар]} has the nominative. After {був} (was) and {буде} (will be) a job is usually in the instrumental: {Він був лікар[ем]}.'
			)
		]
	},
	{
		id: 'genitive',
		practise: 'there-is-no',
		sources: [
			{ title: 'Ukrainian Lessons: 10 uses of the genitive case', url: 'https://www.ukrainianlessons.com/genitive-case/' },
			read(3, 'The genitive case')
		],
		lead: 'The genitive often does the work of English “of”: {чашка кав[и]}, a cup of coffee. It also says whose something is, what is missing and how much there is, and it follows many prepositions.',
		uses: [
			use(
				'Whose it is, and what it is part of',
				'Where English has “’s” or “of”. The owner comes after the thing.',
				['Це телефон брат[а].', 'This is my brother’s phone.'],
				['Ми в центрі міст[а].', 'We are in the centre of the city.']
			),
			use(
				'What is not there',
				'After {немає} (there is no, or I have no).',
				['Немає час[у].', 'There is no time.'],
				['У мене немає сестр[и].', 'I don’t have a sister.']
			),
			use(
				'How much and how many',
				'After an amount, after {багато} (a lot of), {мало} (few, little) and {скільки} (how many, how much), and after the numbers 5 to 20.',
				['Склянка вод[и], будь ласка.', 'A glass of water, please.'],
				['Тут багато люд[ей].', 'There are a lot of people here.'],
				['Тут п’ять [книг].', 'There are five books here.']
			),
			use(
				'After many prepositions',
				'{без} (without), {для} (for), {до} (to), {з} (from), {від} (from), {після} (after), {біля} (near) and others.',
				['Кава без цукр[у].', 'Coffee without sugar.'],
				['Це для мам[и].', 'This is for Mum.']
			),
			use(
				'After a verb with не',
				'What you do not have, drink or see is often in the genitive. The accusative is possible in many such sentences too.',
				['Я не маю час[у].', 'I don’t have time.'],
				['Я не п’ю кав[и].', 'I don’t drink coffee.']
			),
			use(
				'The month in a date',
				'As in “the first of January”.',
				['Сьогодні перше січн[я].', 'Today is the first of January.']
			)
		],
		endings: [
			'Masculine words take {[-а]} or {[-у]}, and the meaning helps. People, animals, most towns and many things you can hold take {[-а]}: {брат[а]}, {кот[а]}, {Києв[а]}, {нож[а]}. Substances, ideas and many places take {[-у]}: {цукр[у]}, {час[у]}, {парк[у]}. Many words go against this, such as {хліб[а]} (bread) and {телефон[у]} (phone), so look at the word’s page.',
			'In the plural many feminine and neuter words lose their ending: {книга → [книг]}, {місто → [міст]}. A vowel may come in to make the word easier to say: {сестра → [сестер]}, {вікно → [вікон]}.'
		],
		notes: [
			note(
				'The vowel inside can change',
				'і in the dictionary form often becomes о or е when an ending is added: {стіл → стол[а]}, {ніч → ноч[і]}. The same happens in most of the other cases.'
			),
			note(
				'Genitive or accusative?',
				'For a masculine person or animal the two usually look the same: {немає брат[а]}, {бачу брат[а]}. For words in {-а} they differ: {немає сестр[и]}, {бачу сестр[у]}.'
			)
		]
	},
	{
		id: 'dative',
		practise: 'gov-dat',
		sources: [read(5, 'The dative case'), dobra('11.1', 'Dative case')],
		lead: 'The dative names the person something is given to, said to or done for: {Я пишу мам[і]}, I am writing to Mum. It is also the case of the person who feels, needs or likes something.',
		uses: [
			use(
				'Who gets it',
				'With verbs such as give, write, buy and show, where English says “to”, “for” or nothing at all.',
				['Я пишу брат[ові].', 'I am writing to my brother.'],
				['Він купує мам[і] каву.', 'He is buying Mum a coffee.']
			),
			use(
				'How old someone is',
				'Ukrainian says “to me, twenty years”.',
				['Мен[і] двадцять років.', 'I am twenty.'],
				['Сестр[і] п’ять років.', 'My sister is five.']
			),
			use(
				'What someone likes or needs',
				'With {подобатися} (to be liked) and {потрібен}, {потрібна} (needed) the person is in the dative, and the thing is the subject.',
				['Брат[ові] подобається музика.', 'My brother likes music.'],
				['Мам[і] потрібна допомога.', 'Mum needs help.']
			),
			use(
				'How someone feels',
				'The person is in the dative, with a word such as {холодно} (cold) or {сумно} (sad), and no word for “am” or “is”.',
				['Мен[і] холодно.', 'I am cold.'],
				['Дитин[і] сумно.', 'The child is sad.']
			),
			use(
				'After some verbs',
				'{дякувати} (to thank), {допомагати} (to help), {телефонувати} (to phone) and others. English has no “to” here.',
				['Я дякую лікар[еві].', 'I thank the doctor.'],
				['Вона допомагає бабус[і].', 'She helps her grandmother.']
			)
		],
		endings: [
			'Most masculine words have two endings, and both are right: {брат[ові]} or {брат[у]}. {[-ові]}, {[-еві]} and {[-єві]} are more usual for people. When two such words stand together, the endings are often mixed: {пан[ові] Іван[у]}.',
			'Before {[-і]} the last consonant of a feminine word changes, к to ц, г to з and х to с: {дочка → доч[ці]}, {подруга → подру[зі]}.'
		],
		notes: [
			note(
				'“To” is not always до',
				'{до} is for going to a place or a person. For giving something to someone the ending is enough: {Я даю книгу мам[і]}, not {до мами}.'
			),
			note(
				'“I am cold”',
				'Say {Мен[і] холодно}. {Я холодний} means that you are cold to the touch, or a cold person.'
			),
			note(
				'Dative or locative?',
				'Feminine words have one form for both: {мам[і]}, {школ[і]}. The locative always has a preposition before it: {у школ[і]}.'
			)
		]
	},
	{
		id: 'accusative',
		practise: 'objects',
		sources: [read(4, 'The accusative case'), dobra('8.1', 'Accusative case of animate nouns')],
		lead: 'The accusative marks the person or thing that an action is done to: {Я читаю книг[у]}, I am reading a book. After some prepositions it also says where something is going.',
		uses: [
			use(
				'What you see, read or want',
				'The object of most verbs, with no preposition.',
				['Я п’ю кав[у].', 'I am drinking coffee.'],
				['Він любить сестр[у].', 'He loves his sister.']
			),
			use(
				'Where someone is going',
				'After {у} ({в}) and {на}, when there is movement to a place.',
				['Ми йдемо в школ[у].', 'We are going to school.'],
				['Вона їде на робот[у].', 'She is going to work.']
			),
			use(
				'On what day, and for how long',
				'A day of the week takes {у} ({в}). A length of time needs no preposition.',
				['Ми працюємо в субот[у].', 'We work on Saturday.'],
				['Зачекайте хвилин[у].', 'Wait a minute.']
			),
			use(
				'After про, за and через',
				'{про} (about), {за} (for, when you thank or pay) and {через} (across, or after a length of time).',
				['Це книга про Україн[у].', 'This is a book about Ukraine.'],
				['Дякую за допомог[у].', 'Thank you for your help.']
			)
		],
		endings: [
			'Many words do not change. Feminine words in {-а} or {-я} do: {кава → кав[у]}. Masculine words that end in a consonant change only for people and animals, and then look like the genitive: {брат → брат[а]}, {кіт → кот[а]}. Masculine words in {-а} change like the feminine ones: {Микола → Микол[у]}.',
			'Masculine things, neuter words and feminine words that end in a consonant keep their dictionary form: {бачу [стіл]}, {бачу [місто]}, {[ніч]}.'
		],
		notes: [
			note(
				'Where, or where to?',
				'{у} and {на} take two cases. Being there is the locative: {Я в школ[і]}. Going there is the accusative: {Я йду в школ[у]}.'
			),
			note(
				'More than one',
				'Things keep the nominative plural: {бачу книг[и]}. People take the genitive plural, women too: {бачу брат[ів]}, {бачу [сестер]}.'
			),
			note(
				'Two ways to say “I have”',
				'After {у мене є} the thing is in the nominative: {У мене є [сестра]}. After {я маю} it is in the accusative: {Я маю сестр[у]}.'
			)
		]
	},
	{
		id: 'instrumental',
		practise: 'gov-ins',
		sources: [read(6, 'The instrumental case'), dobra('10.3', 'Instrumental case after працювати, бути and стати')],
		lead: 'The instrumental says what you do something with and how you travel: {Я пишу ручк[ою]}, I am writing with a pen. After {з} it says who you are with: {з друг[ом]}, with a friend.',
		uses: [
			use(
				'The tool you use',
				'With no preposition. The ending alone says “with”.',
				['Я пишу ручк[ою].', 'I am writing with a pen.'],
				['Він ріже хліб нож[ем].', 'He is cutting the bread with a knife.']
			),
			use(
				'How you travel',
				'Also with no preposition, where English says “by”.',
				['Ми їдемо поїзд[ом].', 'We are going by train.'],
				['Вона їде на роботу автобус[ом].', 'She is going to work by bus.']
			),
			use(
				'Together with someone or something',
				'After {з}, also written {із} or {зі} to make it easier to say.',
				['Я розмовляю з мам[ою].', 'I am talking to Mum.'],
				['Чай з лимон[ом], будь ласка.', 'Tea with lemon, please.']
			),
			use(
				'What someone works as, was or becomes',
				'After {працювати} (to work), {стати} (to become), and usually after {був} (was) and {буде} (will be).',
				['Сестра працює лікар[ем].', 'My sister works as a doctor.'],
				['Він був учител[ем].', 'He was a teacher.']
			),
			use(
				'Where one thing is beside another',
				'After {над} (above), {під} (under), {за} (behind), {перед} (in front of) and {між} (between).',
				['Кіт під стол[ом].', 'The cat is under the table.'],
				['Машина перед дом[ом].', 'The car is in front of the house.']
			),
			use(
				'What you are interested in or use',
				'After {цікавитися} (to be interested in), {займатися} (to do, as a hobby or sport), {користуватися} (to use) and some other verbs.',
				['Я цікавлюся музик[ою].', 'I am interested in music.']
			)
		],
		endings: [
			'After most consonants the endings are {[-ом]} and {[-ою]}. After a soft consonant or ж, ч, ш and щ they are {[-ем]} and {[-ею]}: {нож[ем]}, {вчител[ем]}, {груш[ею]}. Many jobs in {-ар} do the same: {лікар[ем]}. After a vowel, й or an apostrophe they are {[-єм]} and {[-єю]}: {станці[єю]}, {сім’[єю]}.',
			'Feminine words that end in a consonant take {[-ю]}, and a single consonant before it is usually doubled: {ніч → ніч[чю]}, {сіль → сіл[лю]}. An apostrophe can come instead: {любов → любов’[ю]}.'
		],
		notes: [
			note(
				'“With” is not always з',
				'For a tool there is no preposition: {пишу ручк[ою]}. {з ручк[ою]} means that you have a pen with you.'
			),
			note(
				'з takes two cases',
				'With the instrumental it means “with”: {з мам[ою]}. With the genitive it means “from”: {з Києв[а]}.'
			),
			note(
				'Going there, or being there',
				'After {під} and {за}, movement to the place takes the accusative: {Кіт заліз під [стіл]}, the cat crawled under the table.'
			)
		]
	},
	{
		id: 'locative',
		practise: 'where',
		sources: [read(2, 'The locative case'), dobra('4.4', 'Locative case, endings in -ї and -у')],
		lead: 'The locative says where something is. It always has a preposition before it, most often {у} ({в}) or {на}: {у міст[і]}, in the city; {на стол[і]}, on the table.',
		uses: [
			use(
				'In a place',
				'After {у} or {в}. The two mean the same, and the sounds around them decide.',
				['Я в школ[і].', 'I am at school.'],
				['Вони живуть у Києв[і].', 'They live in Kyiv.']
			),
			use(
				'On something, or at work and events',
				'After {на}.',
				['Книга на стол[і].', 'The book is on the table.'],
				['Мама на робот[і].', 'Mum is at work.']
			),
			use(
				'In what month, and at what time',
				'A month takes {у} ({в}), and the hour takes {о} ({об} before a vowel).',
				['У січн[і] холодно.', 'It is cold in January.'],
				['Обід о другій годин[і].', 'Lunch is at two o’clock.']
			),
			use(
				'Around a place, and playing an instrument',
				'After {по} (around, along) and {грати на} (to play). After {по} many masculine and neuter words take {[-у]} or {[-і]}: {по міст[у]}, {по міст[і]}.',
				['Ми гуляємо по міст[у].', 'We are walking around the city.'],
				['Він грає на гітар[і].', 'He plays the guitar.']
			)
		],
		endings: [
			'Most words take {[-і]}. Masculine words that end in {-к} mostly take {[-у]}: {у парк[у]}, {у будинк[у]}. So do some short words, such as {у сад[у]} (in the garden).',
			'Before {[-і]} к changes to ц, г to з and х to с: {рука → у ру[ці]}, {книга → у кни[зі]}, {поверх → на повер[сі]}. Words in {-ія} end in {[-ії]}: {станція → на станц[ії]}.'
		],
		notes: [
			note(
				'Where, or where to?',
				'Being there is the locative: {Я на робот[і]}. Going there is the accusative: {Я йду на робот[у]}.'
			),
			note(
				'In, from and to',
				'Being in a city takes the locative: {у Києв[і]}. {з} (from) and {до} (to) take the genitive: {з Києв[а]}, {до Києв[а]}.'
			)
		]
	},
	{
		id: 'vocative',
		practise: 'calling-people',
		sources: [dobra('3.2', 'Vocative case, masculine nouns'), dobra('3.1', 'Vocative case, feminine nouns')],
		lead: 'The vocative is the form for calling someone or speaking to them: {Мам[о]!}, Mum! Ukrainians use it every day, with names, family words and titles.',
		uses: [
			use(
				'Calling someone by name',
				'A name changes when you say it to the person. It is set off with a comma.',
				['Олен[о], ти де?', 'Olena, where are you?'],
				['Привіт, Андрі[ю]!', 'Hi, Andrii!']
			),
			use(
				'Family and friends',
				'Words such as {мама} (mum) and {друг} (friend) change in the same way.',
				['Мам[о], я вдома!', 'Mum, I’m home!'],
				['Дякую, друж[е]!', 'Thanks, my friend!']
			),
			use(
				'Speaking politely',
				'{пан} (Mr, sir) becomes {пан[е]}, before a first name or a job. {пані} (Mrs, Ms, madam) does not change.',
				['Добрий день, пан[е] Іван[е]!', 'Hello, Ivan! (politely)'],
				['Дякую, пані Олен[о]!', 'Thank you, Olena! (politely)']
			),
			use(
				'Beginning a letter',
				'After {дорогий}, {дорога} (dear) or the more formal {шановний}, {шановна}.',
				['Дорога Марі[є]!', 'Dear Mariia,']
			)
		],
		endings: [
			'Feminine words in {-а} take {[-о]}: {мам[о]}. Those in {-я} take {[-ю]} in pet names and words said fondly, {бабус[ю]}, {Ол[ю]}, and {[-є]} after a vowel, {Марі[є]}. The rest take {[-е]}: {земл[е]}.',
			'Masculine words mostly take {[-е]}: {брат[е]}, {Іван[е]}. Words in {-ко}, many in {-ик} and some family words take {[-у]}: {дядьк[у]}, {братик[у]}, {тат[у]}, {син[у]}. After a soft consonant or й it is {[-ю]}, and so it is for many jobs in {-ар}: {учител[ю]}, {Андрі[ю]}, {лікар[ю]}.',
			'A man’s name in {-о} takes {[-е]}, {Дмитро → Дмитр[е]}, but one in {-ко} takes {[-у]}, {Марко → Марк[у]}. One in {-а} takes {[-о]}: {Микола → Микол[о]}. In some words the consonant changes: {друг → дру[же]}, {хлопець → хлоп[че]}, {чоловік → чолові[че]}.'
		],
		notes: [
			note(
				'To someone, or about them',
				'Only the person you speak to is in the vocative: {Мам[о], де Олена?} Olena is spoken about, so her name stays as it is.'
			),
			note(
				'Things and more than one',
				'In the plural the vocative is nearly always the same as the nominative: {Друз[і]!} Neuter words do not change either: {[сонце]!} (sun, said to someone dear).'
			),
			note(
				'You will also hear Мама!',
				'Some people call out in the nominative. The vocative is the standard form, and the one to learn.'
			)
		]
	}
];

export const casePageOf = (id: string): CasePage | undefined => CASE_PAGES.find((page) => page.id === id);

const lessonOf = (point: Point): string => lessonOfPoint(point.id)!;

/** The prepositions, numbers and немає that ask for a case, each with its lesson, in the order of the rules. */
export const wordsAsking = (id: CaseId): { point: Point; lesson: string }[] =>
	POINTS.filter((point) => point.case === id && ['preposition', 'number', 'absence'].includes(point.kind))
		.map((point) => ({ point, lesson: lessonOf(point) }));

/** The verbs that ask for a case, gathered by the lesson that teaches them. */
export function verbsAsking(id: CaseId): { lesson: string; verbs: string[] }[] {
	const out = new Map<string, string[]>();
	for (const point of POINTS) {
		if (point.kind !== 'government' || point.case !== id) continue;
		const lesson = lessonOf(point);
		if (introOf(lesson)) out.set(lesson, [...(out.get(lesson) ?? []), point.cue]);
	}
	return [...out].map(([lesson, verbs]) => ({ lesson, verbs }));
}
