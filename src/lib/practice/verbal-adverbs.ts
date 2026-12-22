// Verbal adverbs, for the practice page (/practice): читаючи, "while
// reading", and прочитавши, "having read".
//
//   ___ вулицю, дивіться в обидва боки.    перехо́дячи, not перейшо́вши
//   Вийшовши з дому, ___.                  ми поба́чили весе́лку, not над на́ми була́ весе́лка
//   ___ додому, почався дощ.               Коли́ я поверта́вся, not Поверта́ючись
//
// The first rule asks whether the two things happen together or one after the
// other. The second asks who does both: the verbal adverb names nobody, so its
// doer has to be the subject of the main part. English lets that slip
// ("Walking home, it started to rain"), and it is the mistake Ukrainian style
// guides warn of. So half of its sentences leave the main part out, and half the opening,
// where another subject follows and only коли fits.
//
// What the sources say (looked up 2026-12-22): Read Ukrainian! 12.3 and a
// learners' grammar (elon.io, participial phrases) both name these two points,
// time and the shared doer. No study was found of practising them; that
// time comes first is our guess. The 2024 State Standard has verbal adverbs
// at B1 (Повернувшись з екскурсії, ми смачно пообідали).
//
// Left out, because both can be said: взявшись and тримаючись за руки,
// спершись and спираючись на палицю, and прочитавши with another action that
// could as well go on while reading.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

