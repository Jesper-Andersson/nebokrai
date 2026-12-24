// The rules of the lesson on calling someone by name (/grammar/calling-people)
// and their sentences, for agreement.ts to ask: Привіт, Олено! Андрію, ти де?
// Дякую, пане Іване!
//
// Four rules: a name or a family word in -а (Олено, мамо), one in -я (Олю,
// Маріє), a man's (Тарасе, Марку, Андрію), and one after пане or пані. The
// first asks for the plain form as often as for the one that calls, by whether
// the person is spoken to or about: Дякую, мамо! but Мені допомагає мама. With
// calls alone, putting -о on everything would have been right every time.
//
// What the sources say (looked up 2026-12-24): the 2024 State Standard has
// Остапе, Олено, Надіє, Галю and Пане, скажіть at A1, пане Юрію and бабусю at
// A2, and a changed consonant (друже, козаче) at B1, so that is told on the
// lesson's page and not asked. Dobra Forma has it in chapter 3 (3.1 -а, -я and
// -ія, 3.2 men), before the other cases but the nominative. Lytvynenko 2018, on teaching it
// to foreign beginners, puts it in the first topic, getting to know each
// other, and has them use it in short exchanges. No study was found that
// tested a way of practising it. Asking "to or about" is our own guess.
//
// The word in bold is what shows the person is spoken to: a greeting, a
// command or ти; and in the first rule also what is said of them.
//
// Kept out: names whose form is disputed or has two (Олег, Богдан, Настя, Таня), and
// surnames. The dictionary has -е for Таня and /your-name has -ю.
import { byWord, eitherV, type AgreementRule } from './agreement.ts';
import { plain } from '../search/normalize.ts';

/** Four forms to a word: the one that calls, the plain one, then two that are neither. */
const IN_A: Readonly<Record<string, string>> = {
	'ма́ма': 'ма́мо ма́ма ма́му ма́мою',
	'ті́тка': 'ті́тко ті́тка ті́тку ті́ткою',
	'Оле́на': 'Оле́но Оле́на Оле́ну Оле́ною',
	'Окса́на': 'Окса́но Окса́на Окса́ну Окса́ною',
	'Іри́на': 'Іри́но Іри́на Іри́ну Іри́ною',
	'Тетя́на': 'Тетя́но Тетя́на Тетя́ну Тетя́ною',
	'Людми́ла': 'Людми́ло Людми́ла Людми́лу Людми́лою',
	'Га́нна': 'Га́нно Га́нна Га́нну Га́нною',
	'Мико́ла': 'Мико́ло Мико́ла Мико́лу Мико́лою'
};

const inIa = byWord({
	'О́ля': [0, 'О́л|ю', 'О́ля О́лі О́лею'],
	'Га́ля': [0, 'Га́л|ю', 'Га́ля Га́лі Га́лею'],
	'Ната́ля': [0, 'Ната́л|ю', 'Ната́ля Ната́лі Ната́лею'],
	'Ле́ся': [0, 'Ле́с|ю', 'Ле́ся Ле́сі Ле́сею'],
	'Мару́ся': [0, 'Мару́с|ю', 'Мару́ся Мару́сі Мару́сею'],
	'бабу́ся': [0, 'бабу́с|ю', 'бабу́ся бабу́сі бабу́сею'],
	'мату́ся': [0, 'мату́с|ю', 'мату́ся мату́сі мату́сею'],
	'Марі́я': [1, 'Марі́|є', 'Марі́я Марі́ю Марі́єю'],
	'Наді́я': [1, 'Наді́|є', 'Наді́я Наді́ю Наді́єю'],
	'Софі́я': [1, 'Софі́|є', 'Софі́я Софі́ю Софі́єю'],
	'Ю́лія': [1, 'Ю́лі|є', 'Ю́лія Ю́лію Ю́лією'],
	'Ната́лія': [1, 'Ната́лі|є', 'Ната́лія Ната́лію Ната́лією'],
	'Вікто́рія': [1, 'Вікто́рі|є', 'Вікто́рія Вікто́рію Вікто́рією'],
	'Зо́я': [1, 'Зо́|є', 'Зо́я Зо́ю Зо́єю']
});

