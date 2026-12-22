// The rules of the lesson on comparing (/grammar/comparisons) and their
// sentences, for agreement.ts to ask: the plain adjective is given, and the
// form for more or most is put with the ending its noun asks for: Ця вода
// тепліша, Це найдовша річка.
//
// Three rules: those that add -іш- (новіший); the common ones that add only
// -ш- or change (більший, дорожчий); and най- for the most.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has
// солодший, найсолодший and більший, найбільший at A2, and "than" (вищий за
// мене, вищий, ніж я) at B1. So "than" is told on the lesson's page, stands in
// a few sentences and is not asked. No study was found of practising
// comparisons in Ukrainian; the order of the rules is a guess.
//
// Kept out: старий said of a thing (старіший beside старший), гарний (гарніший
// beside кращий), and nouns that look the same in the plural.
import type { AgreementRule } from './agreement.ts';
import { plain } from '../search/normalize.ts';

const NOUNS = ['телефон', 'книга', 'місто', 'книги'];
const rows = (endings: readonly string[]) => endings.map((ending, form) => ({ who: NOUNS[form], ending, form }));

const HARD = ['ий', 'а', 'е', 'і'];
const LONGER = HARD.map((ending) => `іш${ending}`);

/** What the ending is put after, for those that do not simply add -іш-. */
const STEMS: Readonly<Record<string, string>> = {
	'вели́кий': 'бі́льш', 'мале́нький': 'ме́нш', 'до́брий': 'кра́щ', 'пога́ний': 'гі́рш',
	'висо́кий': 'ви́щ', 'стари́й': 'ста́рш', 'молоди́й': 'моло́дш', 'дороги́й': 'доро́жч',
	'деше́вий': 'деше́вш', 'до́вгий': 'до́вш', 'коро́ткий': 'коро́тш', 'легки́й': 'ле́гш',
	'важки́й': 'ва́жч', 'близьки́й': 'бли́жч', 'широ́кий': 'ши́рш'
};
const base = (word: string) => word.replace(/и́?й$/, '');
/** тепл of те́плий: the stress goes to -і́ш-. */
const bare = (headword: string) => base(headword).replaceAll('́', '');
const more = (headword: string) => STEMS[headword] ?? `${bare(headword)}і́ш`;

const HEADWORDS = new Map(Object.keys(STEMS).map((headword) => [plain(headword), headword]));
/** The same for a word without its stress, as a gap has it: більш of великий. */
const stem = (word: string) => plain(more(HEADWORDS.get(word) ?? word));

