// What the pages under /in-ukrainian say (list.ts has which there are, and why
// so few). Each leads with the word to use when in doubt, then the others with
// what sets them apart, a sentence for each, and what trips learners up.
//
// One word first, and not a table of synonyms: learners given words close in
// meaning together mixed them up more often than unrelated ones, though they
// remembered as many (Nakata & Suzuki 2019, https://eric.ed.gov/?id=EJ1221509).
//
// The sentences with a number are Tatoeba's, picked by hand from those the
// dictionary has; the others are written for Nebokrai. The Ukrainian was read
// by independent agents, not by a native speaker.
// tests/in-ukrainian.test.ts holds each word to the dictionary's stress and
// each Tatoeba sentence to its original.
import type { AnswerId } from './list.ts';

export interface Both {
	en: string;
	uk: string;
}

export interface AnswerWord {
	/** With its stress, as the dictionary has it: по́друга */
	text: string;
	/** When to use it, after the word: "a woman friend". */
	use: Both;
	example: { uk: string; en: string; tatoeba?: number };
}

export interface Answer {
	/** The answer in a sentence or two; the page's description in a search result too. */
	lead: Both;
	/** The one to use when in doubt first. */
	words: readonly AnswerWord[];
	/** How many of the words may stand in the page's title, if not all: язи́к is there to be told from "language", not to be it. */
	titled?: number;
	/** What trips a learner up, a paragraph each. */
	notes: readonly Both[];
	/** Pages on the site that go on from here. */
	see: readonly (AnswerId | '/phrases' | '/phrases/thanks' | '/phrases/meeting' | '/phrases/family' | '/phrases/out-and-about' | '/your-name' |
		'/dialogues' | '/grammar/motion' | '/topics/cooking' | '/topics/family' | '/numbers/time' | '/numbers/prices')[];
}

const both = (en: string, uk: string): Both => ({ en, uk });
const word = (text: string, en: string, uk: string, sentence: string, english: string, tatoeba?: number): AnswerWord =>
	({ text, use: { en, uk }, example: { uk: sentence, en: english, ...(tatoeba ? { tatoeba } : {}) } });

