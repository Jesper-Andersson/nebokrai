// який, "who, which, that", for the practice page (/practice): the word that
// ties a sentence about a person or thing to its name.
//
//   Річка, ___ тече через місто, впадає в Дніпро.   яка́       as річка is
//   Жінка, ___ ми зустріли на ринку…                яку́       we met her
//   Будинок, у ___ я виріс…                         яко́му     after у
//
// Two things decide its form, and English marks neither: the gender and number
// come from the noun before, the case from what який does in its own part. So
// the first rule asks only the gender (який is what does the verb in every
// sentence), the second only the case, and the third the case after a
// preposition, which English leaves at the end ("the house I grew up in").
//
// What the research supports (looked up 2026-12-22): 54 students of Russian
// who practised one kind of relative clause also got better at kinds they had
// not practised, easier and harder alike (Brigham Young University, thesis
// 964). So no order of cases is known to be the right one, and this one is our
// guess. The 2024 State Standard has such sentences at B1.
//
// Left out: під with сховатися, which takes the accusative as well (під дерево).
//
// Nebokrai has no native speaker to ask, so separate agents answered the
// sentences without seeing which form was meant. In the first rule the verb
// agrees with one noun only, so that a second noun near by is never as good.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows, type Row } from './pick-rows.ts';

/** The other forms are written out only where the rule asks a case; in the first rule they are always the other three. */
const NOMINATIVES = ['яки́й', 'яка́', 'яке́', 'які́'];

const relative = (why: string, rows: readonly (readonly [uk: string, others: string, en: string])[]): Pick[] =>
	pickRows(why, rows.map(([uk, others, en]): Row => [uk, others, en, 'яки́й']));

const gender = (why: string, rows: readonly (readonly [uk: string, en: string])[]): Pick[] =>
	relative(why, rows.map(([uk, en]) => {
		const answer = /\[(.+)\]/.exec(uk)![1];
		return [uk, NOMINATIVES.filter((form) => form !== answer).join(' / '), en];
	}));