// Тарасу is offered beside Тарасе: a real form, and the ending of Марку
const men = byWord({
	'Тара́с': [0, 'Тара́с|е', 'Тара́с Тара́са Тара́су'],
	'Іва́н': [0, 'Іва́н|е', 'Іва́н Іва́на Іва́ну'],
	'Петро́': [0, 'Пе́тр|е', 'Петро́ Петра́ Петру́'],
	'Макси́м': [0, 'Макси́м|е', 'Макси́м Макси́ма Макси́му'],
	'Степа́н': [0, 'Степа́н|е', 'Степа́н Степа́на Степа́ну'],
	'Оста́п': [0, 'Оста́п|е', 'Оста́п Оста́па Оста́пу'],
	'брат': [0, 'бра́т|е', 'брат бра́та бра́ту'],
	'Марко́': [1, 'Марк|у́', 'Марко́ Марка́ Марко́м'],
	'та́то': [1, 'та́т|у', 'та́то та́та та́том'],
	'син': [1, 'си́н|у', 'син си́на си́ном'],
	'сино́к': [1, 'синк|у́', 'сино́к синка́ синко́м'],
	'дя́дько': [1, 'дя́дьк|у', 'дя́дько дя́дька дя́дьком'],
	'Андрі́й': [2, 'Андрі́|ю', 'Андрі́й Андрі́я Андрі́єм'],
	'Сергі́й': [2, 'Сергі́|ю', 'Сергі́й Сергі́я Сергі́єм'],
	'Олексі́й': [2, 'Олексі́|ю', 'Олексі́й Олексі́я Олексі́єм'],
	'Ю́рій': [2, 'Ю́рі|ю', 'Ю́рій Ю́рія Ю́рієм'],
	'Васи́ль': [2, 'Васи́л|ю', 'Васи́ль Василя́ Василе́м'],
	'діду́сь': [2, 'діду́с|ю', 'діду́сь дідуся́ дідусе́м']
});

const polite = byWord({
	'пан': [0, 'па́н|е', 'пан па́на па́ном'],
	'Іва́н': [0, 'Іва́н|е', 'Іва́н Іва́на Іва́ну'],
	'Тара́с': [0, 'Тара́с|е', 'Тара́с Тара́са Тара́су'],
	'до́ктор': [0, 'до́ктор|е', 'до́ктор до́ктора до́ктору'],
	'Андрі́й': [1, 'Андрі́|ю', 'Андрі́й Андрі́я Андрі́єм'],
	'Ю́рій': [1, 'Ю́рі|ю', 'Ю́рій Ю́рія Ю́рієм'],
	'Васи́ль': [1, 'Васи́л|ю', 'Васи́ль Василя́ Василе́м'],
	'вчи́тель': [1, 'вчи́тел|ю', 'вчи́тель вчи́теля вчи́телем'],
	'воді́й': [1, 'воді́|ю', 'воді́й водія́ водіє́м'],
	'Оле́на': [2, 'Оле́н|о', 'Оле́на Оле́ну Оле́ною'],
	'Окса́на': [2, 'Окса́н|о', 'Окса́на Окса́ну Окса́ною'],
	'Іри́на': [2, 'Іри́н|о', 'Іри́на Іри́ну Іри́ною'],
	'Тетя́на': [2, 'Тетя́н|о', 'Тетя́на Тетя́ну Тетя́ною'],
	'лі́карка': [2, 'лі́карк|о', 'лі́карка лі́карку лі́каркою'],
	'Марі́я': [3, 'Марі́|є', 'Марі́я Марі́ю Марі́єю'],
	'Ю́лія': [3, 'Ю́лі|є', 'Ю́лія Ю́лію Ю́лією'],
	'Наді́я': [3, 'Наді́|є', 'Наді́я Наді́ю Наді́єю'],
	'Софі́я': [3, 'Софі́|є', 'Софі́я Софі́ю Софі́єю'],
	'Ната́лія': [3, 'Ната́лі|є', 'Ната́лія Ната́лію Ната́лією']
});

