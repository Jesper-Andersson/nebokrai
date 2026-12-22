// The rules of the future's lesson (/grammar/future-tense) and their
// sentences, for agreement.ts to ask: who does it decides the ending, я буду
// читати, ти будеш читати; я прочитаю, ти прочитаєш.
//
// Four rules: буду with a verb of going on (the imperfective); the
// present's own endings on a verb of getting done (the perfective), one rule
// for each set of endings; and піти, прийти, поїхати and забути, whose future
// is made as буду is. Which of the two futures fits is asked elsewhere
// (aspect.ts, `aspect-future`): here the verb is given.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has
// буду читати and the future of some perfectives at A1, and читатиму, one word
// for буду читати, first at B1. So читатиму is named on the lesson's page and
// not asked. Beginners in Spanish understood a text with new future forms
// better where words told the time (Rossomondo 2007), so many sentences here say
// завтра or a day; that is reading, not filling in, and nothing found is about
// Ukrainian. The order of the rules is a guess.
//
// Kept out: послухати, which the dictionary has with two stresses, and the я
// and вони of купити, зробити and замовити, whose л is a lesson of its own.
import type { AgreementRule } from './agreement.ts';

const PEOPLE = ['я', 'ти', 'він, вона', 'ми', 'ви', 'вони'];
const rows = (endings: readonly string[]) => endings.map((ending, form) => ({ who: PEOPLE[form], ending, form }));

const FIRST = ['ю', 'єш', 'є', 'ємо', 'єте', 'ють'];
const SECOND = ['ю', 'иш', 'ить', 'имо', 'ите', 'ять'];
const HARD = ['у', 'еш', 'е', 'емо', 'ете', 'уть'];
const GOING = HARD.map((ending) => `д${ending}`);

/** прочитаєм, підем: the short form of ми, colloquial and in the dictionary, so taken as right when typed. */
const short = (form: string) => (form.endsWith('мо') ? [form.slice(0, -1)] : []);

/** The six forms of the verbs whose stress moves or whose stem is their own. */
const OWN: Readonly<Record<string, string>> = {
	'бу́ти': 'бу́ду бу́деш бу́де бу́демо бу́дете бу́дуть',
	'подзвони́ти': 'подзвоню́ подзво́ниш подзво́нить подзво́нимо подзво́ните подзво́нять',
	'поговори́ти': 'поговорю́ погово́риш погово́рить погово́римо погово́рите погово́рять',
	'звари́ти': 'зварю́ зва́риш зва́рить зва́римо зва́рите зва́рять',
	'переві́рити': 'переві́рю переві́риш переві́рить переві́римо переві́рите переві́рять',
	'повтори́ти': 'повторю́ повто́риш повто́рить повто́римо повто́рите повто́рять',
	'купи́ти': 'куплю́ ку́пиш ку́пить ку́пимо ку́пите ку́плять',
	'зроби́ти': 'зроблю́ зро́биш зро́бить зро́бимо зро́бите зро́блять',
	'замо́вити': 'замо́влю замо́виш замо́вить замо́вимо замо́вите замо́влять',
	'піти́': 'піду́ пі́деш пі́де пі́демо пі́дете пі́дуть',
	'прийти́': 'прийду́ при́йдеш при́йде при́йдемо при́йдете при́йдуть',
	'пої́хати': 'пої́ду пої́деш пої́де пої́демо пої́дете пої́дуть',
	'приї́хати': 'приї́ду приї́деш приї́де приї́демо приї́дете приї́дуть',
	'знайти́': 'знайду́ зна́йдеш зна́йде зна́йдемо зна́йдете зна́йдуть',
	'забу́ти': 'забу́ду забу́деш забу́де забу́демо забу́дете забу́дуть'
};
const own = (headword: string) => OWN[headword].split(' ');

/** прочита of прочитати, and приготу of приготувати, whose -ва- drops out. */
const firstStem = (word: string) => word.replace(/([ую])ва́?ти$|ти$/, '$1');
const secondStem = (word: string) => word.replace(/ити$/, '');
const goingStem = (word: string) => word.replace(/хати$|ти$/, '');