export const VERBAL_ADVERB_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'adverb-time': [
		...pickRows('adverb-while', [
			['[Поверта́ючись] додому, ми {дорогою} заїхали на заправку.', 'поверну́вшись', 'Driving home, we stopped at a petrol station on the way.', 'поверта́тися / поверну́тися'],
			['Він {порізав палець}, [готу́ючи] вечерю.', 'приготува́вши', 'He cut his finger while making dinner.', 'готува́ти / приготува́ти'],
			['Діти мовчки {їли}, не [відрива́ючи] очей від телевізора.', 'відірва́вши', 'The children ate in silence, without taking their eyes off the television.', 'відрива́ти / відірва́ти'],
			['[Чита́ючи] цей роман, я {весь час сміялася} вголос.', 'прочита́вши', 'While reading this novel, I kept laughing out loud.', 'чита́ти / прочита́ти'],
			['[Перехо́дячи] вулицю, {дивіться в обидва боки}.', 'перейшо́вши', 'When crossing the street, look both ways.', 'перехо́дити / перейти́'],
			['Він вів машину, {одночасно} [розмовля́ючи] телефоном.', 'поговори́вши', 'He was driving while talking on the phone.', 'розмовля́ти / поговори́ти'],
			['Я слухаю подкасти, [ї́дучи] {в автобусі} на роботу.', 'приї́хавши', 'I listen to podcasts while riding the bus to work.', 'ї́хати / приї́хати'],
			['[Вибира́ючи] подарунок, вона {довго не могла зупинитися} на чомусь одному.', 'ви́бравши', 'Choosing a present, she couldn’t settle on one thing for a long time.', 'вибира́ти / ви́брати'],
			['[Спуска́ючись] сходами, він послизнувся {на третій сходинці}.', 'спусти́вшись', 'Going down the stairs, he slipped on the third step.', 'спуска́тися / спусти́тися'],
			['[Піднима́ючись] на гору, ми {кілька разів зупинялися} відпочити.', 'підня́вшись', 'Climbing the mountain, we stopped to rest several times.', 'підніма́тися / підня́тися']
		]),
		...pickRows('adverb-after', [
			['[Поверну́вшись] додому, я {роззулася й поставила чайник}.', 'поверта́ючись', 'When I got home, I took off my shoes and put the kettle on.', 'поверну́тися / поверта́тися'],
			['[Прочита́вши] листа {до кінця}, вона склала його й заховала.', 'чита́ючи', 'Having read the letter to the end, she folded it and hid it away.', 'прочита́ти / чита́ти'],
			['[Закі́нчивши] університет, він {десять років працював} у банку.', 'закі́нчуючи', 'After finishing university, he worked in a bank for ten years.', 'закі́нчити / закі́нчувати'],
			['[Замкну́вши] двері, вона {поклала ключ у кишеню}.', 'замика́ючи', 'Having locked the door, she put the key in her pocket.', 'замкну́ти / замика́ти'],
			['[Ви́мкнувши] світло, ми {сиділи в темряві} й слухали грозу.', 'вимика́ючи', 'Having turned off the light, we sat in the dark and listened to the storm.', 'ви́мкнути / вимика́ти'],
			['[Попроща́вшись] з усіма, вони {сіли в машину й поїхали}.', 'проща́ючись', 'After saying goodbye to everyone, they got into the car and drove off.', 'попроща́тися / проща́тися'],
			['[Поми́вши] руки з милом, діти {сіли за стіл}.', 'ми́ючи', 'After washing their hands with soap, the children sat down at the table.', 'поми́ти / ми́ти'],
			['[Відчини́вши] вікно, він {висунувся надвір} і гукнув брата.', 'відчиня́ючи', 'Having opened the window, he leaned out and called his brother.', 'відчини́ти / відчиня́ти'],
			['[Ви́пивши] всю каву, він {помив чашку} й пішов працювати.', 'п’ючи́', 'Having drunk all his coffee, he washed the cup and went off to work.', 'ви́пити / пи́ти'],
			['[Скла́вши] останній іспит, студенти {поїхали на море}.', 'склада́ючи', 'Having passed their last exam, the students went to the seaside.', 'скла́сти / склада́ти']
		])
	],
	'adverb-who': [
		...pickRows('adverb-same', [
			['{Повертаючись} додому, [я зустрі́в сусі́да].', 'мене́ зустрі́в сусі́д', 'On my way home, I met a neighbour.', 'зустрі́ти'],
			['{Прочитавши} листа, [вона́ запла́кала].', 'їй ста́ло су́мно', 'Having read the letter, she started to cry.', 'запла́кати / ста́ти'],
			['{Вийшовши} з дому, [ми поба́чили весе́лку].', 'над на́ми була́ весе́лка', 'When we came out of the house, we saw a rainbow.', 'поба́чити / бу́ти'],
			['{Готуючи} вечерю, [він порі́зав па́лець].', 'у ньо́го задзвони́в телефо́н', 'While making dinner, he cut his finger.', 'порі́зати / задзвони́ти'],
			['{Гуляючи} в горах, [ми мо́кли під доще́м].', 'нас намочи́в дощ', 'Walking in the mountains, we were getting wet in the rain.', 'мо́кнути / намочи́ти'],
			['{Закінчивши} школу, [вона́ ста́ла актри́сою].', 'її́ запроси́ли в теа́тр', 'After finishing school, she became an actress.', 'ста́ти / запроси́ти'],
			['{Їдучи} в поїзді, [я чита́ла кни́жку].', 'мені́ сни́вся сон', 'Riding on the train, I was reading a book.', 'чита́ти / сни́тися'],
			['{Побачивши} великого собаку, [дити́на зляка́лася].', 'дити́ні ста́ло стра́шно', 'Seeing a big dog, the child got frightened.', 'зляка́тися / ста́ти'],
			['{Відчинивши} двері, [я поба́чив листоно́шу].', 'там стоя́в листоно́ша', 'When I opened the door, I saw the postman.', 'поба́чити / стоя́ти'],
			['{Дивлячись} у вікно, [він ду́мав про мо́ре].', 'йому́ сни́лося мо́ре', 'Looking out of the window, he was thinking about the sea.', 'ду́мати / сни́тися']
		]),
		...pickRows('adverb-other', [
			['[Коли́ я поверта́вся] додому, {почався дощ}.', 'поверта́ючись', 'When I was on my way home, it started to rain.', 'поверта́тися'],
			['[Коли́ вона́ прочита́ла] листа, {їй стало сумно}.', 'прочита́вши', 'When she had read the letter, she felt sad.', 'прочита́ти'],
			['[Коли́ ми ви́йшли] з театру, {автобуси вже не ходили}.', 'ви́йшовши', 'When we came out of the theatre, the buses had stopped running.', 'ви́йти'],
			['[Коли́ він готува́в] вечерю, {погасло світло}.', 'готу́ючи', 'While he was making dinner, the lights went out.', 'готува́ти'],
			['[Коли́ я закі́нчила] школу, {наша родина переїхала} до Києва.', 'закі́нчивши', 'When I finished school, our family moved to Kyiv.', 'закі́нчити'],
			['[Коли́ ми ї́хали] в поїзді, {нам було дуже весело}.', 'ї́дучи', 'When we were on the train, we had great fun.', 'ї́хати'],
			['[Коли́ вона́ відчини́ла] двері, {на порозі стояли гості}.', 'відчини́вши', 'When she opened the door, there were guests on the doorstep.', 'відчини́ти'],
			['[Коли́ ді́ти засну́ли], {в хаті стало тихо}.', 'засну́вши', 'When the children fell asleep, it went quiet in the house.', 'засну́ти'],
			['[Коли́ я слу́хав] цю пісню, {мені згадалося} дитинство.', 'слу́хаючи', 'When I was listening to this song, my childhood came back to me.', 'слу́хати'],
			['[Коли́ вони́ перехо́дили] вулицю, {загорілося червоне світло}.', 'перехо́дячи', 'When they were crossing the street, the light turned red.', 'перехо́дити']
		])
	]
};

export const VERBAL_ADVERB_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'adverb-time': [
		{ when: 'adverb-while', clues: '-чи', example: '[чита́ючи], сміялася' },
		{ when: 'adverb-after', clues: '-вши', example: '[прочита́вши], заплакала' }
	],
	'adverb-who': [
		{ when: 'adverb-same', clues: 'я … і я …', example: 'повертаючись, [я зустрі́в] його' },
		{ when: 'adverb-other', clues: 'я …, а дощ …', example: '[коли́ я поверта́вся], почався дощ' }
	]
};
