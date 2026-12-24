// The short text at the end of each stage's check (/check), with three
// questions on it. Written for the check, so that no learner has read it
// before: the stories of /read are practice, and a check on one would ask who
// remembers it.
//
// Each keeps to the words and the grammar of its stage as far as a text can,
// and none needs a word the questions turn on to be guessed. Written by an AI
// and read by others; no native speaker has read them, and About says so (#how-made).
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { SetId } from '../build/sentences.ts';

interface Both {
	en: string;
	uk: string;
}

export interface TextQuestion {
	ask: Both;
	/** The right answer first; the page mixes them. */
	answers: readonly [Both, Both, Both];
}

export interface CheckText {
	/** With stress marks. */
	uk: string;
	questions: readonly [TextQuestion, TextQuestion, TextQuestion];
}

const q = (ask: [string, string], ...answers: [[string, string], [string, string], [string, string]]): TextQuestion => {
	const both = ([en, uk]: [string, string]): Both => ({ en, uk });
	return { ask: both(ask), answers: [both(answers[0]), both(answers[1]), both(answers[2])] };
};

export const CHECK_TEXTS: Readonly<Record<SetId, CheckText>> = {
	'first-words': {
		uk: 'Мене́ зва́ти Оле́на. Я живу́ у Льво́ві. Мій дім на вели́кій ву́лиці. Ура́нці я йду на робо́ту. Я працю́ю в шко́лі. Уве́чері я йду в парк. Там ду́же га́рно.',
		questions: [
			q(['Where does Olena live?', 'Де живе Олена?'], ['In Lviv', 'У Львові'], ['In Kyiv', 'У Києві'], ['In a village', 'У селі']),
			q(['Where does she work?', 'Де вона працює?'], ['At a school', 'У школі'], ['In a park', 'У парку'], ['In a shop', 'У магазині']),
			q(['When does she go to the park?', 'Коли вона йде в парк?'], ['In the evening', 'Увечері'], ['In the morning', 'Уранці'], ['At noon', 'Опівдні'])
		]
	},
	everyday: {
		uk: 'Сього́дні субо́та. Ма́ма й Макси́м іду́ть у магази́н, бо вдо́ма нема́є ні хлі́ба, ні молока́. Макси́м хо́че моро́зива, але́ ма́ма ка́же: «Споча́тку обі́д!» Вони́ купу́ють хліб, молоко́ та я́блука. Удо́ма ма́ма готу́є суп, а Макси́м їсть я́блуко. По́тім прихо́дить бабу́ся. У не́ї в су́мці — моро́зиво!',
		questions: [
			q(['Why do they go to the shop?', 'Чому вони йдуть у магазин?'], ['There is no bread or milk at home', 'Удома немає хліба й молока'], ['Grandma is waiting for them there', 'Там на них чекає бабуся'], ['Mum wants apples', 'Мама хоче яблук']),
			q(['What does Mum say comes first?', 'Що, за словами мами, має бути спочатку?'], ['Lunch', 'Обід'], ['Ice cream', 'Морозиво'], ['The shop', 'Магазин']),
			q(['Who brings the ice cream?', 'Хто приносить морозиво?'], ['Grandma', 'Бабуся'], ['Mum', 'Мама'], ['Maksym', 'Максим'])
		]
	},
	'getting-around': {
		uk: 'Учо́ра Андрі́й пої́хав до Оде́си. Він купи́в квито́к на по́їзд за три́ста гри́вень. По́їзд запізни́вся на годи́ну, тому́ Андрі́й ви́пив ка́ви на вокза́лі. В Оде́сі його́ зустрі́в друг Оле́г. Вони́ пішли́ до мо́ря пі́шки, бо воно́ було́ недале́ко. Вода́ була́ холо́дна, але́ Андрі́й усе́ одно́ попла́вав. Він бу́де в Оде́сі чоти́ри дні.',
		questions: [
			q(['Why did Andrii have time for coffee at the station?', 'Чому Андрій мав час випити кави на вокзалі?'], ['The train was late', 'Поїзд запізнився'], ['He was waiting for Oleh', 'Він чекав на Олега'], ['There were no tickets left', 'Квитків уже не було']),
			q(['How did they get to the sea?', 'Як вони дісталися до моря?'], ['On foot', 'Пішки'], ['By bus', 'Автобусом'], ['By taxi', 'На таксі']),
			q(['How long will Andrii stay in Odesa?', 'Скільки Андрій пробуде в Одесі?'], ['Four days', 'Чотири дні'], ['One day', 'Один день'], ['Three days', 'Три дні'])
		]
	},
	conversations: {
		uk: 'Ка́тря давно́ мрі́яла про соба́ку, але́ її́ батьки́ були́ про́ти: кварти́ра мале́нька, а соба́ка потребу́є ча́су. Я́кось Ка́тря почала́ допомага́ти сусі́дці, яка́ злама́ла но́гу. Щора́нку пе́ред шко́лою вона́ гуля́ла з її́ соба́кою, на́віть коли́ йшов дощ. Че́рез два мі́сяці ба́тько сказа́в: «Тепе́р я ба́чу, що ти вмі́єш дба́ти про і́нших». На день наро́дження Ка́тря отри́мала щеня́.',
		questions: [
			q(['Why were Katria’s parents against a dog?', 'Чому батьки Катрі були проти собаки?'], ['The flat is small, and a dog takes time', 'Квартира маленька, а собака потребує часу'], ['The neighbour already had one', 'Собака вже був у сусідки'], ['Katria was afraid of dogs', 'Катря боялася собак']),
			q(['What did Katria do every morning?', 'Що Катря робила щоранку?'], ['She walked the neighbour’s dog', 'Гуляла із собакою сусідки'], ['She went to school with the neighbour', 'Ходила до школи разом із сусідкою'], ['She asked her parents for a dog', 'Просила в батьків собаку']),
			q(['What did her father see after two months?', 'Що побачив батько через два місяці?'], ['That she can take care of others', 'Що вона вміє дбати про інших'], ['That the neighbour was well again', 'Що сусідка одужала'], ['That the flat was big enough', 'Що квартира досить велика'])
		]
	},
	reading: {
		uk: 'У гірсько́му селі́, де мину́ло моє́ дити́нство, взи́мку темні́ло ра́но. Дід запа́лював ла́мпу, сіда́в бі́ля пе́чі й розповіда́в істо́рії, яки́х я ні від ко́го бі́льше не чув. Лише́ зго́дом я зрозумі́в, що він ніко́ли не розповіда́в одніє́ї істо́рії дві́чі одна́ково. Коли́ я спита́в його́, чому́, він усміхну́вся: «Якби́ я пам’ята́в усе́ то́чно, це були́ б не істо́рії, а про́сто спо́гади». Тепе́р, розповіда́ючи їх свої́м ді́тям, я теж щось змі́нюю.',
		questions: [
			q(['What did the author understand only later?', 'Що автор зрозумів лише згодом?'], ['His grandfather told each story differently every time', 'Дід щоразу розповідав ту саму історію інакше'], ['His grandfather had read the stories in books', 'Дід вичитав ці історії в книжках'], ['His grandfather had invented the village', 'Дід вигадав це село']),
			q(['How did his grandfather explain it?', 'Як дід це пояснив?'], ['Told exactly, they would only be memories', 'Якби все переказати точно, це були б лише спогади'], ['He had forgotten all the stories', 'Він забув усі історії'], ['The children asked for new ones', 'Діти просили нових']),
			q(['What does the author do now?', 'Що автор робить тепер?'], ['He tells the stories to his children and changes something too', 'Розповідає історії своїм дітям і теж щось змінює'], ['He writes the stories down word for word', 'Дослівно записує ці історії'], ['He lives in his grandfather’s house', 'Живе в дідовій хаті'])
		]
	}
};
