// The rules of the lesson on the plural of nouns (/grammar/plurals) and their
// sentences, for agreement.ts to ask: Ці книги дуже цікаві. Де мої ключі?
//
// Three rules: the ending, by how the noun ends (-и, -і, -ї, -а, -я); the nouns
// that lose or change a vowel before it (стіл, столи; день, дні); and four of
// the commonest that become another word or nearly (люди, діти, друзі, очі).
// All in the nominative. Numbers have a lesson of their own (numbers.ts), so
// no sentence has one.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has the
// plural in -и, -і and -ї at A1, and рік, роки and палець, пальці with it;
// Dobra Forma teaches the plural second of all, in the same four steps (2.1 to
// 2.4). That a word before the noun (ці, мої, старі) says it is more than one
// is our own choice: without it книга would be right too.
//
// What is offered beside the answer is the noun's singular and its other
// cases, never книги's twin, the genitive of one book.
import { byWord, eitherV, type AgreementRule } from './agreement.ts';

const ENDINGS = ['и', 'і', 'ї', 'а', 'я'];
/** Another plural ending on the noun as it stands or cut (книгі, містаи, вікни), and on the stem it no longer has (стіли, деньі). */
const mistaken = (stem: (word: string) => string) => (word: string) =>
	[word, word.slice(0, -1), stem(word)].flatMap((each) => ENDINGS.map((ending) => each + ending));

const ending = byWord({
	'кни́га': [0, 'кни́г|и', 'кни́га кни́гу кни́гою'],
	'газе́та': [0, 'газе́т|и', 'газе́та газе́ту газе́тою'],
	'парк': [0, 'па́рк|и', 'парк па́рком па́ркові'],
	'маши́на': [0, 'маши́н|и', 'маши́на маши́ну маши́ною'],
	'ключ': [1, 'ключ|і́', 'ключ ключе́м ключе́ві'],
	'ву́лиця': [1, 'ву́лиц|і', 'ву́лиця ву́лицю ву́лицею'],
	'пі́сня': [1, 'пісн|і́', 'пі́сня пі́сню пі́снею'],
	'вчи́тель': [1, 'вчител|і́', 'вчи́тель вчи́теля вчи́телем'],
	'музе́й': [2, 'музе́|ї', 'музе́й музе́єм музе́ю'],
	'ста́нція': [2, 'ста́нці|ї', 'ста́нція ста́нцію ста́нцією'],
	'трамва́й': [2, 'трамва́|ї', 'трамва́й трамва́єм трамва́ю'],
	'істо́рія': [2, 'істо́рі|ї', 'істо́рія істо́рію істо́рією'],
	'мі́сто': [3, 'міст|а́', 'мі́сто мі́стом мі́стові'],
	'вікно́': [3, 'ві́кн|а', 'вікно́ вікно́м вікну́'],
	'я́блуко': [3, 'я́блук|а', 'я́блуко я́блуком я́блукові'],
	'сло́во': [3, 'слов|а́', 'сло́во сло́вом сло́ву'],
	'мо́ре': [4, 'мор|я́', 'мо́ре мо́рем мо́рю'],
	'по́ле': [4, 'пол|я́', 'по́ле по́лем по́лю'],
	'пита́ння': [4, 'пита́нн|я', 'пита́нням пита́нню пита́нь'],
	'завда́ння': [4, 'завда́нн|я', 'завда́нням завда́нню завда́нь']
});

