// Because, so and although, for the practice page (/practice): бо and тому що,
// тому, and хоча.
//
//   Я взяв парасольку, ___ йшов дощ.      бо       the reason comes after it
//   Йшов дощ, ___ я взяв парасольку.      тому́     the result comes after it
//   Він вийшов без куртки, ___ було холодно.   хоча́    not what one would expect
//
// тому and тому що differ by one little word and point opposite ways, which is
// why the first rule sets them side by side. The second sets a reason against
// its opposite. Most sentences of the two rules come in pairs, one turned round,
// so that only the meaning tells them apart.
//
// What the sources say (looked up 2026-12-23): Ukrainian Lessons has a page on
// тому and тому що with the same rule; Read Ukrainian! 19.3 lists бо, тому що
// and хоча. The 2024 State Standard has бо and тому що at A1; хоча was not
// found in the part read. No study was found of practising them.
//
// бо and тому що mean the same and are never offered against each other. What
// differs, that бо does not open a sentence, is a note on the lesson's page.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

export const BECAUSE_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'because-so': [
		...pickRows('because-reason', [
			['Я взяв парасольку, [бо] {йшов дощ}.', 'тому́', 'I took an umbrella because it was raining.', 'бо / тому́'],
			['Вона не прийшла на роботу, [тому́ що] {захворіла}.', 'тому́', 'She didn’t come to work because she had fallen ill.', 'тому́ що / тому́'],
			['Ми запізнилися, [бо] {автобус зламався}.', 'тому́', 'We were late because the bus broke down.', 'бо / тому́'],
			['Діти сміялися, [тому́ що] {клоун упав} у воду.', 'тому́', 'The children were laughing because the clown had fallen into the water.', 'тому́ що / тому́'],
			['Я вчу українську, [бо] {моя дружина з Харкова}.', 'тому́', 'I’m learning Ukrainian because my wife is from Kharkiv.', 'бо / тому́'],
			['Зачини, будь ласка, вікно, [бо] {мені холодно}.', 'тому́', 'Please close the window, because I’m cold.', 'бо / тому́'],
			['Він не п’є кави ввечері, [тому́ що] {потім не може заснути}.', 'тому́', 'He doesn’t drink coffee in the evening because then he can’t get to sleep.', 'тому́ що / тому́'],
			['Магазин не працює, [тому́ що] {сьогодні свято}.', 'тому́', 'The shop is closed because today is a holiday.', 'тому́ що / тому́'],
			['Говори тихіше, [бо] {дитина спить}.', 'тому́', 'Speak more quietly, because the child is asleep.', 'бо / тому́'],
			['Ми купили новий холодильник, [бо] {старий зламався}.', 'тому́', 'We bought a new fridge because the old one had broken.', 'бо / тому́']
		]),
		...pickRows('because-result', [
			['Ішов дощ, [тому́] {я взяв парасольку}.', 'бо', 'It was raining, so I took an umbrella.', 'тому́ / бо'],
			['Вона захворіла, [тому́] {не прийшла на роботу}.', 'тому́ що', 'She had fallen ill, so she didn’t come to work.', 'тому́ / тому́ що'],
			['Автобус зламався, [тому́] {ми запізнилися}.', 'бо', 'The bus broke down, so we were late.', 'тому́ / бо'],
			['Завтра свято, [тому́] {магазини не працюватимуть}.', 'тому́ що', 'Tomorrow is a holiday, so the shops will be closed.', 'тому́ / тому́ що'],
			['Моя дружина з Харкова, [тому́] {я вчу українську}.', 'бо', 'My wife is from Kharkiv, so I’m learning Ukrainian.', 'тому́ / бо'],
			['Мені стало холодно, [тому́] {я зачинила вікно}.', 'тому́ що', 'I got cold, so I closed the window.', 'тому́ / тому́ що'],
			['Від кави він погано спить, [тому́] {ввечері п’є чай}.', 'бо', 'Coffee makes him sleep badly, so in the evening he drinks tea.', 'тому́ / бо'],
			['У мене болить зуб, [тому́] {я йду до стоматолога}.', 'тому́ що', 'I have a toothache, so I’m going to the dentist.', 'тому́ / тому́ що'],
			['Старий холодильник зламався, [тому́] {ми купили новий}.', 'бо', 'The old fridge broke, so we bought a new one.', 'тому́ / бо'],
			['Квитки на поїзд закінчилися, [тому́] {ми поїхали автобусом}.', 'тому́ що', 'The train tickets had sold out, so we went by bus.', 'тому́ / тому́ що']
		])
	],
	'because-although': [
		...pickRows('although-despite', [
			['Він вийшов без куртки, [хоча́] {надворі було холодно}.', 'бо', 'He went out without a jacket, although it was cold outside.', 'хоча́ / бо'],
			['[Хоча́] {я дуже втомилася}, я ще трохи попрацюю.', 'тому́ що', 'Although I’m very tired, I’ll work a little longer.', 'хоча́ / тому́ що'],
			['Вона не виграла, [хоча́] {бігла дуже швидко}.', 'бо', 'She didn’t win, although she ran very fast.', 'хоча́ / бо'],
			['Ми купили цю картину, [хоча́] {вона коштувала дорого}.', 'тому́ що', 'We bought this painting, although it was expensive.', 'хоча́ / тому́ що'],
			['[Хоча́] {він живе тут десять років}, він не знає сусідів.', 'тому́ що', 'Although he has lived here for ten years, he doesn’t know his neighbours.', 'хоча́ / тому́ що'],
			['Я не зрозумів фільму, [хоча́] {дивився дуже уважно}.', 'бо', 'I didn’t understand the film, although I watched it very carefully.', 'хоча́ / бо'],
			['Діти не хочуть спати, [хоча́] {вже дуже пізно}.', 'бо', 'The children don’t want to sleep, although it’s very late.', 'хоча́ / бо'],
			['[Хоча́] {світить сонце}, надворі ще холодно.', 'тому́ що', 'Although the sun is shining, it’s still cold outside.', 'хоча́ / тому́ що'],
			['Бабуся пам’ятає все, [хоча́] {їй уже дев’яносто років}.', 'бо', 'Grandma remembers everything, although she is ninety.', 'хоча́ / бо'],
			['Він навіть не подякував, [хоча́] {ми довго йому допомагали}.', 'тому́ що', 'He didn’t even say thank you, although we had helped him for a long time.', 'хоча́ / тому́ що']
		]),
		...pickRows('although-reason', [
			['Він одягнув теплу куртку, [бо] {надворі було холодно}.', 'хоча́', 'He put on a warm jacket because it was cold outside.', 'бо / хоча́'],
			['Я лягла спати рано, [тому́ що] {дуже втомилася}.', 'хоча́', 'I went to bed early because I was very tired.', 'тому́ що / хоча́'],
			['Вона виграла, [бо] {бігла найшвидше}.', 'хоча́', 'She won because she ran the fastest.', 'бо / хоча́'],
			['Ми не купили цієї картини, [тому́ що] {вона коштувала надто дорого}.', 'хоча́', 'We didn’t buy this painting because it cost too much.', 'тому́ що / хоча́'],
			['Він знає всіх сусідів, [бо] {живе тут десять років}.', 'хоча́', 'He knows all his neighbours because he has lived here for ten years.', 'бо / хоча́'],
			['Я не зрозумів фільму, [бо] {заснув на початку}.', 'хоча́', 'I didn’t understand the film because I fell asleep at the beginning.', 'бо / хоча́'],
			['Дітям час спати, [бо] {вже дуже пізно}.', 'хоча́', 'It’s time for the children to go to bed, because it’s very late.', 'бо / хоча́'],
			['Сніг тане, [тому́ що] {світить сонце}.', 'хоча́', 'The snow is melting because the sun is shining.', 'тому́ що / хоча́'],
			['Бабуся не чує телефона, [бо] {телевізор працює дуже голосно}.', 'хоча́', 'Grandma can’t hear the phone because the television is very loud.', 'бо / хоча́'],
			['Він подякував нам, [тому́ що] {ми йому допомогли}.', 'хоча́', 'He thanked us because we had helped him.', 'тому́ що / хоча́']
		])
	]
};

export const BECAUSE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'because-so': [
		{ when: 'because-reason', clues: 'чому?', example: 'взяв парасольку, [бо] йшов дощ' },
		{ when: 'because-result', clues: 'і що далі?', example: 'йшов дощ, [тому́] я взяв парасольку' }
	],
	'because-although': [
		{ when: 'although-despite', clues: 'холодно, але …', example: 'без куртки, [хоча́] холодно' },
		{ when: 'although-reason', clues: 'холодно, тому …', example: 'у куртці, [бо] холодно' }
	]
};