export const FUTURE: Readonly<Record<string, AgreementRule>> = {
	'future-budu': {
		pos: 'verb',
		rows: rows(GOING),
		shown: 'бути',
		forms: own,
		stem: goingStem,
		also: short,
		mistaken: () => ['будю', 'будиш', 'будить', 'будимо', 'будите', 'будять', 'будет'],
		sentences: [
			['Завтра {я} [буду] працювати вдома.', 'I’ll be working at home tomorrow.', 'бу́ти'],
			['{Ти} [будеш] пити каву?', 'Will you have coffee?', 'бу́ти'],
			['{Я} [буду] чекати на тебе.', 'I’ll be waiting for you.', 'бу́ти'],
			['Увечері {я} [буду] вдома.', 'I’ll be at home this evening.', 'бу́ти'],
			['Улітку {я} [буду] вчити українську.', 'I’ll be learning Ukrainian in summer.', 'бу́ти'],
			['{Ти} [будеш] удома сьогодні?', 'Will you be at home today?', 'бу́ти'],
			['Коли {ти} [будеш] обідати?', 'When will you have lunch?', 'бу́ти'],
			['Що {ти} [будеш] робити завтра?', 'What will you be doing tomorrow?', 'бу́ти'],
			['Завтра {погода} [буде] гарна.', 'The weather will be nice tomorrow.', 'бу́ти'],
			['{Оля} [буде] працювати в неділю.', 'Olia will be working on Sunday.', 'бу́ти'],
			['Скоро {він} [буде] говорити українською.', 'Soon he’ll be speaking Ukrainian.', 'бу́ти'],
			['{Ми} [будемо] святкувати в суботу.', 'We’ll be celebrating on Saturday.', 'бу́ти'],
			['Улітку {ми} [будемо] жити біля моря.', 'We’ll be living by the sea in summer.', 'бу́ти'],
			['Завтра {ми} [будемо] гуляти в парку.', 'We’ll be walking in the park tomorrow.', 'бу́ти'],
			['{Ви} [будете] вечеряти?', 'Will you have dinner?', 'бу́ти'],
			['{Ви} [будете] вдома ввечері?', 'Will you be at home this evening?', 'бу́ти'],
			['Що {ви} [будете] пити?', 'What will you have to drink?', 'бу́ти'],
			['Завтра {вони} [будуть] грати у футбол.', 'They’ll be playing football tomorrow.', 'бу́ти'],
			['{Гості} [будуть] тут о сьомій.', 'The guests will be here at seven.', 'бу́ти'],
			['{Діти} [будуть] спати в цій кімнаті.', 'The children will sleep in this room.', 'бу́ти']
		]
	},
	'future-done': {
		pos: 'verb',
		rows: rows(FIRST),
		shown: 'прочитати',
		forms: (headword) => FIRST.map((ending) => firstStem(headword) + ending).map((form) =>
			// приготува́ти: its stressed -ва- is gone, and the stress goes to the vowel before the ending
			form.includes('́') ? form : form.replace(/([ую])(?=(?:ю|єш|є|ємо|єте|ють)$)/, '$1́')),
		stem: firstStem,
		also: short,
		mistaken: (word) => {
			const stem = firstStem(word);
			const wrong = [...SECOND.slice(1), 'їш', 'їть', 'їмо', 'їте', 'еш', 'е', 'емо', 'ете', 'у', 'уть'].map((ending) => stem + ending);
			// приготуваю: the -ва- left in
			return /[ую]вати$/.test(word) ? [...wrong, ...FIRST.map((ending) => word.replace(/ти$/, '') + ending)] : wrong;
		},
		sentences: [
			['Завтра {я} [прочитаю] цю статтю.', 'I’ll read this article tomorrow.', 'прочита́ти'],
			['{Ти} [почекаєш] на мене?', 'Will you wait for me?', 'почека́ти'],
			['{Я} [приготую] вечерю.', 'I’ll make dinner.', 'приготува́ти'],
			['{Я} [почекаю] біля входу.', 'I’ll wait by the entrance.', 'почека́ти'],
			['{Я} [запитаю] маму.', 'I’ll ask Mum.', 'запита́ти'],
			['{Ти} [намалюєш] мені кота?', 'Will you draw me a cat?', 'намалюва́ти'],
			['{Ти} [прочитаєш] мені казку?', 'Will you read me a story?', 'прочита́ти'],
			['{Ти} [запитаєш] учителя?', 'Will you ask the teacher?', 'запита́ти'],
			['{Тато} [приготує] сніданок.', 'Dad will make breakfast.', 'приготува́ти'],
			['{Оля} [запитає] лікаря.', 'Olia will ask the doctor.', 'запита́ти'],
			['{Він} [подякує] бабусі.', 'He’ll thank Grandma.', 'подя́кувати'],
			['Завтра {ми} [пообідаємо] разом.', 'We’ll have lunch together tomorrow.', 'пообі́дати'],
			['Потім {ми} [погуляємо] в парку.', 'Then we’ll go for a walk in the park.', 'погуля́ти'],
			['{Ми} [приготуємо] борщ.', 'We’ll make borshch.', 'приготува́ти'],
			['{Ви} [почекаєте] п’ять хвилин?', 'Will you wait five minutes?', 'почека́ти'],
			['{Ви} [прочитаєте] мою статтю?', 'Will you read my article?', 'прочита́ти'],
			['{Ви} [скуштуєте] наш борщ?', 'Will you try our borshch?', 'скуштува́ти'],
			['{Друзі} [зачекають] на нас.', 'Our friends will wait for us.', 'зачека́ти'],
			['{Діти} [намалюють] квіти.', 'The children will draw flowers.', 'намалюва́ти'],
			['{Батьки} [подякують] лікарю.', 'My parents will thank the doctor.', 'подя́кувати']
		]
	},
	'future-done-yty': {
		pos: 'verb',
		rows: rows(SECOND),
		shown: 'подзвонити',
		forms: own,
		stem: secondStem,
		also: short,
		mistaken: (word) => {
			// подзвонеш; and купю, купять, the л forgotten
			return [...FIRST.slice(1), 'еш', 'е', 'емо', 'ете', 'уть', ...(/[бвмп]$/.test(secondStem(word)) ? ['ю', 'ять'] : [])].map((ending) => secondStem(word) + ending);
		},
		sentences: [
			['Завтра {я} [подзвоню] мамі.', 'I’ll call Mum tomorrow.', 'подзвони́ти'],
			['{Ти} [купиш] хліб?', 'Will you buy bread?', 'купи́ти'],
			['{Я} [поговорю] з ним.', 'I’ll talk to him.', 'поговори́ти'],
			['{Я} [зварю] каву.', 'I’ll make coffee.', 'звари́ти'],
			['{Я} [перевірю] пошту.', 'I’ll check my email.', 'переві́рити'],
			['{Ти} [подзвониш] мені?', 'Will you call me?', 'подзвони́ти'],
			['{Ти} [зробиш] мені чай?', 'Will you make me tea?', 'зроби́ти'],
			['{Ти} [поговориш] з Олею?', 'Will you talk to Olia?', 'поговори́ти'],
			['{Він} [купить] квитки.', 'He’ll buy the tickets.', 'купи́ти'],
			['{Мама} [зварить] борщ.', 'Mum will make borshch.', 'звари́ти'],
			['{Учитель} [перевірить] домашнє завдання.', 'The teacher will check the homework.', 'переві́рити'],
			['{Ми} [замовимо] піцу.', 'We’ll order a pizza.', 'замо́вити'],
			['{Ми} [зробимо] це разом.', 'We’ll do it together.', 'зроби́ти'],
			['Завтра {ми} [повторимо] ці слова.', 'We’ll go over these words tomorrow.', 'повтори́ти'],
			['{Ви} [повторите] це слово?', 'Will you repeat this word?', 'повтори́ти'],
			['{Ви} [подзвоните] завтра?', 'Will you call tomorrow?', 'подзвони́ти'],
			['Що {ви} [замовите]?', 'What will you order?', 'замо́вити'],
			['{Вони} [подзвонять] увечері.', 'They’ll call in the evening.', 'подзвони́ти'],
			['{Друзі} [зварять] каву.', 'Our friends will make coffee.', 'звари́ти'],
			['{Вони} [поговорять] завтра.', 'They’ll talk tomorrow.', 'поговори́ти']
		]
	},
	'future-go': {
		pos: 'verb',
		rows: rows(GOING),
		shown: 'піти',
		forms: own,
		stem: goingStem,
		also: short,
		mistaken: (word) => [
			...['дю', 'диш', 'дить', 'димо', 'дите', 'дять'].map((ending) => goingStem(word) + ending),
			...FIRST.map((ending) => word.replace(/ти$/, '') + ending),
			// Without its й, as Russian has it
			...(word === 'прийти' ? GOING.map((ending) => `при${ending}`) : [])
		],
		sentences: [
			['Завтра {я} [піду] до лікаря.', 'I’ll go to the doctor tomorrow.', 'піти́'],
			['Коли {ти} [прийдеш] додому?', 'When will you come home?', 'прийти́'],
			['{Я} [прийду] о восьмій.', 'I’ll come at eight.', 'прийти́'],
			['Улітку {я} [поїду] до Львова.', 'I’ll go to Lviv in summer.', 'пої́хати'],
			['{Я} [знайду] твої ключі.', 'I’ll find your keys.', 'знайти́'],
			['{Ти} [підеш] зі мною в кіно?', 'Will you go to the cinema with me?', 'піти́'],
			['Коли {ти} [приїдеш] до нас?', 'When will you come to visit us?', 'приї́хати'],
			['{Ти} не [забудеш] про мене?', 'You won’t forget me, will you?', 'забу́ти'],
			['{Тато} [приїде] завтра.', 'Dad will arrive tomorrow.', 'приї́хати'],
			['{Оля} [піде] на концерт.', 'Olia will go to the concert.', 'піти́'],
			['{Він} [знайде] роботу.', 'He’ll find a job.', 'знайти́'],
			['У суботу {ми} [поїдемо] в гори.', 'We’ll go to the mountains on Saturday.', 'пої́хати'],
			['{Ми} [прийдемо] о шостій.', 'We’ll come at six.', 'прийти́'],
			['Завтра {ми} [підемо] в музей.', 'We’ll go to the museum tomorrow.', 'піти́'],
			['Коли {ви} [приїдете] до Києва?', 'When will you come to Kyiv?', 'приї́хати'],
			['{Ви} [прийдете] на вечерю?', 'Will you come to dinner?', 'прийти́'],
			['{Ви} [поїдете] поїздом?', 'Will you go by train?', 'пої́хати'],
			['Завтра {гості} [поїдуть] додому.', 'The guests will go home tomorrow.', 'пої́хати'],
			['Завтра {діти} [підуть] до школи.', 'The children will go to school tomorrow.', 'піти́'],
			['{Батьки} [приїдуть] у неділю.', 'My parents will arrive on Sunday.', 'приї́хати']
		]
	}
};