/** Another rule's ending on the stem: Оленю, Маріо, Андріе. gaps.ts drops those that are forms of the word. */
const mistaken = (stem: (word: string) => string, endings: readonly string[]) => (word: string) =>
	endings.map((ending) => stem(word) + ending);
const ENDINGS = ['е', 'є', 'о', 'ьо', 'йо', 'у', 'ю'];

const stemInA = (word: string) => plain(word).slice(0, -1);

/** What stands over the forms that call, and over the plain ones beside them. */
const CALLED = 'Привіт, …!';
const PLAIN = 'Це …';

export const CALLING: Readonly<Record<string, AgreementRule>> = {
	'call-a': {
		pos: 'noun',
		rows: [
			{ who: CALLED, ending: 'о', form: 0 },
			{ who: PLAIN, ending: 'а', form: 1 }
		],
		shown: 'мама',
		onPage: {
			rows: [
				{ who: 'мама', stem: 'мам', ending: 'о', form: 0 },
				{ who: 'Олена', stem: 'Олен', ending: 'о', form: 0 },
				{ who: 'Микола', stem: 'Микол', ending: 'о', form: 0 }
			],
			shown: CALLED
		},
		plainAs: PLAIN,
		forms: (headword) => IN_A[headword].split(' '),
		stem: stemInA,
		mistaken: mistaken(stemInA, ['е', 'є', 'ю']),
		sentences: [
			['{Привіт}, [Олено]!', 'Hi, Olena!', 'Оле́на'],
			['[Олена] {читає} книгу.', 'Olena is reading a book.', 'Оле́на'],
			['[Мамо], {ходи} сюди!', 'Mum, come here!', 'ма́ма'],
			['Моя [мама] {працює} в школі.', 'My mum works at a school.', 'ма́ма'],
			['[Оксано], {ти} де?', 'Oksana, where are you?', 'Окса́на'],
			['[Оксана] {живе} у Львові.', 'Oksana lives in Lviv.', 'Окса́на'],
			['{Дякую}, [тітко]!', 'Thank you, Auntie!', 'ті́тка'],
			['Моя [тітка] {любить} каву.', 'My aunt loves coffee.', 'ті́тка'],
			['[Миколо], {ти} чуєш мене?', 'Mykola, can you hear me?', 'Мико́ла'],
			['[Микола] {чекає} на нас.', 'Mykola is waiting for us.', 'Мико́ла'],
			['{Добрий ранок}, [Ірино]!', 'Good morning, Iryna!', 'Іри́на'],
			['[Ірина] {знає} про це.', 'Iryna knows about this.', 'Іри́на'],
			['[Людмило], {допоможи} мені!', 'Liudmyla, help me!', 'Людми́ла'],
			['[Людмила] добре {співає}.', 'Liudmyla sings well.', 'Людми́ла'],
			['{На добраніч}, [мамо]!', 'Good night, Mum!', 'ма́ма'],
			['Мені {допомагає} [мама].', 'Mum is helping me.', 'ма́ма'],
			['{Як справи}, [Тетяно]?', 'How are you, Tetiana?', 'Тетя́на'],
			['[Тетяна] {вивчає} українську.', 'Tetiana is learning Ukrainian.', 'Тетя́на'],
			['[Ганно], {скажи} мені правду.', 'Hanna, tell me the truth.', 'Га́нна'],
			['[Ганна] ще {спить}.', 'Hanna is still asleep.', 'Га́нна']
		]
	},
	'call-ia': {
		pos: 'noun',
		...inIa,
		rows: [
			{ who: 'Оля', stem: 'Ол', ending: 'ю', form: 0 },
			{ who: 'Марія', stem: 'Марі', ending: 'є', form: 0 }
		],
		shown: CALLED,
		plainAs: PLAIN,
		mistaken: mistaken(inIa.stem, ENDINGS),
		sentences: [
			['{Привіт}, [Олю]!', 'Hi, Olia!', 'О́ля'],
			['{Дякую}, [Олю]!', 'Thank you, Olia!', 'О́ля'],
			['[Бабусю], {сідай} біля мене.', 'Grandma, sit next to me.', 'бабу́ся'],
			['{На добраніч}, [бабусю]!', 'Good night, Grandma!', 'бабу́ся'],
			['[Галю], {ти} готова?', 'Halia, are you ready?', 'Га́ля'],
			['{З днем народження}, [Галю]!', 'Happy birthday, Halia!', 'Га́ля'],
			['[Наталю], {ходи} сюди!', 'Natalia, come here!', 'Ната́ля'],
			['[Матусю], я {тебе} люблю!', 'Mummy, I love you!', 'мату́ся'],
			['[Лесю], де {ти}?', 'Lesia, where are you?', 'Ле́ся'],
			['[Марусю], {слухай}!', 'Marusia, listen!', 'Мару́ся'],
			['{Привіт}, [Маріє]!', 'Hi, Mariia!', 'Марі́я'],
			['{Дуже приємно}, [Маріє].', 'Nice to meet you, Mariia.', 'Марі́я'],
			['[Надіє], {подзвони} мені.', 'Nadiia, call me.', 'Наді́я'],
			['[Надіє], не {забудь} парасольку.', 'Nadiia, don’t forget your umbrella.', 'Наді́я'],
			['{З днем народження}, [Софіє]!', 'Happy birthday, Sofiia!', 'Софі́я'],
			['[Софіє], {ти} де?', 'Sofiia, where are you?', 'Софі́я'],
			['[Юліє], {дай} мені ручку.', 'Yuliia, give me a pen.', 'Ю́лія'],
			['[Наталіє], {ти} прийдеш завтра?', 'Nataliia, will you come tomorrow?', 'Ната́лія'],
			['[Вікторіє], {зачекай}!', 'Viktoriia, wait!', 'Вікто́рія'],
			['{Як справи}, [Зоє]?', 'How are you, Zoia?', 'Зо́я']
		]
	},
	'call-man': {
		pos: 'noun',
		...men,
		rows: [
			{ who: 'Тарас', stem: 'Тарас', ending: 'е', form: 0 },
			{ who: 'Марко', stem: 'Марк', ending: 'у', form: 0 },
			{ who: 'Андрій', stem: 'Андрі', ending: 'ю', form: 0 }
		],
		shown: CALLED,
		plainAs: PLAIN,
		mistaken: mistaken(men.stem, ENDINGS),
		sentences: [
			['{Привіт}, [Тарасе]!', 'Hi, Taras!', 'Тара́с'],
			['[Іване], {ти} де?', 'Ivan, where are you?', 'Іва́н'],
			['[Петре], {допоможи} мені.', 'Petro, help me.', 'Петро́'],
			['[Максиме], {слухай}!', 'Maksym, listen!', 'Макси́м'],
			['[Степане], {ходи} сюди!', 'Stepan, come here!', 'Степа́н'],
			['{Дякую}, [брате]!', 'Thanks, brother!', 'брат'],
			['{Дуже приємно}, [Остапе].', 'Nice to meet you, Ostap.', 'Оста́п'],
			['{Привіт}, [Марку]!', 'Hi, Marko!', 'Марко́'],
			['[Марку], {ти} готовий?', 'Marko, are you ready?', 'Марко́'],
			['[Тату], {подивись}!', 'Dad, look!', 'та́то'],
			['{На добраніч}, [тату]!', 'Good night, Dad!', 'та́то'],
			['[Сину], {ти} де?', 'Son, where are you?', 'син'],
			['[Синку], {вставай}!', 'Get up, son!', 'сино́к'],
			['{Дякую}, [дядьку]!', 'Thank you, Uncle!', 'дя́дько'],
			['{Привіт}, [Андрію]!', 'Hi, Andrii!', 'Андрі́й'],
			['[Сергію], {ти} чуєш мене?', 'Serhii, can you hear me?', 'Сергі́й'],
			['[Дідусю], {розкажи} казку!', 'Grandpa, tell us a story!', 'діду́сь'],
			['{На добраніч}, [дідусю]!', 'Good night, Grandpa!', 'діду́сь'],
			['{Дякую}, [Олексію]!', 'Thank you, Oleksii!', 'Олексі́й'],
			['[Юрію], {почекай}!', 'Yurii, wait!', 'Ю́рій'],
			['[Василю], {ходи} до нас!', 'Vasyl, come and join us!', 'Васи́ль']
		]
	},
	'call-title': {
		pos: 'noun',
		...polite,
		also: eitherV,
		rows: [
			{ who: 'пан Іван', stem: 'пане Іван', ending: 'е', form: 0 },
			{ who: 'пан Андрій', stem: 'пане Андрі', ending: 'ю', form: 0 },
			{ who: 'пані Олена', stem: 'пані Олен', ending: 'о', form: 0 },
			{ who: 'пані Марія', stem: 'пані Марі', ending: 'є', form: 0 }
		],
		shown: CALLED,
		plainAs: PLAIN,
		mistaken: mistaken(polite.stem, ENDINGS),
		sentences: [
			['{Пане} [Іване], сідайте, будь ласка.', 'Mr Ivan, please sit down.', 'Іва́н'],
			['[Пане] {Андрію}, це ви?', 'Mr Andrii, is that you?', 'пан'],
			['Добрий день, {пане} [докторе]!', 'Hello, doctor!', 'до́ктор'],
			['Дякую, {пане} [Тарасе]!', 'Thank you, Mr Taras!', 'Тара́с'],
			['[Пане] {Сергію}, вам лист.', 'Mr Serhii, there’s a letter for you.', 'пан'],
			['Добрий ранок, {пане} [Андрію]!', 'Good morning, Mr Andrii!', 'Андрі́й'],
			['{Пане} [вчителю], у мене є питання.', 'Sir, I have a question.', 'вчи́тель'],
			['{Пане} [Юрію], ви маєте час?', 'Mr Yurii, do you have time?', 'Ю́рій'],
			['Вибачте, {пане} [водію], це центр?', 'Excuse me, driver, is this the centre?', 'воді́й'],
			['До побачення, {пане} [Василю]!', 'Goodbye, Mr Vasyl!', 'Васи́ль'],
			['Добрий день, {пані} [Олено]!', 'Hello, Ms Olena!', 'Оле́на'],
			['{Пані} [Оксано], заходьте!', 'Ms Oksana, come in!', 'Окса́на'],
			['Дякую, {пані} [Ірино]!', 'Thank you, Ms Iryna!', 'Іри́на'],
			['Дякую, {пані} [лікарко]!', 'Thank you, doctor!', 'лі́карка'],
			['Вибачте, {пані} [Тетяно], котра година?', 'Excuse me, Ms Tetiana, what time is it?', 'Тетя́на'],
			['Добрий вечір, {пані} [Маріє]!', 'Good evening, Ms Mariia!', 'Марі́я'],
			['{Пані} [Юліє], вам допомогти?', 'Ms Yuliia, can I help you?', 'Ю́лія'],
			['Дуже приємно, {пані} [Надіє].', 'Nice to meet you, Ms Nadiia.', 'Наді́я'],
			['{Пані} [Софіє], ваша кава.', 'Ms Sofiia, here’s your coffee.', 'Софі́я'],
			['До побачення, {пані} [Наталіє]!', 'Goodbye, Ms Nataliia!', 'Ната́лія']
		]
	}
};
