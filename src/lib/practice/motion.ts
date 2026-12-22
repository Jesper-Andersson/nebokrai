// The four verbs of motion, for the practice page (/practice): йти, ходити,
// їхати or їздити, in the "Choosing the verb" items (choice.ts).
//
//   Я ___ додому пішки.              йду, not їду        on foot
//   Я ___ в басейн двічі на тиждень. ходжу, not йду      how often
//   Ти вмієш ___ на велосипеді?      їздити, not їхати   a skill, not a trip
//
// English "go" says neither how nor how often, and Ukrainian asks for both.
// So the two questions are met one at a time, on foot or by transport first
// (motion-way), then this trip or not one trip (motion-foot, motion-ride),
// and only the last rule asks both at once, among all four verbs.
//
// What the research supports (looked up 2026-12-22): a review of teaching
// materials for the same verbs in Russian (Petrova 2024, Illinois State
// University) names direction, which English does not mark, as what English
// speakers struggle with, and says some teachers begin with on foot against
// by transport, as nearer to what learners know. Mixing forms that are easily
// confused helped with Spanish and French verbs a week later (Pan et al.
// 2025), and a round of the lesson mixes its rules. None of it is about
// Ukrainian; that this order is the best one is our own guess.
//
// Each rule has as many reasons, and sentences, for one verb as for the other,
// because a round asks the reasons in turn (drawChoice).
//
// Every sentence was written for Nebokrai and has a clue that leaves one verb
// right. Nebokrai has no native speaker to ask, so separate agents answered
// them without seeing which verb was meant. Left out on purpose, since both
// verbs can be heard there:
//   щодня, зазвичай   О котрій ти зазвичай ідеш на роботу? Each time is one
//                     trip one way.
//   зараз             "These days" as well as "now": Зараз вона їздить на
//                     роботу на метро.
//   вже               Він уже ходить до школи. Only with another clue.
//   a place alone, where on foot or by transport is asked.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';

type Row = readonly [uk: string, others: string, en: string];

/** The dictionary form of any form used here: їжджу and їздить are їздити, іде is іти. */
const wordOf = (form: string): string =>
	form.startsWith('й') ? 'йти' : form.startsWith('і') ? 'іти́' : form.startsWith('х') ? 'ходи́ти'
	: /^ї\u0301[жз]/.test(form) ? 'ї́здити' : 'ї́хати';

const picks = (why: string, rows: readonly Row[]): Pick[] =>
	rows.map(([uk, others, en]) => {
		const choices = others.split(' ');
		return { uk, en, choices, words: [/\[(.+)\]/.exec(uk)![1], ...choices].map(wordOf), why };
	});

