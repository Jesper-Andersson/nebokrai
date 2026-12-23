// свій, "one's own", for the practice page (/practice). English says "her" for
// both of these, and Ukrainian does not:
//
//   Марія любить ___ роботу.               свою́     the work is Марія's own
//   Марія хворіє, і я веду ___ уроки.      її́       the lessons are not mine
//   Марія каже, що ___ син удома.          її́       "her son" is the subject himself
//
// The first rule asks whose it is, the second whether the thing owned is the
// subject, which свій cannot be, and the third the ending, which goes by the
// noun as мій's does.
//
// What the sources say (looked up 2026-12-23): Ukrainian Lessons and Read
// Ukrainian! 18.4 both give the first rule. The 2024 State Standard's lists up
// to B1 were read and do not name свій, so its level is our guess. No study was found of practising it in Ukrainian.
//
// Left out on purpose:
//   Я люблю мою / свою роботу    grammars ask for свою, but people do say мою
//   У нього є своя машина        свій as the subject, in the sense "of his own"
//   his / her without a hint     so the English says "own" where it has to
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows, type Row } from './pick-rows.ts';

type Whose = readonly [uk: string, other: string, en: string, owner: string];

/** A form of свій against його, її or їхній: which of the two fits is the same for all sentences of a reason. */
const whose = (why: string, own: boolean, rows: readonly Whose[]): Pick[] =>
	pickRows(why, rows.map(([uk, other, en, owner]): Row => [uk, other, en, own ? `свій / ${owner}` : `${owner} / свій`]));

