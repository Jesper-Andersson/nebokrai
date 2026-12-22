// The rules of the past tense's lesson (/grammar/past-tense) and their
// sentences, for agreement.ts to ask: who did it decides the ending, він
// читав, вона читала, воно читало, вони читали.
//
// Four rules: a noun or pronoun that is spoken of; я, ти and ви, where it is
// the person meant that decides; verbs in -ся; and the verbs made from йти
// (пішов, прийшла), the commonest of those whose -ти does not just make room
// for -в. The others of that kind (міг, їв, ніс) are named on the lesson's
// page and not asked.
//
// авто and кафе stand with це, as they are the same in the plural.
//
// Kept out: почати(ся) and the like, whose stress moves about (почала́ся).
import type { AgreementRule } from './agreement.ts';

const ENDINGS = ['в', 'ла', 'ло', 'ли'];
const base = (word: string) => word.replace(/ти$/, '');
/** працюв, працюла: the -ва- left out, as the present tense leaves it out. */
const shortened = (word: string) => (/[ую]вати$/.test(word) ? ENDINGS.map((ending) => word.replace(/вати$/, '') + ending) : []);

const OWN: Readonly<Record<string, readonly string[]>> = { 'бу́ти': ['був', 'була́', 'було́', 'були́'] };
/** One vowel takes no mark: спа́ти, спав. */
const marked = (form: string) => (form.match(/[аеєиіїоуюя]/g)!.length === 1 ? form.replaceAll('́', '') : form);

const regular = {
	pos: 'verb',
	shown: 'читати',
	forms: (headword: string) => OWN[headword] ?? ENDINGS.map((ending) => marked(base(headword) + ending)),
	stem: base,
	// читал is the Russian form, and a letter from читав
	mistaken: (word: string) => [`${base(word)}л`, ...shortened(word)]
} as const;

const PEOPLE = ['він', 'вона', 'воно', 'вони'];
const rows = (endings: readonly string[]) => endings.map((ending, form) => ({ who: PEOPLE[form], ending, form }));

