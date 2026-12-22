// The rules of the lesson on asking and telling (/grammar/commands) and their
// sentences, for agreement.ts to ask: who is spoken to decides the ending,
// Мамо, почекай; Діти, почекайте.
//
// Three rules, by what the word for ти ends in: -й (читай), -и (пиши) and -ь
// (сядь). Each asks for ти and ви alike. The two forms offered beside the right
// one are the verb's ти and ви of the present or the future (читаєш, читаєте),
// which is what a learner who knows only those would say.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has the
// ти and ви of some commands at A1 (читай, читайте) and the ми (скажімо) at B1,
// so the latter is named on the lesson's page and not asked. Which verb of a
// pair a command wants (купи, but не купуй) is told there too and not asked:
// both are often good Ukrainian. No study was found of practising commands in
// Ukrainian; asking by who is spoken to is a guess.
//
// The person named stands in the vocative, and says ти or ви: a first name
// or one of the family is ти, пане and пані with a name are ви.
//
// Kept out: verbs with neither -й, -и nor -ь (вибач, перевір, їж), which the page names.
import type { AgreementRule } from './agreement.ts';
import { plain } from '../search/normalize.ts';

/** Four forms to a verb: the commands to ти and to ви, then ти and ви of its present or future. */
const VERBS: Readonly<Record<string, string>> = {
	'почека́ти': 'почека́й почека́йте почека́єш почека́єте',
	'да́ти': 'дай да́йте даси́ дасте́',
	'слу́хати': 'слу́хай слу́хайте слу́хаєш слу́хаєте',
	'чита́ти': 'чита́й чита́йте чита́єш чита́єте',
	'забува́ти': 'забува́й забува́йте забува́єш забува́єте',
	'запита́ти': 'запита́й запита́йте запита́єш запита́єте',
	'співа́ти': 'співа́й співа́йте співа́єш співа́єте',
	'відпочива́ти': 'відпочива́й відпочива́йте відпочива́єш відпочива́єте',
	'подя́кувати': 'подя́куй подя́куйте подя́куєш подя́куєте',
	'прочита́ти': 'прочита́й прочита́йте прочита́єш прочита́єте',
	'намалюва́ти': 'намалю́й намалю́йте намалю́єш намалю́єте',
	'сказа́ти': 'скажи́ скажі́ть ска́жеш ска́жете',
	'писа́ти': 'пиши́ пиші́ть пи́шеш пи́шете',
	'допомогти́': 'допоможи́ допоможі́ть допомо́жеш допомо́жете',
	'показа́ти': 'покажи́ покажі́ть пока́жеш пока́жете',
	'взя́ти': 'візьми́ візьмі́ть ві́зьмеш ві́зьмете',
	'купи́ти': 'купи́ купі́ть ку́пиш ку́пите',
	'говори́ти': 'говори́ говорі́ть гово́риш гово́рите',
	'розказа́ти': 'розкажи́ розкажі́ть розка́жеш розка́жете',
	'зачини́ти': 'зачини́ зачині́ть зачи́ниш зачи́ните',
	'принести́': 'принеси́ принесі́ть принесе́ш принесете́',
	'бу́ти': 'будь бу́дьте бу́деш бу́дете',
	'забу́ти': 'забу́дь забу́дьте забу́деш забу́дете',
	'сі́сти': 'сядь ся́дьте ся́деш ся́дете',
	'вста́ти': 'встань вста́ньте вста́неш вста́нете',
	'переста́ти': 'переста́нь переста́ньте переста́неш переста́нете',
	'діста́ти': 'діста́нь діста́ньте діста́неш діста́нете',
	'ки́нути': 'кинь ки́ньте ки́неш ки́нете',
	'ста́ти': 'стань ста́ньте ста́неш ста́нете'
};
const forms = (headword: string) => VERBS[headword].split(' ');

const STEMS = new Map(Object.keys(VERBS).map((headword) => [plain(headword), plain(forms(headword)[0]).slice(0, -1)]));
const PRESENT = new Set(Object.keys(VERBS).flatMap((headword) => forms(headword).map(plain)));
/** What is left of the command to ти without its last letter: пиш of пиши, сяд of сядь. */
const stem = (word: string) => STEMS.get(word)!;

