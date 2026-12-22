// Which verb of a pair, for the practice page (/practice): читати or
// прочитати. Ukrainian has two verbs where English has one. The imperfective
// (читати) shows an action going on or repeated, the perfective (прочитати)
// one that is done, once.
//
// Three rules, each a choice between the two and not a rule for one of them: a
// round of "щодня takes the imperfective" would have the same answer ten
// times. Two are in the past, where the two verbs are in the same form and
// nothing but the meaning tells them apart; a perfective has no present. The
// third is in the future, where the form differs too: буду читати, but
// прочитаю.
//
// What the research supports (looked up 2026-12-22): English-speaking
// beginners in Russian, whose verbs come in the same kind of pairs, use the
// imperfective by default in writing (57% of their past-tense verbs, Frontiers in
// Language Sciences 2023, 10.3389/flang.2023.1119026), so half of the
// sentences here want the perfective. No study was found that tests this
// kind of exercise, for Ukrainian or for Russian: choosing by a clue word is
// how textbooks teach it, and our own guess. The 2024 State Standard has both futures at A1 and the pairs at A2.
//
// Each sentence has to be wrong with the other verb. Left out, because both
// are good Ukrainian: вже and ніколи не (Я вже читав цю книжку), вчора alone,
// and коли before the other action. за with a time can also tell of a habit
// (we used to clean it in ten minutes), so those sentences name one day or
// one thing. завжди with the future: вона завжди допоможе is a promise.
// за годину is left out there too, as it also says an hour from now: ми будемо
// готувати вечерю за годину. за один вечір can only be how long it takes.
// нарешті alone would allow "at last he was reading"; there the English settles
// it. The English is shown with the question, so a sentence must be one-sided in
// the meaning it gives.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';

type Row = readonly [uk: string, other: string, word: string, partner: string, en: string];

const picks = (why: string, rows: readonly Row[]): Pick[] =>
	rows.map(([uk, other, word, partner, en]) => ({ uk, en, choices: [other], words: [word, partner], why }));