export const MOTION_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'motion-way': [
		...picks('motion-foot-trip', [
			['Я [йду] додому {пішки}.', 'ї́ду', 'I’m going home on foot.'],
			['Діти [йдуть] до школи {пішки}.', 'ї́дуть', 'The children are going to school on foot.'],
			['Бабуся [йде] повільно, {з паличкою}.', 'ї́де', 'Grandma is walking slowly, with a stick.'],
			['Аптека поруч, тому я [йду] {пішки}.', 'ї́ду', 'The chemist’s is nearby, so I’m going on foot.'],
			['Вони [йдуть] {пішки}, тримаючись за руки.', 'ї́дуть', 'They’re walking along, holding hands.'],
			['Ми [йдемо́] {пішки}, бо машина зламалася.', 'ї́демо', 'We’re going on foot because the car has broken down.'],
			['Ви [йдете́] на вокзал {пішки}?', 'ї́дете', 'Are you going to the station on foot?'],
			['Він [іде́] нагору {сходами}.', 'ї́де', 'He’s going up the stairs.'],
			['Дівчинка [йде] {босоніж} по траві.', 'ї́де', 'A little girl is walking barefoot on the grass.'],
			['Вона [йде] {навшпиньки}, щоб не розбудити дитину.', 'ї́де', 'She’s walking on tiptoe so as not to wake the child.']
		]),
		...picks('motion-ride-trip', [
			['Ми [ї́демо] до Львова {поїздом}.', 'йдемо́', 'We’re going to Lviv by train.'],
			['Вона [ї́де] на роботу {автобусом}.', 'йде', 'She’s going to work by bus.'],
			['Ти [ї́деш] у парк {на велосипеді}?', 'йдеш', 'Are you going to the park by bike?'],
			['Тато [ї́де] додому {на машині}.', 'йде', 'Dad is going home by car.'],
			['Ви [ї́дете] в центр {на таксі}?', 'йдете́', 'Are you going to the centre by taxi?'],
			['Я {в трамваї}, [ї́ду] додому.', 'йду', 'I’m on the tram, going home.'],
			['Дівчина [ї́де] {на самокаті}.', 'йде', 'A girl is riding a scooter.'],
			['Туристи [ї́дуть] у гори {автобусом}.', 'йдуть', 'The tourists are going to the mountains by bus.'],
			['Я [ї́ду] до бабусі {електричкою}.', 'йду', 'I’m going to Grandma’s by local train.'],
			['Він [ї́де] лісом {на мотоциклі}.', 'іде́', 'He’s riding a motorbike through the forest.']
		])
	],
	'motion-foot': [
		...picks('motion-now-yty', [
			['Я {саме} [йду] до магазину, тобі щось купити?', 'ходжу́', 'I’m just going to the shop. Can I get you anything?'],
			['{Дивись}, до нас [іде́] твій тато!', 'хо́дить', 'Look, your dad is coming towards us!'],
			['{Стій}, куди ти [йдеш]?', 'хо́диш', 'Stop, where are you going?'],
			['{Зачекай}, я вже [йду]!', 'ходжу́', 'Wait, I’m coming!'],
			['Вони вже [йдуть] додому, {будуть за п’ять хвилин}.', 'хо́дять', 'They’re on their way home, they’ll be here in five minutes.']
		]),
		...picks('motion-often-khodyty', [
			['Я [ходжу́] в басейн {двічі на тиждень}.', 'йду', 'I go to the pool twice a week.'],
			['Він {рідко} [хо́дить] у кіно.', 'йде', 'He rarely goes to the cinema.'],
			['Вони {ніколи} не [хо́дять] до ресторанів.', 'йдуть', 'They never go to restaurants.'],
			['Ти {часто} [хо́диш] у театр?', 'йдеш', 'Do you often go to the theatre?'],
			['Ми [хо́димо] на ринок {раз на тиждень}.', 'йдемо́', 'We go to the market once a week.']
		]),
		...picks('motion-plan-yty', [
			['{Сьогодні ввечері} ми [йдемо́] до театру.', 'хо́димо', 'This evening we’re going to the theatre.'],
			['{Завтра} вони [йдуть] до лікаря.', 'хо́дять', 'Tomorrow they’re going to the doctor.'],
			['{У суботу} я [йду] на день народження до подруги.', 'ходжу́', 'On Saturday I’m going to a friend’s birthday party.'],
			['Ти [йдеш] {завтра} на концерт?', 'хо́диш', 'Are you going to the concert tomorrow?'],
			['{Сьогодні після роботи} він [іде́] до перукаря.', 'хо́дить', 'He’s going to the hairdresser’s after work today.']
		]),
		...picks('motion-general-khodyty', [
			['Вона [хо́дить] по кімнаті {туди-сюди}.', 'йде', 'She’s walking up and down the room.'],
			['Малюк уже {вміє} [ходи́ти].', 'йти', 'The baby can already walk.'],
			['Лікар радить {більше} [ходи́ти] пішки.', 'йти', 'The doctor advises walking more.'],
			['Після операції дідусь {знову вчиться} [ходи́ти].', 'йти', 'After his operation Grandpa is learning to walk again.'],
			['Туристи {цілий день} [хо́дять] містом.', 'іду́ть', 'The tourists spend all day walking around the city.']
		])
	],
	'motion-ride': [
		...picks('motion-now-yikhaty', [
			['Ми вже [ї́демо] додому, {будемо за годину}.', 'ї́здимо', 'We’re on our way home, we’ll be there in an hour.'],
			['Вона вже [ї́де], {буде за десять хвилин}.', 'ї́здить', 'She’s on her way, she’ll be here in ten minutes.'],
			['Він {у таксі}, [ї́де] в аеропорт.', 'ї́здить', 'He’s in a taxi, on his way to the airport.'],
			['{Дивись}, до нас [ї́дуть] гості!', 'ї́здять', 'Look, our guests are coming!'],
			['Я {в поїзді}, [ї́ду] до Львова.', 'ї́жджу', 'I’m on the train, on my way to Lviv.']
		]),
		...picks('motion-often-yizdyty', [
			['Ми [ї́здимо] на море {раз на рік}.', 'ї́демо', 'We go to the seaside once a year.'],
			['Я {рідко} [ї́жджу] на таксі.', 'ї́ду', 'I rarely take a taxi.'],
			['Вони {ніколи} не [ї́здять] на метро.', 'ї́дуть', 'They never take the metro.'],
			['Мої батьки [ї́здять] у село {двічі на місяць}.', 'ї́дуть', 'My parents go to their village twice a month.'],
			['Ти {часто} [ї́здиш] до Києва?', 'ї́деш', 'Do you often go to Kyiv?']
		]),
		...picks('motion-plan-yikhaty', [
			['{Завтра} я [ї́ду] до Києва.', 'ї́жджу', 'I’m going to Kyiv tomorrow.'],
			['{Наступного тижня} вони [ї́дуть] до Одеси.', 'ї́здять', 'They’re going to Odesa next week.'],
			['Куди ви [ї́дете] у відпустку {цього літа}?', 'ї́здите', 'Where are you going on holiday this summer?'],
			['{У п’ятницю} ми [ї́демо] до бабусі.', 'ї́здимо', 'We’re going to Grandma’s on Friday.'],
			['{Післязавтра} він [ї́де] до Польщі.', 'ї́здить', 'He’s going to Poland the day after tomorrow.']
		]),
		...picks('motion-general-yizdyty', [
			['Таксист {цілий день} [ї́здить] містом.', 'ї́де', 'The taxi driver spends all day driving around the city.'],
			['Ти {вмієш} [ї́здити] на велосипеді?', 'ї́хати', 'Can you ride a bike?'],
			['Моя донька {вчиться} [ї́здити] верхи.', 'ї́хати', 'My daughter is learning to ride a horse.'],
			['Діти {цілий день} [ї́здять] на велосипедах {по двору}.', 'ї́дуть', 'The children spend all day riding their bikes around the yard.'],
			['Мій брат {не вміє} [ї́здити] на мотоциклі.', 'ї́хати', 'My brother can’t ride a motorbike.']
		])
	],
	'motion-four': [
		...picks('motion-foot-trip', [
			['{Дивись}, онде діти [йдуть] до школи {пішки}.', 'хо́дять ї́дуть ї́здять', 'Look, there are the children, walking to school.'],
			['{Автобус не приїхав}, тож ми [йдемо́] {пішки}.', 'хо́димо ї́демо ї́здимо', 'The bus didn’t come, so we’re walking.'],
			['Я вже [йду] додому {пішки}, {буду за пів години}.', 'ходжу́ ї́ду ї́жджу', 'I’m already walking home, I’ll be there in half an hour.'],
			['{Сьогодні ввечері} ми [йдемо́] додому {пішки}.', 'хо́димо ї́демо ї́здимо', 'This evening we’re walking home.'],
			['{Завтра} він [іде́] на роботу {пішки}.', 'хо́дить ї́де ї́здить', 'He’s walking to work tomorrow.']
		]),
		...picks('motion-ride-often', [
			['Вона [ї́здить] до батьків {поїздом} {двічі на місяць}.', 'ї́де йде хо́дить', 'She goes to her parents’ by train twice a month.'],
			['Ми {ніколи} не [ї́здимо] {на таксі}.', 'ї́демо йдемо́ хо́димо', 'We never take a taxi.'],
			['Він [ї́здить] у місто {автобусом} {раз на тиждень}.', 'ї́де іде́ хо́дить', 'He goes to town by bus once a week.'],
			['Я {рідко} [ї́жджу] на роботу {велосипедом}.', 'ї́ду йду ходжу́', 'I rarely go to work by bike.'],
			['Вони {двічі на рік} [ї́здять] до Києва {поїздом}.', 'ї́дуть іду́ть хо́дять', 'They go to Kyiv by train twice a year.']
		]),
		...picks('motion-ride-trip', [
			['{Завтра} я [ї́ду] до Одеси {поїздом}.', 'ї́жджу йду ходжу́', 'Tomorrow I’m going to Odesa by train.'],
			['{Дивись}, твій брат [ї́де] до нас {на велосипеді}!', 'ї́здить іде́ хо́дить', 'Look, your brother is cycling towards us!'],
			['Вона {ще в дорозі}, [ї́де] на роботу {автобусом}.', 'ї́здить йде хо́дить', 'She’s not there yet: she’s on her way to work by bus.'],
			['{Наступного тижня} ми [ї́демо] в Карпати {машиною}.', 'ї́здимо йдемо́ хо́димо', 'Next week we’re going to the Carpathians by car.'],
			['Ти {вже в таксі}, [ї́деш] додому?', 'ї́здиш йдеш хо́диш', 'Are you already in a taxi on your way home?']
		]),
		...picks('motion-foot-often', [
			['Я {ніколи} не [ходжу́] на роботу {пішки}.', 'йду ї́ду ї́жджу', 'I never walk to work.'],
			['Вони {рідко} [хо́дять] до школи {пішки}.', 'йдуть ї́дуть ї́здять', 'They rarely walk to school.'],
			['Ми {двічі на тиждень} [хо́димо] до школи {пішки}.', 'ідемо́ ї́демо ї́здимо', 'We walk to school twice a week.'],
			['Вона {раз на тиждень} [хо́дить] {пішки} до сусіднього села.', 'іде́ ї́де ї́здить', 'She walks to the next village once a week.'],
			['Ти {часто} [хо́диш] {пішки} в центр?', 'йдеш ї́деш ї́здиш', 'Do you often walk into the centre?']
		])
	]
};