export const OWN_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'own-whose': [
		...whose('own-same', true, [
			['{Олена} забула [свій] паспорт удома, тому повернулася.', 'її́', 'Olena left her passport at home, so she went back.', 'її́'],
			['{Тарас} продав [свою́] стару машину й купив велосипед.', 'його́', 'Taras sold his old car and bought a bike.', 'його́'],
			['{Бабуся} щоранку поливає [свої́] квіти на балконі.', 'її́', 'Every morning Grandma waters her flowers on the balcony.', 'її́'],
			['{Діти} поскладали [свої́] іграшки в коробку й пішли спати.', 'ї́хні', 'The children put their toys in the box and went to bed.', 'ї́хній'],
			['{Сестра} показала мені [свою́] нову сукню, яку пошила сама.', 'її́', 'My sister showed me her new dress, which she had made herself.', 'її́'],
			['{Художник} продає [свої́] картини на площі біля театру.', 'його́', 'The artist sells his own paintings in the square by the theatre.', 'його́'],
			['{Марія} дуже любить [свою́] роботу, хоча заробляє небагато.', 'її́', 'Maria loves her job, although she doesn’t earn much.', 'її́'],
			['{Дідусь} часто розповідає онукам про [своє́] дитинство в селі.', 'його́', 'Grandpa often tells his grandchildren about his childhood in the village.', 'його́'],
			['{Сусіди} продали [свій] будинок і переїхали до моря.', 'ї́хній', 'The neighbours sold their house and moved to the seaside.', 'ї́хній'],
			['{Андрій} записав [свій] номер телефону й дав мені папірець.', 'його́', 'Andrii wrote down his own phone number and gave me the piece of paper.', 'його́']
		]),
		...whose('own-other', false, [
			['{Марко} захворів, тому {я} годувала [його́] собаку.', 'свого́', 'Marko fell ill, so I fed his dog.', 'його́'],
			['{Оксана} поїхала у відпустку, і {ми} поливаємо [її́] квіти.', 'свої́', 'Oksana has gone on holiday, and we’re watering her flowers.', 'її́'],
			['{Бабуся} загубила окуляри, тому {я} читаю їй уголос [її́] пошту.', 'свою́', 'Grandma has lost her glasses, so I am reading her post aloud to her.', 'її́'],
			['{Сусіди} поїхали до моря, і {мій брат} доглядає [ї́хнього] кота.', 'свого́', 'The neighbours have gone to the seaside, and my brother is looking after their cat.', 'ї́хній'],
			['{Письменник} помер молодим, але {люди} досі читають [його́] книжки.', 'свої́', 'The writer died young, but people still read his books.', 'його́'],
			['{Петро} співає в хорі, і {ми} ніколи не пропускаємо [його́] концертів.', 'свої́х', 'Petro sings in a choir, and we never miss his concerts.', 'його́'],
			['{Наша вчителька} хворіє, тому {інший учитель} веде [її́] уроки.', 'свої́', 'Our teacher is ill, so another teacher is giving her lessons.', 'її́'],
			['{Діти} сплять, а {мама} тихенько лагодить [ї́хні] іграшки.', 'свої́', 'The children are asleep, and Mum is quietly mending their toys.', 'ї́хній'],
			['{Катерина} чудово готує, і {всі гості} хвалять [її́] борщ.', 'свій', 'Kateryna is a wonderful cook, and all the guests praise her borshch.', 'її́'],
			['{Дідусь} народився тут, і {я} хочу побачити [його́] стару школу.', 'свою́', 'Grandpa was born here, and I want to see his old school.', 'його́']
		])
	],
	'own-subject': [
		...whose('own-is-subject', false, [
			['Роман каже, що [його́] {сестра живе} в Канаді.', 'своя́', 'Roman says that his sister lives in Canada.', 'його́'],
			['[Її́] {чоловік працює} лікарем у дитячій лікарні.', 'свій', 'Her husband works as a doctor at a children’s hospital.', 'її́'],
			['Олег і [його́] {дружина запросили} нас на вечерю.', 'своя́', 'Oleh and his wife have invited us to dinner.', 'його́'],
			['Марта розповіла, що [її́] {син вступив} до університету.', 'свій', 'Marta told us that her son had got into university.', 'її́'],
			['Ми знаємо цього актора, але [його́] {фільми} нам {не подобаються}.', 'свої́', 'We know this actor, but we don’t like his films.', 'його́'],
			['Вони виросли в Києві, а [ї́хні] {батьки живуть} там досі.', 'свої́', 'They grew up in Kyiv, and their parents still live there.', 'ї́хній'],
			['Вона сумує, бо [її́] {найкраща подруга переїхала} до Польщі.', 'своя́', 'She is sad because her best friend has moved to Poland.', 'її́'],
			['Він засмутився, коли [його́] {команда програла} фінал.', 'своя́', 'He was upset when his team lost the final.', 'його́'],
			['Сусідка думає, що [її́] {кіт розуміє} людську мову.', 'свій', 'My neighbour thinks that her cat understands human speech.', 'її́'],
			['Вони кажуть, що [ї́хня] {квартира} вже {замала} для родини.', 'своя́', 'They say that their flat is now too small for the family.', 'ї́хній']
		]),
		...whose('own-not-subject', true, [
			['{Роман} щотижня {телефонує} [свої́й] сестрі в Канаду.', 'його́', 'Every week Roman phones his sister in Canada.', 'його́'],
			['{Вона познайомилася} із [свої́м] чоловіком в університеті.', 'її́', 'She met her husband at university.', 'її́'],
			['{Олег прийшов} без [своє́ї] дружини, бо вона захворіла.', 'його́', 'Oleh came without his wife, because she was ill.', 'його́'],
			['{Марта пишається} [свої́м] сином, який вступив до університету.', 'її́', 'Marta is proud of her son, who has got into university.', 'її́'],
			['{Актор дивиться} [свої́] старі фільми й сміється.', 'його́', 'The actor watches his own old films and laughs.', 'його́'],
			['{Вони} часто {відвідують} [свої́х] батьків у Києві.', 'ї́хніх', 'They often visit their parents in Kyiv.', 'ї́хній'],
			['{Вона сумує} за [своє́ю] найкращою подругою.', 'її́', 'She misses her best friend.', 'її́'],
			['{Тренер вірить} у [свою́] команду навіть після поразки.', 'його́', 'The coach believes in his team even after a defeat.', 'його́'],
			['{Сусідка розмовляє} із [свої́м] котом, наче з людиною.', 'її́', 'My neighbour talks to her cat as if it were a person.', 'її́'],
			['{Вони продають} [свою́] квартиру, бо вона замала для родини.', 'ї́хню', 'They are selling their flat because it is too small for the family.', 'ї́хній']
		])
	],
	'own-form': [
		...pickRows('own-form-verb', [
			['Я загубив [свою́] {парасольку} в метро.', 'свій / своє́', 'I lost my umbrella in the metro.', 'свій'],
			['Ти взяв [свій] {телефон}, чи він лишився вдома?', 'свою́ / своє́', 'Did you take your phone, or is it still at home?', 'свій'],
			['Ми дуже любимо [своє́] {місто}, особливо навесні.', 'свій / свою́', 'We love our city, especially in spring.', 'свій'],
			['Вона зустріла [свого́] {брата} на вокзалі.', 'свій / свою́', 'She met her brother at the station.', 'свій'],
			['Я віддала старі книжки [свої́й] {сестрі}.', 'своє́ю / свою́', 'I gave my old books to my sister.', 'свій'],
			['Він подарував квіти [своє́му] {вчителеві} музики.', 'свого́ / свої́м', 'He gave flowers to his music teacher.', 'свій'],
			['Ви вже спакували [свої́] {речі} до подорожі?', 'свою́ / своє́', 'Have you packed your things for the trip yet?', 'свій'],
			['Вони запросили на свято всіх [свої́х] {сусідів}.', 'свої́ / свої́м', 'They invited all their neighbours to the party.', 'свій'],
			['Напишіть, будь ласка, [своє́] {ім’я} великими літерами.', 'свій / свою́', 'Please write your name in capital letters.', 'свій'],
			['Учителька пишається [свої́ми] {учнями}.', 'свої́х / свої́', 'The teacher is proud of her pupils.', 'свій']
		]),
		...pickRows('own-form-prep', [
			['Я поїхав у гори {зі} [свої́ми] {друзями}.', 'свої́х / свої́м', 'I went to the mountains with my friends.', 'свій'],
			['Вона розповіла нам {про} [свою́] {роботу} в лікарні.', 'свої́й / своє́ю', 'She told us about her work at the hospital.', 'свій'],
			['Кіт спить {у} [своє́му] {кошику} біля каміна.', 'свого́ / свій', 'The cat is asleep in its basket by the fireplace.', 'свій'],
			['Він ніколи не виходить із дому {без} [свого́] {телефона}.', 'своє́му / свої́м', 'He never leaves home without his phone.', 'свій'],
			['Увечері діти повернулися {до} [свої́х] {батьків}.', 'свої́м / свої́', 'In the evening the children went back to their parents.', 'свій'],
			['Ти завжди можеш покластися {на} [свою́] {сестру}.', 'свої́й / своє́ю', 'You can always rely on your sister.', 'свій'],
			['Я залишив ключі {на} [своє́му] {столі} в офісі.', 'свій / свого́', 'I left the keys on my desk at the office.', 'свій'],
			['Вони святкують Різдво {зі} [своє́ю] {родиною}.', 'свою́ / своє́ї', 'They celebrate Christmas with their family.', 'свій'],
			['Вона тримає гроші {у} [свої́й] {сумці}.', 'свою́ / своє́ю', 'She keeps her money in her bag.', 'свій'],
			['Подбай спершу {про} [своє́] {здоров’я}.', 'своє́му / свого́', 'Take care of your own health first.', 'свій']
		])
	]
};

export const OWN_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'own-whose': [
		{ when: 'own-same', clues: 'Марія → Марія', example: 'Марія любить [свою́] роботу' },
		{ when: 'own-other', clues: 'я → Марія', example: 'я знаю [її́] роботу' }
	],
	'own-subject': [
		{ when: 'own-is-subject', clues: 'син живе', example: '[її́] син живе тут' },
		{ when: 'own-not-subject', clues: 'вона любить', example: 'вона любить [свого́] сина' }
	],
	'own-form': [
		{ when: 'own-form-verb', clues: 'люблю кого? що?', example: 'люблю [своє́] місто' },
		{ when: 'own-form-prep', clues: 'без, про, у, зі', example: 'у [своє́му] місті' }
	]
};
