// The verbs of motion with a prefix, for the practice page (/practice):
// прийти, піти, вийти, зайти, перейти, дійти. The prefix says what English
// says with a small word after the verb: go out, come in, walk up to.
//
//   Гості ___ о сьомій і принесли торт.   прийшли́, not пішли́        they came
//   Ми ___ з кінотеатру пізно ввечері.    ви́йшли, not зайшли́        out
//   Кіт ___ від миски.                    відійшо́в, not підійшо́в    away from
//   Він щодня ___ о восьмій.              прихо́дить, not при́йде     again and again
//
// The first two rules set opposites side by side, the third asks five
// prefixes at once, and the last the two verbs of a pair, прийти and
// приходити: -ходити and -їжджати with a prefix are the imperfective of -йти
// and -їхати.
//
// What the research supports (looked up 2026-12-22): teachers of Russian call
// these verbs among the hardest things in the language, but the evidence is
// mostly anecdote (a review in a University of Oregon thesis, 1794/18264), and
// no study was found that says which prefix to teach first. Beginning with
// coming and going follows Dobra Forma 28.3; the rest of the order is our
// guess. The 2024 State Standard has these prefixes at B1.
//
// Each sentence has the preposition or the outcome that leaves one verb. Left
// out, because both can be said: вийти and зайти на кухню, прийшов or пішов
// додому alone, дійти and підійти до дверей,
// перейти and підійти до вікна.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