export const RELATIVE_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'yakyi-gender': [
		...gender('yakyi-masculine', [
			['{Лікар}, [яки́й] прийняв мою бабусю, працює в сусідній лікарні.', 'The doctor who saw my grandmother works at the hospital nearby.'],
			['Ми чекаємо на {поїзд}, [яки́й] прямує з Одеси до Харкова через Київ.', 'We’re waiting for the train that goes from Odesa to Kharkiv via Kyiv.'],
			['У нас є {сусід}, [яки́й] щоранку бігає в парку зі своїм собакою.', 'We have a neighbour who runs in the park with his dog every morning.'],
			['{Фільм}, [яки́й] учора йшов по телевізору, сподобався всій родині.', 'The whole family liked the film that was on TV yesterday.'],
			['Я досі зберігаю {лист}, [яки́й] прийшов від бабусі багато років тому.', 'I still keep a letter that came from Grandma many years ago.']
		]),
		...gender('yakyi-feminine', [
			['{Жінка}, [яка́] сидить біля вікна, викладає історію в університеті.', 'The woman who is sitting by the window teaches history at the university.'],
			['Вони живуть у {квартирі}, [яка́] дісталася їм від дідуся.', 'They live in a flat that came to them from their grandfather.'],
			['Я люблю {музику}, [яка́] нагадує мені про дитинство.', 'I love music that reminds me of my childhood.'],
			['{Річка}, [яка́] тече через наше місто, впадає в Дніпро.', 'The river that flows through our town runs into the Dnipro.'],
			['Він подякував {дівчині}, [яка́] допомогла йому знайти дорогу.', 'He thanked the girl who helped him find the way.']
		]),
		...gender('yakyi-neuter', [
			['{Кафе}, [яке́] відкрилося на нашій вулиці, працює до півночі.', 'The café that has opened on our street is open until midnight.'],
			['Ми нарешті знайшли {місце}, [яке́] підходить для пікніка з дітьми.', 'We’ve finally found a place that is right for a picnic with the children.'],
			['{Слово}, [яке́] стоїть на початку речення, пишемо з великої літери.', 'The word that comes at the start of a sentence is written with a capital letter.'],
			['Вона розповіла про {село}, [яке́] зникло під водою багато років тому.', 'She told us about a village that disappeared under water many years ago.'],
			['{Дерево}, [яке́] росте під моїм вікном, цвіте на початку травня.', 'The tree that grows under my window blossoms at the beginning of May.']
		]),
		...gender('yakyi-plural', [
			['{Люди}, [які́] живуть на верхньому поверсі, часто слухають гучну музику.', 'The people who live on the top floor often listen to loud music.'],
			['Учителька похвалила {учнів}, [які́] підготували виставу до Різдва.', 'The teacher praised the pupils who had prepared the Christmas play.'],
			['{Квитки}, [які́] лежать на столі, дійсні лише до кінця тижня.', 'The tickets that are on the table are valid only until the end of the week.'],
			['Я не розумію {друзів}, [які́] ніколи не відповідають на повідомлення.', 'I don’t understand friends who never answer messages.'],
			['Мені подобаються {міста}, [які́] стоять на березі моря.', 'I like towns that stand by the sea.']
		])
	],
	'yakyi-case': [
		...relative('yakyi-subject', [
			['Жінка, [яка́] {живе} навпроти, виростила чудовий сад.', 'яку́ / які́й', 'The woman who lives opposite has grown a wonderful garden.'],
			['Хлопець, [яки́й] {дзвонив} тобі вчора, чекає внизу.', 'яко́го / яко́му', 'The boy who called you yesterday is waiting downstairs.'],
			['Дівчина, [яка́] {запросила мене} на вечерю, вчиться на кухаря.', 'яку́ / які́й', 'The girl who invited me to dinner is training to be a cook.'],
			['Я добре знаю журналіста, [яки́й] {написав} цю статтю про наше місто.', 'яко́го / яко́му', 'I know the journalist who wrote this article about our town well.'],
			['Лікарка, [яка́] {оглянула} хворого, порадила йому більше відпочивати.', 'яку́ / які́й', 'The doctor who examined the patient advised him to rest more.'],
			['Ми зустріли туриста, [яки́й] {загубив} паспорт у метро.', 'яко́го / яко́му', 'We met a tourist who had lost his passport in the metro.'],
			['Подруга, [яка́] {переїхала} до Канади, щотижня телефонує мамі.', 'яку́ / які́й', 'My friend who moved to Canada phones her mother every week.']
		]),
		...relative('yakyi-object', [
			['Жінка, [яку́] {ми зустріли} на ринку, колись була моєю вчителькою.', 'яка́ / які́й', 'The woman we met at the market was once my teacher.'],
			['Хлопець, [яко́го] {ти бачив} у кафе, працює разом зі мною.', 'яки́й / яко́му', 'The boy you saw in the café works with me.'],
			['Книжка, [яку́] {я читаю}, розповідає про життя в Карпатах.', 'яка́ / які́й', 'The book I’m reading is about life in the Carpathians.'],
			['Пісня, [яку́] {вони співали} біля вогнища, дуже давня.', 'яка́ / які́й', 'The song they were singing by the campfire is very old.'],
			['Лікар, [яко́го] нам {порадили друзі}, приймає тільки вранці.', 'яки́й / яко́му', 'The doctor our friends recommended to us sees patients only in the morning.'],
			['Сумка, [яку́] {вона купила} минулого тижня, вже порвалася.', 'яка́ / які́й', 'The bag she bought last week has already ripped.'],
			['Письменник, [яко́го] {всі так хвалять}, приїде до нашої бібліотеки.', 'яки́й / яко́му', 'The writer everyone praises so much is coming to our library.']
		]),
		...relative('yakyi-other', [
			['Друг, [яко́му] {я допомагав} з переїздом, запросив нас на новосілля.', 'яки́й / яко́го', 'The friend I helped with his move has invited us to his housewarming.'],
			['Жінка, [які́й] {ми подарували} квіти, ледь не заплакала від радості.', 'яка́ / яку́', 'The woman we gave the flowers to almost cried with joy.'],
			['Сусідка, [які́й] {я зателефонував}, одразу принесла ключі.', 'яка́ / яку́', 'The neighbour I phoned brought the keys at once.'],
			['Це програма, [яко́ю] {користуються} лікарі в багатьох країнах.', 'яка́ / яку́', 'This is a program that doctors use in many countries.'],
			['Учитель, [яко́му] ми досі {вдячні}, цього року йде на пенсію.', 'яки́й / яко́го', 'The teacher we’re still grateful to is retiring this year.'],
			['Людина, [які́й] {можна довіряти}, ніколи не розповість чужої таємниці.', 'яка́ / яку́', 'A person you can trust will never tell someone else’s secret.'],
			['Робота, [яко́ю] {він так пишається}, забирає в нього всі вихідні.', 'яка́ / яку́', 'The job he’s so proud of takes up all his weekends.']
		])
	],
	'yakyi-prep': [
		...relative('yakyi-locative', [
			['Будинок, {у} [яко́му] {я виріс}, стоїть на тихій вулиці.', 'яки́й / яко́го / яки́м', 'The house I grew up in stands on a quiet street.'],
			['Квартира, {в} [які́й] {ми живемо}, виходить вікнами на парк.', 'яка́ / яку́ / яко́ю', 'The flat we live in looks out on the park.'],
			['Стілець, {на} [яко́му] {ти сидиш}, зробив мій дідусь.', 'яки́й / яко́го / яки́м', 'My grandfather made the chair you’re sitting on.'],
			['Школа, {в} [які́й] {навчається} моя дочка, має власний театр.', 'яка́ / яку́ / яко́ю', 'The school my daughter goes to has its own theatre.'],
			['Місто, {в} [яко́му] {вони познайомилися}, тепер важко впізнати.', 'яке́ / яко́го / яки́м', 'The town they met in is hard to recognise now.']
		]),
		...relative('yakyi-instrumental', [
			['Дівчина, {з} [яко́ю] {я працюю}, чудово говорить японською.', 'яка́ / яку́ / які́й', 'The girl I work with speaks wonderful Japanese.'],
			['Проблема, {з} [яко́ю] {ми зіткнулися}, виявилася серйозною.', 'яка́ / яку́ / які́й', 'The problem we ran into turned out to be serious.'],
			['Хлопець, {з} [яки́м] {вона танцювала}, ні разу не наступив їй на ногу.', 'яки́й / яко́го / яко́му', 'The boy she was dancing with never once stepped on her foot.'],
			['Дерево, {під} [яки́м] {ми сиділи} вчора, посадив ще мій прадід.', 'яке́ / яко́го / яко́му', 'The tree we were sitting under yesterday was planted by my great-grandfather.'],
			['Річка, {над} [яко́ю] {стоїть} замок, узимку замерзає.', 'яка́ / яку́ / які́й', 'The river the castle stands above freezes in winter.']
		]),
		...relative('yakyi-genitive', [
			['Країна, {з} [яко́ї] {вона приїхала}, лежить на березі океану.', 'яка́ / яку́ / які́й', 'The country she came from lies on the ocean coast.'],
			['Подруга, {до} [яко́ї] {ми їдемо}, живе в маленькому селі біля моря.', 'яка́ / яку́ / яко́ю', 'The friend we’re going to see lives in a small village by the sea.'],
			['Інструмент, {без} [яко́го] майстер не виходить з дому, лежить у нього в кишені.', 'яки́й / яко́му / яки́м', 'The tool the craftsman never leaves home without is in his pocket.'],
			['Лікар, {до} [яко́го] {я записався}, приймає щосереди після обіду.', 'яки́й / яко́му / яки́м', 'The doctor I’ve made an appointment with sees patients on Wednesday afternoons.'],
			['Сусідка, {від} [яко́ї] {я почула} цю новину, ніколи не помиляється.', 'яка́ / яку́ / яко́ю', 'The neighbour I heard this news from is never wrong.']
		]),
		...relative('yakyi-accusative', [
			['Книжка, {про} [яку́] {всі говорять}, уже зникла з полиць книгарень.', 'яка́ / які́й / яко́ю', 'The book everyone is talking about has already gone from the bookshops’ shelves.'],
			['Автобус, {на} [яки́й] {ми чекали}, приїхав аж через годину.', 'яко́му / яко́го / яки́м', 'The bus we were waiting for came only an hour later.'],
			['Людина, {про} [яку́] {я тобі розповідав}, сьогодні прийде до нас у гості.', 'яка́ / які́й / яко́ю', 'The person I was telling you about is coming to visit us today.'],
			['Сукня, {за} [яку́] {вона заплатила} стільки грошей, висить у шафі.', 'яка́ / які́й / яко́ю', 'The dress she paid so much money for is hanging in the wardrobe.'],
			['Поїзд, {на} [яки́й] {вони запізнилися}, був останнім того дня.', 'яко́му / яко́го / яки́м', 'The train they missed was the last one that day.']
		])
	]
};