export const ASPECT_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'aspect-habit': [
		...picks('aspect-repeated', [
			['{Щодня} він [чита́в] газету.', 'прочита́в', 'чита́ти', 'прочита́ти', 'He read a newspaper every day.'],
			['Бабуся {щонеділі} [пекла́] пиріг.', 'спекла́', 'пекти́', 'спекти́', 'Grandma baked a pie every Sunday.'],
			['Ми {завжди} [купува́ли] хліб у цьому магазині.', 'купи́ли', 'купува́ти', 'купи́ти', 'We always bought bread in this shop.'],
			['Вона {часто} [писа́ла] мені листи.', 'написа́ла', 'писа́ти', 'написа́ти', 'She often wrote me letters.'],
			['Улітку ми {щовечора} [дзвони́ли] бабусі.', 'подзвони́ли', 'дзвони́ти', 'подзвони́ти', 'In summer we called Grandma every evening.'],
			['Він {завжди} [забува́в] парасольку.', 'забу́в', 'забува́ти', 'забу́ти', 'He always forgot his umbrella.'],
			['{Щоранку} вона [пила́] каву з молоком.', 'ви́пила', 'пи́ти', 'ви́пити', 'She drank coffee with milk every morning.'],
			['Мама {часто} [готува́ла] борщ.', 'приготува́ла', 'готува́ти', 'приготува́ти', 'Mum often made borshch.'],
			['Він {щосуботи} [прибира́в] квартиру.', 'прибра́в', 'прибира́ти', 'прибра́ти', 'He cleaned the flat every Saturday.'],
			['Сусід {часто} [допомага́в] нам.', 'допомі́г', 'допомага́ти', 'допомогти́', 'Our neighbour often helped us.']
		]),
		...picks('aspect-once', [
			['Він {раптом} [забу́в] моє ім’я.', 'забува́в', 'забу́ти', 'забува́ти', 'He suddenly forgot my name.'],
			['Він [ви́пив] каву {й пішов на роботу}.', 'пив', 'ви́пити', 'пи́ти', 'He drank his coffee and left for work.'],
			['Вона [купи́ла] хліб {і пішла додому}.', 'купува́ла', 'купи́ти', 'купува́ти', 'She bought bread and went home.'],
			['Дитина {раптом} [проки́нулася].', 'прокида́лася', 'проки́нутися', 'прокида́тися', 'The child suddenly woke up.'],
			['Він {взяв ключ і} [відчини́в] двері.', 'відчиня́в', 'відчини́ти', 'відчиня́ти', 'He took the key and opened the door.'],
			['Вона [прочита́ла] лист {і поклала його на стіл}.', 'чита́ла', 'прочита́ти', 'чита́ти', 'She read the letter and put it on the table.'],
			['Вона {взяла телефон і} [подзвони́ла] мамі.', 'дзвони́ла', 'подзвони́ти', 'дзвони́ти', 'She picked up the phone and called Mum.'],
			['Вона [написа́ла] лист {і пішла на пошту}.', 'писа́ла', 'написа́ти', 'писа́ти', 'She wrote a letter and went to the post office.'],
			['Я [поми́ла] посуд {і сіла відпочити}.', 'ми́ла', 'поми́ти', 'ми́ти', 'I washed the dishes and sat down to rest.'],
			['Він [прибра́в] кімнату {й пішов гуляти}.', 'прибира́в', 'прибра́ти', 'прибира́ти', 'He tidied the room and went for a walk.']
		])
	],
	'aspect-process': [
		...picks('aspect-lasting', [
			['Він {довго} [чита́в] цю книжку.', 'прочита́в', 'чита́ти', 'прочита́ти', 'He spent a long time reading this book.'],
			['Вона {цілий день} [писа́ла] статтю.', 'написа́ла', 'писа́ти', 'написа́ти', 'She was writing the article all day.'],
			['Ми {дві години} [готува́ли] вечерю.', 'приготува́ли', 'готува́ти', 'приготува́ти', 'We were making dinner for two hours.'],
			['Діти {весь вечір} [малюва́ли] кота.', 'намалюва́ли', 'малюва́ти', 'намалюва́ти', 'The children were drawing a cat all evening.'],
			['Я {довго} [вчив] цей вірш.', 'ви́вчив', 'вчи́ти', 'ви́вчити', 'I spent a long time learning this poem.'],
			['Він {увесь вечір} [роби́в] домашнє завдання.', 'зроби́в', 'роби́ти', 'зроби́ти', 'He was doing his homework all evening.'],
			['Вони {два роки} [будува́ли] цей дім.', 'збудува́ли', 'будува́ти', 'збудува́ти', 'They were building this house for two years.'],
			['Ми {цілий ранок} [прибира́ли] кухню.', 'прибра́ли', 'прибира́ти', 'прибра́ти', 'We were cleaning the kitchen all morning.'],
			['О восьмій він {все ще} [пив] чай.', 'ви́пив', 'пи́ти', 'ви́пити', 'At eight he was still drinking tea.'],
			['О дев’ятій я {все ще} [ми́ла] посуд.', 'поми́ла', 'ми́ти', 'поми́ти', 'At nine I was still washing the dishes.']
		]),
		...picks('aspect-done', [
			['Він {нарешті} [прочита́в] книжку {до кінця}.', 'чита́в', 'прочита́ти', 'чита́ти', 'He finally read the book to the end.'],
			['Цю статтю вона [написа́ла] {за два дні}.', 'писа́ла', 'написа́ти', 'писа́ти', 'She wrote this article in two days.'],
			['Учора ми [приготува́ли] вечерю {за пів години}.', 'готува́ли', 'приготува́ти', 'готува́ти', 'Yesterday we made dinner in half an hour.'],
			['Діти {нарешті} [намалюва́ли] кота.', 'малюва́ли', 'намалюва́ти', 'малюва́ти', 'The children finally finished drawing the cat.'],
			['Я [ви́вчив] цей вірш {за один вечір}.', 'вчив', 'ви́вчити', 'вчи́ти', 'I learnt this poem in one evening.'],
			['Він {нарешті} [зроби́в] домашнє завдання.', 'роби́в', 'зроби́ти', 'роби́ти', 'He finally finished his homework.'],
			['Вони [збудува́ли] цей дім {за рік}.', 'будува́ли', 'збудува́ти', 'будува́ти', 'They built this house in a year.'],
			['Сьогодні ми [прибра́ли] кухню {за десять хвилин}.', 'прибира́ли', 'прибра́ти', 'прибира́ти', 'Today we cleaned the kitchen in ten minutes.'],
			['Сьогодні він [ви́пив] чай {за одну хвилину}.', 'пив', 'ви́пити', 'пи́ти', 'Today he drank his tea in one minute.'],
			['Я {нарешті} [поми́ла] посуд.', 'ми́ла', 'поми́ти', 'ми́ти', 'I finally finished washing the dishes.']
		])
	],
	'aspect-future': [
		...picks('future-lasting', [
			['Завтра я {цілий день} [бу́ду чита́ти] цю книжку.', 'прочита́ю', 'чита́ти', 'прочита́ти', 'I’ll be reading this book all day tomorrow.'],
			['Улітку ми {щодня} [бу́демо готува́ти] вечерю разом.', 'приготу́ємо', 'готува́ти', 'приготува́ти', 'In summer we’ll make dinner together every day.'],
			['Вона {весь вечір} [бу́де писа́ти] статтю.', 'напи́ше', 'писа́ти', 'написа́ти', 'She’ll be writing the article all evening.'],
			['Ми {дві години} [бу́демо прибира́ти] кухню.', 'приберемо́', 'прибира́ти', 'прибра́ти', 'We’ll be cleaning the kitchen for two hours.'],
			['Тепер я {щодня} [бу́ду дзвони́ти] мамі.', 'подзвоню́', 'дзвони́ти', 'подзвони́ти', 'From now on I’ll call Mum every day.'],
			['Вони {довго} [бу́дуть будува́ти] цей міст.', 'збуду́ють', 'будува́ти', 'збудува́ти', 'They’ll be building this bridge for a long time.'],
			['Тепер я {щовечора} [бу́ду ми́ти] посуд.', 'поми́ю', 'ми́ти', 'поми́ти', 'From now on I’ll wash the dishes every evening.'],
			['Він {увесь ранок} [бу́де роби́ти] домашнє завдання.', 'зро́бить', 'роби́ти', 'зроби́ти', 'He’ll be doing his homework all morning.'],
			['Діти {цілу годину} [бу́дуть малюва́ти] кота.', 'намалю́ють', 'малюва́ти', 'намалюва́ти', 'The children will be drawing a cat for a whole hour.'],
			['Я {довго} [бу́ду вчи́ти] цей вірш.', 'ви́вчу', 'вчи́ти', 'ви́вчити', 'I’ll be learning this poem for a long time.']
		]),
		...picks('future-done', [
			['Завтра я {нарешті} [прочита́ю] цю книжку {до кінця}.', 'бу́ду чита́ти', 'прочита́ти', 'чита́ти', 'Tomorrow I’ll finally read this book to the end.'],
			['Ми [приготу́ємо] вечерю {й покличемо вас}.', 'бу́демо готува́ти', 'приготува́ти', 'готува́ти', 'We’ll make dinner and call you.'],
			['Вона [напи́ше] цю статтю {й одразу надішле її нам}.', 'бу́де писа́ти', 'написа́ти', 'писа́ти', 'She’ll write this article and send it to us straight away.'],
			['Ми [приберемо́] кухню {й підемо гуляти}.', 'бу́демо прибира́ти', 'прибра́ти', 'прибира́ти', 'We’ll clean the kitchen and go for a walk.'],
			['Я [подзвоню́] мамі {й одразу повернуся}.', 'бу́ду дзвони́ти', 'подзвони́ти', 'дзвони́ти', 'I’ll call Mum and come straight back.'],
			['Вони {нарешті} [збуду́ють] цей міст {до кінця}.', 'бу́дуть будува́ти', 'збудува́ти', 'будува́ти', 'They’ll finally finish building this bridge.'],
			['Я [поми́ю] посуд {і піду спати}.', 'бу́ду ми́ти', 'поми́ти', 'ми́ти', 'I’ll wash the dishes and go to bed.'],
			['Він [зро́бить] домашнє завдання {й піде гуляти}.', 'бу́де роби́ти', 'зроби́ти', 'роби́ти', 'He’ll do his homework and go for a walk.'],
			['Діти {швидко} [намалю́ють] кота {й підуть гуляти}.', 'бу́дуть малюва́ти', 'намалюва́ти', 'малюва́ти', 'The children will quickly draw a cat and go out to play.'],
			['Я [ви́вчу] цей вірш {за один вечір}.', 'бу́ду вчи́ти', 'ви́вчити', 'вчи́ти', 'I’ll learn this poem in one evening.']
		])
	]
};

export const ASPECT_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'aspect-habit': [
		{ when: 'aspect-repeated', clues: 'щодня, часто, завжди', example: 'щодня [чита́в]' },
		{ when: 'aspect-once', clues: 'раптом; … і пішов', example: '[прочита́в] і пішов' }
	],
	'aspect-process': [
		{ when: 'aspect-lasting', clues: 'довго, цілий день, дві години, все ще', example: 'довго [чита́в]' },
		{ when: 'aspect-done', clues: 'нарешті, за годину', example: 'нарешті [прочита́в]' }
	],
	'aspect-future': [
		{ when: 'future-lasting', clues: 'щодня, довго, цілий день', example: '[бу́ду чита́ти] цілий день' },
		{ when: 'future-done', clues: 'до кінця; … і піду', example: '[прочита́ю] до кінця' }
	]
};