export const PREFIX_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'prefix-arrive': [
		...pickRows('prefix-come', [
			['Гості [прийшли́] о сьомій і {принесли нам} величезний торт.', 'пішли́', 'The guests came at seven and brought us a huge cake.', 'прийти́ / піти́'],
			['Вона [приї́хала] з Одеси вчора ввечері й {ночувала в нас}.', 'пої́хала', 'She arrived from Odesa yesterday evening and stayed the night with us.', 'приї́хати / пої́хати'],
			['Коли я [прийшо́в] додому, {мама відчинила мені двері}.', 'пішо́в', 'When I got home, Mum opened the door for me.', 'прийти́ / піти́'],
			['Нарешті [прийшо́в] лист, {на який ми чекали} цілий місяць.', 'пішо́в', 'The letter we had been waiting for all month has finally come.', 'прийти́ / піти́'],
			['Мій брат [приї́хав] першим і {допоміг нам накрити на стіл}.', 'пої́хав', 'My brother arrived first and helped us set the table.', 'приї́хати / пої́хати'],
			['Лікар [при́йде] {до нас} об одинадцятій, тож {чекай удома}.', 'пі́де', 'The doctor will come to us at eleven, so wait at home.', 'прийти́ / піти́'],
			['Поїзд із Варшави [приї́хав], і {пасажири почали виходити} на платформу.', 'пої́хав', 'The train from Warsaw arrived, and the passengers began to get off.', 'приї́хати / пої́хати'],
			['Тато [приї́хав] із відрядження й {привіз нам} подарунки.', 'пої́хав', 'Dad came back from his business trip and brought us presents.', 'приї́хати / пої́хати'],
			['Дякую, що ви [прийшли́] на моє свято, {я така рада вас бачити}!', 'пішли́', 'Thank you for coming to my party, I’m so glad to see you!', 'прийти́ / піти́'],
			['Сантехнік [прийшо́в], {полагодив кран} і навіть прибрав за собою.', 'пішо́в', 'The plumber came, fixed the tap and even cleaned up after himself.', 'прийти́ / піти́']
		]),
		...pickRows('prefix-leave', [
			['Андрія вже {немає в офісі}, він [пішо́в] пів години тому.', 'прийшо́в', 'Andrii isn’t in the office any more, he left half an hour ago.', 'піти́ / прийти́'],
			['Діти [пішли́] до школи, й {у квартирі стало тихо}.', 'прийшли́', 'The children left for school, and it went quiet in the flat.', 'піти́ / прийти́'],
			['Вона [пої́хала] до Польщі, і {ми дуже за нею сумуємо}.', 'приї́хала', 'She has gone to Poland, and we miss her very much.', 'пої́хати / приї́хати'],
			['Ми запізнилися на хвилину, і автобус [пої́хав] {без нас}.', 'приї́хав', 'We were a minute late, and the bus left without us.', 'пої́хати / приї́хати'],
			['Не шукай сусідів, вони [пої́хали] у відпустку й {повернуться аж у серпні}.', 'приї́хали', 'Don’t look for the neighbours, they’ve gone on holiday and won’t be back until August.', 'пої́хати / приї́хати'],
			['Він {попрощався з усіма}, узяв пальто й [пішо́в].', 'прийшо́в', 'He said goodbye to everyone, took his coat and left.', 'піти́ / прийти́'],
			['Сестри {немає вдома}, вона [пішла́] в магазин по хліб.', 'прийшла́', 'My sister isn’t at home, she’s gone to the shop for bread.', 'піти́ / прийти́'],
			['Гості нарешті [пішли́], і ми {почали мити за ними посуд}.', 'прийшли́', 'The guests finally left, and we started washing up after them.', 'піти́ / прийти́'],
			['Мені тут нудно, тому я [піду́] {звідси} раніше за всіх.', 'прийду́', 'I’m bored here, so I’ll leave before everyone else.', 'піти́ / прийти́'],
			['Тато [пої́хав] {звідси} ще о шостій ранку, щоб не стояти в заторах.', 'приї́хав', 'Dad left here at six in the morning so as not to get stuck in traffic.', 'пої́хати / приї́хати']
		])
	],
	'prefix-inside': [
		...pickRows('prefix-in', [
			['Ми [зайшли́] {до кав’ярні}, щоб перечекати дощ.', 'ви́йшли', 'We went into a café to wait out the rain.', 'зайти́ / ви́йти'],
			['Учителька [зайшла́] {в клас}, і всі одразу замовкли.', 'ви́йшла', 'The teacher came into the classroom, and everyone fell silent at once.', 'зайти́ / ви́йти'],
			['Не можна [захо́дити] {в чужу кімнату} без стуку.', 'вихо́дити', 'You mustn’t go into someone else’s room without knocking.', 'захо́дити / вихо́дити'],
			['Машина [заї́хала] {в гараж}, і ворота повільно зачинилися.', 'ви́їхала', 'The car drove into the garage, and the garage door slowly closed.', 'заї́хати / ви́їхати'],
			['Дорогою додому я [зайшла́] {в аптеку} по ліки.', 'ви́йшла', 'On my way home I stopped in at the chemist’s for some medicine.', 'зайти́ / ви́йти'],
			['[Зайді́ть] {до мене в кабінет}, будь ласка, я все поясню.', 'ви́йдіть', 'Come into my office, please, I’ll explain everything.', 'зайти́ / ви́йти'],
			['Кіт тихо [зайшо́в] {у спальню} й ліг мені на ноги.', 'ви́йшов', 'The cat came quietly into the bedroom and lay down on my feet.', 'зайти́ / ви́йти'],
			['Він [зайшо́в] {у ліфт} і натиснув кнопку п’ятого поверху.', 'ви́йшов', 'He got into the lift and pressed the button for the fifth floor.', 'зайти́ / ви́йти'],
			['Ми [заї́хали] {на заправку}, бо бензин майже закінчився.', 'ви́їхали', 'We pulled in at a petrol station because we were almost out of petrol.', 'заї́хати / ви́їхати'],
			['Перед вечерею сусід [зайшо́в] {до нас} позичити солі.', 'ви́йшов', 'Before dinner our neighbour dropped in to borrow some salt.', 'зайти́ / ви́йти']
		]),
		...pickRows('prefix-out', [
			['Вона [ви́йшла] {з дому} о сьомій, щоб не запізнитися.', 'зайшла́', 'She left the house at seven so as not to be late.', 'ви́йти / зайти́'],
			['Ми [ви́йшли] {з кінотеатру} пізно ввечері й пішли додому пішки.', 'зайшли́', 'We came out of the cinema late in the evening and walked home.', 'ви́йти / зайти́'],
			['[Ви́йдіть] {з автобуса} на наступній зупинці й поверніть ліворуч.', 'зайді́ть', 'Get off the bus at the next stop and turn left.', 'ви́йти / зайти́'],
			['Машина [ви́їхала] {з гаража} й зникла за рогом.', 'заї́хала', 'The car drove out of the garage and disappeared round the corner.', 'ви́їхати / заї́хати'],
			['Усі [ви́йшли] {із зали}, коли почалася перерва.', 'зайшли́', 'Everyone went out of the hall when the break began.', 'ви́йти / зайти́'],
			['Дідусь щоранку [вихо́дить] {надвір}, щоб погодувати котів.', 'захо́дить', 'Every morning Grandpa goes outside to feed the cats.', 'вихо́дити / захо́дити'],
			['Вони [ви́їхали] {з міста} до світанку, щоб уникнути заторів.', 'заї́хали', 'They drove out of the city before dawn to avoid the traffic.', 'ви́їхати / заї́хати'],
			['Одні пасажири [вихо́дять] {з вагона}, а інші чекають на платформі.', 'захо́дять', 'Some passengers are getting out of the carriage while others wait on the platform.', 'вихо́дити / захо́дити'],
			['Кіт [ви́йшов] {з-під дивана}, щойно гості пішли.', 'зайшо́в', 'The cat came out from under the sofa as soon as the guests had gone.', 'ви́йти / зайти́'],
			['Він [ви́йшов] {з кабінету} лікаря з усмішкою на обличчі.', 'зайшо́в', 'He came out of the consulting room with a smile on his face.', 'ви́йти / зайти́']
		])
	],
	'prefix-way': [
		...pickRows('prefix-up-to', [
			['Незнайомець [підійшо́в] {до мене} й спитав, котра година.', 'відійшо́в / обійшо́в', 'A stranger came up to me and asked what time it was.', 'підійти́ / відійти́ / обійти́'],
			['[Підійді́ть] {ближче до картини}, і ви побачите підпис художника.', 'відійді́ть / обійді́ть', 'Go closer to the painting, and you’ll see the artist’s signature.', 'підійти́ / відійти́ / обійти́'],
			['Коли корабель [підійшо́в] {до берега}, діти замахали руками.', 'відійшо́в / перейшо́в / обійшо́в', 'When the ship came up to the shore, the children waved their hands.', 'підійти́ / відійти́ / перейти́ / обійти́'],
			['Вона [підійшла́] {до вікна}, щоб подивитися на сніг.', 'відійшла́ / обійшла́', 'She went up to the window to look at the snow.', 'підійти́ / відійти́ / обійти́']
		]),
		...pickRows('prefix-away', [
			['[Відійді́ть] {від краю} платформи, поїзд уже наближається.', 'підійді́ть / дійді́ть / обійді́ть', 'Step away from the edge of the platform, the train is coming.', 'відійти́ / підійти́ / дійти́ / обійти́'],
			['Він [відійшо́в] {від столу}, щоб відповісти на дзвінок.', 'підійшо́в / дійшо́в / перейшо́в', 'He stepped away from the table to answer a call.', 'відійти́ / підійти́ / дійти́ / перейти́'],
			['Поїзд [відійшо́в] {від станції} точно за розкладом.', 'підійшо́в / дійшо́в / обійшо́в', 'The train left the station exactly on schedule.', 'відійти́ / підійти́ / дійти́ / обійти́'],
			['Я [відійшла́] {від плити} лише на хвилину, і молоко збігло.', 'підійшла́ / дійшла́ / перейшла́', 'I stepped away from the stove for just a minute, and the milk boiled over.', 'відійти́ / підійти́ / дійти́ / перейти́']
		]),
		...pickRows('prefix-across', [
			['Ми [перейшли́] {на другий бік} вулиці, бо там був затінок.', 'підійшли́ / дійшли́ / обійшли́', 'We crossed to the other side of the street because there was shade there.', 'перейти́ / підійти́ / дійти́ / обійти́'],
			['Тут не можна [перехо́дити] {дорогу}, світлофор трохи далі.', 'підхо́дити / відхо́дити / дохо́дити', 'You can’t cross the road here, the traffic lights are a little further on.', 'перехо́дити / підхо́дити / відхо́дити / дохо́дити'],
			['Щоб потрапити до музею, треба [перейти́] {через міст}.', 'підійти́ / відійти́ / дійти́', 'To get to the museum, you have to go across the bridge.', 'перейти́ / підійти́ / відійти́ / дійти́'],
			['Бабуся боїться [перехо́дити] {вулицю} без світлофора.', 'підхо́дити / відхо́дити / дохо́дити', 'Grandma is afraid to cross the street where there is no traffic light.', 'перехо́дити / підхо́дити / відхо́дити / дохо́дити']
		]),
		...pickRows('prefix-as-far-as', [
			['Ми так втомилися, що {ледве} [дійшли́] {до готелю}.', 'відійшли́ / перейшли́ / обійшли́', 'We were so tired that we barely made it to the hotel.', 'дійти́ / відійти́ / перейти́ / обійти́'],
			['{За скільки хвилин} можна [дійти́] звідси {до центру} пішки?', 'відійти́ / перейти́ / обійти́', 'How many minutes does it take to walk from here to the centre?', 'дійти́ / відійти́ / перейти́ / обійти́'],
			['Автобус зламався, і ми не [дої́хали] {до самого моря}.', 'переї́хали / ви́їхали / від’ї́хали', 'The bus broke down, and we didn’t get all the way to the sea.', 'дої́хати / переї́хати / ви́їхати / від’ї́хати'],
			['Лист ішов три тижні, але {таки} [дійшо́в] {до бабусі}.', 'відійшо́в / перейшо́в / обійшо́в', 'The letter took three weeks, but it did reach Grandma.', 'дійти́ / відійти́ / перейти́ / обійти́']
		]),
		...pickRows('prefix-round', [
			['Озеро таке мале, що його можна [обійти́] {навколо} за пів години.', 'підійти́ / дійти́ / відійти́', 'The lake is so small that you can walk round it in half an hour.', 'обійти́ / підійти́ / дійти́ / відійти́'],
			['Перед нами була велика калюжа, і ми [обійшли́] її {збоку}.', 'підійшли́ / відійшли́ / дійшли́', 'There was a big puddle in front of us, and we went round it.', 'обійти́ / підійти́ / відійти́ / дійти́'],
			['Туристи [обійшли́] {болото} лісом, щоб не намочити ноги.', 'підійшли́ / відійшли́ / дійшли́', 'The hikers went round the swamp through the forest so as not to get their feet wet.', 'обійти́ / підійти́ / відійти́ / дійти́'],
			['Собака двічі [обійшо́в] {навколо дерева} й ліг у тіні.', 'підійшо́в / відійшо́в / дійшо́в', 'The dog walked round the tree twice and lay down in the shade.', 'обійти́ / підійти́ / відійти́ / дійти́']
		])
	],
	'prefix-often': [
		...pickRows('prefix-each-time', [
			['Листоноша {щодня} [прихо́дить] до нас близько полудня.', 'при́йде', 'The postman comes to us every day at about noon.', 'прихо́дити / прийти́'],
			['Улітку вони {щосуботи} [виїжджа́ли] за місто.', 'ви́їхали', 'In summer they went out of town every Saturday.', 'виїжджа́ти / ви́їхати'],
			['Він {часто} [захо́див] до нас на чай після роботи.', 'зайшо́в', 'He often dropped in on us for tea after work.', 'захо́дити / зайти́'],
			['{Щоразу}, коли я [вихо́дила] з дому, починався дощ.', 'ви́йшла', 'Every time I left the house, it started to rain.', 'вихо́дити / ви́йти'],
			['Цей поїзд {завжди} [прихо́див] за розкладом, навіть узимку.', 'прийшо́в', 'This train always came on schedule, even in winter.', 'прихо́дити / прийти́'],
			['Туристи {рідко} [дохо́дять] до цього водоспаду.', 'ді́йдуть', 'Tourists rarely get as far as this waterfall.', 'дохо́дити / дійти́'],
			['Ми {зазвичай} [перехо́димо] вулицю біля школи.', 'пере́йдемо', 'We usually cross the street by the school.', 'перехо́дити / перейти́'],
			['Дідусь {щовечора} [вихо́див] у сад і поливав квіти.', 'ви́йшов', 'Every evening Grandpa went out into the garden and watered the flowers.', 'вихо́дити / ви́йти'],
			['Вона {часто} [приїжджа́є] до батьків на вихідні.', 'приї́де', 'She often comes to her parents’ for the weekend.', 'приїжджа́ти / приї́хати'],
			['Сусідський кіт {постійно} [захо́дить] на нашу кухню через балкон.', 'за́йде', 'The neighbours’ cat keeps coming into our kitchen from the balcony.', 'захо́дити / зайти́']
		]),
		...pickRows('prefix-one-time', [
			['{Раптом} до кімнати [зайшо́в] незнайомий чоловік.', 'захо́див', 'Suddenly a man we didn’t know came into the room.', 'зайти́ / захо́дити'],
			['Сьогодні вона [ви́йшла] з дому о шостій {і вже о сьомій була на роботі}.', 'вихо́дила', 'Today she left home at six and was at work by seven.', 'ви́йти / вихо́дити'],
			['Ми [прийшли́] на вокзал {і одразу побачили} бабусю.', 'прихо́дили', 'We came to the station and saw Grandma at once.', 'прийти́ / прихо́дити'],
			['Він [перейшо́в] вулицю {й зник} у натовпі.', 'перехо́див', 'He crossed the street and disappeared into the crowd.', 'перейти́ / перехо́дити'],
			['Лікар {щойно} [прийшо́в] і {зараз вас прийме}.', 'прихо́див', 'The doctor has just arrived and will see you now.', 'прийти́ / прихо́дити'],
			['{Нарешті} ми [дійшли́] до вершини {й сіли} відпочити.', 'дохо́дили', 'At last we reached the summit and sat down to rest.', 'дійти́ / дохо́дити'],
			['Він [підійшо́в] до дверей, {постукав і почав чекати}.', 'підхо́див', 'He went up to the door, knocked and began to wait.', 'підійти́ / підхо́дити'],
			['Таксі [приї́хало] {за п’ять хвилин, і ми помчали} в аеропорт.', 'приїжджа́ло', 'The taxi came in five minutes, and we raced to the airport.', 'приї́хати / приїжджа́ти'],
			['Сестра [приї́хала] вчора вранці {й одразу лягла} спати.', 'приїжджа́ла', 'My sister arrived yesterday morning and went straight to bed.', 'приї́хати / приїжджа́ти'],
			['Кіт [ви́йшов] на балкон {і одразу повернувся}.', 'вихо́див', 'The cat went out onto the balcony and came straight back.', 'ви́йти / вихо́дити']
		])
	]
};

