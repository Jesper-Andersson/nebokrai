// Numbers in the cases, for the practice page (/practice). The lesson on
// numbers (numbers.ts) has 1, 2 to 4 and 5 and up as they stand after "I have":
// один брат, два брати, п'ять братів. Here the number itself changes:
//
//   Ми живемо біля ___ парків.        двох       біля asks for the genitive
//   Вона приїхала з ___ валізами.     п’ятьма́    з asks for the instrumental
//   Він гуляє з двома ___.            соба́ками   and the noun follows
//
// The first rule has 2, 3 and 4, which share their endings, the second 5 and
// up, and the third the noun: in the nominative and accusative the number
// decides its form (п'ять друзів), in every other case both take the same case
// (з п'ятьма друзями).
//
// What the sources say (looked up 2026-12-23): the forms are the dictionary's
// (Wiktionary, checked by a test) and Wikipedia's table. The 2024 State
// Standard has двох, двом and трьох at B1. No study was found of practising
// them.
//
// Each of these numbers has two good forms in some cases (п’яти́ and п’ятьо́х,
// п’ятьма́ and п’ятьома́). Only the shorter is asked for, and the other is never
// offered as wrong.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

export const NUMBER_CASE_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'number-two': [
		...pickRows('number-two-gen', [
			['Ми живемо {біля} [двох] великих {парків}.', 'два / двома́', 'We live near two big parks.', 'два'],
			['Вона повернулася {після} [трьох] {місяців} у Києві.', 'три / трьома́', 'She came back after three months in Kyiv.', 'три'],
			['Я не можу працювати {без} [двох] {чашок} кави вранці.', 'дві / двом', 'I can’t work without two cups of coffee in the morning.', 'два'],
			['Подарунок {від} [чотирьо́х] {друзів} лежить на столі.', 'чоти́ри / чотирьо́м', 'The present from four friends is on the table.', 'чоти́ри'],
			['Сьогодні в класі {немає} [двох] {учнів}, вони захворіли.', 'два / двом', 'Two pupils are missing from class today, they are ill.', 'два'],
			['Книжки лежать {на} [двох] {столах} біля вікна.', 'два / двома́', 'The books are on two tables by the window.', 'два'],
			['Він працює {у} [трьох] різних {школах}.', 'три / трьома́', 'He works at three different schools.', 'три'],
			['Цю виставу грають {в} [чотирьо́х] {театрах} міста.', 'чоти́ри / чотирма́', 'This play is on at four of the city’s theatres.', 'чоти́ри'],
			['За одне літо ми з’їздили {до} [трьох] {країн}.', 'три / трьом', 'In one summer we went to three countries.', 'три'],
			['Учора я {зустріла} [двох] {однокласників} у парку.', 'дві / двом', 'Yesterday I met two classmates in the park.', 'два']
		]),
		...pickRows('number-two-dat', [
			['Учителька {допомогла} [двом] {учням} виконати вправу.', 'двох / двома́', 'The teacher helped two pupils do the exercise.', 'два'],
			['Я {подарувала} квіти [трьом] {подругам}.', 'трьох / трьома́', 'I gave flowers to three friends.', 'три'],
			['Він {написав} листи [чотирьо́м] {письменникам}.', 'чотирьо́х / чотирма́', 'He wrote letters to four writers.', 'чоти́ри'],
			['Лікар {порадив} [двом] {пацієнтам} більше гуляти.', 'два / двома́', 'The doctor advised two patients to go for more walks.', 'два'],
			['Ми {дякуємо} [трьом] {сусідам} за допомогу з ремонтом.', 'три / трьох', 'We thank three neighbours for their help with the repairs.', 'три']
		]),
		...pickRows('number-two-ins', [
			['Вона прийшла на концерт {з} [двома́] {дітьми}.', 'двох / двом', 'She came to the concert with two children.', 'два'],
			['{Між} [двома́] {будинками} росте старий дуб.', 'два / двом', 'An old oak grows between two houses.', 'два'],
			['Він {володіє} [трьома́] {мовами} і вчить четверту.', 'трьох / трьом', 'He speaks three languages and is learning a fourth.', 'три'],
			['Ми їхали в автобусі ще {з} [чотирма́] {пасажирами}.', 'чотирьо́х / чотирьо́м', 'We were on the bus with four other passengers.', 'чоти́ри'],
			['Квартира {з} [трьома́] {кімнатами} коштує дорожче.', 'три / трьом', 'A flat with three rooms costs more.', 'три']
		])
	],
	'number-five': [
		...pickRows('number-five-y', [
			['Дитячий квиток діє {до} [семи́] {років}.', 'сім / сьома́', 'A child’s ticket is valid up to the age of seven.', 'сім'],
			['Ми чекали {близько} [десяти́] {хвилин}.', 'де́сять / десятьма́', 'We waited for about ten minutes.', 'де́сять'],
			['{Після} [п’яти́] {уроків} діти пішли додому.', 'п’ять / п’ятьма́', 'After five lessons the children went home.', 'п’ять'],
			['У нього {немає} навіть [двадцяти́] {гривень}.', 'два́дцять / двадцятьма́', 'He doesn’t even have twenty hryvnias.', 'два́дцять'],
			['Цей серіал складається {з} [шести́] {частин}.', 'шість / шістьма́', 'This series is made up of six parts.', 'шість'],
			['Він писав про це {в} [п’яти́] {листах}.', 'п’ять / п’ятьма́', 'He wrote about this in five letters.', 'п’ять'],
			['Ця виставка побувала {у} [восьми́] {містах}.', 'ві́сім / вісьма́', 'This exhibition has been to eight cities.', 'ві́сім'],
			['Нові кав’ярні відкрилися {на} [шести́] {вулицях} району.', 'шість / шістьма́', 'New cafés have opened on six streets of the district.', 'шість'],
			['Вона {допомагає} [десяти́] {родинам} у своєму місті.', 'де́сять / десятьма́', 'She helps ten families in her town.', 'де́сять'],
			['Учитель {роздав} зошити [семи́] {учням}.', 'сім / сьома́', 'The teacher handed out exercise books to seven pupils.', 'сім']
		]),
		...pickRows('number-five-ma', [
			['Вона приїхала {з} [п’ятьма́] {валізами}.', 'п’ять / п’яти́', 'She arrived with five suitcases.', 'п’ять'],
			['Кубок розіграють {між} [шістьма́] {командами}.', 'шість / шести́', 'The cup will be contested by six teams.', 'шість'],
			['Він {керує} [десятьма́] {працівниками}.', 'де́сять / десяти́', 'He manages ten employees.', 'де́сять'],
			['Вона виступала {перед} [вісьма́] {суддями}.', 'ві́сім / восьми́', 'She performed in front of eight judges.', 'ві́сім'],
			['На пагорбі стоїть дім {із} [сьома́] {вікнами}.', 'сім / семи́', 'On the hill stands a house with seven windows.', 'сім'],
			['Автобус {з} [двадцятьма́] {туристами} зупинився біля музею.', 'два́дцять / двадцяти́', 'A bus with twenty tourists stopped by the museum.', 'два́дцять'],
			['Родина {з} [п’ятьма́] {дітьми} переїхала на нашу вулицю.', 'п’ять / п’яти́', 'A family with five children has moved to our street.', 'п’ять'],
			['{Над} [шістьма́] {столами} висять червоні лампи.', 'шість / шести́', 'Red lamps hang above six tables.', 'шість'],
			['На столі стоїть торт {із} [десятьма́] {свічками}.', 'де́сять / десяти́', 'On the table there is a cake with ten candles.', 'де́сять'],
			['{За} [сьома́] {горами} жила стара чаклунка.', 'сім / семи́', 'Beyond seven mountains there lived an old witch.', 'сім']
		])
	],
	'number-noun': [
		...pickRows('number-noun-case', [
			['Він щовечора гуляє {з двома} [соба́ками].', 'соба́ки / соба́к', 'He goes for a walk with two dogs every evening.', 'соба́ка'],
			['Вона розмовляла {з п’ятьма} [студе́нтами].', 'студе́нтів / студе́нти', 'She talked to five students.', 'студе́нт'],
			['Наше село стоїть {між двома} [озе́рами].', 'озе́ра / озе́р', 'Our village stands between two lakes.', 'о́зеро'],
			['Я допоміг {трьом} [тури́стам] знайти вокзал.', 'тури́сти / тури́стів', 'I helped three tourists find the station.', 'тури́ст'],
			['Бабуся надіслала подарунки {п’яти} [ону́кам].', 'ону́ки / ону́ків', 'Grandma sent presents to five grandchildren.', 'ону́к'],
			['Про це написали {у трьох} [газе́тах].', 'газе́ти / газе́т', 'It was written about in three newspapers.', 'газе́та'],
			['Ми були {на двох} [конце́ртах] за один тиждень.', 'конце́рти / конце́ртів', 'We went to two concerts in one week.', 'конце́рт'],
			['Кімната {з чотирма} [ві́кнами] дуже світла.', 'ві́кна / ві́кон', 'A room with four windows is very light.', 'вікно́'],
			['Нові квартири здають {у шести} [буди́нках] на цій вулиці.', 'буди́нки / буди́нків', 'New flats are being let in six buildings on this street.', 'буди́нок'],
			['Узимку він спить {під двома} [ко́вдрами].', 'ко́вдри / ковдр', 'In winter he sleeps under two blankets.', 'ко́вдра']
		]),
		...pickRows('number-noun-plain', [
			['У класі стоять {чотири} [комп’ю́тери].', 'комп’ю́терів / комп’ю́терами', 'There are four computers in the classroom.', 'комп’ю́тер'],
			['Я прочитала {п’ять} [книжо́к] за літо.', 'книжки́ / книжка́ми', 'I read five books over the summer.', 'кни́жка'],
			['На столі лежать {три} [я́блука].', 'я́блук / я́блуками', 'There are three apples on the table.', 'я́блуко'],
			['Вона купила {шість} [квиткі́в] на концерт.', 'квитки́ / квитка́ми', 'She bought six tickets for the concert.', 'квито́к'],
			['Цей хліб коштує {двадцять} [гри́вень].', 'гри́вні / гри́внями', 'This bread costs twenty hryvnias.', 'гри́вня'],
			['Біля хати ростуть {чотири} [дере́ва].', 'дере́в / дере́вами', 'Four trees grow by the house.', 'де́рево'],
			['Він чекав {десять} [хвили́н], а потім пішов.', 'хвили́ни / хвили́нами', 'He waited ten minutes and then left.', 'хвили́на'],
			['Ми замовили {дві} [пі́ци] й салат.', 'піц / пі́цами', 'We ordered two pizzas and a salad.', 'пі́ца'],
			['У нашому місті є {сім} [музе́їв].', 'музе́ї / музе́ями', 'There are seven museums in our city.', 'музе́й'],
			['Вона вивчила {три} [мо́ви] ще в школі.', 'мов / мо́вами', 'She learned three languages while still at school.', 'мо́ва']
		])
	]
};

export const NUMBER_CASE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'number-two': [
		{ when: 'number-two-gen', clues: 'біля, після, без, у', example: 'біля [двох] парків' },
		{ when: 'number-two-dat', clues: 'допомогла кому?', example: 'допомогла [двом] учням' },
		{ when: 'number-two-ins', clues: 'з, між', example: 'з [двома́] дітьми' }
	],
	'number-five': [
		{ when: 'number-five-y', clues: 'до, після, у, кому?', example: 'після [п’яти́] уроків' },
		{ when: 'number-five-ma', clues: 'з, між, перед', example: 'з [п’ятьма́] валізами' }
	],
	'number-noun': [
		{ when: 'number-noun-case', clues: 'з п’ятьма, у трьох', example: 'з п’ятьма [студе́нтами]' },
		{ when: 'number-noun-plain', clues: 'три, п’ять', example: 'п’ять [книжо́к]' }
	]
};