export const ANSWERS: Readonly<Record<AnswerId, Answer>> = {
	// --- Things to say ---
	hello: {
		lead: both(
			'Say приві́т to a friend and до́брий де́нь to anyone else. If you are not sure, до́брий де́нь is always polite.',
			'Другові кажуть «приві́т», усім іншим — «до́брий де́нь». Якщо вагаєтеся, кажіть «до́брий де́нь»: це завжди ввічливо.'),
		words: [
			word('до́брий де́нь', 'polite, to a stranger, in a shop, to someone older', 'ввічливо: незнайомцям, у магазині, старшим',
				'Добрий день! Можна каву, будь ласка?', 'Hello! Can I have a coffee, please?'),
			word('приві́т', 'to friends, family and children', 'друзям, рідним і дітям',
				'Привіт! Як ся маєш?', 'Hello, how are you?', 490272),
			word('віта́ю', 'greetings; between friendly and formal', 'і дружнє, і доволі офіційне',
				'Вітаю! Чим можу допомогти?', 'Hello! How can I help?'),
			word('алло́', 'only when you answer the phone', 'лише коли відповідаєте на дзвінок',
				'Алло, хто це?', 'Hello, who is this?')
		],
		notes: [both(
			'До́брий де́нь is for the daytime. In the morning say до́брого ра́нку, and from about six in the evening до́брий ве́чір.',
			'«До́брий де́нь» кажуть удень. Уранці — «до́брого ра́нку», а десь із шостої вечора — «до́брий ве́чір».')],
		see: ['good-morning', 'goodbye', 'how-are-you', '/phrases']
	},
	'good-morning': {
		lead: both(
			'Good morning is до́брого ра́нку. You will also hear до́брий ра́нок, and both are understood everywhere.',
			'Уранці вітаються словами «до́брого ра́нку». Можна почути й «до́брий ра́нок»: обидва вітання зрозумілі всюди.'),
		words: [
			word('до́брого ра́нку', 'the usual greeting until about eleven', 'звичне вітання десь до одинадцятої',
				'Доброго ранку, шановні пані та панове!', 'Good morning, ladies and gentlemen!', 610925),
			word('до́брий ра́нок', 'means the same; some teachers call it a mistake', 'означає те саме; дехто вважає його помилкою',
				'Добрий ранок! Як спалося?', 'Good morning! How did you sleep?')
		],
		notes: [both(
			'The two have different endings because до́брого ра́нку is a wish: “(I wish you) a good morning”, in the genitive case. До́брий ра́нок simply names it.',
			'Закінчення різні, бо «до́брого ра́нку» — це побажання («бажаю доброго ранку») у родовому відмінку, а «до́брий ра́нок» просто називає ранок.')],
		see: ['hello', 'good-night', '/phrases']
	},
	'good-night': {
		lead: both(
			'Good night is на добра́ніч, or just добра́ніч. Say it when someone is going to bed.',
			'Перед сном бажають «на добра́ніч» або просто «добра́ніч».'),
		words: [
			word('на добра́ніч', 'the full form', 'повна форма',
				'На добраніч, мамо!', 'Good night, Mum!'),
			word('добра́ніч', 'the short form, just as common', 'коротка форма, не менш звична',
				'Добраніч, і гарних тобі снів.', 'Good night and sleep well.', 491253)
		],
		notes: [both(
			'It is a goodbye, not a greeting. When you meet someone in the evening, say до́брий ве́чір, “good evening”.',
			'Це прощання, а не вітання. Коли зустрічаєте когось увечері, кажіть «до́брий ве́чір».')],
		see: ['good-morning', 'goodbye', '/phrases']
	},
	goodbye: {
		lead: both(
			'Goodbye is до поба́чення, which suits anyone. To a friend you can say бува́й, “bye”.',
			'«До поба́чення» підходить для всіх. Другові можна сказати «бува́й».'),
		words: [
			word('до поба́чення', 'to anyone; literally “until seeing”', 'будь-кому',
				'Дякую за допомогу. До побачення!', 'Thank you for your help. Goodbye!'),
			word('бува́й', 'to one friend; to several, бува́йте', 'одному другові; кільком — «бува́йте»',
				'Бувай, і не переймайся сильно.', 'Goodbye, take it easy.', 482764),
			word('до зу́стрічі', 'when you will see each other again', 'коли ще побачитеся',
				'До зустрічі в суботу!', 'See you on Saturday!')
		],
		notes: [both(
			'After до a day takes the genitive case: понеді́лок is “Monday”, до понеді́лка “see you on Monday”. За́втра does not change: до за́втра, “see you tomorrow”.',
			'Після «до» день стоїть у родовому відмінку: «до понеді́лка», «до субо́ти». А «за́втра» не змінюється: «до за́втра».')],
		see: ['hello', 'good-night', '/phrases']
	},
	'how-are-you': {
		lead: both(
			'How are you? is як спра́ви? It means “how are things?” and is a real question, for people you know.',
			'«Як спра́ви?» питають у знайомих, і близьких, і не дуже. Незнайомцеві досить сказати «до́брий де́нь».'),
		words: [
			word('як спра́ви', 'to anyone you know', 'знайомим',
				'Привіт! Як справи?', 'Hi! How are you?'),
			word('як ти', 'to one friend; politely or to several people, як ви?', 'другові; ввічливо або кільком — «як ви?»',
				'Як ти? Давно не бачилися!', 'How are you? Long time no see!'),
			word('як ся ма́єш', 'to a friend, warm; heard most in the west', 'другові, тепло; найчастіше на заході України',
				'Вітаю, друже! Як ся маєш?', 'Hello, my friend! How are you?', 3529159)
		],
		notes: [both(
			'To answer, say до́бре, дя́кую (“fine, thank you”) or норма́льно (“OK”), and ask back: а у ва́с? to someone you call ви, а в те́бе? to a friend.',
			'Відповідають «до́бре, дя́кую» або «норма́льно» і питають у відповідь: «а у ва́с?» або «а в те́бе?».')],
		see: ['hello', 'you', 'good', '/dialogues']
	},
	yes: {
		lead: both(
			'Yes is так. The same word also means “so” and “like this”.',
			'Згоду висловлює слово «так». Воно ж означає «таким чином» і «настільки».'),
		words: [
			word('так', 'yes', 'згода',
				'Так, цей кіт пухнастий.', 'Yes, the cat is furry.', 9750354),
			word('авже́ж', 'yes, of course', 'так, звичайно',
				'Авжеж, я жартую.', 'Of course, I’m joking.', 9772143),
			word('до́бре', 'yes, OK: when you agree to do something', 'коли погоджуєтеся щось зробити',
				'Добре, зустрінемося о п’ятій.', 'OK, let’s meet at five.')
		],
		notes: [both(
			'Да is Russian, not Ukrainian. In relaxed speech you will hear ага́, like “uh-huh”.',
			'«Да» — російське слово. У невимушеній розмові кажуть «ага́».')],
		see: ['no', 'please', '/phrases']
	},
	no: {
		lead: both(
			'No is ні. To say “not”, put не before the word: я не зна́ю, “I don’t know”.',
			'На запитання відповідають «ні», а слово заперечують часткою «не»: «я не зна́ю».'),
		words: [
			word('ні', 'the answer “no”', 'відповідь на запитання',
				'Ні, дякую. Я наївся.', 'No, thank you. I’m full.', 449761),
			word('не', 'not; goes before what it denies', 'заперечує слово, перед яким стоїть',
				'Не всі пташки можуть літати.', 'Not all birds can fly.', 385468),
			word('нема́є', 'there is no, there are no', 'коли чогось або когось нема',
				'У твоєму творі немає помилок.', 'There are no mistakes in your essay.', 385818)
		],
		notes: [both(
			'Ukrainian says no twice: “I know nothing” is я нічо́го не зна́ю, word for word “I nothing not know”.',
			'Заперечення подвоюється: «я нічо́го не зна́ю», «ніхто́ не прийшо́в».')],
		see: ['yes', 'please', '/phrases']
	},
	please: {
		lead: both(
			'Please is будь ла́ска. The same two words also mean “you’re welcome” and “here you are”.',
			'«Будь ла́ска» кажуть, коли просять, коли відповідають на подяку й коли щось подають.'),
		words: [
			word('будь ла́ска', 'please; you’re welcome; here you are', 'прохання, відповідь на подяку, «ось, візьміть»',
				'Дайте, будь ласка, склянку води.', 'Please give me a glass of water.', 337492),
			word('про́шу', 'here you are; come in; you’re welcome', '«візьміть», «заходьте», відповідь на подяку',
				'Прошу, ось ваша кава.', 'Here you are, your coffee.')
		],
		notes: [
			both(
				'Будь ла́ска is set apart by commas in writing, and can stand first, last or in the middle.',
				'На письмі «будь ла́ска» виділяють комами; воно може стояти на початку, у середині або в кінці речення.'),
			both(
				'Stressed on the end, прошу́ is the verb “I ask”: прошу́ тебе́, “I’m asking you”.',
				'З наголосом на останньому складі «прошу́» — це дієслово: «прошу́ тебе́».')
		],
		see: ['thank-you', 'ask', '/phrases/thanks']
	},
	'thank-you': {
		lead: both(
			'Thank you is дя́кую. It suits everyone, from a friend to an official.',
			'«Дя́кую» підходить для всіх: і для друга, і для посадовця.'),
		words: [
			word('дя́кую', 'thank you, thanks', 'звичайна подяка',
				'Дякую за каву.', 'Thanks for the coffee.', 9946082),
			word('ду́же дя́кую', 'thank you very much', 'сильніша подяка',
				'Дуже дякую за вечерю.', 'Thanks so much for dinner.', 9441908),
			word('щи́ро дя́кую', 'my sincere thanks; warmer and a little formal', 'тепліше й трохи урочисто',
				'Щиро дякую за подарунок!', 'Thank you so much for the present!'),
			word('спаси́бі', 'thanks; also Ukrainian, but it sounds Russian to many', 'теж українське слово, але багатьом нагадує російське',
				'Велике спасибі за вашу допомогу.', 'A big thanks for your help.', 493876)
		],
		notes: [both(
			'What you are thankful for follows за, in the accusative: дя́кую за допомо́гу. The person is in the dative: дя́кую тобі́, or дя́кую вам to be polite.',
			'Дякують за щось (знахідний відмінок) комусь (давальний): «дя́кую вам за допомо́гу». Не «дякую вас».')],
		see: ['please', 'sorry', '/phrases/thanks']
	},
	sorry: {
		lead: both(
			'Sorry is ви́бачте, or ви́бач to a friend. Both also mean “excuse me” when you want someone’s attention.',
			'Незнайомцям кажуть «ви́бачте», друзям — «ви́бач». Так само звертаються, щоб привернути увагу.'),
		words: [
			word('ви́бачте', 'to a stranger, someone older or several people', 'незнайомцям, старшим або кільком людям',
				'Вибачте, можна я відчиню вікно?', 'Excuse me, but may I open the window?', 494521),
			word('ви́бач', 'to a friend or a child', 'другові або дитині',
				'Вибач, що змусив тебе чекати.', 'Sorry to have kept you waiting.', 635498),
			word('перепро́шую', 'excuse me, I beg your pardon', 'коли турбуєте когось або не розчули',
				'Перепрошую, де тут вихід?', 'Excuse me, where is the exit?'),
			word('проба́чте', 'forgive me: for something more serious; to a friend, проба́ч', 'коли завинили всерйоз; другові — «проба́ч»',
				'Пробачте, це моя провина.', 'I’m sorry, it’s my fault.'),
			word('шкода́', 'a pity: something is sad, but you are not apologising', 'коли жалієте про щось, а не просите пробачення',
				'Шкода, що ти не прийдеш.', 'It’s a shame that you’re not coming.', 6316928)
		],
		notes: [both(
			'When someone tells you bad news, say мені́ ду́же шкода́, “I’m so sorry”. After a death, say співчува́ю, “my condolences”.',
			'На погану новину відповідають «мені́ ду́же шкода́», а коли хтось помер — «співчува́ю».')],
		see: ['please', 'thank-you', 'you', '/phrases/thanks']
	},
	welcome: {
		lead: both(
			'Welcome, to a guest, is ласка́во про́симо. “You’re welcome”, after a thank you, is будь ла́ска.',
			'Гостей вітають словами «ласка́во про́симо», а на подяку відповідають «будь ла́ска».'),
		words: [
			word('ласка́во про́симо', 'to guests, on signs and websites', 'гостям, на вивісках і сайтах',
				'Ласкаво просимо до Китаю!', 'Welcome to China!', 4247870),
			word('будь ла́ска', 'you’re welcome', 'відповідь на подяку',
				'«Дякую!» — «Будь ласка!»', '“Thank you!” “You’re welcome!”'),
			word('нема́ за́ що', 'don’t mention it', 'невимушена відповідь на подяку',
				'«Дуже дякую!» — «Та нема за що».', '“Thanks a lot!” “Oh, don’t mention it.”')
		],
		notes: [both(
			'The place comes after до, in the genitive case: ласка́во про́симо до Украї́ни, “welcome to Ukraine”.',
			'Місце називають після «до» в родовому відмінку: «ласка́во про́симо до Украї́ни».')],
		see: ['hello', 'thank-you', 'please']
	},
	'my-name-is': {
		lead: both(
			'My name is … is мене́ зва́ти … and then your name. Word for word it is “me to call”, with no word for “is”.',
			'Знайомлячись, кажуть «мене́ зва́ти …» і додають ім’я в називному відмінку.'),
		words: [
			word('мене́ зва́ти', 'the usual way, to anyone', 'звичайний спосіб, для будь-кого',
				'Привіт! Мене звати Анна.', 'Hi! My name is Anna.'),
			word('моє́ ім’я́', '“my name”, more formal or on paper', '«моє ім’я» — офіційніше або на письмі',
				'Моє ім’я Анна, а прізвище — Коваль.', 'My first name is Anna and my surname is Koval.')
		],
		notes: [
			both(
				'Your name keeps its dictionary form: мене́ зва́ти Оле́на. You may also hear it with an ending, мене́ зва́ти Оле́ною, or with звуть for зва́ти.',
				'Ім’я стоїть у називному відмінку: «мене́ зва́ти Оле́на». Кажуть також «мене́ зва́ти Оле́ною» і «мене́ звуть».'),
			both(
				'When things are relaxed, the name alone will do: Я Оле́на, “I’m Olena”. Then say ду́же приє́мно, “pleased to meet you”.',
				'У невимушеній розмові досить сказати «Я Оле́на». Далі кажуть «ду́же приє́мно».')
		],
		see: ['what-is-your-name', 'hello', '/your-name', '/phrases/meeting']
	},
	'what-is-your-name': {
		lead: both(
			'What is your name? is як вас зва́ти? to an adult you don’t know, and як тебе́ зва́ти? to a child, or among young people.',
			'Незнайомого дорослого питають «як вас зва́ти?», а дитину чи ровесника, якщо ви обоє молоді, — «як тебе́ зва́ти?».'),
		words: [
			word('як вас зва́ти', 'polite, or to several people', 'ввічливо або до кількох людей',
				'Добрий день! Як вас звати?', 'Hello! What is your name?'),
			word('як тебе́ зва́ти', 'to a child, or among young people', 'до дитини або серед молоді',
				'Привіт! Як тебе звати?', 'Hi! What’s your name?'),
			word('як ва́ше ім’я́', 'polite, a little more formal', 'ввічливо, трохи офіційніше',
				'Перепрошую, як ваше ім’я?', 'Excuse me, what is your name?')
		],
		notes: [
			both(
				'The question begins with як, “how”, and not with що, “what”: “how to call you?”',
				'Питання починається з «як», а не з «що».'),
			both(
				'Ім’я́ is the first name and прі́звище the surname. On a form you may be asked for both, and for по ба́тькові, a name made from your father’s.',
				'«Ім’я́» — це власне ім’я, а «прі́звище» — родове. В анкеті можуть питати ще й «по ба́тькові».')
		],
		see: ['my-name-is', 'you', '/your-name', '/phrases/meeting']
	},
	congratulations: {
		lead: both(
			'Congratulations! is віта́ю! It is the same word as the greeting, literally “I greet” or “I congratulate”.',
			'Вітають словом «віта́ю!». Це те саме слово, що й у вітанні при зустрічі.'),
		words: [
			word('віта́ю', 'when one person says it', 'коли вітає одна людина',
				'Вітаю з перемогою!', 'Congratulations on the victory!', 928861)
		],
		notes: [
			both(
				'The reason follows з, in the instrumental case: віта́ю з наро́дженням до́ньки, “congratulations on the birth of your daughter”. From several people, say віта́ємо.',
				'Привід називають після «з» в орудному відмінку: «віта́ю з наро́дженням до́ньки». Від кількох людей — «віта́ємо».'),
			both(
				'Holiday greetings leave out віта́ю and keep the rest: з Нови́м ро́ком! is “Happy New Year!”.',
				'У святкових вітаннях «віта́ю» часто пропускають: «з Нови́м ро́ком!», «зі свя́том!».')
		],
		see: ['happy-birthday', 'merry-christmas', 'hello']
	},
	'happy-birthday': {
		lead: both(
			'Happy birthday! is з днем наро́дження! Literally it is “with the day of birth”.',
			'На день народження вітають словами «з днем наро́дження!».'),
		words: [
			word('з днем наро́дження', 'to anyone, spoken or on a card', 'будь-кому, усно чи на листівці',
				'З днем народження, мій любий друже.', 'Happy birthday, my beloved friend.', 6361479)
		],
		notes: [
			both(
				'For a fuller greeting, put віта́ю тебе́ before it, or віта́ю вас to be polite: Віта́ю вас із днем наро́дження!',
				'Повніше: «віта́ю тебе́ з днем наро́дження» або, ввічливо, «віта́ю вас із днем наро́дження».'),
			both(
				'Go on with a wish in the genitive: бажа́ю ща́стя і здоро́в’я, “I wish you happiness and health”. The song at the table is «Мно́гая лі́та», “many years”.',
				'Далі — побажання в родовому відмінку: «бажа́ю ща́стя і здоро́в’я». За столом співають «Мно́гая лі́та».')
		],
		see: ['congratulations', 'merry-christmas', 'cheers']
	},
	'merry-christmas': {
		lead: both(
			'Merry Christmas! is з Різдво́м! With the New Year, say з Різдво́м та Нови́м ро́ком!',
			'На Різдво вітають словами «з Різдво́м!», а разом із новорічним святом — «з Різдво́м та Нови́м ро́ком!».'),
		words: [
			word('з Різдво́м', 'the everyday greeting', 'звичайне вітання',
				'З Різдвом та Новим роком!', 'Merry Christmas and a Happy New Year!', 7677767),
			word('з Різдво́м Христо́вим', 'fuller, on cards and at church', 'повніше: на листівках і в церкві',
				'Вітаємо вас із Різдвом Христовим!', 'We wish you a merry Christmas!'),
			word('Христо́с народи́вся', 'the traditional greeting: “Christ is born!”', 'традиційне вітання',
				'«Христос народився!» — «Славімо Його!»', '“Christ is born!” “Let us praise Him!”')
		],
		notes: [both(
			'Since 2023 the public holiday in Ukraine has been 25 December, and the Orthodox Church of Ukraine and the Greek Catholic Church keep Christmas then too. Many people still celebrate on 7 January.',
			'З 2023 року державне свято Різдва припадає на 25 грудня, і тоді ж святкують Православна церква України та греко-католики. Чимало людей і далі святкує 7 січня.')],
		see: ['congratulations', 'happy-birthday', '/phrases/family']
	},
	'happy-new-year': {
		lead: both(
			'Happy New Year! is з Нови́м ро́ком! Word for word it is “with the New Year”.',
			'На Новий рік вітають словами «з Нови́м ро́ком!».'),
		words: [
			word('з Нови́м ро́ком', 'the everyday greeting', 'звичайне вітання',
				'З Новим роком, друзі!', 'Happy New Year, friends!'),
			word('щасли́вого Ново́го ро́ку', 'a wish, for a card or a message', 'побажання для листівки чи повідомлення',
				'Щасливого Нового року вам і вашій родині!', 'A happy New Year to you and your family!')
		],
		notes: [
			both(
				'The two are in different cases. З Нови́м ро́ком is short for віта́ю з, “I congratulate you on”, with the instrumental. Щасли́вого Ново́го ро́ку is short for бажа́ю, “I wish”, with the genitive.',
				'Відмінки тут різні: «(віта́ю) з Нови́м ро́ком» — орудний, «(бажа́ю) щасли́вого Ново́го ро́ку» — родовий.'),
			both(
				'With Christmas, say з Різдво́м та Нови́м ро́ком!',
				'Разом із Різдвом: «з Різдво́м та Нови́м ро́ком!».')
		],
		see: ['merry-christmas', 'happy-birthday', 'congratulations']
	},
	'happy-easter': {
		lead: both(
			'Happy Easter! is з Вели́коднем! Many people greet each other with Христо́с воскре́с! and answer Воі́стину воскре́с!',
			'На Великдень вітають словами «з Вели́коднем!» або «Христо́с воскре́с!» — «Воі́стину воскре́с!».'),
		words: [
			word('з Вели́коднем', 'to anyone, spoken or on a card', 'будь-кому, усно чи на листівці',
				'Вітаю з Великоднем!', 'Happy Easter!', 3188113),
			word('Христо́с воскре́с', 'the traditional greeting: “Christ is risen!”', 'традиційне вітання',
				'«Христос воскрес!» — «Воістину воскрес!»', '“Christ is risen!” “He is risen indeed!”'),
			word('воі́стину воскре́с', 'only as the answer to it', 'лише у відповідь на нього',
				'«Христос воскрес!» — «Воістину воскрес, бабусю!»', '“Christ is risen!” “He is risen indeed, Grandma!”')
		],
		notes: [
			both(
				'Easter is Вели́кдень, “great day”. You will also hear па́ска, which is the sweet Easter bread as well.',
				'Свято називають «Вели́кдень». «Па́ска» — це ще й святковий хліб.'),
			both(
				'Most churches in Ukraine still set Easter by the old calendar, so it often comes later than in the West.',
				'Більшість церков в Україні й далі визначає дату Великодня за юліанським календарем, тож часто він припадає пізніше, ніж на Заході.')
		],
		see: ['merry-christmas', 'happy-new-year', 'congratulations']
	},
	cheers: {
		lead: both(
			'Cheers!, with a glass in your hand, is бу́дьмо! It means “let us be”, and people answer гей!',
			'Піднімаючи келих, кажуть «бу́дьмо!», а у відповідь гукають «гей!».'),
		words: [
			word('бу́дьмо', 'the best-known toast', 'найвідоміший тост',
				'Ну що, друзі, будьмо!', 'Well, friends, cheers!'),
			word('за здоро́в’я', 'to your health', 'п’ють за чиєсь здоров’я',
				'Вип’ємо за здоров’я бабусі!', 'Let’s drink to Grandma’s health!'),
			word('дя́кую', '“cheers” when it means thanks', 'коли англійське «cheers» — це подяка',
				'О, дякую!', 'Oh, cheers!')
		],
		notes: [both(
			'На здоро́в’я is not a toast. It answers a thank you for food: “you’re welcome, enjoy it”.',
			'«На здоро́в’я» — не тост: так відповідають, коли дякують за їжу.')],
		see: ['thank-you', 'happy-birthday', 'delicious']
	},
	'i-love-you': {
		lead: both(
			'To a partner, say я тебе́ коха́ю. To a parent, a child or a friend, say я тебе́ люблю́.',
			'Коханій людині кажуть «я тебе́ коха́ю», а батькам, дітям і друзям — «я тебе́ люблю́».'),
		words: [
			word('я тебе́ коха́ю', 'romantic love only', 'лише про кохання',
				'Моя люба, я тебе кохаю.', 'Honey, I love you.', 6590775),
			word('я тебе́ люблю́', 'love for family and friends; partners say it too', 'рідним і друзям; кажуть і закохані',
				'Мамо, я тебе люблю!', 'Mum, I love you!')
		],
		notes: [
			both(
				'The words can change places: я коха́ю тебе́ means the same. To answer, add теж, “too”: я теж тебе́ коха́ю.',
				'Порядок слів вільний: «я коха́ю тебе́» означає те саме. У відповідь кажуть «я теж тебе́ коха́ю».'),
			both(
				'Коха́ти is said of people you are in love with. For food, music or a city, use люби́ти.',
				'«Коха́ти» кажуть про людину, у яку закохані. Про їжу, музику чи місто — «люби́ти».')
		],
		see: ['love', 'darling', '/phrases/family']
	},
	'i-miss-you': {
		lead: both(
			'I miss you is я суму́ю за тобо́ю, or я скуча́ю за тобо́ю. To several people, or politely, end with за ва́ми.',
			'Кажуть «я суму́ю за тобо́ю» або «я скуча́ю за тобо́ю», а ввічливо чи до кількох людей — «за ва́ми».'),
		words: [
			word('я суму́ю за тобо́ю', 'I miss you, and I am sad about it', 'з відтінком смутку',
				'Я дуже сумую за тобою.', 'I miss you very much.', 544768),
			word('я скуча́ю за тобо́ю', 'I miss you, among friends and family too', 'і рідним, і друзям',
				'Я дуже скучаю за тобою.', 'I miss you badly.', 895211),
			word('я ску́чив за тобо́ю', 'I have missed you, said by a man; a woman says я ску́чила', 'каже чоловік; жінка — «я ску́чила»',
				'Як я за тобою скучив!', 'How I’ve missed you!')
		],
		notes: [both(
			'The person comes after за, in the instrumental case: суму́ю за ма́мою, “I miss Mum”. It works for places too: суму́ю за до́мом, “I miss home”.',
			'Після «за» — орудний відмінок: «суму́ю за ма́мою», «суму́ю за до́мом». Не «сумую по тобі».')],
		see: ['i-love-you', 'darling', '/phrases/family']
	},
	'good-evening': {
		lead: both(
			'Good evening is до́брий ве́чір. Say it from about six o’clock, to anyone: a friend, a neighbour or a whole room.',
			'Десь із шостої вечора вітаються словами «до́брий ве́чір» — і з другом, і з незнайомцями.'),
		words: [
			word('до́брий ве́чір', 'the usual greeting, to anyone', 'звичне вітання, для будь-кого',
				'Добрий вечір, як твої справи?', 'Good evening, how are you?', 425626),
			word('до́брого ве́чора', 'means the same; some teachers advise against it', 'означає те саме; дехто з мовознавців радить його уникати',
				'Доброго вечора, пані!', 'Good evening, madam!', 7105478),
			word('га́рного ве́чора', '“have a good evening”: when you part', 'побажання на прощання',
				'Дякую, гарного вечора!', 'Thank you, have a good evening!')
		],
		notes: [
			both(
				'In the morning it is the other way round: teachers recommend до́брого ра́нку. These are set phrases, so learn each as it is.',
				'Уранці навпаки: радять казати «до́брого ра́нку». Це усталені вислови, тож їх просто запам’ятовують.'),
			both(
				'At bedtime the wish is на добра́ніч, “good night”.',
				'Перед сном бажають «на добра́ніч».')
		],
		see: ['hello', 'good-morning', 'good-night', 'have-a-good-day']
	},
	'have-a-good-day': {
		lead: both(
			'Have a good day is га́рного дня! It suits anyone, and you say it when you part.',
			'На прощання бажають «га́рного дня!». Це підходить для будь-кого.'),
		words: [
			word('га́рного дня', 'to anyone, spoken or at the end of a message', 'будь-кому, усно чи наприкінці повідомлення',
				'Дякую за каву, гарного дня!', 'Thanks for the coffee, have a good day!'),
			word('на все до́бре', 'all the best; a warm goodbye', 'тепле прощання',
				'На все добре, до зустрічі!', 'All the best, see you!')
		],
		notes: [
			both(
				'It is short for бажа́ю га́рного дня, “I wish you a good day”, so the words are in the genitive case. In the same way: га́рного ве́чора, га́рних вихідни́х (“have a good weekend”).',
				'Це скорочене «бажа́ю га́рного дня», тому тут родовий відмінок. Так само: «га́рного ве́чора», «га́рних вихідни́х».'),
			both(
				'To wish it back, say і вам! to someone you call ви, or і тобі́! to a friend. Don’t say до́брого дня when you part: it is a greeting.',
				'У відповідь кажуть «і вам!» або «і тобі́!». «До́брого дня» на прощання не кажуть: так вітаються.')
		],
		see: ['goodbye', 'good-evening', 'good-luck', '/phrases/out-and-about']
	},
	'nice-to-meet-you': {
		lead: both(
			'Nice to meet you is приє́мно познайо́митися, or simply ду́же приє́мно. Both suit anyone.',
			'Знайомлячись, кажуть «приє́мно познайо́митися» або просто «ду́же приє́мно».'),
		words: [
			word('приє́мно познайо́митися', 'the full phrase, to anyone', 'повна фраза, для будь-кого',
				'Мене звати Марко. Приємно познайомитися!', 'My name is Marko. Nice to meet you!'),
			word('ду́же приє́мно', 'shorter: “very pleasant”', 'коротше',
				'«Я Олена». — «Дуже приємно!»', '“I’m Olena.” “Pleased to meet you!”'),
			word('ра́дий знайо́мству', 'glad to meet you, said by a man; a woman says ра́да знайо́мству', 'каже чоловік; жінка — «ра́да знайо́мству»',
				'Дуже радий знайомству.', 'I am very glad to meet you.', 1639745)
		],
		notes: [
			both(
				'To answer, say мені́ теж, “me too”, or навза́єм, “likewise”.',
				'У відповідь кажуть «мені́ теж» або «навза́єм».'),
			both(
				'When you already know each other, “nice to see you” is ра́дий тебе́ ба́чити from a man and ра́да тебе́ ба́чити from a woman. Politely, or to several people, use вас for тебе́.',
				'Знайомим кажуть «ра́дий тебе́ ба́чити» або «ра́да тебе́ ба́чити», а ввічливо чи кільком людям — «вас» замість «тебе».')
		],
		see: ['my-name-is', 'what-is-your-name', 'hello', '/phrases/meeting']
	},
	'good-luck': {
		lead: both(
			'Good luck! is уда́чі! or хай щасти́ть! You can say either to anyone.',
			'Бажають «уда́чі!» або «хай щасти́ть!». Обидва побажання підходять для будь-кого.'),
		words: [
			word('уда́чі', 'before an exam, a trip, a match', 'перед іспитом, дорогою, грою',
				'Удачі на іспиті!', 'Good luck on the exam!', 409432),
			word('хай щасти́ть', '“may you be lucky”; also when you part', 'також на прощання',
				'Їдеш завтра? Хай щастить!', 'Are you leaving tomorrow? Good luck!'),
			word('у́спіхів', '“success”: with work or studies', 'у роботі чи навчанні',
				'Успіхів на новій роботі!', 'Good luck in your new job!')
		],
		notes: [
			both(
				'To say who the wish is for, add тобі́ to a friend or вам to be polite: хай тобі́ щасти́ть!, уда́чі вам!',
				'Можна додати, кому бажаєте: «хай тобі́ щасти́ть!», «уда́чі вам!».'),
			both(
				'Before an exam you may also hear ні пу́ху ні пера́, “neither down nor feather”, much like “break a leg”. The answer is до бі́са!, “to the devil!”',
				'Перед іспитом жартома бажають «ні пу́ху ні пера́», а відповідають «до бі́са!».')
		],
		see: ['have-a-good-day', 'congratulations', 'goodbye', '/phrases/out-and-about']
	},
	'bless-you': {
		lead: both(
			'When someone sneezes, say будь здоро́вий! to a man or будь здоро́ва! to a woman you know well, and бу́дьте здоро́ві! to anyone else.',
			'Коли хтось чхнув, кажуть «бу́дьте здоро́ві!», а якщо ви на «ти» — «будь здоро́вий!» або «будь здоро́ва!».'),
		words: [
			word('бу́дьте здоро́ві', 'after a sneeze: polite, or to several people', 'коли хтось чхнув: ввічливо або кільком людям',
				'«Апчхи!» — «Будьте здорові!»', '“Achoo!” “Bless you!”'),
			word('будь здоро́вий', 'to a man or a boy you know well; to a woman, будь здоро́ва', 'до чоловіка чи хлопця, з яким ви на «ти»; до жінки — «будь здоро́ва»',
				'Будь здоровий, Іване! Ти застудився?', 'Bless you, Ivan! Have you caught a cold?'),
			word('хай Бог благослови́ть', '“may God bless”: a religious wish', 'релігійне побажання',
				'Хай Бог благословить вашу родину!', 'God bless your family!')
		],
		notes: [
			both(
				'Word for word, будь здоро́вий is “be healthy”. The answer is дя́кую.',
				'У відповідь на «будь здоро́вий» кажуть «дя́кую».'),
			both(
				'“God bless you” to a person is хай тебе́ Бог благослови́ть, or хай вас Бог благослови́ть to be polite. “God bless Ukraine” is Бо́же, благослови́ Украї́ну!',
				'До людини звертаються «хай тебе́ Бог благослови́ть», ввічливо — «хай вас Бог благослови́ть». А про країну кажуть «Бо́же, благослови́ Украї́ну!».')
		],
		see: ['thank-you', 'cheers', 'good-luck']
	},
	condolences: {
		lead: both(
			'To someone who is grieving, say співчува́ю, “I feel for you”. For “rest in peace”, people say ві́чна па́м’ять, “eternal memory”.',
			'Людині в горі кажуть «співчува́ю», а про померлого — «ві́чна па́м’ять».'),
		words: [
			word('співчува́ю', 'what to say in person', 'що казати особисто',
				'Щиро співчуваю вам.', 'I am so sorry for your loss.'),
			word('співчуття́', 'condolences, sympathy: in a card or a message', 'у листівці чи повідомленні',
				'Прийміть моє щире співчуття.', 'Please accept my sincere condolences.'),
			word('ві́чна па́м’ять', '“eternal memory”: said of the person who has died', 'про людину, яка померла',
				'Він був доброю людиною. Вічна пам’ять!', 'He was a good man. May his memory be eternal!')
		],
		notes: [
			both(
				'Ві́чна па́м’ять comes from the church service for the dead, and is used where English has “rest in peace”. Believers also say Ца́рство небе́сне, “the Kingdom of Heaven”.',
				'«Ві́чна па́м’ять» — слова із заупокійної служби. Віряни кажуть також «Ца́рство небе́сне».'),
			both(
				'Співчуття́ is one of the words that look the same in the singular and the plural, so you will also read мої́ співчуття́.',
				'Трапляється й множина — «мої́ співчуття́».')
		],
		see: ['sorry', 'peace', '/phrases/thanks']
	},
	'glory-to-ukraine': {
		titled: 1,
		lead: both(
			'Glory to Ukraine! is Сла́ва Украї́ні! The answer is Геро́ям сла́ва!, “Glory to the heroes!”',
			'На вітання «Сла́ва Украї́ні!» відповідають «Геро́ям сла́ва!».'),
		words: [
			word('сла́ва Украї́ні', 'the greeting', 'вітання',
				'«Слава Україні!» — «Героям слава!»', '“Glory to Ukraine!” “Glory to the heroes!”'),
			word('геро́ям сла́ва', 'the answer to it', 'відповідь на нього',
				'Усі відповіли: «Героям слава!»', 'Everyone answered, “Glory to the heroes!”')
		],
		notes: [
			both(
				'Both use the dative case, “to whom?”: Украї́на becomes Украї́ні, and геро́ї, “heroes”, becomes геро́ям.',
				'В обох висловах — давальний відмінок: «Украї́ні», «геро́ям».'),
			both(
				'The greeting goes back to about 1900 and spread in the fight for independence. In the 1930s and 1940s it was the greeting of Ukrainian nationalists, and the Soviet Union banned it. Since 2018 it has been the official greeting of Ukraine’s armed forces, and people of all views say it today.',
				'Вітання з’явилося близько 1900 року й поширилося за часів боротьби за незалежність. У 1930–1940-х роках його вживали українські націоналісти, а в СРСР воно було заборонене. З 2018 року це офіційне вітання Збройних сил України, і сьогодні ним вітаються люди різних поглядів.')
		],
		see: ['ukraine', 'freedom', 'hello']
	},
	'i-am': {
		titled: 1,
		lead: both(
			'Ukrainian normally leaves out “am”: я is both “I” and “I am”. Я Оле́на means “I am Olena”.',
			'У теперішньому часі дієслово «бу́ти» зазвичай пропускають: «я Оле́на», «я з Кана́ди».'),
		words: [
			word('я', 'I; also “I am”, before a name, a job or a place', 'перед іменем, професією, місцем',
				'Я студентка, я з Канади.', 'I am a student, I’m from Canada.'),
			word('бу́ти', 'to be: used after “want to”, and for the past and the future', 'потрібне після «хочу», у минулому й майбутньому часі',
				'Я хочу бути лікарем.', 'I want to be a doctor.'),
			word('є', 'there is; with у ме́не, “I have”. Also “am” or “is”, usually left out', 'про наявність: «у ме́не є»',
				'У мене є питання.', 'I have a question.')
		],
		notes: [
			both(
				'“I was” is я був from a man and я була́ from a woman. “I will be” is я бу́ду.',
				'У минулому часі чоловік каже «я був», жінка — «я була́», а в майбутньому обоє — «я бу́ду».'),
			both(
				'Describing words follow the speaker: “I am hungry” is я голо́дний from a man and я голо́дна from a woman. “I’m tired” is a past tense: я втоми́вся, я втоми́лася. “I’m cold” starts with “to me”: мені́ хо́лодно.',
				'Прикметники узгоджуються з тим, хто говорить: «я голо́дний», «я голо́дна». Про втому кажуть «я втоми́вся», «я втоми́лася», а про холод — «мені́ хо́лодно».'),
			both(
				'“I am reading” is one word for the verb too: я чита́ю.',
				'Англійське «I am reading» — це просто «я чита́ю».')
		],
		see: ['my-name-is', 'you', 'cold', '/phrases/meeting']
	},
	'come-here': {
		lead: both(
			'Come here is іди́ сюди́ to a friend or a child, and іді́ть сюди́ to several people. To a stranger, say підійді́ть, будь ла́ска.',
			'Другові чи дитині кажуть «іди́ сюди́», кільком людям — «іді́ть сюди́», а незнайомцеві — «підійді́ть, будь ла́ска».'),
		words: [
			word('іди́ сюди́', 'to one person you know well', 'до однієї близької людини',
				'Іди сюди! Так, саме ти.', 'Come here! I mean you.', 472775),
			word('ходи́ сюди́', 'the same, warm; heard more in the west', 'те саме, тепліше; частіше на заході України',
				'Ходи сюди, я тобі щось покажу.', 'Come here, I’ll show you something.'),
			word('підійді́ть', '“come up to me”: politely, or to several people', 'ввічливо або до кількох людей',
				'Підійдіть, будь ласка, до каси.', 'Please come to the till.')
		],
		notes: [
			both(
				'Іди́ сюди́ on its own can sound sharp, as in English. Add будь ла́ска, or the person’s name.',
				'Без жодного іншого слова «іди́ сюди́» може звучати різко. Додайте «будь ла́ска» або ім’я.'),
			both(
				'To invite someone to visit, say прихо́дь у субо́ту, “come on Saturday”, or приїжджа́й if they have to travel. “Come to me” is іди́ до ме́не, and “let’s go!” is ході́мо!',
				'У гості кличуть словами «прихо́дь» або, якщо треба їхати, «приїжджа́й»: «прихо́дь у субо́ту». А щоб піти разом, кажуть «ході́мо!».')
		],
		see: ['go', 'please', 'you', '/grammar/motion']
	},

	// --- People ---
	you: {
		lead: both(
			'You is ти to one person you know well, and ви to anyone else and to more than one person.',
			'До близької людини звертаються на «ти», до всіх інших і до кількох людей — на «ви».'),
		words: [
			word('ти', 'one friend, relative or child', 'друг, родич або дитина',
				'Ти можеш придумати щось краще?', 'Can you think of something better?', 337761),
			word('ви', 'a stranger, someone older, or several people', 'незнайомець, старша людина або кілька людей',
				'Де ви бачили цю жінку?', 'Where did you see the woman?', 397351)
		],
		notes: [
			both(
				'The verb changes with it: ти зна́єш, but ви зна́єте, even when ви is one person.',
				'Дієслово узгоджується із займенником: «ти зна́єш», але «ви зна́єте», навіть коли людина одна.'),
			both(
				'If you are unsure, start with ви and let the other person suggest ти. In a letter to one person, polite Ви has a capital.',
				'Якщо вагаєтеся, починайте з «ви» й зачекайте, доки запропонують перейти на «ти». У листі до однієї людини ввічливе «Ви» пишуть з великої літери.')
		],
		see: ['how-are-you', 'friend', 'hello']
	},
	friend: {
		lead: both(
			'A friend is друг if it is a man and по́друга if it is a woman. In the plural, дру́зі covers both.',
			'Чоловік — друг, жінка — по́друга, а разом усі вони — дру́зі.'),
		words: [
			word('друг', 'a man or boy, a close friend', 'чоловік або хлопець, близька людина',
				'Я отримав лист від друга.', 'I got a letter from a friend.', 472480),
			word('по́друга', 'a woman or girl', 'жінка або дівчина',
				'Я отримала листа від подруги.', 'I received a letter from my friend.', 6589210),
			word('при́ятель', 'a pal, less close than друг', 'не такий близький, як друг',
				'Одного дня я відвідав старого приятеля.', 'One day I visited an old friend.', 1678974),
			word('това́риш', 'a companion or mate; “comrade” in Soviet times', 'той, із ким щось робите разом; у радянські часи — офіційне звертання',
				'Це мій товариш, ми разом служили.', 'This is my mate, we served together.')
		],
		notes: [
			both(
				'When you speak to a friend, the ending changes: дру́же!, по́друго!, дру́зі!',
				'У звертанні слово змінюється: «дру́же!», «по́друго!», «дру́зі!».'),
			both(
				'По́друга is a friend, not a girlfriend. A girlfriend is ді́вчина and a boyfriend хло́пець.',
				'«По́друга» — це не дівчина, з якою зустрічаються. Про пару кажуть «моя́ ді́вчина», «мій хло́пець».')
		],
		see: ['girl', 'boy', 'you', 'darling']
	},
	mother: {
		lead: both(
			'Mum is ма́ма, the word most people use. Ма́ти is “mother”, more formal.',
			'У родині кажуть «ма́ма», а «ма́ти» звучить офіційніше.'),
		words: [
			word('ма́ма', 'mum, mom; also when you speak about her', 'у родині та в розмові',
				'Моя мама встає рано щоранку.', 'My mom gets up early every morning.', 492991),
			word('ма́ти', 'mother; in writing and formal speech', 'на письмі та в офіційному мовленні',
				'Його мати хвилюється за нього.', 'His mother is worried about him.', 384321)
		],
		notes: [
			both(
				'When you speak to her, say ма́мо! or, tenderly, мату́сю!',
				'Звертаються «ма́мо!» або лагідно «мату́сю!».'),
			both(
				'Ма́ти is also the verb “to have”, spelled and stressed the same. As a noun it changes a lot: ма́тері, ма́тір’ю.',
				'«Ма́ти» — це ще й дієслово («ма́ти час»). Іменник відмінюється так: «ма́тері», «ма́тір’ю».')
		],
		see: ['father', 'grandmother', '/phrases/family']
	},
	father: {
		lead: both(
			'Dad is та́то. Ба́тько is “father”, for speaking about him rather than to him.',
			'До батька звертаються «та́ту», а говорячи про нього, кажуть «та́то» або «ба́тько».'),
		words: [
			word('та́то', 'dad', 'у родині',
				'У суботу мій тато вільний.', 'Saturday is when my father is free.', 491368),
			word('ба́тько', 'father', 'коли говорять про нього',
				'Мій батько любить міцну каву.', 'My father likes strong coffee.', 421579)
		],
		notes: [
			both(
				'When you speak to him, say та́ту! or, tenderly, тату́сю!',
				'Звертаються «та́ту!» або лагідно «тату́сю!».'),
			both(
				'The plural батьки́ usually means “parents”, mother and father together: мої́ батьки́ живу́ть у Льво́ві.',
				'Множина «батьки́» зазвичай означає маму й тата разом: «мої́ батьки́ живу́ть у Льво́ві».')
		],
		see: ['mother', 'grandfather', '/phrases/family']
	},
	grandmother: {
		lead: both(
			'Grandma is бабу́ся. Ба́ба means the same in many families, but can sound rough about a stranger.',
			'Найчастіше кажуть «бабу́ся». «Ба́ба» в багатьох родинах означає те саме, але про незнайому жінку звучить грубо.'),
		words: [
			word('бабу́ся', 'grandma, grandmother; always kind', 'завжди лагідно',
				'Моя бабуся жила з нами.', 'My grandmother lived with us.', 1652775),
			word('ба́ба', 'grandma in some families; otherwise “old woman”', 'у деяких родинах; інакше — «стара жінка»',
				'Баба Оля пече найкращі пиріжки.', 'Grandma Olya bakes the best pyrizhky.')
		],
		notes: [both(
			'When you speak to her, say бабу́сю! In Ukrainian families abroad, ба́ба is often the name that has been kept.',
			'Звертаються «бабу́сю!». У родинах українців за кордоном часто збереглося саме «ба́ба».')],
		see: ['grandfather', 'mother', '/phrases/family']
	},
	grandfather: {
		lead: both(
			'Grandpa is діду́сь. Дід is “grandfather”, plainer, and also “old man”.',
			'Лагідно кажуть «діду́сь», простіше — «дід». «Дід» означає ще й «старий чоловік».'),
		words: [
			word('діду́сь', 'grandpa', 'лагідно',
				'Мій дідусь розводить качок.', 'My grandfather raises ducks.', 5832461),
			word('дід', 'grandfather; old man', 'простіше; також «старий чоловік»',
				'Мій дід — тесляр.', 'My grandfather is a carpenter.', 7241651)
		],
		notes: [both(
			'When you speak to him, say діду́сю! or ді́ду! Grandparents together are бабу́ся і діду́сь.',
			'Звертаються «діду́сю!» або «ді́ду!».')],
		see: ['grandmother', 'father', '/phrases/family']
	},
	husband: {
		lead: both(
			'Husband is чолові́к. It is also the word for “man”, so мій чолові́к, “my man”, is “my husband”.',
			'Про чоловіка в шлюбі кажуть просто «чолові́к»: «мій чолові́к».'),
		words: [
			word('чолові́к', 'husband; man', 'у шлюбі; а також особа чоловічої статі',
				'Мій чоловік працює вдома.', 'My husband works at home.')
		],
		notes: [
			both(
				'Муж is an old word for a husband or a man of standing. You will meet it in books, not in conversation.',
				'Слово «муж» застаріле або урочисте; у розмові його майже не вживають.'),
			both(
				'When you speak to him, use his name or коха́ний, “darling”.',
				'Звертаються на ім’я або «коха́ний», «лю́бий».')
		],
		see: ['wife', 'man', 'marry', 'darling']
	},
	wife: {
		lead: both(
			'Wife is дружи́на. In everyday speech many people say жі́нка, which is also “woman”.',
			'Нейтральне слово — «дружи́на». У розмові багато хто каже «жі́нка».'),
		words: [
			word('дружи́на', 'wife; right everywhere', 'доречно всюди',
				'Дружина чекає на мене вдома.', 'My wife’s waiting for me at home.', 6304390),
			word('жі́нка', 'wife, in relaxed speech: моя́ жі́нка', 'у невимушеній розмові: «моя́ жі́нка»',
				'Моя жінка родом з Одеси.', 'My wife is from Odesa.')
		],
		notes: [both(
			'Дружи́на looks like друг, “friend”, and comes from the same root. A woman friend is по́друга.',
			'«Дружи́на» й «друг» мають один корінь, але про товаришку кажуть «по́друга».')],
		see: ['husband', 'woman', 'marry', 'friend']
	},
	man: {
		lead: both(
			'A man is чолові́к. If you mean any person, man or woman, it is люди́на.',
			'Особа чоловічої статі — «чолові́к», а будь-хто, чоловік чи жінка, — «люди́на».'),
		words: [
			word('чолові́к', 'a man; also “husband”', 'особа чоловічої статі; також про чоловіка в шлюбі',
				'Чоловік взяв хлопчика за руку.', 'The man took the boy by the hand.', 471106),
			word('люди́на', 'a person, a human being', 'будь-яка особа',
				'Людина не може жити вічно.', 'Man cannot live forever.', 1839160),
			word('пан', 'Mr; when you speak to him, па́не', 'ввічливо; у звертанні — «па́не»',
				'Пан Коваленко зараз зайнятий.', 'Mr Kovalenko is busy at the moment.')
		],
		notes: [both(
			'Люди́на is feminine in grammar even about a man: він до́бра люди́на, “he is a good person”. Its plural is лю́ди, “people”.',
			'«Люди́на» — жіночого роду, навіть коли йдеться про чоловіка: «він до́бра люди́на». Множина — «лю́ди».')],
		see: ['woman', 'husband', 'boy']
	},
	woman: {
		lead: both(
			'A woman is жі́нка. To speak to her politely, say па́ні, with or without her name.',
			'Дорослу особу жіночої статі називають «жі́нка», а ввічливо звертаються «па́ні».'),
		words: [
			word('жі́нка', 'a woman; in relaxed speech also “wife”', 'у розмові також дружина',
				'Вибач, а хто ця жінка?', 'Excuse me, who is this woman?', 555672),
			word('па́ні', 'Ms, Mrs, madam', 'ввічливе звертання',
				'Добрий вечір, пані Олено!', 'Good evening, Olena!')
		],
		notes: [both(
			'Calling out жі́нко! to a stranger sounds rude. Say ви́бачте or па́ні. In the singular па́ні never changes its ending: з па́ні Марі́єю.',
			'Гукати незнайомку «жі́нко!» неввічливо: краще «ви́бачте» або «па́ні». В однині «па́ні» не змінюється: «з па́ні Марі́єю».')],
		see: ['man', 'girl', 'wife']
	},
	boy: {
		lead: both(
			'A little boy is хло́пчик. A teenager or a young man is хло́пець, which also means “boyfriend”.',
			'Маленький — «хло́пчик», підліток або юнак — «хло́пець». «Мій хло́пець» — той, із ким зустрічаються.'),
		words: [
			word('хло́пчик', 'a child', 'дитина',
				'Хлопчик уже вміє рахувати до десяти.', 'The little boy can already count to ten.'),
			word('хло́пець', 'a teenager, a young man; a boyfriend', 'підліток, юнак; той, із ким зустрічаються',
				'Мій хлопець — блогер.', 'My boyfriend is a blogger.', 7146961)
		],
		notes: [both(
			'The е drops out in other forms: хло́пець, but хло́пця, хло́пці. Хло́пці is also how you say “guys” to a group of men.',
			'В інших формах «е» випадає: «хло́пець», але «хло́пця», «хло́пці». «Хло́пці» — це ще й звертання до гурту чоловіків.')],
		see: ['girl', 'man', 'baby', 'friend']
	},
	girl: {
		lead: both(
			'A little girl is ді́вчинка. A teenager or a young woman is ді́вчина, which also means “girlfriend”.',
			'Маленька — «ді́вчинка», підліток або молода жінка — «ді́вчина». «Моя́ ді́вчина» — та, з якою зустрічаються.'),
		words: [
			word('ді́вчинка', 'a child', 'дитина',
				'Ця дівчинка схожа на маму.', 'That girl resembles her mother.', 5877158),
			word('ді́вчина', 'a teenager, a young woman; a girlfriend', 'дівчина-підліток, молода жінка; та, з якою зустрічаються',
				'Хто ця дівчина біля дверей?', 'Who is the girl standing at the door?', 468646)
		],
		notes: [both(
			'Only the к tells the two apart, so listen for it. The plural of ді́вчина moves the stress: дівча́та, “girls”.',
			'Слова різняться лише суфіксом -к-. Множина від «ді́вчина» — «дівча́та».')],
		see: ['boy', 'woman', 'baby', 'friend']
	},
	baby: {
		lead: both(
			'A baby or a child is дити́на. For a small baby that cannot talk yet, use немовля́.',
			'І малюка, і старшу дитину називають «дити́на». Про найменших кажуть «немовля́».'),
		words: [
			word('дити́на', 'a baby or a child of any age', 'будь-якого віку',
				'Дитина була спокійна всю ніч.', 'The baby was quiet all night.', 504523),
			word('немовля́', 'a baby in its first year or so', 'яке ще не говорить',
				'Том тримає немовля на руках.', 'Tom is holding a baby in his arms.', 6057889),
			word('малю́к', 'little one; warm', 'лагідно',
				'Малюк любить молоко.', 'The baby likes milk.', 7108766)
		],
		notes: [both(
			'Children are ді́ти, not a form of дити́на you could guess. “Baby” to a partner is not дити́на: say коха́на or коха́ний.',
			'Множина — «ді́ти». Кохану людину «дити́ною» зазвичай не називають: кажуть «коха́на», «коха́ний».')],
		see: ['boy', 'girl', 'mother', 'darling']
	},
	darling: {
		lead: both(
			'Darling is коха́ний to a man and коха́на to a woman. For a child, say со́нечко, “little sun”.',
			'До коханої людини звертаються «коха́ний» або «коха́на», а до дитини — «со́нечко».'),
		words: [
			word('коха́на', 'my love, to a woman', 'до жінки',
				'Я рада тебе бачити, кохана.', 'I’m so glad to see you, dear.', 13936123),
			word('коха́ний', 'my love, to a man', 'до чоловіка',
				'З Різдвом, коханий!', 'Merry Christmas, my love!', 5698362),
			word('лю́ба', 'dear, to a woman; to a man, лю́бий', 'до жінки; до чоловіка — «лю́бий»',
				'Я знав, що ти прийдеш, люба.', 'I knew you’d come, my darling.', 6150277),
			word('со́нечко', 'sunshine, to a child or a partner', 'до дитини або коханої людини',
				'Доброго ранку, сонечко!', 'Good morning, sunshine!')
		],
		notes: [both(
			'Watch the stress: лю́бий is “dear”, and люби́й, with the stress on the end, is “any”.',
			'Зважайте на наголос: «лю́бий» — дорогий, а «люби́й» — будь-який.')],
		see: ['i-love-you', 'love', 'husband', 'wife']
	},
	'pet-names': {
		lead: both(
			'The best-known pet name is со́нечко, “little sun”: it suits a child, a partner, a man or a woman. Many others are small animals.',
			'Найвідоміше ласкаве звертання — «со́нечко»: і до дитини, і до коханої людини. Чимало інших — назви звірят.'),
		words: [
			word('со́нечко', '“little sun”, to a child or a partner', 'до дитини або коханої людини',
				'Сонечко, ти вже прокинулося?', 'Sunshine, are you awake?'),
			word('ко́тик', '“kitty”; when you call someone, ко́тику', 'у звертанні — «ко́тику»',
				'Котику, ходи снідати!', 'Come and have breakfast, darling!'),
			word('за́йчик', '“little hare”; when you call someone, за́йчику', 'у звертанні — «за́йчику»',
				'На добраніч, зайчику.', 'Good night, sweetie.'),
			word('ри́бка', '“little fish”, mostly to a woman or a girl; when you call her, ри́бко', 'переважно до жінки чи дівчинки; у звертанні — «ри́бко»',
				'Рибко моя, я вже вдома.', 'I’m home, my darling.'),
			word('се́рденько', '“little heart”; tender and a little old-fashioned', 'ніжно й трохи по-старосвітському',
				'Не плач, серденько.', 'Don’t cry, sweetheart.')
		],
		notes: [
			both(
				'Add мій, моя́ or моє́ for “my”, by the gender of the word: мій ко́тику, моя́ ри́бко, моє́ со́нечко.',
				'«Мій», «моя́» чи «моє́» залежить від роду слова: «мій ко́тику», «моя́ ри́бко», «моє́ со́нечко».'),
			both(
				'Honey the food is мед, and nobody is called that. For “honey” to a partner, say коха́ний to a man or коха́на to a woman.',
				'Англійське «honey» у звертанні — не «мед», а «коха́ний» або «коха́на».'),
			both(
				'First names have pet forms too, and families use them a lot: Оле́на is Оле́нка, and a little Іва́н is Іва́сик.',
				'Удома часто звертаються пестливим іменем: Оле́на — Оле́нка, малий Іва́н — Іва́сик.')
		],
		see: ['darling', 'i-love-you', 'baby', '/your-name']
	},
	family: {
		lead: both(
			'Family is роди́на or сім’я́, and often either will do. Сім’я́ is more the parents and children, роди́на all the relatives too.',
			'Кажуть «роди́на» або «сім’я́», і часто підходить будь-яке. «Сім’я́» — радше батьки й діти, «роди́на» — ще й усі родичі.'),
		words: [
			word('роди́на', 'family, close or wide', 'і найближчі, і всі родичі',
				'Як ваша родина?', 'How is your family?'),
			word('сім’я́', 'parents and children, a household', 'батьки й діти, ті, хто живе разом',
				'Моя сім’я чимала.', 'My family is large.', 9779691)
		],
		notes: [
			both(
				'If you know Russian: Ukrainian роди́на is not the homeland. That is батьківщи́на.',
				'На відміну від російської, українська «роди́на» — це не «батьківщи́на».'),
			both(
				'Mind the stress: сім’я́ is a family, and сі́м’я, with the stress at the start, is seed.',
				'Зважайте на наголос: «сім’я́» — це рідні люди, а «сі́м’я» — насіння.'),
			both(
				'“My parents” is мої́ батьки́. The word for “relatives” is ро́дичі.',
				'Мати й батько разом — «батьки́», а всі, з ким є спорідненість, — «ро́дичі».')
		],
		see: ['mother', 'father', 'sister', 'brother', '/topics/family']
	},
	daughter: {
		lead: both(
			'Daughter is дочка́ or до́нька. Both are right everywhere, and до́нька sounds a little warmer.',
			'Кажуть «дочка́» або «до́нька». Обидва слова доречні всюди, а «до́нька» звучить трохи тепліше.'),
		words: [
			word('дочка́', 'daughter; also on forms and documents', 'також в анкетах і документах',
				'А Юлія - чия дочка?', 'Whose daughter is Julia?', 618633),
			word('до́нька', 'daughter; a little warmer', 'трохи тепліше',
				'У мене є дві доньки.', 'I have two daughters.', 496364),
			word('до́ня', 'tender, at home; when you call her, до́ню', 'лагідно, удома; у звертанні — «до́ню»',
				'Доню, вечеря готова!', 'Dinner’s ready, sweetheart!')
		],
		notes: [
			both(
				'Son is син. To call him, say си́ну, or си́нку to a small boy.',
				'Хлопчик у родині — «син». Звертаються до нього «си́ну» або, до малого, «си́нку».'),
			both(
				'A granddaughter is ону́ка, and a daughter-in-law неві́стка.',
				'Дочка сина чи дочки — «ону́ка», а дружина сина — «неві́стка».')
		],
		see: ['family', 'mother', 'girl', '/phrases/family']
	},
	sister: {
		titled: 1,
		lead: both(
			'Sister is сестра́. A cousin who is a woman is двою́рідна сестра́, so сестра́ may turn up where English says “cousin”.',
			'Рідна — «сестра́», а дочка тітки чи дядька — «двою́рідна сестра́».'),
		words: [
			word('сестра́', 'sister; also “nurse”, short for медсестра́', 'також коротке від «медсестра́»',
				'Йди допоможи сестрі.', 'Go and help your sister.', 7094615),
			word('сестри́чка', 'little sister; tender', 'лагідно',
				'У тебе така мила сестричка!', 'Your little sister is so sweet!'),
			word('двою́рідна сестра́', 'a cousin: the daughter of an aunt or uncle', 'дочка тітки чи дядька',
				'Моя двоюрідна сестра щороку їздить у Карпати.', 'My cousin goes to the Carpathians every year.', 572295)
		],
		notes: [
			both(
				'An older sister is ста́рша сестра́, a younger one моло́дша сестра́.',
				'За віком розрізняють «ста́ршу сестру́» й «моло́дшу сестру́».'),
			both(
				'The stress moves in the plural: се́стри, “sisters”. With a number it is дві сестри́, “two sisters”, and п’ять сесте́р, “five sisters”. To call her, say се́стро!',
				'У множині наголос переходить на перший склад: «се́стри». Але з числівниками — «дві сестри́», «п’ять сесте́р». Звертаються «се́стро!».')
		],
		see: ['brother', 'family', 'aunt', '/topics/family']
	},
	brother: {
		titled: 1,
		lead: both(
			'Brother is брат. A cousin who is a man is двою́рідний брат, and брат alone is also “mate”, between men.',
			'Рідний — «брат», а син тітки чи дядька — «двою́рідний брат». «Бра́те» кажуть і друзям.'),
		words: [
			word('брат', 'brother; a close friend', 'рідний; також близький друг',
				'Мій брат заплатив за торт.', 'My brother paid for the cake.', 6084522),
			word('бра́тик', 'little brother; tender', 'лагідно, про меншого',
				'У тебе буде братик. Ти рада?', 'You’re going to have a baby brother. Are you pleased?', 6578237),
			word('двою́рідний брат', 'a cousin: the son of an aunt or uncle', 'син тітки чи дядька',
				'Він не мій двоюрідний брат.', 'He isn’t my cousin.', 6550802)
		],
		notes: [
			both(
				'When you speak to him, the ending changes: бра́те!, or бра́тику! to a little one.',
				'У звертанні слово змінюється: «бра́те!», до малого — «бра́тику!».'),
			both(
				'Ukrainian has no everyday word for “siblings”. Ask у те́бе є брати́ чи се́стри?, “do you have brothers or sisters?”',
				'Англійське «siblings» перекладають двома словами: «брати́ й се́стри».')
		],
		see: ['sister', 'family', 'uncle', 'friend']
	},
	aunt: {
		titled: 1,
		lead: both(
			'Aunt is ті́тка. When you speak to her, say ті́тко, with or without her name: ті́тко Марі́є.',
			'Сестра матері чи батька — «ті́тка». Звертаються до неї «ті́тко».'),
		words: [
			word('ті́тка', 'aunt, on either side of the family', 'сестра матері або батька',
				'У моєї тітки троє дітей.', 'My aunt has three children.', 494589),
			word('тьо́тя', 'auntie; what many children say', 'розмовне; так часто кажуть діти',
				'Тьотя Оксана привезла подарунки.', 'Auntie Oksana has brought presents.'),
			word('те́та', 'aunt, in the west of Ukraine and in many families abroad', 'на заході України й у діаспорі',
				'Ми їдемо до Львова, до тети.', 'We are going to see our aunt in Lviv.')
		],
		notes: [
			both(
				'Ті́тка can also be any older woman, but calling a stranger that is rude. Say па́ні.',
				'Незнайому жінку «ті́ткою» не називають: це неввічливо. Кажуть «па́ні».'),
			both(
				'Some people avoid тьо́тя because it is close to Russian, though old Ukrainian dictionaries have it too. For your own aunt, ті́тка is always right.',
				'Дехто уникає слова «тьо́тя», бо воно схоже на російське, хоч воно є і в давніх українських словниках. Про рідну «ті́тка» підходить завжди.')
		],
		see: ['uncle', 'grandmother', 'family', 'sister']
	},
	uncle: {
		titled: 1,
		lead: both(
			'Uncle is дя́дько. In the west of Ukraine you will also hear ву́йко for a mother’s brother and стри́йко for a father’s.',
			'Брат матері чи батька — «дя́дько». На заході України брата матері звуть «ву́йко», а брата батька — «стри́йко».'),
		words: [
			word('дя́дько', 'uncle, on either side of the family', 'брат матері або батька',
				'Мій дядько живе біля школи.', 'My uncle lives near the school.', 6807978),
			word('ву́йко', 'a mother’s brother, in the west; also any older man', 'брат матері, на заході України; також старший чоловік',
				'Вуйко Петро живе в Карпатах.', 'Uncle Petro lives in the Carpathians.'),
			word('стри́йко', 'a father’s brother, in the west', 'брат батька, на заході України',
				'Стрийко навчив мене кататися на лижах.', 'My uncle taught me to ski.')
		],
		notes: [
			both(
				'When you speak to him, the ending changes: дя́дьку!, ву́йку!, стри́йку! Small children say дя́дя.',
				'У звертанні слово змінюється: «дя́дьку!», «ву́йку!», «стри́йку!». Малі діти кажуть «дя́дя».'),
			both(
				'Families who left western Ukraine long ago, in Canada for example, may still say ву́йко and стри́йко.',
				'У родинах, що давно виїхали із заходу України, наприклад до Канади, і досі можна почути «ву́йко» і «стри́йко».')
		],
		see: ['aunt', 'grandfather', 'family', 'brother']
	},

	// --- Things ---
	home: {
		lead: both(
			'Home is дім, and a house as a building is буди́нок. “At home” is вдо́ма, and “(going) home” is додо́му.',
			'Житло — «дім», а споруда — «буди́нок». Де? — «вдо́ма». Куди? — «додо́му».'),
		words: [
			word('дім', 'home, the place where you live', 'де ви живете',
				'Біля мого дому є парк.', 'There is a park near my house.', 499153),
			word('буди́нок', 'a house or a block of flats', 'споруда',
				'Подивіться на цей високий будинок.', 'Look at that tall building.', 414799),
			word('вдо́ма', 'at home: where you are', 'де?',
				'Сьогодні я вдома.', 'I’m at home today.'),
			word('додо́му', 'home: where you are going', 'куди?',
				'А зараз можеш іти додому.', 'You may go home now.', 506251),
			word('ха́та', 'a traditional village house; “my place” in slang', 'сільський дім; у сленгу — помешкання',
				'Біля хати є церква.', 'There is a church near the house.', 4154001)
		],
		notes: [both(
			'English uses one word where Ukrainian asks “where?” or “where to?”. Я вдо́ма is “I am home”, я йду додо́му “I am going home”.',
			'Не плутайте: «я вдо́ма», але «я йду додо́му».')],
		see: ['go', 'learn', '/dialogues']
	},
	dog: {
		lead: both(
			'A dog is соба́ка. It ends in -а but is usually masculine: мій соба́ка, “my dog”.',
			'Найзвичніше слово — «соба́ка». Зазвичай воно чоловічого роду: «мій соба́ка».'),
		words: [
			word('соба́ка', 'any dog', 'будь-який',
				'Його собака гавкає на мене.', 'His dog barks at me.', 490307),
			word('пес', 'a dog, often a male; common in everyday speech', 'частіше про самця; звичне в розмові',
				'Біля дверей стоїть пес.', 'There’s a dog by the door.', 920677)
		],
		notes: [both(
			'You will also hear соба́ка as feminine, моя́ соба́ка, and dictionaries differ on it. The е of пес drops out: пса, пси. A puppy is цуценя́.',
			'Трапляється й жіночий рід — «моя́ соба́ка»; словники тут розходяться. У слові «пес» випадає «е»: «пса», «пси». Маля собаки — «цуценя́».')],
		see: ['cat', 'home']
	},
	cat: {
		lead: both(
			'A cat is кіт. That is a tomcat too, and a female cat is кі́шка.',
			'Загалом кажуть «кіт», а про самицю — «кі́шка».'),
		words: [
			word('кіт', 'a cat; a male cat', 'загальна назва; самець',
				'Коти можуть бачити у темряві.', 'Cats can see in the dark.', 737067),
			word('кі́шка', 'a female cat', 'самиця',
				'Кішка завжди падає на лапи.', 'A cat always lands on its feet.', 6276108)
		],
		notes: [both(
			'The і of кіт becomes о when a syllable is added: кота́, коти́. At home a female cat is often ки́цька. Ко́тик is “kitty”, also said to a loved one, and a kitten is кошеня́.',
			'Коли додається склад, «і» переходить в «о»: «кіт», але «кота́», «коти́». Удома кішку часто звуть «ки́цька». Лагідно — «ко́тик», мале — «кошеня́».')],
		see: ['dog', 'home']
	},
	love: {
		lead: both(
			'Love between partners is коха́ння. Every other love, for family, a country or music, is любо́в.',
			'Почуття закоханих — «коха́ння», а до рідних, країни чи музики — «любо́в».'),
		words: [
			word('коха́ння', 'romantic love', 'між закоханими',
				'Сара була моїм першим коханням.', 'Sarah was my first love.', 5862343),
			word('любо́в', 'love of any kind', 'будь-яка',
				'Світом править любов.', 'It is love that rules the world.', 586640),
			word('коха́ти', 'to love someone you are in love with', 'дієслово: про кохану людину',
				'Я гадаю, Енн кохає Джека.', 'I think Ann loves Jack.', 502566),
			word('люби́ти', 'to love or like people, food, doing something', 'дієслово: людей, їжу, заняття',
				'Я люблю ходити в кіно.', 'I like going to the movies.', 468965)
		],
		notes: [both(
			'To say you like something new to you, use подо́батися, “to be pleasing”: мені́ подо́бається цей фільм, “I like this film”.',
			'Про враження від нового кажуть «подо́батися»: «мені́ подо́бається цей фільм».')],
		see: ['i-love-you', 'darling', 'marry']
	},
	peace: {
		lead: both(
			'Peace, the opposite of war, is мир. Peace and quiet is спо́кій.',
			'Протилежність війни — «мир», а тиша й душевна рівновага — «спо́кій».'),
		words: [
			word('мир', 'no war', 'коли немає війни',
				'Він присвятив своє життя миру.', 'He dedicated his life to peace.', 624643),
			word('спо́кій', 'calm, peace of mind', 'тиша, душевна рівновага',
				'Дай мені спокій!', 'Leave me in peace!')
		],
		notes: [both(
			'If you know Russian: Ukrainian мир is only “peace”. “World” is світ.',
			'На відміну від російської, український «мир» не означає «світ».')],
		see: ['freedom', 'love', 'home']
	},
	freedom: {
		lead: both(
			'Freedom is свобо́да, or во́ля. Свобо́да is the word for rights, and во́ля is more poetic: you will meet it in songs.',
			'Є два слова: «свобо́да» і «во́ля». Про права кажуть «свобо́да», а «во́ля» частіше звучить у піснях і віршах.'),
		words: [
			word('свобо́да', 'freedom of speech, of choice, of movement', 'слова, вибору, пересування',
				'Він говорить про свободу.', 'He speaks of liberty.', 9568782),
			word('во́ля', 'freedom, liberty; also “will”', 'також здатність домагатися свого',
				'Волю за гроші не купиш.', 'Money cannot buy freedom.', 537489)
		],
		notes: [both(
			'Во́ля has both senses at once: си́льна во́ля is “a strong will”. The first line of the anthem has it too: «Ще не вме́рла Украї́ни і сла́ва, і во́ля», “the glory and the freedom of Ukraine have not yet died”.',
			'«Во́ля» має обидва значення: «си́льна во́ля» і «ви́йти на во́лю». Вона є і в першому рядку гімну: «Ще не вме́рла Украї́ни і сла́ва, і во́ля».')],
		see: ['peace', 'love', 'language']
	},
	language: {
		titled: 1,
		lead: both(
			'A language is мо́ва. Язи́к is the tongue in your mouth.',
			'Засіб спілкування — «мо́ва», а орган у роті — «язи́к».'),
		words: [
			word('мо́ва', 'a language; speech', 'засіб спілкування',
				'Якою мовою говорять у Бразилії?', 'What is the language spoken in Brazil?', 473978),
			word('язи́к', 'the tongue', 'орган у роті',
				'Гарячий суп опік їй язика.', 'Hot soup burned her tongue.', 926485)
		],
		notes: [both(
			'The Ukrainian language is украї́нська мо́ва, or just украї́нська. “In Ukrainian” is украї́нською: як це сказа́ти украї́нською?',
			'Слово «мо́ва» можна пропустити: «я вчу украї́нську». Кажуть «говори́ти украї́нською», а не «на українській».')],
		see: ['learn', 'know', '/dialogues']
	},
	wormwood: {
		lead: both(
			'Wormwood is поли́н. Чорно́биль, the name of the town, is also a plant, but a close relative: mugwort.',
			'«Wormwood» — це поли́н, найчастіше гіркий. А чорно́биль — інший вид полину, англійською «mugwort».'),
		words: [
			word('поли́н', 'wormwood, the bitter herb; also the whole genus, Artemisia', 'гірка трава; також назва всього роду',
				'Полин дуже гіркий.', 'Wormwood is very bitter.'),
			word('чорно́биль', 'mugwort, a taller plant with a dark stem', 'вища рослина з темним стеблом',
				'Біля дороги росте чорнобиль.', 'Mugwort grows by the road.')
		],
		titled: 1,
		notes: [
			both(
				'People often say that Chornobyl means “wormwood”, because of the star called Wormwood in the Bible. In Ukrainian that star is Поли́н, not Чорно́биль.',
				'Часто кажуть, що «Чорно́биль» означає «wormwood», і згадують зорю з Біблії. Українською та зоря зветься Поли́н.'),
			both(
				'The town and the plant share a name, but the town was probably called after a person, not after the plant.',
				'Місто й рослина мають однакову назву, але місто, ймовірно, назвали від давнього особового імені.')
		],
		see: ['language', 'delicious']
	},
	ukraine: {
		titled: 1,
		lead: both(
			'Ukraine is Украї́на, said oo-kra-YEE-na, with the stress on ї. “In Ukraine” is в Украї́ні.',
			'Назва країни — «Украї́на», з наголосом на «ї». Де? — «в Украї́ні».'),
		words: [
			word('Украї́на', 'the country', 'країна',
				'24 серпня Україна святкує свою незалежність.', 'On August 24, Ukraine celebrates its independence.', 13418372),
			word('украї́нець', 'a Ukrainian man', 'чоловік',
				'Він за національністю українець.', 'He’s ethnically Ukrainian.', 469149),
			word('украї́нка', 'a Ukrainian woman', 'жінка',
				'Моя бабуся — українка.', 'My grandmother is Ukrainian.'),
			word('украї́нський', 'Ukrainian: food, music, a song', 'прикметник',
				'Мені подобаються українські пісні.', 'I like Ukrainian songs.')
		],
		notes: [
			both(
				'Say в Украї́ні, “in Ukraine”, not на Украї́ні. Both are old, but to many people today на makes the country sound like a region of another one.',
				'Сьогодні кажуть «в Украї́ні», а не «на Украї́ні»: «на» багатьом нагадує про часи, коли країну вважали чиєюсь околицею.'),
			both(
				'Of these words only the country has a capital letter: украї́нець and украї́нська мо́ва are written small. “From Ukraine” is з Украї́ни.',
				'Із цих слів з великої літери пишуть лише назву країни: «украї́нець», «украї́нська мо́ва» — з малої. Звідки? — «з Украї́ни».')
		],
		see: ['language', 'glory-to-ukraine', 'welcome', '/phrases/meeting']
	},
	food: {
		titled: 1,
		lead: both(
			'Food in general is ї́жа. One dish is стра́ва, and the food you buy in a shop is проду́кти.',
			'Усе, що їдять, — «ї́жа», окремо приготоване, як-от борщ, — «стра́ва», а куплене в магазині — «проду́кти».'),
		words: [
			word('ї́жа', 'food in general; no plural', 'загалом; без множини',
				'Дякую за їжу.', 'Thanks for the food.', 6367935),
			word('стра́ва', 'a dish', 'борщ, вареники, салат: кожне з них',
				'Ця страва приголомшлива.', 'This dish is terrific.', 5983025),
			word('проду́кти', 'groceries', 'те, що купують у магазині',
				'Треба купити продукти на вечерю.', 'We need to buy food for dinner.')
		],
		notes: [
			both(
				'“Ukrainian food” is украї́нська ку́хня, “Ukrainian kitchen”, or украї́нські стра́ви, “Ukrainian dishes”.',
				'Про національну їжу кажуть «украї́нська ку́хня» або «украї́нські стра́ви».'),
			both(
				'The best-known dish is spelled борщ, with no т at the end: the English “borscht” took its t from Yiddish.',
				'Англійське «borscht» має зайве «t»: воно прийшло через їдиш. Українською — «борщ».')
		],
		see: ['delicious', 'pierogi', 'cabbage', '/topics/cooking']
	},
	pierogi: {
		titled: 1,
		lead: both(
			'Pierogi are варе́ники. Pierogi is the Polish word; in Canada and western Ukraine you may also hear пироги́, pyrohy.',
			'Польські «pierogi» українською — «варе́ники». На заході України й у Канаді кажуть також «пироги́».'),
		words: [
			word('варе́ники', 'filled with potato, cheese, cabbage or cherries', 'з картоплею, сиром, капустою чи вишнями',
				'Ми робимо вареники на кухні.', 'We are making dumplings in the kitchen!', 7837910),
			word('пельме́ні', 'small ones; the meat goes in raw and cooks as they boil', 'маленькі, з м’ясним фаршем',
				'Пельмені зазвичай їдять зі сметаною.', 'Pelmeni are usually eaten with sour cream.'),
			word('галу́шки', 'pieces of boiled dough with no filling', 'шматочки вареного тіста без начинки',
				'На обід були галушки зі шкварками.', 'There were halushky with crackling for lunch.'),
			word('пирі́г', 'a pie; in the west the plural, пироги́, can mean varenyky', 'печений; на заході України «пироги́» — це й вареники',
				'Цей пиріг дуже смачний.', 'This pie is delicious.', 1627828)
		],
		notes: [
			both(
				'One of them is варе́ник. The word comes from вари́ти, “to boil”.',
				'Назва походить від слова «вари́ти».'),
			both(
				'Ask what they are filled with, using з and the instrumental: варе́ники з карто́плею, “with potato”, варе́ники з ви́шнями, “with cherries”.',
				'Начинку називають після «з» в орудному відмінку: «варе́ники з карто́плею», «варе́ники з ви́шнями».')
		],
		see: ['food', 'cabbage', 'delicious', '/topics/cooking']
	},
	cabbage: {
		lead: both(
			'Cabbage is капу́ста. Cabbage rolls are голубці́, a word of their own with no “cabbage” in it.',
			'Овоч — «капу́ста», а начинка, загорнута в капустяне листя, — «голубці́».'),
		words: [
			word('капу́ста', 'cabbage; no plural', 'овоч; без множини',
				'Йому подобаються овочі, особливо капуста.', 'He likes vegetables, especially cabbage.', 5707042),
			word('голубці́', 'cabbage rolls, filled with rice and often meat', 'капустяне листя з рисом, часто й з м’ясом',
				'Бабуся готує голубці на Різдво.', 'Grandma makes cabbage rolls for Christmas.'),
			word('ква́шена капу́ста', 'sauerkraut', 'кисла, із бочки чи банки',
				'Я люблю вареники з квашеною капустою.', 'I love varenyky with sauerkraut.')
		],
		notes: [
			both(
				'For one cabbage, say голо́вка капу́сти, “a head of cabbage”.',
				'Одна штука — «голо́вка капу́сти».'),
			both(
				'One cabbage roll is голубе́ць. The word is close to го́луб, “pigeon”, and голубе́ць can also be a tender “little pigeon”.',
				'Одна штука — «голубе́ць». Це слово споріднене зі словом «го́луб».')
		],
		see: ['food', 'pierogi', 'delicious', '/topics/cooking']
	},
	money: {
		lead: both(
			'Money is гро́ші. The word is always plural, so “the money is here” is гро́ші тут, and “it” is вони́, “they”.',
			'«Гро́ші» — слово без однини: «гро́ші є», «де вони́?».'),
		words: [
			word('гро́ші', 'money of any kind', 'будь-які',
				'У Тома є зайві гроші.', 'Tom has money to spare.', 5727088),
			word('готі́вка', 'cash', 'паперові гроші й монети, не картка',
				'Ні, я хочу заплатити готівкою.', 'No. I want to pay in cash.', 514765),
			word('валю́та', 'currency; often foreign money', 'часто про іноземні гроші',
				'Де можна обміняти валюту?', 'Where can I change money?')
		],
		notes: [
			both(
				'“No money” and “a lot of money” take the genitive, гро́шей: нема́є гро́шей, бага́то гро́шей.',
				'Після «нема́є» і «бага́то» — родовий відмінок: «гро́шей».'),
			both(
				'Ukraine’s money is the hryvnia, гри́вня. Don’t mix it up with гри́вна, which was money and a weight of silver in medieval Kyiv.',
				'Українські гроші — «гри́вня». Не плутайте з «гри́вною», грошовою й ваговою одиницею Київської Русі.')
		],
		see: ['time', 'please', '/numbers/prices']
	},
	time: {
		titled: 1,
		lead: both(
			'Time is час. “Three times” uses another word, раз, and “what time is it?” a third, годи́на: котра́ годи́на?',
			'Те, що минає, — «час», повторення — «раз», а на годиннику — «годи́на»: «котра́ годи́на?».'),
		words: [
			word('час', 'time that passes, that you have or need', 'те, що минає, чого бракує',
				'Я маю час лише на каву.', 'I only have time for coffee.', 4809052),
			word('раз', 'one time: once, again, next time', 'повторення',
				'Повторіть ще раз, будь ласка.', 'Say that again, please.', 710786),
			word('годи́на', 'an hour; the time on the clock', '60 хвилин; також час на годиннику',
				'Котра година зараз у Бостоні?', 'What’s the time in Boston now?', 4887994)
		],
		notes: [
			both(
				'“At what time?” is о котрі́й годи́ні? and “at three” is о тре́тій, with “hour” left out.',
				'Питають «о котрі́й годи́ні?», а відповідають коротко: «о тре́тій».'),
			both(
				'“Three times” is три ра́зи, but from five up it is разі́в: п’ять разі́в.',
				'Кажуть «три ра́зи», але «п’ять разі́в».'),
			both(
				'“On time” is one word, вча́сно.',
				'Прийти, коли домовлялися, — «вча́сно».')
		],
		see: ['money', 'good-morning', 'good-evening', '/numbers/time']
	},

	// --- Describing words ---
	good: {
		lead: both(
			'Good is до́брий, хоро́ший or га́рний before a noun, and often you can use any of them. “Well” and “OK” are до́бре.',
			'Перед іменником кажуть «до́брий», «хоро́ший» або «га́рний», і часто підходить будь-яке з них. А «як?» — «до́бре».'),
		words: [
			word('до́брий', 'good; kind, of a person', 'якісний; про людину — ще й сердечний',
				'Я вважаю, що вона добра.', 'I think she is kind.', 470640),
			word('хоро́ший', 'good, of good quality', 'якісний, приємний',
				'На щастя, погода була хороша.', 'Fortunately, the weather was good.', 507571),
			word('га́рний', 'good, nice; also “beautiful”', 'приємний; також красивий',
				'У мене гарна новина.', 'I have good news.'),
			word('до́бре', 'well; OK', 'як?; також згода',
				'Я знаю себе дуже добре.', 'I know myself very well.', 490848)
		],
		notes: [both(
			'The adjective takes the gender of its noun: до́брий де́нь, до́бра люди́на, до́бре сло́во, до́брі лю́ди.',
			'Прикметник узгоджується з іменником: «до́брий де́нь», «до́бра люди́на», «до́бре сло́во», «до́брі лю́ди».')],
		see: ['beautiful', 'delicious', 'good-morning', 'happy']
	},
	beautiful: {
		lead: both(
			'Beautiful is га́рний or краси́вий. Of a woman, га́рна or краси́ва.',
			'Найчастіше кажуть «га́рний» або «краси́вий», про жінку — «га́рна», «краси́ва».'),
		words: [
			word('га́рний', 'beautiful, pretty; also “nice, good”', 'також «добрий, приємний»',
				'Яке гарне фото!', 'What a beautiful photo!'),
			word('краси́вий', 'beautiful to look at', 'на вигляд',
				'Її волосся довге і красиве.', 'Her hair is long and beautiful.', 470406),
			word('вродли́вий', 'good-looking, only of people', 'лише про людей',
				'Яка вродлива в тебе сестра!', 'How pretty your sister is!', 498873),
			word('прекра́сний', 'very beautiful, magnificent', 'сильніше',
				'Він сфотографував цей прекрасний краєвид.', 'He took a picture of the beautiful landscape.', 509024)
		],
		notes: [both(
			'“You are beautiful” is ти ду́же га́рна to a woman and ти ду́же га́рний to a man. “It’s beautiful here” takes the adverb: тут га́рно.',
			'До жінки кажуть «ти ду́же га́рна», до чоловіка — «ти ду́же га́рний». Про місце — прислівник: «тут га́рно».')],
		see: ['good', 'darling', 'delicious']
	},
	happy: {
		lead: both(
			'Happy with your life is щасли́вий. Happy that something has happened, “glad”, is ра́дий.',
			'Задоволений життям — «щасли́вий», задоволений якоюсь подією — «ра́дий».'),
		words: [
			word('щасли́вий', 'happy; also “lucky”', 'також «такий, якому таланить»',
				'У неї було щасливе дитинство.', 'She had a happy childhood.', 503160),
			word('ра́дий', 'glad, pleased', 'задоволений подією',
				'Я радий знову тебе бачити.', 'I’m glad to see you back.', 491336)
		],
		notes: [
			both(
				'Both change with the person: a man says я щасли́вий, я ра́дий, and a woman я щасли́ва, я ра́да.',
				'Обидва слова змінюються за родами: «я щасли́вий», «я щасли́ва»; «я ра́дий», «я ра́да».'),
			both(
				'In greetings “happy” is usually not translated: “happy birthday” is з днем наро́дження.',
				'У вітаннях англійське «happy» зазвичай не перекладають: «з днем наро́дження!».')
		],
		see: ['happy-birthday', 'good', 'love']
	},
	delicious: {
		lead: both(
			'Delicious! is ду́же сма́чно! With a noun it is смачни́й, смачна́ or смачне́, by gender: смачни́й борщ.',
			'Страву хвалять словами «ду́же сма́чно!», а перед іменником кажуть «смачни́й борщ».'),
		words: [
			word('сма́чно', 'it tastes good; what to say at the table', 'похвала за столом',
				'Дякую, дуже смачно!', 'Thank you, it’s delicious!'),
			word('смачни́й', 'tasty, delicious', 'перед іменником',
				'Том приготував нам смачну страву.', 'Tom cooked us a nice meal.', 5871438),
			word('смачно́го', 'enjoy your meal', 'побажання перед їжею',
				'Смачного! Борщ ще гарячий.', 'Enjoy your meal! The borshch is still hot.')
		],
		notes: [both(
			'The stress moves: сма́чно, but смачни́й and смачно́го.',
			'Наголос переходить на інший склад: «сма́чно», але «смачни́й» і «смачно́го».')],
		see: ['good', 'cheers', 'thank-you']
	},
	cold: {
		lead: both(
			'“It’s cold” is хо́лодно, and “I’m cold” is мені́ хо́лодно, “to me it is cold”. A cold thing is холо́дний.',
			'Про погоду й відчуття кажуть «хо́лодно», «мені́ хо́лодно», а про предмет — «холо́дний».'),
		words: [
			word('хо́лодно', 'it is cold; with мені́, I am cold', 'про погоду; з «мені́» — про відчуття',
				'Мені холодно. Зачини, будь ласка, вікно.', 'I’m cold. Please close the window.'),
			word('холо́дний', 'a cold thing', 'про предмет',
				'Вода цього озера дуже холодна.', 'The water of the lake is very cold.', 1092090),
			word('засту́да', 'a cold, the illness', 'хвороба',
				'У Тома й досі застуда.', 'Tom still has a cold.', 8736961)
		],
		notes: [both(
			'Don’t say я холо́дний for “I’m cold”: that is “I am cold to the touch” or “a cold person”.',
			'«Я холо́дний» — це про температуру тіла або вдачу, а не про те, що людина змерзла.')],
		see: ['good', 'delicious']
	},
	blue: {
		lead: both(
			'Ukrainian has two blues: си́ній is dark blue, like jeans, and блаки́тний is light blue, like the sky.',
			'Темний колір, як у джинсів, — «си́ній», світлий, як у неба, — «блаки́тний».'),
		words: [
			word('си́ній', 'blue, dark blue', 'темний',
				'Том був у синьому светрі.', 'Tom was wearing a blue sweater.', 6033536),
			word('блаки́тний', 'light blue, sky blue', 'світлий',
				'Небо блакитне, і сяє сонце.', 'The sky is blue and the sun is shining.', 13801426)
		],
		notes: [
			both(
				'The flag is called си́ньо-жо́втий, “blue and yellow”, and also жо́вто-блаки́тний. Both are common.',
				'Прапор називають і «си́ньо-жо́втим», і «жо́вто-блаки́тним».'),
			both(
				'Голуби́й is light blue too, but said of a man it is slang for “gay”, often rude. Блаки́тний is the safe choice.',
				'«Голуби́й» теж означає світлий колір, але про чоловіка — розмовне, часто зневажливе «гей». «Блаки́тний» такого значення не має.')
		],
		see: ['beautiful', 'cold']
	},

	// --- Doing ---
	go: {
		lead: both(
			'On foot, to go is йти, and by car, bus or train ї́хати. For going often or there and back, use ходи́ти and ї́здити.',
			'Пішки — «йти», транспортом — «ї́хати». Про рух часто або туди й назад — «ходи́ти» й «ї́здити».'),
		words: [
			word('йти', 'on foot, one way, now', 'пішки, в один бік',
				'Я йду до крамниці.', 'I am going to the shop.', 11608265),
			word('ї́хати', 'by transport, one way, now', 'транспортом, в один бік',
				'Коли ти їдеш до Європи?', 'When are you going to Europe?', 512235),
			word('ходи́ти', 'on foot, often or there and back', 'пішки, часто або туди й назад',
				'Я часто ходжу на рибалку.', 'I often go fishing.', 6072215),
			word('ї́здити', 'by transport, often or there and back', 'транспортом, часто або туди й назад',
				'Він часто їздить до Токіо.', 'He often goes to Tokyo.', 508044)
		],
		notes: [both(
			'For “I’ll go” or “she has gone”, use піти́ on foot and пої́хати by transport: я піду́ додо́му, вона́ пої́хала до Ки́єва. “Let’s go!” is ході́мо! or, by car, ї́дьмо!',
			'Про намір або завершену дію кажуть «піти́» й «пої́хати»: «я піду́ додо́му», «вона́ пої́хала до Ки́єва». Із собою кличуть словами «ході́мо!» або «ї́дьмо!».')],
		see: ['/grammar/motion', 'home']
	},
	know: {
		lead: both(
			'To know a fact or a person is зна́ти. To know how to do something is вмі́ти.',
			'Факт або людину — «зна́ти», а мати навичку — «вмі́ти».'),
		words: [
			word('зна́ти', 'a fact, a person, a language', 'факт, людину, мову',
				'Він багато знає про тварин.', 'He knows a lot about animals.', 399173),
			word('вмі́ти', 'how to do something; “can”, of a skill', 'мати навичку',
				'Я вмію грати в шашки.', 'I know how to play checkers.', 6768682),
			word('могти́', 'can, of what is possible or allowed', 'мати можливість',
				'Я не можу йти далі.', 'I can’t walk any farther.', 414720)
		],
		notes: [both(
			'“I can swim” is я вмі́ю пла́вати, because you have learnt it. Я мо́жу пла́вати says that nothing stops you.',
			'«Я вмі́ю пла́вати» — навчився; «я мо́жу пла́вати» — ніщо не заважає.')],
		see: ['learn', 'ask', 'language']
	},
	learn: {
		lead: both(
			'To learn is вчи́ти, with what you learn after it: я вчу украї́нську, “I’m learning Ukrainian”.',
			'Мову, слово чи вірш можна «вчи́ти»: «я вчу украї́нську».'),
		words: [
			word('вчи́ти', 'to learn something; also “to teach”', 'щось; також навчати когось',
				'Чому ти не вчиш французьку?', 'Why don’t you study French?', 484755),
			word('вивча́ти', 'to study a subject in depth', 'докладно, як предмет',
				'Він вивчає історію в університеті.', 'He is studying history at the university.', 7140504),
			word('вчи́тися', 'to be a student; to learn to do something', 'бути учнем; набувати вміння',
				'Він зараз вчиться водити машину.', 'He is learning how to drive a car.', 518129),
			word('навча́тися', 'to study somewhere; a little formal', 'у навчальному закладі; офіційніше',
				'Ми разом навчалися у школі.', 'We were at school together.', 504221)
		],
		notes: [both(
			'With an object, use вчи́ти or вивча́ти, without -ся: я вчу слова́. Вчи́тися takes a verb or a place: я вчу́ся чита́ти, я вчу́ся в шко́лі.',
			'«Вчи́ти» й «вивча́ти» — що? («вчу слова́»). «Вчи́тися» — що робити або де? («вчу́ся чита́ти», «вчу́ся в шко́лі»).')],
		see: ['language', 'know', 'ask']
	},
	ask: {
		lead: both(
			'To ask a question is пита́ти. To ask for something, or ask someone to do it, is проси́ти.',
			'Щоб дізнатися, «пита́ють», а щоб щось отримати, «про́сять».'),
		words: [
			word('пита́ти', 'to ask a question', 'щоб дізнатися',
				'Чому ти питаєш про це?', 'Why are you asking about that?', 4936678),
			word('запита́ти', 'to ask once, as a finished action', 'один раз: доконаний вид',
				'Можна запитати, куди ви прямуєте?', 'May I ask where you are going?', 6130920),
			word('проси́ти', 'to ask for something', 'щоб отримати',
				'Діти просять морозива.', 'The children are asking for ice cream.'),
			word('попроси́ти', 'to ask for something once, as a finished action', 'один раз: доконаний вид',
				'Вона попросила його відчинити вікно.', 'She asked him to open the window.', 500718)
		],
		notes: [both(
			'“Can I ask you something?” is мо́жна запита́ти?, and “can I ask you a favour?” мо́жна вас попроси́ти? With the noun, “to ask a question” is поста́вити запита́ння.',
			'«Мо́жна запита́ти?» — перед запитанням, «мо́жна вас попроси́ти?» — перед проханням. З іменником кажуть «поста́вити запита́ння», а не «питати питання».')],
		see: ['please', 'know', 'learn']
	},
	marry: {
		lead: both(
			'To get married is одружи́тися, for a man or a woman. Of a woman, people also say ви́йти за́між.',
			'І про чоловіка, і про жінку кажуть «одружи́тися», а про жінку — ще й «ви́йти за́між».'),
		words: [
			word('одружи́тися', 'to get married, to marry', 'про чоловіка, жінку або пару',
				'Моя сестра одружилася з лікарем.', 'My sister married a doctor.', 7145264),
			word('ви́йти за́між', 'to marry, only of a woman', 'лише про жінку',
				'Вона вийшла заміж за музиканта.', 'She married a musician.', 1577671),
			word('одру́жений', 'married; of a woman, одру́жена', 'про чоловіка; про жінку — «одру́жена»',
				'Він одружений з американкою.', 'He’s married to an American woman.', 6361854),
			word('замі́жня', 'married, only of a woman', 'лише про жінку',
				'Я заміжня та маю дітей.', 'I’m married and I have children.', 5905688)
		],
		notes: [both(
			'Whom you marry follows з, in the instrumental: одружи́тися з А́нною. After ви́йти за́між it follows за, in the accusative: ви́йти за́між за Іва́на.',
			'«Одружи́тися» — з ким? («з А́нною»). «Ви́йти за́між» — за кого? («за Іва́на»).')],
		see: ['husband', 'wife', 'love']
	}
};