export const PAST: Readonly<Record<string, AgreementRule>> = {
	'past-who': {
		...regular,
		rows: rows(ENDINGS),
		sentences: [
			['{Брат} [читав] книжку.', 'My brother was reading a book.', 'чита́ти'],
			['{Сестра} [слухала] музику.', 'My sister was listening to music.', 'слу́хати'],
			['{Тато} [готував] вечерю.', 'Dad was making dinner.', 'готува́ти'],
			['{Микола} [забув] телефон.', 'Mykola forgot his phone.', 'забу́ти'],
			['{Він} [працював] у школі.', 'He worked at a school.', 'працюва́ти'],
			['{Автобус} [був] порожній.', 'The bus was empty.', 'бу́ти'],
			['{Син} [слухав] музику.', 'My son was listening to music.', 'слу́хати'],
			['{Мама} [купила] хліб.', 'Mum bought bread.', 'купи́ти'],
			['{Вона} [говорила] українською.', 'She spoke Ukrainian.', 'говори́ти'],
			['{Бабуся} [співала] пісню.', 'Grandma was singing a song.', 'співа́ти'],
			['{Дитина} [спала] на дивані.', 'The child was sleeping on the sofa.', 'спа́ти'],
			['{Кава} [була] гаряча.', 'The coffee was hot.', 'бу́ти'],
			['{Сонце} яскраво [світило].', 'The sun was shining brightly.', 'світи́ти'],
			['{Кошеня} [спало] на дивані.', 'The kitten was sleeping on the sofa.', 'спа́ти'],
			['{Радіо} [грало] на кухні.', 'The radio was playing in the kitchen.', 'гра́ти'],
			['{Молоко} [було] холодне.', 'The milk was cold.', 'бу́ти'],
			['Це {авто} [коштувало] дорого.', 'This car cost a lot.', 'ко́штувати'],
			['{Пальто} [висіло] в шафі.', 'The coat was hanging in the wardrobe.', 'висі́ти'],
			['{Друзі} [грали] у футбол.', 'My friends were playing football.', 'гра́ти'],
			['{Вони} [думали] про відпустку.', 'They were thinking about a holiday.', 'ду́мати'],
			['{Діти} [малювали] квіти.', 'The children were drawing flowers.', 'малюва́ти'],
			['{Ми} [працювали] разом.', 'We worked together.', 'працюва́ти'],
			['{Батьки} [дзвонили] вчора.', 'My parents called yesterday.', 'дзвони́ти'],
			['{Тарас і Оля} [танцювали] на вечірці.', 'Taras and Olia were dancing at the party.', 'танцюва́ти']
		]
	},
	'past-self': {
		...regular,
		rows: [
			{ who: 'я, ти (чоловік)', ending: 'в', form: 0 },
			{ who: 'я, ти (жінка)', ending: 'ла', form: 1 },
			{ who: 'ми, ви, вони', ending: 'ли', form: 3 }
		],
		sentences: [
			['{Тарас}: «Я [читав] цю книжку».', 'Taras: “I’ve read this book.”', 'чита́ти'],
			['{Мамо}, ти [купила] хліб?', 'Mum, did you buy bread?', 'купи́ти'],
			['{Тато}: «Я [купив] молоко».', 'Dad: “I bought milk.”', 'купи́ти'],
			['{Олег}: «Я [дзвонив] мамі».', 'Oleh: “I called Mum.”', 'дзвони́ти'],
			['{Андрію}, ти [забув] ключі?', 'Andrii, did you forget the keys?', 'забу́ти'],
			['{Тарасе}, ти [снідав] сьогодні?', 'Taras, have you had breakfast today?', 'сні́дати'],
			['{Тату}, ти [писав] Олені?', 'Dad, did you write to Olena?', 'писа́ти'],
			['{Оля}: «Я [бачила] цей фільм».', 'Olia: “I’ve seen this film.”', 'ба́чити'],
			['{Мама}: «Я [готувала] вечерю».', 'Mum: “I was making dinner.”', 'готува́ти'],
			['{Сестра}: «Я [вчила] англійську».', 'My sister: “I was learning English.”', 'вчи́ти'],
			['{Олено}, ти [працювала] вчора?', 'Olena, did you work yesterday?', 'працюва́ти'],
			['{Ірино}, ти [слухала] цю пісню?', 'Iryna, have you listened to this song?', 'слу́хати'],
			['{Ви} [бачили] цей фільм?', 'Have you seen this film?', 'ба́чити'],
			['Пані Олено, {ви} [дзвонили] мені?', 'Ms Olena, did you call me?', 'дзвони́ти'],
			['Пане Іване, {ви} [читали] газету?', 'Mr Ivan, did you read the newspaper?', 'чита́ти'],
			['Мамо, тату, {ви} [чули] новини?', 'Mum, Dad, have you heard the news?', 'чу́ти'],
			['Діти, {ви} [снідали] сьогодні?', 'Children, have you had breakfast today?', 'сні́дати'],
			['{Ми} [гуляли] в парку.', 'We were walking in the park.', 'гуля́ти'],
			['{Діду}, ти [чув] новини?', 'Grandpa, have you heard the news?', 'чу́ти'],
			['{Бабусю}, ти добре [спала]?', 'Grandma, did you sleep well?', 'спа́ти']
		]
	},
	'past-sia': {
		pos: 'verb',
		rows: rows(['вся', 'лася', 'лося', 'лися']),
		shown: 'дивитися',
		forms: (headword) => ENDINGS.map((ending) => `${headword.replace(/тися$/, '')}${ending}ся`),
		stem: (word) => word.replace(/тися$/, ''),
		also: (form) => [form.replace(/ся$/, 'сь')],
		mistaken: (word) => {
			const stem = word.replace(/тися$/, '');
			// The -ся forgotten, or the Russian -л
			return [...ENDINGS.map((ending) => stem + ending), `${stem}лся`];
		},
		sentences: [
			['{Він} [дивився] фільм.', 'He was watching a film.', 'диви́тися'],
			['{Вона} [прокинулася] рано.', 'She woke up early.', 'проки́нутися'],
			['{Син} [навчався] в університеті.', 'My son studied at university.', 'навча́тися'],
			['{Концерт} [закінчився] пізно.', 'The concert ended late.', 'закі́нчитися'],
			['{Дідусь} [народився] в Києві.', 'My grandfather was born in Kyiv.', 'народи́тися'],
			['{Донька} [усміхалася] мамі.', 'The daughter was smiling at her mum.', 'усміха́тися'],
			['{Вистава} [сподобалася] дітям.', 'The children liked the play.', 'сподо́батися'],
			['{Подруга} [повернулася] додому.', 'My friend came back home.', 'поверну́тися'],
			['{Місто} [змінилося] за рік.', 'The city changed in a year.', 'зміни́тися'],
			['{Сонце} [сховалося] за хмару.', 'The sun hid behind a cloud.', 'схова́тися'],
			['{Свято} [закінчилося] пізно.', 'The celebration ended late.', 'закі́нчитися'],
			['{Кошеня} [прокинулося] рано.', 'The kitten woke up early.', 'проки́нутися'],
			['{Діти} голосно [сміялися].', 'The children were laughing loudly.', 'смія́тися'],
			['{Ми} [зустрілися] біля метро.', 'We met by the metro.', 'зустрі́тися'],
			['{Друзі} [дивилися] футбол.', 'My friends were watching football.', 'диви́тися'],
			['{Студенти} [навчалися] онлайн.', 'The students studied online.', 'навча́тися'],
			['{Дядько} [одружився] навесні.', 'My uncle got married in spring.', 'одружи́тися'],
			['{Сестра} [вчилася] танцювати.', 'My sister was learning to dance.', 'вчи́тися'],
			['Це {кафе} [відчинилося] о восьмій.', 'This café opened at eight.', 'відчини́тися'],
			['{Батьки} [хвилювалися] за мене.', 'My parents were worried about me.', 'хвилюва́тися']
		]
	},
	'past-ity': {
		pos: 'verb',
		rows: rows(['шов', 'шла', 'шло', 'шли']),
		shown: 'прийти',
		// прийти́: прийшо́в, прийшла́. ви́йти keeps its stress: ви́йшов, ви́йшла
		forms: (headword) => {
			const moves = headword.endsWith('́');
			const stem = headword.replace(/ти́?$/, '');
			return (moves ? ['шо́в', 'шла́', 'шло́', 'шли́'] : ['шов', 'шла', 'шло', 'шли']).map((ending) => stem + ending);
		},
		stem: base,
		mistaken: (word) => [...ENDINGS, 'шел', 'шол', 'шев'].map((ending) => base(word) + ending),
		sentences: [
			['{Тато} [прийшов] додому пізно.', 'Dad came home late.', 'прийти́'],
			['{Мама} [пішла] в магазин.', 'Mum has gone to the shop.', 'піти́'],
			['{Брат} [пішов] на роботу.', 'My brother has gone to work.', 'піти́'],
			['{Він} [вийшов] із дому рано.', 'He left home early.', 'ви́йти'],
			['{Андрій} [знайшов] ключі.', 'Andrii found the keys.', 'знайти́'],
			['{Вона} [знайшла] роботу.', 'She found a job.', 'знайти́'],
			['{Сестра} [зайшла] в кафе.', 'My sister went into a café.', 'зайти́'],
			['{Оля} [вийшла] на балкон.', 'Olia went out onto the balcony.', 'ви́йти'],
			['{Сонце} [зійшло] рано.', 'The sun rose early.', 'зійти́'],
			['{Літо} [пройшло] швидко.', 'Summer went by quickly.', 'пройти́'],
			['{Цуценя} [прийшло] на кухню.', 'The puppy came into the kitchen.', 'прийти́'],
			['{Кошеня} [вийшло] на балкон.', 'The kitten went out onto the balcony.', 'ви́йти'],
			['{Гості} [прийшли] вчасно.', 'The guests came on time.', 'прийти́'],
			['{Діти} [пішли] до школи.', 'The children have gone to school.', 'піти́'],
			['{Ми} [перейшли] вулицю.', 'We crossed the street.', 'перейти́'],
			['{Вони} [зайшли] в магазин.', 'They went into a shop.', 'зайти́'],
			['{Учитель} [зайшов] у клас.', 'The teacher came into the classroom.', 'зайти́'],
			['{Донька} [перейшла] дорогу.', 'My daughter crossed the road.', 'перейти́'],
			['{Свято} [пройшло] добре.', 'The celebration went well.', 'пройти́'],
			['{Туристи} [вийшли] з автобуса.', 'The tourists got off the bus.', 'ви́йти']
		]
	}
};