const change = byWord({
	'стіл': [0, 'стол|и́', 'стіл столо́м столо́ві'],
	'кіт': [0, 'кот|и́', 'кіт кото́м кото́ві'],
	'буди́нок': [0, 'буди́нк|и', 'буди́нок буди́нком буди́нкові'],
	'подару́нок': [0, 'подару́нк|и', 'подару́нок подару́нком подару́нкові'],
	'квито́к': [0, 'квитк|и́', 'квито́к квитко́м квитко́ві'],
	'міст': [0, 'мост|и́', 'міст мосто́м мосто́ві'],
	'сон': [0, 'сн|и', 'сон сном сно́ві'],
	'пес': [0, 'пс|и', 'пес псом псо́ві'],
	'рік': [0, 'рок|и́', 'рік ро́ком ро́кові'],
	'дзвіно́к': [0, 'дзвінк|и́', 'дзвіно́к дзвінко́м дзвінко́ві'],
	'ніж': [1, 'нож|і́', 'ніж ноже́м ноже́ві'],
	'ніч': [1, 'но́ч|і', 'ніч ні́ччю ноче́й'],
	'день': [1, 'дн|і', 'день днем дне́ві'],
	'па́лець': [1, 'па́льц|і', 'па́лець па́льцем па́льцеві'],
	'хло́пець': [1, 'хло́пц|і', 'хло́пець хло́пцем хло́пцеві'],
	'оліве́ць': [1, 'олівц|і́', 'оліве́ць олівце́м олівце́ві'],
	'стіле́ць': [1, 'стільц|і́', 'стіле́ць стільце́м стільце́ві'],
	'річ': [1, 'ре́ч|і', 'річ рі́ччю рече́й'],
	'корабе́ль': [1, 'корабл|і́', 'корабе́ль корабле́м корабле́ві'],
	'інозе́мець': [1, 'інозе́мц|і', 'інозе́мець інозе́мцем інозе́мцеві']
});

const own = byWord({
	'люди́на': [0, '|лю́ди', 'люди́на люди́ною люди́ні'],
	'дити́на': [1, '|ді́ти', 'дити́на дити́ною дити́ні'],
	'друг': [2, '|дру́зі', 'друг дру́гом дру́гові'],
	'о́ко': [3, '|о́чі', 'о́ко о́ком о́ку']
});