export const PREFIX_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'prefix-arrive': [
		{ when: 'prefix-come', clues: 'при-', example: '[прийшо́в] до нас' },
		{ when: 'prefix-leave', clues: 'по- (пі-)', example: '[пішо́в] звідси' }
	],
	'prefix-inside': [
		{ when: 'prefix-in', clues: 'за- + у, до', example: '[зайшо́в] у клас' },
		{ when: 'prefix-out', clues: 'ви- + з', example: '[ви́йшов] з класу' }
	],
	'prefix-way': [
		{ when: 'prefix-up-to', clues: 'під- + до', example: '[підійти́] до вікна' },
		{ when: 'prefix-away', clues: 'від- + від', example: '[відійти́] від вікна' },
		{ when: 'prefix-across', clues: 'пере- + через', example: '[перейти́] через міст' },
		{ when: 'prefix-as-far-as', clues: 'до- + до', example: '[дійти́] до центру' },
		{ when: 'prefix-round', clues: 'об- (обі-)', example: '[обійти́] озеро' }
	],
	'prefix-often': [
		{ when: 'prefix-each-time', clues: 'щодня, часто', example: 'щодня [прихо́дить]' },
		{ when: 'prefix-one-time', clues: 'раптом, щойно', example: 'щойно [прийшо́в]' }
	]
};
