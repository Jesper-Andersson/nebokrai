// The tip over the first question of a rule never met: one easy sentence and
// one line of rule, in place of the rule's whole card (RuleCard.svelte), whose
// table of endings is a lot to read before the first thing to do. The card is
// still behind the "?". The user's pick of 2026-12-17 ("C"), tried first in
// three lessons (where, for-about, gov-dat) and given to every lesson the same
// day, before the trial had any figures. A rule with no tip would open its
// card, as before.
//
// The sentences are written by hand: present tense or no verb, the commonest
// words, the ending that changes in [ ], and nouns that change nothing else
// (not стіл → столі). Each rule has two, about different nouns, so that the
// one shown is never about the noun being asked for. The line of rule names
// no noun for the same reason. The endings of verbs are met the same way, with
// two verbs for the two nouns and all six endings in the line; in a choice
// between two verbs the whole verb is marked, and the line has both. Explanations are English in either interface
// language (user, 2026-11-18).
//
// Nothing here imports from Svelte, so `npm test` runs it.

import { plain } from '../search/normalize.ts';
import { pointOf } from './points.ts';

export interface TipExample {
	/** The ending in [ ], as markedParts (intros.ts) reads it: Мама в магазин[і]. */
	uk: string;
	en: string;
	/** The dictionary form of the word whose ending is marked: a noun, or a verb for the endings of verbs. */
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

/**
 * Whether a rule just met is asked in its easiest sentences: one with a tip
 * whose sentences are found in Tatoeba. Those made from a frame (the numbers,
 * who does what to whom, немає, the endings of verbs, the choice between two) are short and plain already.
 */
export const asksEasy = (point: string): boolean => Boolean(TIPS[point]) && pointOf(point)?.source === 'cloze';

/** The points of a round as they are asked for: those asked easy with no card yet get EASY_MARK. */
export const askEasy = (points: readonly string[], known: (point: string) => boolean): string[] =>
	points.map((point) => (asksEasy(point) && !known(point) ? point + EASY_MARK : point));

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
		rule: 'After {для} (for), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'bez-gen': {
		examples: [
			example('Чай без мед[у].', 'Tea without honey.', 'мед'),
			example('Кава без молок[а].', 'Coffee without milk.', 'молоко')
		],
		rule: 'After {без} (without), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'pro-acc': {
		examples: [
			example('Я читаю про Україн[у].', 'I am reading about Ukraine.', 'Україна'),
			example('Це книга про музик[у].', 'This is a book about music.', 'музика')
		],
		rule: 'After {про} (about), {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'za-acc': {
		examples: [
			example('Дякую за кав[у].', 'Thank you for the coffee.', 'кава'),
			example('Дякую за допомог[у].', 'Thank you for your help.', 'допомога')
		],
		rule: 'After {за} (thanking or paying for), {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Most other words for things do not change.'
	},
	'podobatysia-dat': {
		examples: [
			example('Мам[і] подобається кава.', 'Mum likes coffee.', 'мама'),
			example('Брат[ові] подобається чай.', 'My brother likes tea.', 'брат')
		],
		rule: 'The person who likes it takes {[-і]} for a woman ({-ка}: {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man. “I like it” is {мені подобається}.'
	},
	'diakuvaty-dat': {
		examples: [
			example('Я дякую мам[і] за обід.', 'I thank Mum for lunch.', 'мама'),
			example('Я дякую брат[ові] за допомогу.', 'I thank my brother for his help.', 'брат')
		],
		rule: 'The person you thank takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'viryty-dat': {
		examples: [
			example('Я вірю мам[і].', 'I believe Mum.', 'мама'),
			example('Я вірю брат[ові].', 'I believe my brother.', 'брат')
		],
		rule: 'The person you believe takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'pysaty-dat': {
		examples: [
			example('Я пишу брат[ові].', 'I am writing to my brother.', 'брат'),
			example('Я пишу мам[і].', 'I am writing to Mum.', 'мама')
		],
		rule: 'The person you write to takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'vidpovidaty-dat': {
		examples: [
			example('Я відповідаю сестр[і].', 'I am answering my sister.', 'сестра'),
			example('Я відповідаю брат[ові].', 'I am answering my brother.', 'брат')
		],
		rule: 'The person you answer takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'dopomahaty-dat': {
		examples: [
			example('Я допомагаю брат[ові].', 'I am helping my brother.', 'брат'),
			example('Я допомагаю мам[і].', 'I am helping Mum.', 'мама')
		],
		rule: 'The person you help takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'u-acc': {
		examples: [
			example('Я йду в школ[у].', 'I am going to school.', 'школа'),
			example('Ми їдемо в Україн[у].', 'We are going to Ukraine.', 'Україна')
		],
		rule: 'Where to, after {у} (or {в}): {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Most other words for things do not change.'
	},
	'na-acc': {
		examples: [
			example('Я йду на робот[у].', 'I am going to work.', 'робота'),
			example('Ми йдемо на пошт[у].', 'We are going to the post office.', 'пошта')
		],
		rule: 'To say where to, after {на} {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'do-gen': {
		examples: [
			example('Я йду до мам[и].', 'I am going to Mum’s.', 'мама'),
			example('Я йду до лікар[я].', 'I am going to the doctor.', 'лікар')
		],
		rule: 'After {до} (to), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'present-aty': {
		examples: [
			example('Я чита[ю] книжку.', 'I am reading a book.', 'читати'),
			example('Вона зна[є] відповідь.', 'She knows the answer.', 'знати')
		],
		rule: 'In most verbs, take off {-ти}, then add {[-ю]} ({я}), {[-єш]} ({ти}), {[-є]} (he, she), {[-ємо]} ({ми}), {[-єте]} ({ви}), {[-ють]} ({вони}).'
	},
	'present-uvaty': {
		examples: [
			example('Вона працю[є] в школі.', 'She works at a school.', 'працювати'),
			example('Я дяку[ю] мамі.', 'I am thanking Mum.', 'дякувати')
		],
		rule: 'In most verbs, take off {-вати}, then add {[-ю]} ({я}), {[-єш]} ({ти}), {[-є]} (he, she), {[-ємо]} ({ми}), {[-єте]} ({ви}), {[-ють]} ({вони}).'
	},
	'aspect-habit': {
		examples: [
			example('Я щодня [готував] вечерю.', 'I made dinner every day.', 'готувати'),
			example('Вона щодня [читала] книжку.', 'She read a book every day.', 'читати')
		],
		rule: 'Again and again: {щодня [читав]}. Once, and then the next thing: {[прочитав] і пішов}. Two verbs, one English “read”.'
	},
	'aspect-process': {
		examples: [
			example('Я нарешті [приготував] вечерю.', 'I finally finished making dinner.', 'приготувати'),
			example('Вона нарешті [прочитала] книжку.', 'She finally finished the book.', 'прочитати')
		],
		rule: 'Going on: {довго [читав]}. Finished: {нарешті [прочитав]}. Two verbs, one English “read”.'
	},
	'aspect-future': {
		examples: [
			example('Я [приберу] кухню й піду.', 'I’ll clean the kitchen and leave.', 'прибрати'),
			example('Він [буде читати] щодня.', 'He’ll read every day.', 'читати')
		],
		rule: 'Going on or repeated: {щодня [буду читати]}. Done, once: {[прочитаю] до кінця}. {буду} never goes with a perfective like {прочитати}.'
	},
	'motion-way': {
		examples: [
			example('Я [йду] в парк пішки.', 'I am going to the park on foot.', 'йти'),
			example('Він [їде] в парк машиною.', 'He is going to the park by car.', 'їхати')
		],
		rule: 'On foot: {[йду]}, from {йти}. By car, bus, train or bike: {[їду]}, from {їхати}. Two verbs, one English “go”.'
	},
	'motion-foot': {
		examples: [
			example('Завтра я [йду] на концерт.', 'I am going to a concert tomorrow.', 'йти'),
			example('Я часто [ходжу] на концерти.', 'I often go to concerts.', 'ходити')
		],
		rule: 'One trip, now or planned: {завтра [йду]}. How often, a skill or walking about: {часто [ходжу]}.'
	},
	'motion-ride': {
		examples: [
			example('Завтра він [їде] до Львова.', 'He is going to Lviv tomorrow.', 'їхати'),
			example('Він часто [їздить] до Львова.', 'He often goes to Lviv.', 'їздити')
		],
		rule: 'One trip, now or planned: {завтра [їду]}. How often, a skill or travelling around: {часто [їжджу]}.'
	},
	'motion-four': {
		examples: [
			example('Завтра ми [йдемо] туди пішки.', 'We are walking there tomorrow.', 'йти'),
			example('Він рідко [їздить] додому автобусом.', 'He rarely goes home by bus.', 'їздити')
		],
		rule: 'Ask two things. On foot ({[йду]}, {[ходжу]}) or by transport ({[їду]}, {[їжджу]})? Then: one trip ({[йду]}, {[їду]}) or how often ({[ходжу]}, {[їжджу]})?'
	},
	'present-yty': {
		examples: [
			example('Він говор[ить] українською.', 'He speaks Ukrainian.', 'говорити'),
			example('Я дзвон[ю] мамі.', 'I am calling Mum.', 'дзвонити')
		],
		rule: 'Take off {-ити}, then add {[-ю]} ({я}), {[-иш]} ({ти}), {[-ить]} (he, she), {[-имо]} ({ми}), {[-ите]} ({ви}), {[-ять]} ({вони}). Some {я} forms change.'
	},
	'past-who': {
		examples: [
			example('Сестра чита[ла] книжку.', 'My sister was reading a book.', 'читати'),
			example('Брат слуха[в] музику.', 'My brother was listening to music.', 'слухати')
		],
		rule: 'Take off {-ти}, then add {[-в]} (he), {[-ла]} (she), {[-ло]} (it) or {[-ли]} (more than one).'
	},
	'past-self': {
		examples: [
			example('Я купи[ла] хліб.', '“I bought bread,” a woman says.', 'купити'),
			example('Я забу[в] телефон.', '“I forgot my phone,” a man says.', 'забути')
		],
		rule: 'With {я} and {ти}, a man takes {[-в]} and a woman takes {[-ла]}. {Ви} takes {[-ли]}, even for one person.'
	},
	'past-sia': {
		examples: [
			example('Вона диви[лася] фільм.', 'She was watching a film.', 'дивитися'),
			example('Концерт закінчи[вся] пізно.', 'The concert ended late.', 'закінчитися')
		],
		rule: 'Take off {-тися}, then add {[-вся]} (he), {[-лася]} (she), {[-лося]} (it) or {[-лися]} (more than one).'
	},
	'past-ity': {
		examples: [
			example('Мама прий[шла] додому.', 'Mum came home.', 'прийти'),
			example('Він знай[шов] ключі.', 'He found the keys.', 'знайти')
		],
		rule: 'In verbs made from {йти}, take off {-ти} and add {[-шов]} (he), {[-шла]} (she), {[-шло]} (it) or {[-шли]} (more than one).'
	},
	'adj-hard': {
		examples: [
			example('Це нов[а] книга.', 'This is a new book.', 'новий'),
			example('Море тепл[е].', 'The sea is warm.', 'теплий')
		],
		rule: 'The ending goes by the noun: {[-ий]} (masculine), {[-а]} (feminine), {[-е]} (neuter), {[-і]} (more than one).'
	},
	'adj-soft': {
		examples: [
			example('Це останн[я] сторінка.', 'This is the last page.', 'останній'),
			example('Небо син[є].', 'The sky is blue.', 'синій')
		],
		rule: 'Adjectives in {-ій} are soft: {[-ій]} (masculine), {[-я]} (feminine), {[-є]} (neuter), {[-і]} (more than one).'
	},
	'adj-acc': {
		examples: [
			example('Я читаю нов[у] книгу.', 'I am reading a new book.', 'новий'),
			example('Вона годує маленьк[ого] кота.', 'She is feeding a small cat.', 'маленький')
		],
		rule: 'In the accusative: {[-у]} (feminine), {[-ого]} (masculine, living), {[-ий]} (masculine, a thing), {[-е]} (neuter).'
	},
	'future-budu': {
		examples: [
			example('Мама бу[де] вдома.', 'Mum will be at home.', 'бути'),
			example('Ми бу[демо] працювати.', 'We’ll be working.', 'бути')
		],
		rule: 'Say {бу[ду]} ({я}), {бу[деш]} ({ти}), {бу[де]} (he, she), {бу[демо]} ({ми}), {бу[дете]} ({ви}) or {бу[дуть]} ({вони}), then the verb in {-ти}.'
	},
	'future-done': {
		examples: [
			example('Він прочита[є] книжку.', 'He’ll read the book.', 'прочитати'),
			example('Ми запита[ємо] маму.', 'We’ll ask Mum.', 'запитати')
		],
		rule: 'Something you will get done needs no {буду}, only {[-ю]} ({я}), {[-єш]} ({ти}), {[-є]} (he, she), {[-ємо]} ({ми}), {[-єте]} ({ви}), {[-ють]} ({вони}).'
	},
	'future-done-yty': {
		examples: [
			example('Він подзвон[ить] завтра.', 'He’ll call tomorrow.', 'подзвонити'),
			example('Ти перевір[иш] пошту?', 'Will you check your email?', 'перевірити')
		],
		rule: 'Take off {-ити}, then add {[-ю]} ({я}), {[-иш]} ({ти}), {[-ить]} (he, she), {[-имо]} ({ми}), {[-ите]} ({ви}), {[-ять]} ({вони}). No {буду}.'
	},
	'future-go': {
		examples: [
			example('Мама прий[де] о шостій.', 'Mum will come at six.', 'прийти'),
			example('Ми пої[демо] до Києва.', 'We’ll go to Kyiv.', 'поїхати')
		],
		rule: 'These verbs end as {буду} does: {[-ду]} ({я}), {[-деш]} ({ти}), {[-де]} (he, she), {[-демо]} ({ми}), {[-дете]} ({ви}), {[-дуть]} ({вони}).'
	},
	'command-ai': {
		examples: [
			example('Тату, чита[й]!', 'Dad, read!', 'читати'),
			example('Діти, слуха[йте]!', 'Children, listen!', 'слухати')
		],
		rule: 'To someone you call {ти}, end the verb in {[-й]}. To several people, or to one you call {ви}, end it in {[-йте]}.'
	},
	'command-y': {
		examples: [
			example('Мамо, скаж[и] мені!', 'Mum, tell me!', 'сказати'),
			example('Діти, пиш[іть]!', 'Children, write!', 'писати')
		],
		rule: 'Take the {ти} form ({пишеш}) and change its ending to {[-и]}. For several people, or for {ви}, use {[-іть]}.'
	},
	'command-soft': {
		examples: [
			example('Тату, сяд[ь]!', 'Dad, sit down!', 'сісти'),
			example('Діти, встан[ьте]!', 'Children, stand up!', 'встати')
		],
		rule: 'Some commands end in {[-ь]} for {ти} and {[-ьте]} for {ви}. Start from the {ти} form: {станеш}, {стан[ь]}.'
	},
	'stem-pysaty': {
		examples: [
			example('Я пиш[у] листа.', 'I am writing a letter.', 'писати'),
			example('Ти хоч[еш] чаю?', 'Do you want some tea?', 'хотіти')
		],
		rule: 'The last consonant changes: {писати → пиш-}, {могти → мож-}. Then add {[-у]}, {[-еш]}, {[-е]}, {[-емо]}, {[-ете]}, {[-уть]}.'
	},
	'stem-zhyty': {
		examples: [
			example('Я жив[у] тут.', 'I live here.', 'жити'),
			example('Він йд[е] додому.', 'He is going home.', 'йти')
		],
		rule: 'Learn the {я} form with the verb: {жити, я живу}. The rest follows: {[-у]}, {[-еш]}, {[-е]}, {[-емо]}, {[-ете]}, {[-уть]}.'
	},
	'gender-who': {
		examples: [
			example('Це стіл, [він] новий.', 'This is a table, it is new.', 'стіл'),
			example('Це лампа, [вона] стара.', 'This is a lamp, it is old.', 'лампа')
		],
		rule: 'A noun ending in a consonant is {[він]}, in {-а} or {-я} {[вона]}, in {-о} or {-е} {[воно]}. More than one is {[вони]}.'
	},
	'gender-this': {
		examples: [
			example('Мені подобається ц[я] школа.', 'I like this school.', 'школа'),
			example('Скільки коштує ц[ей] чай?', 'How much is this tea?', 'чай')
		],
		rule: 'This goes by the noun: {ц[ей]} for {він}, {ц[я]} for {вона}, {ц[е]} for {воно}, {ц[і]} for more than one.'
	},
	'gender-hidden': {
		examples: [
			example('Це кінь, [він] молодий.', 'This is a horse, it is young.', 'кінь'),
			example('Це моя постіль, [вона] чиста.', 'This is my bedding, it is clean.', 'постіль')
		],
		rule: 'Learn the gender with the noun. In {-ь}: {[він]} or {[вона]}. In {-ння}, and {ім’я}: {[воно]}. Only plural: {[вони]}.'
	},
	'plural-ending': {
		examples: [
			example('Це мої кімнат[и].', 'These are my rooms.', 'кімната'),
			example('Тут є кафе й готел[і].', 'There are cafés and hotels here.', 'готель')
		],
		rule: 'Most take {[-и]}; after {ж}, {ч}, {ш}, {щ}, {-ь} or {-я} {[-і]}; {-й} and {-ія} {[-ї]}. Neuter: {-о} takes {[-а]}, {-е} {[-я]}, {-ння} stays.'
	},
	'plural-change': {
		examples: [
			example('Це мої кот[и].', 'These are my cats.', 'кіт'),
			example('Це теплі дн[і].', 'These are warm days.', 'день')
		],
		rule: 'The vowel before the last consonant can change ({і → о}) or drop out ({день → дн-}). Then add {[-и]} or {[-і]} as usual.'
	},
	'plural-own': {
		examples: [
			example('Тут є [люди].', 'There are people here.', 'людина'),
			example('Це мої [друзі].', 'These are my friends.', 'друг')
		],
		rule: 'Learn these whole: {людина → [люди]}, {дитина → [діти]}, {друг → [друзі]}, {око → [очі]}.'
	},
	'object-thing': {
		examples: [
			example('Я п’ю вод[у].', 'I am drinking water.', 'вода'),
			example('Вона співає пісн[ю].', 'She is singing a song.', 'пісня')
		],
		rule: 'What you eat, read or see: feminine {-а} becomes {[-у]} and {-я} becomes {[-ю]}. Other things stay as they are: {чай}, {молоко}.'
	},
	'object-living': {
		examples: [
			example('Я бачу друг[а].', 'I can see my friend.', 'друг'),
			example('Він любить тітк[у].', 'He loves his aunt.', 'тітка')
		],
		rule: 'A man or a male animal takes {[-а]} or {[-я]}. A woman, or any noun in {-а} or {-я}, takes {[-у]} or {[-ю]}.'
	},
	'pronoun-whom': {
		examples: [
			example('Він бачить [мене].', 'He can see me.', 'я'),
			example('Я люблю [її].', 'I love her.', 'вона')
		],
		rule: 'Whom you see, know or love: {[мене]}, {[тебе]}, {[його]}, {[її]}, {[нас]}, {[вас]}, {[їх]}.'
	},
	'pronoun-to': {
		examples: [
			example('Скажи [мені].', 'Tell me.', 'я'),
			example('Я пишу [їй].', 'I am writing to her.', 'вона')
		],
		rule: 'To whom you give, write or say something: {[мені]}, {[тобі]}, {[йому]}, {[їй]}, {[нам]}, {[вам]}, {[їм]}.'
	},
	'pronoun-u': {
		examples: [
			example('У [мене] є кіт.', 'I have a cat.', 'я'),
			example('У [нього] є кіт.', 'He has a cat.', 'він')
		],
		rule: 'After {у}, {до}, {для}, {без}: {[мене]}, {[тебе]}, {[нас]}, {[вас]}. Him, her and them begin with {н}: {[нього]}, {[неї]}, {[них]}.'
	},
	'pronoun-with': {
		examples: [
			example('Він зі [мною].', 'He is with me.', 'я'),
			example('Я з [нею].', 'I am with her.', 'вона')
		],
		rule: 'After {з} (with): {зі [мною]}, {[тобою]}, {[ним]}, {[нею]}, {[нами]}, {[вами]}, {[ними]}.'
	},
	'poss-my': {
		examples: [
			example('Це м[оя] книга.', 'This is my book.', 'мій'),
			example('Де тв[ої] речі?', 'Where are your things?', 'твій')
		],
		rule: 'Go by the thing, not by the owner: {м[ій]} (masculine), {м[оя]} (feminine), {м[оє]} (neuter), {м[ої]} (more than one). {твій} (your) is the same.'
	},
	'call-a': {
		examples: [
			example('Привіт, Світлан[о]!', 'Hi, Svitlana!', 'Світлана'),
			example('Де моя сестр[а]?', 'Where is my sister?', 'сестра')
		],
		rule: 'When you speak to someone, {-а} becomes {[-о]}. When you speak about them, it stays {[-а]}.'
	},
	'call-ia': {
		examples: [
			example('Привіт, Катрус[ю]!', 'Hi, Katrusia!', 'Катруся'),
			example('Дякую, Анастасі[є]!', 'Thank you, Anastasiia!', 'Анастасія')
		],
		rule: 'In short, fond names {-я} becomes {[-ю]} after a consonant. After a vowel, as in names in {-ія}, it becomes {[-є]}.'
	},
	'call-man': {
		examples: [
			example('Привіт, Роман[е]!', 'Hi, Roman!', 'Роман'),
			example('Дякую, Матві[ю]!', 'Thank you, Matvii!', 'Матвій')
		],
		rule: 'Most take {[-е]}. {-й} and {-ь} become {[-ю]}. {-ко} and {-ок} become {[-ку]}, and Dad and son take {[-у]} too.'
	},
	'call-title': {
		examples: [
			example('Дякую, пане Роман[е]!', 'Thank you, Mr Roman!', 'Роман'),
			example('Добрий день, пані Світлан[о]!', 'Hello, Ms Svitlana!', 'Світлана')
		],
		rule: '{пан} becomes {пане}, and {пані} stays. The name or job after it changes as usual: {[-е]}, {[-ю]}, {[-о]} or {[-є]}.'
	},
	'poss-our': {
		examples: [
			example('Це на[ша] машина.', 'This is our car.', 'наш'),
			example('Де ва[ші] діти?', 'Where are your children?', 'ваш')
		],
		rule: 'Go by the thing: {на[ш]} (masculine), {на[ша]} (feminine), {на[ше]} (neuter), {на[ші]} (more than one). {ваш} is your, said to people you call {ви}.'
	},
	'poss-his': {
		examples: [
			example('Це [його] мама.', 'This is his mum.', 'він'),
			example('Це [її] тато.', 'This is her dad.', 'вона')
		],
		rule: 'Go by the owner, as in English: {[його]} is his and {[її]} is her, whatever the thing is. They never change.'
	},
	'poss-their': {
		examples: [
			example('Це їхн[я] школа.', 'This is their school.', 'їхній'),
			example('Це їхн[є] яблуко.', 'This is their apple.', 'їхній')
		],
		rule: 'Their goes by the thing: {їхн[ій]} (masculine), {їхн[я]} (feminine), {їхн[є]} (neuter), {їхн[і]} (more than one).'
	},
	'comp-ish': {
		examples: [
			example('Ця сумка нов[іша].', 'This bag is newer.', 'новий'),
			example('Цей чай тепл[іший].', 'This tea is warmer.', 'теплий')
		],
		rule: 'For most adjectives, take off {-ий}, then add {[-іший]} (masculine), {[-іша]} (feminine), {[-іше]} (neuter) or {[-іші]} (more than one).'
	},
	'comp-own': {
		examples: [
			example('Ця сумка більш[а].', 'This bag is bigger.', 'великий'),
			example('Цей чай кращ[ий].', 'This tea is better.', 'добрий')
		],
		rule: 'Learn these whole, without -іш-: {великий → більш[ий]}, {добрий → кращ[ий]}. The ending goes by the noun: {[-ий]}, {[-а]}, {[-е]}, {[-і]}.'
	},
	'comp-most': {
		examples: [
			example('Це найбільш[а] сумка.', 'This is the biggest bag.', 'великий'),
			example('Це найкращ[ий] чай.', 'This is the best tea.', 'добрий')
		],
		rule: 'Put {най-} before the word for more: {кращий → найкращий}. The ending goes by the noun: {[-ий]}, {[-а]}, {[-е]}, {[-і]}.'
	},
	'who-acc': {
		examples: [
			example('Я бачу мам[у].', 'I see Mum.', 'мама'),
			example('Кіт бачить собак[у].', 'The cat sees the dog.', 'собака')
		],
		rule: 'The one the action is done to changes: {-а} becomes {[-у]}, {-я} becomes {[-ю]}, and a man or an animal takes {[-а]} or {[-я]}.'
	},
	'nemaie-gen': {
		examples: [
			example('Тут немає вод[и].', 'There is no water here.', 'вода'),
			example('У мене немає брат[а].', 'I have no brother.', 'брат')
		],
		rule: 'After {немає} (there is no), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'z-ins': {
		examples: [
			example('Кава з молок[ом].', 'Coffee with milk.', 'молоко'),
			example('Я гуляю з собак[ою].', 'I am walking with the dog.', 'собака')
		],
		rule: 'After {з} (with), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'z-gen': {
		examples: [
			example('Я з Україн[и].', 'I am from Ukraine.', 'Україна'),
			example('Він іде з робот[и].', 'He is coming from work.', 'робота')
		],
		rule: 'After {з} (out of, from), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'vid-gen': {
		examples: [
			example('Це лист від мам[и].', 'This is a letter from Mum.', 'мама'),
			example('Подарунок від брат[а].', 'A present from my brother.', 'брат')
		],
		rule: 'After {від} (from), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'one-nom': {
		examples: [
			example('У мене 1 сестр[а].', 'I have one sister.', 'сестра'),
			example('У мене 21 книг[а].', 'I have 21 books.', 'книга')
		],
		rule: 'After 1, 21, 31 and so on, the noun stays as the dictionary has it.'
	},
	'few-nom': {
		examples: [
			example('У мене 2 брат[и].', 'I have two brothers.', 'брат'),
			example('У мене 3 сестр[и].', 'I have three sisters.', 'сестра')
		],
		rule: 'After 2, 3 and 4, and 22, 23, 24 and so on, the noun is plural, mostly in {[-и]} or {[-і]}.'
	},
	'many-gen': {
		examples: [
			example('У групі 12 студент[ів].', 'The group has 12 students.', 'студент'),
			example('У мене 5 зошит[ів].', 'I have five notebooks.', 'зошит')
		],
		rule: 'From 5 to 20, and 25, 26 and so on, most nouns in a consonant take {[-ів]}, and most in {-а} drop it.'
	},
	'pislia-gen': {
		examples: [
			example('Після школ[и] я вдома.', 'After school I am at home.', 'школа'),
			example('Чай після обід[у].', 'Tea after lunch.', 'обід')
		],
		rule: 'After {після} (after), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'pered-ins': {
		examples: [
			example('Я стою перед школ[ою].', 'I am standing in front of the school.', 'школа'),
			example('Машина перед магазин[ом].', 'The car is in front of the shop.', 'магазин')
		],
		rule: 'After {перед} (in front of, before), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'cherez-acc': {
		examples: [
			example('Автобус через годин[у].', 'The bus comes in an hour.', 'година'),
			example('Я йду через площ[у].', 'I am walking across the square.', 'площа')
		],
		rule: 'After {через} (across; in an hour), {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Most other words for things do not change.'
	},
	'bilia-gen': {
		examples: [
			example('Кафе біля парк[у].', 'The café is by the park.', 'парк'),
			example('Аптека біля школ[и].', 'The pharmacy is by the school.', 'школа')
		],
		rule: 'After {біля} (by, near), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'za-ins': {
		examples: [
			example('Дача за міст[ом].', 'The dacha is out of town.', 'місто'),
			example('Сад за хат[ою].', 'The garden is behind the house.', 'хата')
		],
		rule: 'After {за} for where (behind, beyond), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'mizh-ins': {
		examples: [
			example('Між мам[ою] і братом.', 'Between Mum and my brother.', 'мама'),
			example('Між кав[ою] і чаєм.', 'Between coffee and tea.', 'кава')
		],
		rule: 'After {між} (between), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'sered-gen': {
		examples: [
			example('Серед студент[ів] є мій брат.', 'My brother is among the students.', 'студент'),
			example('Серед лікар[ів] є українці.', 'There are Ukrainians among the doctors.', 'лікар')
		],
		rule: 'After {серед} (among), the noun is mostly plural: many take {[-ів]}, and most in {-а} drop it.'
	},
	'po-loc': {
		examples: [
			example('Я йду по вулиц[і].', 'I am walking along the street.', 'вулиця'),
			example('Ми гуляємо по парк[у].', 'We are walking around the park.', 'парк')
		],
		rule: 'After {по} (around, along), most nouns end in {[-і]}, as after {у} and {на}. Many that end in {-к} take {[-у]}.'
	},
	'nad-ins': {
		examples: [
			example('Лампа над ліжк[ом].', 'The lamp is above the bed.', 'ліжко'),
			example('Птах над мор[ем].', 'A bird above the sea.', 'море')
		],
		rule: 'After {над} (above), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'pid-ins': {
		examples: [
			example('Кіт під машин[ою].', 'The cat is under the car.', 'машина'),
			example('Книга під газет[ою].', 'The book is under the newspaper.', 'газета')
		],
		rule: 'After {під} for where (under), {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'pid-acc': {
		examples: [
			example('Кіт лізе під машин[у].', 'The cat crawls under the car.', 'машина'),
			example('Я кладу ключ під книг[у].', 'I put the key under the book.', 'книга')
		],
		rule: 'After {під} for where to, {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'proty-gen': {
		examples: [
			example('Я проти план[у].', 'I am against the plan.', 'план'),
			example('Ми граємо проти Польщ[і].', 'We are playing against Poland.', 'Польща')
		],
		rule: 'After {проти} (against), {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'dyvytysia-na-acc': {
		examples: [
			example('Я дивлюся на мам[у].', 'I am looking at Mum.', 'мама'),
			example('Він дивиться на сестр[у].', 'He is looking at his sister.', 'сестра')
		],
		rule: 'What you look at, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'chekaty-na-acc': {
		examples: [
			example('Я чекаю на подруг[у].', 'I am waiting for my friend.', 'подруга'),
			example('Ми чекаємо на брат[а].', 'We are waiting for my brother.', 'брат')
		],
		rule: 'What you wait for, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'spodivatysia-na-acc': {
		examples: [
			example('Я сподіваюся на допомог[у].', 'I am hoping for help.', 'допомога'),
			example('Ми сподіваємося на перемог[у].', 'We are hoping for victory.', 'перемога')
		],
		rule: 'What you hope for, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'vidpovidaty-na-acc': {
		examples: [
			example('Я відповідаю на пропозиці[ю].', 'I am replying to the offer.', 'пропозиція'),
			example('Він відповідає на критик[у].', 'He is responding to the criticism.', 'критика')
		],
		rule: 'What you answer, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'rozrakhovuvaty-na-acc': {
		examples: [
			example('Я розраховую на брат[а].', 'I am counting on my brother.', 'брат'),
			example('Ми розраховуємо на допомог[у].', 'We are counting on help.', 'допомога')
		],
		rule: 'What you count on, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'khvority-na-acc': {
		examples: [
			example('Він хворіє на пневмоні[ю].', 'He has pneumonia.', 'пневмонія'),
			example('Вона хворіє на ангін[у].', 'She has tonsillitis.', 'ангіна')
		],
		rule: 'An illness, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'pratsiuvaty-ins': {
		examples: [
			example('Я працюю лікар[ем].', 'I work as a doctor.', 'лікар'),
			example('Вона працює медсестр[ою].', 'She works as a nurse.', 'медсестра')
		],
		rule: 'The job you work as: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'yikhaty-ins': {
		examples: [
			example('Я їду автобус[ом].', 'I am going by bus.', 'автобус'),
			example('Ми їдемо машин[ою].', 'We are going by car.', 'машина')
		],
		rule: 'What you go by: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'zaimatysia-ins': {
		examples: [
			example('Я займаюся музик[ою].', 'I do music.', 'музика'),
			example('Він займається спорт[ом].', 'He does sport.', 'спорт')
		],
		rule: 'What you do: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'pyshatysia-ins': {
		examples: [
			example('Я пишаюся сестр[ою].', 'I am proud of my sister.', 'сестра'),
			example('Мама пишається син[ом].', 'Mum is proud of her son.', 'син')
		],
		rule: 'What you are proud of: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'korystuvatysia-ins': {
		examples: [
			example('Я користуюся словник[ом].', 'I use a dictionary.', 'словник'),
			example('Він користується карт[ою].', 'He uses a map.', 'карта')
		],
		rule: 'What you use: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'tsikavytysia-ins': {
		examples: [
			example('Я цікавлюся історі[єю].', 'I am interested in history.', 'історія'),
			example('Він цікавиться політик[ою].', 'He is interested in politics.', 'політика')
		],
		rule: 'What you are interested in: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'boiatysia-gen': {
		examples: [
			example('Я боюся собак[и].', 'I am afraid of the dog.', 'собака'),
			example('Дитина боїться темряв[и].', 'The child is afraid of the dark.', 'темрява')
		],
		rule: 'What you are afraid of: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'vymahaty-gen': {
		examples: [
			example('Робота вимагає час[у].', 'The work takes time.', 'час'),
			example('Це вимагає уваг[и].', 'This needs attention.', 'увага')
		],
		rule: 'What something demands: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'potrebuvaty-gen': {
		examples: [
			example('Я потребую допомог[и].', 'I need help.', 'допомога'),
			example('Квітка потребує вод[и].', 'The flower needs water.', 'вода')
		],
		rule: 'What you need: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'dotrymuvatysia-gen': {
		examples: [
			example('Я дотримуюся дієт[и].', 'I am keeping to a diet.', 'дієта'),
			example('Ми дотримуємося план[у].', 'We are keeping to the plan.', 'план')
		],
		rule: 'What you keep to: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'unykaty-gen': {
		examples: [
			example('Я уникаю кав[и].', 'I avoid coffee.', 'кава'),
			example('Він уникає сестр[и].', 'He avoids his sister.', 'сестра')
		],
		rule: 'What you avoid: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'dosiahaty-gen': {
		examples: [
			example('Ми досягаємо мет[и].', 'We are reaching our goal.', 'мета'),
			example('Він досягає успіх[у].', 'He achieves success.', 'успіх')
		],
		rule: 'What you reach: {-а} becomes {[-и]} ({[-і]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-і/-ї]}. Others mostly take {[-а/-я]} or {[-у/-ю]}.'
	},
	'doviriaty-dat': {
		examples: [
			example('Я довіряю брат[ові].', 'I trust my brother.', 'брат'),
			example('Я довіряю сестр[і].', 'I trust my sister.', 'сестра')
		],
		rule: 'The person you trust takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'vdiachnyi-dat': {
		examples: [
			example('Я вдячний мам[і].', 'I am grateful to Mum.', 'мама'),
			example('Я вдячна брат[ові].', 'I am grateful to my brother.', 'брат')
		],
		rule: 'The person you are grateful to takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'zavazhaty-dat': {
		examples: [
			example('Музика заважає сестр[і].', 'The music disturbs my sister.', 'сестра'),
			example('Собака заважає сусід[ові].', 'The dog disturbs the neighbour.', 'сусід')
		],
		rule: 'The person something disturbs takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'telefonuvaty-dat': {
		examples: [
			example('Я телефоную мам[і].', 'I am phoning Mum.', 'мама'),
			example('Він телефонує друг[ові].', 'He is phoning his friend.', 'друг')
		],
		rule: 'The person you phone takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'radity-dat': {
		examples: [
			example('Діти радіють сніг[у].', 'The children are happy about the snow.', 'сніг'),
			example('Мама радіє весн[і].', 'Mum is happy about the spring.', 'весна')
		],
		rule: 'What you are happy about: {-а} becomes {[-і]}, and most others take {[-у]} or {[-ові]}.'
	},
	'zazdryty-dat': {
		examples: [
			example('Я заздрю брат[ові].', 'I envy my brother.', 'брат'),
			example('Вона заздрить сестр[і].', 'She envies her sister.', 'сестра')
		],
		rule: 'The person you envy takes {[-і]} for a woman ({-ка} becomes {-ц[і]}), {[-ові/-еві]} or {[-у/-ю]} for a man.'
	},
	'diakuvaty-za-acc': {
		examples: [
			example('Дякую за квітк[у].', 'Thank you for the flower.', 'квітка'),
			example('Дякую за вечер[ю].', 'Thank you for dinner.', 'вечеря')
		],
		rule: 'What you thank for, after {за}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'khvyliuvatysia-za-acc': {
		examples: [
			example('Я хвилююся за брат[а].', 'I am worried about my brother.', 'брат'),
			example('Мама хвилюється за дочк[у].', 'Mum is worried about her daughter.', 'дочка')
		],
		rule: 'The person you worry about, after {за}: {-а} becomes {[-у]} and {-я} becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'platyty-za-acc': {
		examples: [
			example('Я плачу за кав[у].', 'I am paying for the coffee.', 'кава'),
			example('Ми платимо за квартир[у].', 'We pay for the flat.', 'квартира')
		],
		rule: 'What you pay for, after {за}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Other words for things mostly stay as they are.'
	},
	'holosuvaty-za-acc': {
		examples: [
			example('Я голосую за парті[ю].', 'I am voting for the party.', 'партія'),
			example('Ми голосуємо за кандидат[а].', 'We are voting for the candidate.', 'кандидат')
		],
		rule: 'What you vote for, after {за}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'viryty-u-acc': {
		examples: [
			example('Я вірю в дружб[у].', 'I believe in friendship.', 'дружба'),
			example('Вона вірить у дол[ю].', 'She believes in fate.', 'доля')
		],
		rule: 'What you believe in, after {у/в}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}. Most other words for things do not change.'
	},
	'hraty-u-acc': {
		examples: [
			example('Ми граємо в гр[у].', 'We are playing a game.', 'гра'),
			example('Я граю в лотере[ю].', 'I play the lottery.', 'лотерея')
		],
		rule: 'A game, after {у} (or {в}): {-а} becomes {[-у]}, {-я} becomes {[-ю]}, and most games stay as they are.'
	},
	'hraty-na-loc': {
		examples: [
			example('Я граю на гітар[і].', 'I play the guitar.', 'гітара'),
			example('Він грає на бандур[і].', 'He plays the bandura.', 'бандура')
		],
		rule: 'An instrument, after {на}: most end in {[-і]}.'
	},
	'zoseredzhuvatysia-na-loc': {
		examples: [
			example('Я зосереджуюся на робот[і].', 'I am concentrating on work.', 'робота'),
			example('Він зосереджується на мет[і].', 'He concentrates on the goal.', 'мета')
		],
		rule: 'What you concentrate on, after {на}: most nouns end in {[-і]}.'
	},
	'napoliahaty-na-loc': {
		examples: [
			example('Я наполягаю на зустріч[і].', 'I insist on a meeting.', 'зустріч'),
			example('Лікар наполягає на дієт[і].', 'The doctor insists on a diet.', 'дієта')
		],
		rule: 'What you insist on, after {на}: most nouns end in {[-і]}.'
	},
	'skhozhyi-na-acc': {
		examples: [
			example('Я схожий на брат[а].', 'I look like my brother.', 'брат'),
			example('Вона схожа на мам[у].', 'She looks like her mum.', 'мама')
		],
		rule: 'The one you look like, after {на}: {-а} becomes {[-у]} and {-я} becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'serdytysia-na-acc': {
		examples: [
			example('Я серджуся на сестр[у].', 'I am angry with my sister.', 'сестра'),
			example('Мама сердиться на син[а].', 'Mum is angry with her son.', 'син')
		],
		rule: 'The one you are angry with, after {на}: {-а} becomes {[-у]} and {-я} becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'skarzhytysia-na-acc': {
		examples: [
			example('Він скаржиться на погод[у].', 'He complains about the weather.', 'погода'),
			example('Я скаржуся на сусід[а].', 'I complain about the neighbour.', 'сусід')
		],
		rule: 'What you complain about, after {на}: {-а} becomes {[-у]} and {-я} (not {-ння}) becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'obrazhatysia-na-acc': {
		examples: [
			example('Я ображаюся на подруг[у].', 'I am upset with my friend.', 'подруга'),
			example('Він ображається на брат[а].', 'He is upset with his brother.', 'брат')
		],
		rule: 'The one you are upset with, after {на}: {-а} becomes {[-у]} and {-я} becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'pokladatysia-na-acc': {
		examples: [
			example('Я покладаюся на друг[а].', 'I rely on my friend.', 'друг'),
			example('Ми покладаємося на мам[у].', 'We rely on Mum.', 'мама')
		],
		rule: 'The one you rely on, after {на}: {-а} becomes {[-у]} and {-я} becomes {[-ю]}; a man or an animal takes {[-а]} or {[-я]}.'
	},
	'rozmovliaty-z-ins': {
		examples: [
			example('Я розмовляю з мам[ою].', 'I am talking to Mum.', 'мама'),
			example('Він розмовляє з брат[ом].', 'He is talking to his brother.', 'брат')
		],
		rule: 'The one you talk to, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'zustrichatysia-z-ins': {
		examples: [
			example('Сьогодні я зустрічаюся з подруг[ою].', 'I am meeting my friend today.', 'подруга'),
			example('Завтра він зустрічається з друг[ом].', 'He is meeting his friend tomorrow.', 'друг')
		],
		rule: 'The one you meet, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'pohodzhuvatysia-z-ins': {
		examples: [
			example('Я погоджуюся з учител[ем].', 'I agree with the teacher.', 'учитель'),
			example('Він погоджується з сестр[ою].', 'He agrees with his sister.', 'сестра')
		],
		rule: 'The one you agree with, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'svarytysia-z-ins': {
		examples: [
			example('Я сварюся з брат[ом].', 'I am quarrelling with my brother.', 'брат'),
			example('Він свариться з сестр[ою].', 'He quarrels with his sister.', 'сестра')
		],
		rule: 'The one you quarrel with, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'proshchatysia-z-ins': {
		examples: [
			example('Я прощаюся з мам[ою].', 'I am saying goodbye to Mum.', 'мама'),
			example('Ми прощаємося з учител[ем].', 'We say goodbye to the teacher.', 'учитель')
		],
		rule: 'The one you say goodbye to, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'znaiomytysia-z-ins': {
		examples: [
			example('Я знайомлюся з сусід[ом].', 'I am getting to know the neighbour.', 'сусід'),
			example('Він знайомиться з дівчин[ою].', 'He is getting to know a girl.', 'дівчина')
		],
		rule: 'The one you get to know, after {з}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'sumuvaty-za-ins': {
		examples: [
			example('Я сумую за мам[ою].', 'I miss Mum.', 'мама'),
			example('Він сумує за Україн[ою].', 'He misses Ukraine.', 'Україна')
		],
		rule: 'What you miss, after {за}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'stezhyty-za-ins': {
		examples: [
			example('Я стежу за погод[ою].', 'I keep an eye on the weather.', 'погода'),
			example('Мама стежить за дитин[ою].', 'Mum keeps an eye on the child.', 'дитина')
		],
		rule: 'What you watch, after {за}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'nahliadaty-za-ins': {
		examples: [
			example('Я наглядаю за собак[ою].', 'I look after the dog.', 'собака'),
			example('Бабуся наглядає за онук[ом].', 'Grandma looks after her grandson.', 'онук')
		],
		rule: 'The one you look after, after {за}: {-а} becomes {[-ою]} ({[-ею]} after {ж}, {ч}, {ш}, {щ}), {-я} (not {-ння}) {[-ею/-єю]}. Most others take {[-ом/-ем/-єм]}.'
	},
	'prefix-arrive': {
		examples: [
			example('Мама [прийшла] додому.', 'Mum has come home.', 'прийти'),
			example('Тато [поїхав] на роботу.', 'Dad has left for work.', 'поїхати')
		],
		rule: 'Coming, to where we are: {[при]йти}, {[при]їхати}. Leaving, off and gone: {[пі]ти}, {[по]їхати}.'
	},
	'prefix-inside': {
		examples: [
			example('Вона [вийшла] з кімнати.', 'She went out of the room.', 'вийти'),
			example('Він [зайшов] у магазин.', 'He went into a shop.', 'зайти')
		],
		rule: 'In: {[за]йти в клас}, {[за]йти до класу}. Out: {[ви]йти з класу}. By transport: {[за]їхати}, {[ви]їхати}.'
	},
	'prefix-way': {
		examples: [
			example('Він [підійшов] до столу.', 'He went up to the table.', 'підійти'),
			example('Ми [перейшли] через дорогу.', 'We crossed the road.', 'перейти')
		],
		rule: 'Up to {[піді]йти до}, away {[віді]йти від}, across {[пере]йти через}, all the way {[ді]йти до}, round {[обі]йти}.'
	},
	'prefix-often': {
		examples: [
			example('Він щодня [приходить] пізно.', 'He comes late every day.', 'приходити'),
			example('Він щойно [прийшов] додому.', 'He has just come home.', 'прийти')
		],
		rule: 'Again and again: {щодня [приходить]}, with {-ходити} or {-їжджати}. Once: {щойно [прийшов]}, with {-йти} or {-їхати}.'
	},
	'yakyi-gender': {
		examples: [
			example('Це друг, [який] допоміг.', 'This is the friend who helped.', 'друг'),
			example('Ось книжка, [яка] загубилася.', 'Here’s the book that got lost.', 'книжка')
		],
		rule: 'It goes by the noun before: {друг, [який]}; {книжка, [яка]}; {місто, [яке]}; {люди, [які]}.'
	},
	'yakyi-case': {
		examples: [
			example('Дівчина, [яка] співає, моя сестра.', 'The girl who is singing is my sister.', 'дівчина'),
			example('Ось фото, [яке] вона зробила.', 'Here’s the photo she took.', 'фото')
		],
		rule: 'Who is singing? {дівчина, [яка] співає}. Whom do I see? {дівчина, [яку] я бачу}. Whom do I help? {дівчина, [якій] я допомагаю}.'
	},
	'yakyi-prep': {
		examples: [
			example('Дім, у [якому] вона живе.', 'The house she lives in.', 'дім'),
			example('Подруга, з [якою] я працюю.', 'The friend I work with.', 'подруга')
		],
		rule: 'The preposition comes first and gives the case: {дім, у [якому] я живу}; {друг, з [яким] я працюю}; {друг, до [якого] я їду}.'
	},
	'if-word': {
		examples: [
			example('Подзвони, [якщо] він прийде.', 'Call me if he comes.', 'якщо'),
			example('Прийшов би, [якби] міг.', 'He would come if he could.', 'якби')
		],
		rule: 'It may well happen: {[якщо] буде час}. Only imagined, with the past form: {[якби] був час, я б прийшов}.'
	},
	'if-verb': {
		examples: [
			example('Якби знала, [сказала б] тобі.', 'If I knew, I would tell you.', 'сказати'),
			example('Якщо зможу, [прийду] завтра.', 'If I can, I’ll come tomorrow.', 'прийти')
		],
		rule: 'After {якби} the past form, then the past form with {би}: {якби я [знав], я [сказав би]}. With {якщо}, usually the future: {[скажу]}.'
	},
	'shchob-word': {
		examples: [
			example('Я знаю, [що] він удома.', 'I know that he’s at home.', 'що'),
			example('Прошу, [щоб] ти слухав.', 'I’m asking you to listen.', 'щоб')
		],
		rule: 'A fact: {знаю, [що] він прийшов}. A wish or an aim: {хочу, [щоб] він прийшов}.'
	},
	'shchob-verb': {
		examples: [
			example('Прийшов, щоб [поговорити] з нами.', 'He came to talk to us.', 'поговорити'),
			example('Хочу, щоб він [подзвонив] мені.', 'I want him to call me.', 'подзвонити')
		],
		rule: 'The same person: {я прийшов, щоб [допомогти]}. Someone else: {хочу, щоб ти [допоміг]}, in the past form.'
	},
	'participle-ending': {
		examples: [
			example('Магазин уже [зачинений] на обід.', 'The shop is already closed for lunch.', 'зачинити'),
			example('Ось листи, [написані] від руки.', 'Here are the letters written by hand.', 'написати')
		],
		rule: 'It ends as an adjective does: {лист [написаний]}, {книжка [написана]}, {слово [написане]}, {у листі, [написаному] вчора}.'
	},
	'participle-who': {
		examples: [
			example('Це торт, [спечений] мамою.', 'This is a cake baked by Mum.', 'спекти'),
			example('Ось дівчина, [яка співала] вчора.', 'Here’s the girl who sang yesterday.', 'співати')
		],
		rule: 'What something was done to: {книжка, [написана] лікарем}. Who did it: {лікар, [який написав] книжку}.'
	},
	'participle-no': {
		examples: [
			example('Школу вже [відремонтовано] повністю.', 'The school has been completely repaired.', 'відремонтувати'),
			example('Кава вже [зварена] для тебе.', 'The coffee is already made for you.', 'зварити')
		],
		rule: 'The noun is accusative, with no subject: {книжку [написано]}. The noun is the subject: {книжка [написана]}.'
	},
	'adverb-time': {
		examples: [
			example('Він співав, [миючи] посуд.', 'He sang while washing the dishes.', 'мити'),
			example('Вона пішла, [зачинивши] двері.', 'She left, having closed the door.', 'зачинити')
		],
		rule: 'At the same time: {[читаючи]}, imperfective. Done first: {[прочитавши]}, perfective.'
	},
	'adverb-who': {
		examples: [
			example('Прийшовши, [вона лягла] спати.', 'When she got home, she went to bed.', 'лягти'),
			example('Дощило, [коли ми гуляли] містом.', 'It was raining when we were walking around town.', 'гуляти')
		],
		rule: 'One person does both: {повертаючись, [я зустрів] друга}. Two different subjects: {[коли я повертався], почався дощ}.'
	},
	'because-so': {
		examples: [
			example('Я сплю, [бо] втомився.', 'I’m sleeping because I’m tired.', 'бо'),
			example('Холодно, [тому] ми вдома.', 'It’s cold, so we’re at home.', 'тому')
		],
		rule: 'The reason comes after {[бо]} or {[тому що]}. The result comes after {[тому]}.'
	},
	'because-although': {
		examples: [
			example('Гуляємо, [хоча] вже пізно.', 'We’re out walking, although it’s late.', 'хоча'),
			example('Він їсть, [бо] голодний.', 'He’s eating because he’s hungry.', 'бо')
		],
		rule: 'The reason follows {[бо]}. What might have stopped it, but did not, follows {[хоча]}.'
	},
	'own-whose': {
		examples: [
			example('Мама любить [свою] роботу.', 'Mum loves her job.', 'свій'),
			example('Я люблю [її] борщ.', 'I love her borshch.', 'її')
		],
		rule: 'It belongs to the one who does it: {[свій]}. It belongs to someone else: {[його]}, {[її]}, {[їхній]}.'
	},
	'own-subject': {
		examples: [
			example('Тут живе [його] сестра.', 'His sister lives here.', 'його'),
			example('Він любить [свою] сестру.', 'He loves his sister.', 'свій')
		],
		rule: '{свій} does not usually go with the subject: {[її] син живе тут}, but {вона любить [свого] сина}.'
	},
	'own-form': {
		examples: [
			example('Я люблю [своє] місто.', 'I love my city.', 'місто'),
			example('Він говорить про [свою] роботу.', 'He is talking about his work.', 'робота')
		],
		rule: '{свій} takes the gender, number and case of its noun, as {мій} does: {сво[ю] сестру}, {сво[єму] братові}.'
	},
	'nobody-word': {
		examples: [
			example('Тут [ніхто] не живе.', 'Nobody lives here.', 'ніхто'),
			example('Там [хтось] співає.', 'Somebody is singing there.', 'хтось')
		],
		rule: 'With {не} or {немає}: {[ніхто]}, {[нічого]}. With a plain verb: {[хтось]}, {[щось]}.'
	},
	'nobody-verb': {
		examples: [
			example('Ніхто [не знає] цього слова.', 'Nobody knows this word.', 'знати'),
			example('Хтось [співає] на вулиці.', 'Somebody is singing in the street.', 'співати')
		],
		rule: 'After {ніхто}, {нічого}, {ніколи} the verb still needs {[не]}: {ніхто [не] знає}.'
	},
	'nobody-form': {
		examples: [
			example('Я [нічого] не чую.', 'I can’t hear anything.', 'ніщо'),
			example('Він [нікому] не вірить.', 'He trusts nobody.', 'ніхто')
		],
		rule: 'It takes the case the verb asks for: {[нікого] не бачу}. A preposition goes inside: {[ні з ким]}.'
	},
	'number-two': {
		examples: [
			example('Вона гуляє з [двома] дітьми.', 'She is out walking with two children.', 'два'),
			example('Сьогодні немає [трьох] учнів.', 'Three pupils are away today.', 'три')
		],
		rule: 'Genitive and locative: {[двох]}, {[трьох]}. Dative: {[двом]}, {[трьом]}. Instrumental: {[двома]}, {[трьома]}.'
	},
	'number-five': {
		examples: [
			example('Вона прийде після [п’яти] уроків.', 'She’ll come after five lessons.', 'п’ять'),
			example('Дім із [десятьма] вікнами.', 'A house with ten windows.', 'десять')
		],
		rule: 'Genitive, dative and locative: {п’ят[и]}, {десят[и]}. Instrumental: {п’ять[ма]}, {десять[ма]}.'
	},
	'number-noun': {
		examples: [
			example('П’ять [друзів] прийшли в гості.', 'Five friends came to visit.', 'друг'),
			example('З двома [сестрами] завжди весело.', 'With two sisters it’s always fun.', 'сестра')
		],
		rule: '{п’ять} unchanged gives {п’ять [друзів]}. Once the number changes, the noun takes the same case: {з п’ятьма [друзями]}.'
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