export const MOTION_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'motion-way': [
		{ when: 'motion-foot', clues: 'пішки, сходами, босоніж', example: '[йду] пішки' },
		{ when: 'motion-ride', clues: 'автобусом, на машині', example: '[ї́ду] автобусом' }
	],
	'motion-foot': [
		{ when: 'motion-trip', clues: 'завтра, дивись, зачекай', example: 'завтра [йду]' },
		{ when: 'motion-often', clues: 'часто, рідко, ніколи', example: 'часто [ходжу́]' },
		{ when: 'motion-general', clues: 'вміти, туди-сюди', example: 'вмію [ходи́ти]' }
	],
	'motion-ride': [
		{ when: 'motion-trip', clues: 'завтра, дивись, цього літа', example: 'завтра [ї́ду]' },
		{ when: 'motion-often', clues: 'часто, рідко, ніколи', example: 'часто [ї́жджу]' },
		{ when: 'motion-general', clues: 'вміти, цілий день містом', example: 'вмію [ї́здити]' }
	],
	'motion-four': [
		{ when: 'motion-foot-trip', clues: 'завтра + пішки', example: 'завтра [йду] пішки' },
		{ when: 'motion-foot-often', clues: 'часто + пішки', example: 'часто [ходжу́] пішки' },
		{ when: 'motion-ride-trip', clues: 'завтра + поїздом', example: 'завтра [ї́ду] поїздом' },
		{ when: 'motion-ride-often', clues: 'часто + поїздом', example: 'часто [ї́жджу] поїздом' }
	]
};