export const RELATIVE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'yakyi-gender': [
		{ when: 'yakyi-masculine', clues: 'лікар, поїзд', example: 'лікар, [яки́й] живе тут' },
		{ when: 'yakyi-feminine', clues: 'жінка, річка', example: 'жінка, [яка́] живе тут' },
		{ when: 'yakyi-neuter', clues: 'місто, дерево', example: 'місто, [яке́] росте' },
		{ when: 'yakyi-plural', clues: 'люди, квитки', example: 'люди, [які́] живуть тут' }
	],
	'yakyi-case': [
		{ when: 'yakyi-subject', clues: 'хто? що?', example: 'жінка, [яка́] живе тут' },
		{ when: 'yakyi-object', clues: 'кого? що?', example: 'жінка, [яку́] я бачу' },
		{ when: 'yakyi-other', clues: 'кому? ким? чим?', example: 'жінка, [які́й] я допомагаю' }
	],
	'yakyi-prep': [
		{ when: 'yakyi-locative', clues: 'у, на', example: 'дім, у [яко́му] я живу' },
		{ when: 'yakyi-instrumental', clues: 'разом з, під, над', example: 'друг, з [яки́м] я працюю' },
		{ when: 'yakyi-genitive', clues: 'до, від, без', example: 'друг, до [яко́го] я їду' },
		{ when: 'yakyi-accusative', clues: 'про, за, на', example: 'книжка, про [яку́] говорять' }
	]
};