export const COMPARISONS: Readonly<Record<string, AgreementRule>> = {
	'comp-ish': {
		pos: 'adj',
		rows: rows(LONGER),
		shown: 'новий',
		forms: (headword) => HARD.map((ending) => more(headword) + ending),
		stem: base,
		mistaken: (word) => ['ший', 'ша', 'ше', 'ші', 'ейший', 'іщий', 'ішой', 'ішя', 'ішє'].map((ending) => base(word) + ending),
		sentences: [
			['Цей {роман} [цікавіший] за фільм.', 'This novel is more interesting than the film.', 'ціка́вий'],
			['Ця {вода} [тепліша].', 'This water is warmer.', 'те́плий'],
			['Твій {суп} [смачніший].', 'Your soup is tastier.', 'смачни́й'],
			['Сьогодні {вітер} [сильніший].', 'The wind is stronger today.', 'си́льний'],
			['Цей {диван} [зручніший].', 'This sofa is more comfortable.', 'зручни́й'],
			['Мій {телефон} [новіший].', 'My phone is newer.', 'нови́й'],
			['Ця {кімната} [світліша].', 'This room is brighter.', 'сві́тлий'],
			['Ця {книга} [цікавіша], ніж та.', 'This book is more interesting than that one.', 'ціка́вий'],
			['Твоя {кава} [смачніша].', 'Your coffee is tastier.', 'смачни́й'],
			['Ця {зима} [холодніша].', 'This winter is colder.', 'холо́дний'],
			['Тут {море} [тепліше].', 'The sea is warmer here.', 'те́плий'],
			['Це {крісло} [зручніше].', 'This armchair is more comfortable.', 'зручни́й'],
			['Це {слово} [важливіше].', 'This word is more important.', 'важли́вий'],
			['Це {яблуко} [смачніше].', 'This apple is tastier.', 'смачни́й'],
			['Увечері {небо} [темніше].', 'The sky is darker in the evening.', 'те́мний'],
			['Ці {черевики} [зручніші].', 'These shoes are more comfortable.', 'зручни́й'],
			['Тут {вечори} [тепліші].', 'The evenings are warmer here.', 'те́плий'],
			['Ці {новини} [важливіші].', 'This news is more important.', 'важли́вий'],
			['Ці {фільми} [цікавіші].', 'These films are more interesting.', 'ціка́вий'],
			['Тут {ночі} [холодніші].', 'The nights are colder here.', 'холо́дний']
		]
	},
	'comp-own': {
		pos: 'adj',
		rows: rows(HARD),
		shown: 'великий',
		forms: (headword) => HARD.map((ending) => more(headword) + ending),
		stem,
		// великіший, made as новіший is; старіший, добріший and короткіший are words too
		mistaken: (word) => (/^(стар|добр|коротк)ий$/.test(word) ? [] : LONGER.map((ending) => base(word) + ending)),
		sentences: [
			['Мій {брат} [вищий] за мене.', 'My brother is taller than me.', 'висо́кий'],
			['Моя {сестра} [старша] за мене.', 'My sister is older than me.', 'стари́й'],
			['Цей {телефон} [дорожчий].', 'This phone is more expensive.', 'дороги́й'],
			['Наш {будинок} [більший].', 'Our house is bigger.', 'вели́кий'],
			['Цей {шлях} [коротший].', 'This way is shorter.', 'коро́ткий'],
			['Твій {брат} [молодший]?', 'Is your brother younger?', 'молоди́й'],
			['Ця {сумка} [дешевша].', 'This bag is cheaper.', 'деше́вий'],
			['Їхня {квартира} [менша].', 'Their flat is smaller.', 'мале́нький'],
			['Сьогодні {погода} [гірша].', 'The weather is worse today.', 'пога́ний'],
			['Ця {вправа} [легша].', 'This exercise is easier.', 'легки́й'],
			['Це {озеро} [більше].', 'This lake is bigger.', 'вели́кий'],
			['Це {крісло} [дешевше].', 'This armchair is cheaper.', 'деше́вий'],
			['Тут {вино} [краще].', 'The wine is better here.', 'до́брий'],
			['Це {слово} [довше].', 'This word is longer.', 'до́вгий'],
			['Це {дерево} [вище].', 'This tree is taller.', 'висо́кий'],
			['Ці {квитки} [дорожчі].', 'These tickets are more expensive.', 'дороги́й'],
			['Мої {діти} [старші].', 'My children are older.', 'стари́й'],
			['Тут {вулиці} [ширші].', 'The streets are wider here.', 'широ́кий'],
			['Улітку {ночі} [коротші].', 'The nights are shorter in summer.', 'коро́ткий'],
			['Ці {яблука} [кращі].', 'These apples are better.', 'до́брий']
		]
	},
	'comp-most': {
		pos: 'adj',
		rows: rows(HARD),
		shown: 'добрий',
		forms: (headword) => HARD.map((ending) => `най${more(headword)}${ending}`),
		stem: (word) => `най${stem(word)}`,
		// кращий for найкращий, and най- put on the plain adjective
		mistaken: (word) => [...HARD.map((ending) => stem(word) + ending), ...HARD.map((ending) => `най${base(word)}${ending}`)],
		sentences: [
			['Він мій [найкращий] {друг}.', 'He’s my best friend.', 'до́брий'],
			['Де [найближча] {аптека}?', 'Where’s the nearest pharmacy?', 'близьки́й'],
			['Це [найвищий] {будинок} у місті.', 'This is the tallest building in the city.', 'висо́кий'],
			['Який {місяць} [найхолодніший]?', 'Which month is the coldest?', 'холо́дний'],
			['Де [найближчий] {банкомат}?', 'Where’s the nearest cash machine?', 'близьки́й'],
			['Це [найкоротший] {шлях}.', 'This is the shortest way.', 'коро́ткий'],
			['Це [найдовша] {вулиця} в місті.', 'This is the longest street in the city.', 'до́вгий'],
			['Це [найсмачніша] {кава}!', 'This is the tastiest coffee!', 'смачни́й'],
			['Це моя [наймолодша] {сестра}.', 'This is my youngest sister.', 'молоди́й'],
			['Це [найважча] {вправа}.', 'This is the hardest exercise.', 'важки́й'],
			['Це [найбільше] {місто} в країні.', 'This is the biggest city in the country.', 'вели́кий'],
			['Де [найтепліше] {море}?', 'Where’s the warmest sea?', 'те́плий'],
			['Це [найкраще] {місце}.', 'This is the best place.', 'до́брий'],
			['Це [найдовше] {слово}.', 'This is the longest word.', 'до́вгий'],
			['Це [найдешевше] {вино}.', 'This is the cheapest wine.', 'деше́вий'],
			['Це [найважливіші] {новини}.', 'This is the most important news.', 'важли́вий'],
			['Тут [найкращі] {пляжі}.', 'The best beaches are here.', 'до́брий'],
			['Це [найдорожчі] {квитки}.', 'These are the most expensive tickets.', 'дороги́й'],
			['Де [найсмачніші] {вареники}?', 'Where are the tastiest varenyky?', 'смачни́й'],
			['Це мої [найближчі] {друзі}.', 'These are my closest friends.', 'близьки́й']
		]
	}
};