export const PLURALS: Readonly<Record<string, AgreementRule>> = {
	'plural-ending': {
		pos: 'noun',
		...ending,
		also: eitherV,
		rows: [
			{ who: 'книга', stem: 'книг', ending: 'и', form: 0 },
			{ who: 'ключ', stem: 'ключ', ending: 'і', form: 0 },
			{ who: 'музей', stem: 'музе', ending: 'ї', form: 0 },
			{ who: 'місто', stem: 'міст', ending: 'а', form: 0 },
			{ who: 'море', stem: 'мор', ending: 'я', form: 0 }
		],
		shown: 'ці',
		mistaken: mistaken(ending.stem),
		sentences: [
			['{Ці} [книги] дуже цікаві.', 'These books are very interesting.', 'кни́га'],
			['Де {мої} [газети]?', 'Where are my newspapers?', 'газе́та'],
			['Тут {гарні} [парки].', 'There are beautiful parks here.', 'парк'],
			['Куди їдуть {ці} [машини]?', 'Where are these cars going?', 'маши́на'],
			['Де {мої} [ключі]?', 'Where are my keys?', 'ключ'],
			['{Ці} [вулиці] тихі.', 'These streets are quiet.', 'ву́лиця'],
			['Мені подобаються {ці} [пісні].', 'I like these songs.', 'пі́сня'],
			['{Наші} [вчителі] молоді.', 'Our teachers are young.', 'вчи́тель'],
			['Тут є {цікаві} [музеї].', 'There are interesting museums here.', 'музе́й'],
			['{Ці} [станції] дуже старі.', 'These stations are very old.', 'ста́нція'],
			['{Старі} [трамваї] їдуть повільно.', 'The old trams go slowly.', 'трамва́й'],
			['Мені подобаються {твої} [історії].', 'I like your stories.', 'істо́рія'],
			['{Ці} [міста] дуже гарні.', 'These cities are very beautiful.', 'мі́сто'],
			['У кімнаті {великі} [вікна].', 'There are big windows in the room.', 'вікно́'],
			['{Ці} [яблука] солодкі.', 'These apples are sweet.', 'я́блуко'],
			['Це {нові} [слова].', 'These are new words.', 'сло́во'],
			['{Північні} [моря] холодні.', 'Northern seas are cold.', 'мо́ре'],
			['За селом {широкі} [поля].', 'Beyond the village there are wide fields.', 'по́ле'],
			['У мене {прості} [питання].', 'I have some simple questions.', 'пита́ння'],
			['{Ці} [завдання] легкі.', 'These exercises are easy.', 'завда́ння']
		]
	},
	'plural-change': {
		pos: 'noun',
		...change,
		rows: [
			{ who: 'стіл', stem: 'стол', ending: 'и', form: 0 },
			{ who: 'день', stem: 'дн', ending: 'і', form: 0 }
		],
		shown: 'ці',
		mistaken: mistaken(change.stem),
		sentences: [
			['У кафе {нові} [столи].', 'There are new tables in the café.', 'стіл'],
			['{Ці} [коти] завжди сплять.', 'These cats are always asleep.', 'кіт'],
			['Тут {високі} [будинки].', 'There are tall buildings here.', 'буди́нок'],
			['Де {мої} [подарунки]?', 'Where are my presents?', 'подару́нок'],
			['{Ці} [квитки] дорогі.', 'These tickets are expensive.', 'квито́к'],
			['У Києві {великі} [мости].', 'There are big bridges in Kyiv.', 'міст'],
			['Мені сняться {дивні} [сни].', 'I have strange dreams.', 'сон'],
			['{Наші} [пси] вже старі.', 'Our dogs are old now.', 'пес'],
			['{Ці} [роки] були щасливі.', 'These years were happy.', 'рік'],
			['{Усі} [дзвінки] безкоштовні.', 'All calls are free.', 'дзвіно́к'],
			['{Ці} [ножі] дуже гострі.', 'These knives are very sharp.', 'ніж'],
			['Улітку {короткі} [ночі].', 'The nights are short in summer.', 'ніч'],
			['Узимку {короткі} [дні].', 'The days are short in winter.', 'день'],
			['У мене {холодні} [пальці].', 'My fingers are cold.', 'па́лець'],
			['{Ці} [хлопці] грають у футбол.', 'These boys are playing football.', 'хло́пець'],
			['Де {мої} [олівці]?', 'Where are my pencils?', 'оліве́ць'],
			['На кухні {нові} [стільці].', 'There are new chairs in the kitchen.', 'стіле́ць'],
			['Де {твої} [речі]?', 'Where are your things?', 'річ'],
			['{Великі} [кораблі] стоять у порту.', 'There are big ships in the port.', 'корабе́ль'],
			['{Ці} [іноземці] говорять українською.', 'These foreigners speak Ukrainian.', 'інозе́мець']
		]
	},
	'plural-own': {
		pos: 'noun',
		...own,
		rows: [
			{ who: 'людина', stem: '', ending: 'люди', form: 0 },
			{ who: 'дитина', stem: '', ending: 'діти', form: 0 },
			{ who: 'друг', stem: '', ending: 'друзі', form: 0 },
			{ who: 'око', stem: '', ending: 'очі', form: 0 }
		],
		shown: 'ці',
		mistaken: (word) => [...mistaken(() => '')(word).filter((form) => form.length > 2), 'людини', 'дитини', 'други', 'другі', 'друзи', 'ока', 'оки', 'очи', 'людь'],
		sentences: [
			['Тут живуть {добрі} [люди].', 'Kind people live here.', 'люди́на'],
			['Хто {ці} [люди]?', 'Who are these people?', 'люди́на'],
			['{Ці} [люди] чекають на автобус.', 'These people are waiting for the bus.', 'люди́на'],
			['У нас працюють {різні} [люди].', 'All kinds of people work with us.', 'люди́на'],
			['{Молоді} [люди] танцюють.', 'Young people are dancing.', 'люди́на'],
			['Це {наші} [діти].', 'These are our children.', 'дити́на'],
			['Де {твої} [діти]?', 'Where are your children?', 'дити́на'],
			['{Малі} [діти] вже сплять.', 'The little children are already asleep.', 'дити́на'],
			['{Мої} [діти] ходять до школи.', 'My children go to school.', 'дити́на'],
			['У парку граються {чужі} [діти].', 'Other people’s children are playing in the park.', 'дити́на'],
			['Це {мої} [друзі].', 'These are my friends.', 'друг'],
			['{Старі} [друзі] завжди поруч.', 'Old friends are always there for you.', 'друг'],
			['Де живуть {твої} [друзі]?', 'Where do your friends live?', 'друг'],
			['{Наші} [друзі] у Львові.', 'Our friends are in Lviv.', 'друг'],
			['Завтра приїдуть {мої} [друзі].', 'My friends are coming tomorrow.', 'друг'],
			['У неї {зелені} [очі].', 'She has green eyes.', 'о́ко'],
			['У кота {жовті} [очі].', 'The cat has yellow eyes.', 'о́ко'],
			['Які {гарні} [очі]!', 'What beautiful eyes!', 'о́ко'],
			['{Мої} [очі] втомилися.', 'My eyes are tired.', 'о́ко'],
			['У дитини {сині} [очі].', 'The child has blue eyes.', 'о́ко']
		]
	}
};