const rows = (ending: string, endingVy: string) => [
	{ who: 'ти', ending, form: 0 },
	{ who: 'ви', ending: endingVy, form: 1 }
];

export const COMMANDS: Readonly<Record<string, AgreementRule>> = {
	'command-ai': {
		pos: 'verb',
		rows: rows('й', 'йте'),
		shown: 'читати',
		forms,
		stem,
		mistaken: (word) => ['и', 'ї', 'іть', 'їть', 'ите', 'їте', 'йть', 'йти'].map((ending) => stem(word) + ending),
		sentences: [
			['{Мамо}, [почекай] на мене!', 'Mum, wait for me!', 'почека́ти'],
			['{Діти}, [слухайте] казку.', 'Children, listen to the story.', 'слу́хати'],
			['{Тарасе}, [дай] мені ручку.', 'Taras, give me a pen.', 'да́ти'],
			['{Олю}, [слухай] уважно.', 'Olia, listen carefully.', 'слу́хати'],
			['{Синку}, [читай] далі.', 'Read on, son.', 'чита́ти'],
			['{Тату}, не [забувай] парасольку.', 'Dad, don’t forget your umbrella.', 'забува́ти'],
			['{Олено}, [запитай] Тараса.', 'Olena, ask Taras.', 'запита́ти'],
			['{Бабусю}, [відпочивай].', 'Have a rest, Grandma.', 'відпочива́ти'],
			['{Андрію}, [подякуй] бабусі.', 'Andrii, say thank you to Grandma.', 'подя́кувати'],
			['{Марку}, [прочитай] цей лист.', 'Marko, read this letter.', 'прочита́ти'],
			['{Маріє}, [намалюй] сонце.', 'Mariia, draw the sun.', 'намалюва́ти'],
			['{Пане Іване}, [почекайте] хвилинку.', 'Mr Ivan, wait a moment.', 'почека́ти'],
			['{Пані Олено}, [дайте] мені рахунок, будь ласка.', 'Ms Olena, give me the bill, please.', 'да́ти'],
			['{Друзі}, [читайте] українською.', 'Friends, read in Ukrainian.', 'чита́ти'],
			['{Діти}, не [забувайте] зошити.', 'Children, don’t forget your notebooks.', 'забува́ти'],
			['{Пане Андрію}, [запитайте] лікаря.', 'Mr Andrii, ask the doctor.', 'запита́ти'],
			['{Діти}, [подякуйте] вчительці.', 'Children, say thank you to the teacher.', 'подя́кувати'],
			['{Пані Ірино}, [прочитайте] цю статтю.', 'Ms Iryna, read this article.', 'прочита́ти'],
			['{Діти}, [намалюйте] дерево.', 'Children, draw a tree.', 'намалюва́ти'],
			['{Друзі}, [співайте] з нами!', 'Friends, sing with us!', 'співа́ти']
		]
	},
	'command-y': {
		pos: 'verb',
		rows: rows('и', 'іть'),
		shown: 'писати',
		forms,
		stem,
		// скажіте beside скажіть: heard in songs and in the west
		also: (form) => (form.endsWith('іть') ? [form.replace(/іть$/, 'іте')] : []),
		// скажите, as Russian has it; писай and сказай, made as читай is
		mistaken: (word) => [
			...['ите', 'ить', 'й', 'йте', 'ійте', 'ь', 'ьте'].map((ending) => stem(word) + ending),
			...(/ати$/.test(word) ? ['й', 'йте'].map((ending) => word.replace(/ти$/, '') + ending) : [])
			// говорить and говорите are the verb's own forms, and only the wrong ones here
		].filter((form) => !PRESENT.has(form) && !(/ити$/.test(word) && form === `${stem(word)}ить`)),
		sentences: [
			['{Тарасе}, [скажи] мені правду.', 'Taras, tell me the truth.', 'сказа́ти'],
			['{Діти}, [говоріть] тихіше.', 'Children, speak more quietly.', 'говори́ти'],
			['{Олю}, [пиши] мені щодня.', 'Olia, write to me every day.', 'писа́ти'],
			['{Мамо}, [допоможи] мені.', 'Mum, help me.', 'допомогти́'],
			['{Тату}, [покажи] мені фото.', 'Dad, show me the photo.', 'показа́ти'],
			['{Андрію}, [візьми] парасольку.', 'Andrii, take an umbrella.', 'взя́ти'],
			['{Олено}, [купи] молоко.', 'Olena, buy milk.', 'купи́ти'],
			['{Іване}, [говори] повільніше.', 'Ivan, speak more slowly.', 'говори́ти'],
			['{Бабусю}, [розкажи] нам казку.', 'Grandma, tell us a story.', 'розказа́ти'],
			['{Синку}, [зачини] двері.', 'Close the door, son.', 'зачини́ти'],
			['{Марку}, [принеси] стілець.', 'Marko, bring a chair.', 'принести́'],
			['{Пане Іване}, [скажіть], будь ласка, котра година.', 'Mr Ivan, please tell me what time it is.', 'сказа́ти'],
			['{Пані Олено}, [допоможіть] мені, будь ласка.', 'Ms Olena, help me, please.', 'допомогти́'],
			['{Друзі}, [пишіть] нам!', 'Friends, write to us!', 'писа́ти'],
			['{Пане Андрію}, [покажіть] мені дорогу.', 'Mr Andrii, show me the way.', 'показа́ти'],
			['{Діти}, [візьміть] яблука.', 'Children, take some apples.', 'взя́ти'],
			['{Пані Ірино}, [розкажіть] про Київ.', 'Ms Iryna, tell us about Kyiv.', 'розказа́ти'],
			['{Діти}, [зачиніть] вікно.', 'Children, close the window.', 'зачини́ти'],
			['{Друзі}, [принесіть] гітару.', 'Friends, bring a guitar.', 'принести́'],
			['{Мамо, тату}, [купіть] мені морозиво!', 'Mum, Dad, buy me an ice cream!', 'купи́ти']
		]
	},
	'command-soft': {
		pos: 'verb',
		rows: rows('ь', 'ьте'),
		shown: 'сісти',
		forms,
		stem,
		// будте without its ь; сяди and сядіть, made as пиши is
		mistaken: (word) => ['', 'те', 'и', 'іть', 'ите', 'ьти'].map((ending) => stem(word) + ending),
		sentences: [
			['{Тарасе}, [будь] обережний.', 'Taras, be careful.', 'бу́ти'],
			['{Пане Іване}, [сядьте], будь ласка.', 'Mr Ivan, sit down, please.', 'сі́сти'],
			['{Олю}, не [забудь] ключі.', 'Olia, don’t forget your keys.', 'забу́ти'],
			['{Мамо}, [сядь] біля мене.', 'Mum, sit down next to me.', 'сі́сти'],
			['{Синку}, [встань], будь ласка.', 'Stand up, please, son.', 'вста́ти'],
			['{Андрію}, [перестань] кричати.', 'Andrii, stop shouting.', 'переста́ти'],
			['{Тату}, [дістань] чашку із шафи.', 'Dad, get a cup out of the cupboard.', 'діста́ти'],
			['{Іване}, [кинь] мені м’яч.', 'Ivan, throw me the ball.', 'ки́нути'],
			['{Марку}, [стань] біля вікна.', 'Marko, stand by the window.', 'ста́ти'],
			['{Олено}, [будь] удома о шостій.', 'Olena, be at home at six.', 'бу́ти'],
			['{Бабусю}, [сядь] у крісло.', 'Grandma, sit down in the armchair.', 'сі́сти'],
			['{Діти}, [будьте] чемні.', 'Children, be good.', 'бу́ти'],
			['{Пані Олено}, не [забудьте] квиток.', 'Ms Olena, don’t forget your ticket.', 'забу́ти'],
			['{Діти}, [встаньте], будь ласка.', 'Children, stand up, please.', 'вста́ти'],
			['{Друзі}, [перестаньте] сперечатися.', 'Friends, stop arguing.', 'переста́ти'],
			['{Пане Андрію}, [будьте] обережні.', 'Mr Andrii, be careful.', 'бу́ти'],
			['{Діти}, не [забудьте] шапки.', 'Children, don’t forget your hats.', 'забу́ти'],
			['{Діти}, [станьте] в коло.', 'Children, stand in a circle.', 'ста́ти'],
			['{Друзі}, [киньте] нам м’яч.', 'Friends, throw us the ball.', 'ки́нути'],
			['{Діти}, [дістаньте] зошити.', 'Children, get out your notebooks.', 'діста́ти']
		]
	}
};
