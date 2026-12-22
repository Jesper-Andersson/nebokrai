// What is new on the site, as listed on /updates: written by hand, newest
// first. A change a visitor can notice adds its entry here in the same pull
// request; tests/updates.test.ts holds the rules below.
//
// How to word an entry:
// - The title says what the visitor can now do, in sentence case, without
//   "we" and without developer words: "Bring your Anki decks with you", not
//   "Add Anki and CSV import".
// - The body is one sentence: where to find it, or what is different.
// - Small fixes share one `fixes` entry per month; it has no title of its own.
// - Refactoring, CI, dependencies and anything a visitor cannot notice stay out.
// - English and Ukrainian are written together, never one now and one later.

/** `fixes` is the month's round-up of small things. */
export const KINDS = ['new', 'changed', 'fixes'] as const;
export type Kind = (typeof KINDS)[number];

export const TITLE_MAX = 60;
export const BODY_MAX = 200;

interface Text {
	en: string;
	uk: string;
}

export interface Update {
	/**
	 * The date and a short name: `2026-11-15-anki-import`. A browser remembers
	 * the last id it saw, so an id is never changed or reused once it is merged.
	 */
	id: string;
	/** The day (ISO) it reached the site. There are no version numbers; the date stands in. */
	date: string;
	kind: Kind;
	/** Left out for `fixes`, whose heading comes from the interface strings */
	title?: Text;
	body: Text;
	/** A path on this site where the change can be seen */
	href?: string;
}

// Newest first (the test holds this). Entries of one day are ordered by hand,
// the one most worth reading on top.
export const UPDATES: Update[] = [
	{
		id: '2026-12-22-ways-to-practise',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Find every way to practise in one list', uk: 'Усе для практики в одному списку' },
		body: {
			en: 'Flashcards, phrases, dialogues, letters, stress, grammar and stories now stand together near the top of Learn, and at the end of each of those pages.',
			uk: 'Картки, фрази, діалоги, літери, наголос, граматика й оповідання тепер в одному списку: вгорі сторінки «Навчання» та внизу кожного із цих розділів.'
		},
		href: '/learn'
	},
	{
		id: '2026-12-22-flashcards-offline',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Practise your flashcards without a connection', uk: 'Повторюйте картки без інтернету' },
		body: {
			en: 'Open the flashcards once online, and about a week of cards stays with you on the train or abroad. Your answers go to your account when you are next online.',
			uk: 'Відкрийте картки один раз онлайн, і запас приблизно на тиждень буде з вами в потязі чи за кордоном. Відповіді потраплять до облікового запису, коли з’явиться інтернет.'
		},
		href: '/review'
	},
	{
		id: '2026-12-22-calendar-reminder',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Put a reminder to practise in your calendar', uk: 'Додайте до календаря нагадування про заняття' },
		body: {
			en: 'Under the flashcards’ goal and plan, choose a time and days, and add the reminder to your own calendar.',
			uk: 'На сторінці карток, біля мети й плану, виберіть час і дні та додайте нагадування до свого календаря.'
		},
		href: '/review'
	},
	{
		id: '2026-12-22-progress-warning',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Know when your progress could disappear', uk: 'Дізнайтеся заздалегідь, що ваш поступ може зникнути' },
		body: {
			en: 'Safari can delete what a site keeps after a week without a visit. If you are not logged in there, the flashcards now say so and offer to log in.',
			uk: 'Safari може видалити дані сайту, якщо ви не заходите на нього тиждень. Якщо ви не ввійшли в обліковий запис у цьому браузері, сторінка карток тепер попереджає про це й пропонує ввійти.'
		},
		href: '/review'
	},
	{
		id: '2026-12-22-stress-practice',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Practise where the stress falls', uk: 'Тренуйте наголос у словах' },
		body: {
			en: 'See a word without its mark, tap the vowel you would stress, and check. Your own flashcard words come first, with nouns whose stress moves, like рука́ and ру́ки.',
			uk: 'Прочитайте слово без знака наголосу, натисніть наголошену голосну й перевірте себе. Вам трапляться слова з ваших карток та іменники з рухомим наголосом, як-от рука́ й ру́ки.'
		},
		href: '/stress'
	},
	{
		id: '2026-12-22-verbs-of-motion',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Choose between йти, ходити, їхати and їздити', uk: 'Йти, ходити, їхати чи їздити?' },
		body: {
			en: 'Grammar practice has a lesson on the verbs of motion: pick the one that fits, and see which words in the sentence decide it.',
			uk: 'Серед граматичних вправ з’явився урок про дієслова руху: виберіть дієслово, яке пасує, і подивіться, які слова в реченні це підказують.'
		},
		href: '/practice'
	},
	{
		id: '2026-12-22-verb-aspect',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Choose between читати and прочитати', uk: 'Обирайте між «читати» й «прочитати»' },
		body: {
			en: 'Grammar practice has a lesson on verb pairs: pick the verb that fits, then see which word in the sentence decides and why.',
			uk: 'У граматичних вправах є урок про види дієслова: оберіть дієслово, що пасує, і побачите, яке слово в реченні підказує відповідь і чому.'
		},
		href: '/practice'
	},
	{
		id: '2026-12-22-faster-pages',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Searches and word pages open faster', uk: 'Пошук і сторінки слів відкриваються швидше' },
		body: {
			en: 'Search results, word pages and stories open sooner when nobody has asked for them lately, and the text moves less while a page loads.',
			uk: 'Результати пошуку, сторінки слів та оповідання відкриваються швидше, якщо їх давно ніхто не відкривав, а текст менше зсувається під час завантаження.'
		}
	},
	{
		id: '2026-12-22-everyday-dialogues',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Practise everyday dialogues', uk: 'Тренуйте діалоги на щодень' },
		body: {
			en: 'Five short conversations: café, shop, asking the way, meeting someone and the doctor. Read them with English beside you, then say your own part from memory.',
			uk: 'П’ять коротких розмов: кав’ярня, магазин, дорога до вокзалу, знайомство та лікар. Прочитайте їх із перекладом, а тоді скажіть свої репліки з пам’яті.'
		},
		href: '/dialogues'
	},
	{
		id: '2026-12-22-record-yourself',
		date: '2026-12-22',
		kind: 'new',
		title: { en: 'Record yourself and compare', uk: 'Запишіть свою вимову й порівняйте' },
		body: {
			en: 'Press the microphone on the page of a word with a recording, say the word, and hear the speaker and yourself in turn. Your recording never leaves your browser.',
			uk: 'На сторінці слова, що має запис, натисніть мікрофон, вимовте слово й послухайте по черзі зразок і себе. Ваш запис нікуди не надсилається з браузера.'
		}
	},
	{
		id: '2026-12-22-one-list-of-results',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Read search results as one list', uk: 'Результати пошуку тепер одним списком' },
		body: {
			en: 'On a computer, the words you find now stand in one list, as on a phone. Learn and Support Ukraine have fewer boxes and frames too.',
			uk: 'На комп’ютері знайдені слова тепер ідуть одним списком, як і на телефоні. На сторінках «Навчання» та «Підтримати Україну» також поменшало рамок.'
		}
	},
	{
		id: '2026-12-22-comment-rules',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Comments have a few rules', uk: 'У коментарях з’явилися правила' },
		body: {
			en: 'The form under a grammar page shows them, with a box to tick before you post, and a comment you report is then hidden for you.',
			uk: 'Їх показано у формі під сторінкою граматики: перш ніж надіслати коментар, поставте позначку, що погоджуєтеся з ними, а коментар, на який ви поскаржитеся, буде приховано для вас.'
		},
		href: '/grammar'
	},
	{
		id: '2026-12-22-corrections-forget',
		date: '2026-12-22',
		kind: 'changed',
		title: { en: 'Delete your account, and your corrections lose your name', uk: 'Видаліть обліковий запис — виправлення стануть безіменними' },
		body: {
			en: 'Corrections you sent while signed in stay after you delete your account, but without your name or any link to the account.',
			uk: 'Після видалення облікового запису надіслані з нього виправлення залишаються, але вже без вашого імені й без зв’язку з цим записом.'
		},
		href: '/privacy'
	},
	{
		id: '2026-12-21-first-phrases',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Hear and say your first phrases', uk: 'Слухайте й повторюйте перші фрази' },
		body: {
			en: 'New to Ukrainian? Start with 39 phrases in five groups: listen first, then practise when you are ready. Each group comes back on a few later days, with a reminder on Learn.',
			uk: 'Лише починаєте? Ось 39 фраз у п’яти групах: спершу слухайте, а тоді тренуйте кожну групу, коли будете готові. Згодом кожна кілька разів повернеться, а сторінка навчання нагадає.'
		},
		href: '/phrases'
	},
	{
		id: '2026-12-21-stories-count',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Stories you read count on your path', uk: 'Прочитані оповідання враховуються у вашому шляху' },
		body: {
			en: 'Mark a story as read at its end: it gets a tick in the list, and the stages of your path on the Learn page now ask for stories too.',
			uk: 'Дочитавши оповідання, позначте його прочитаним: у списку з’явиться позначка, а етапи вашого шляху на сторінці навчання тепер враховують і оповідання.'
		},
		href: '/read'
	},
	{
		id: '2026-12-21-letters-follow',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Your letters follow you to every device', uk: 'Вивчені літери тепер на всіх ваших пристроях' },
		body: {
			en: 'Signed in, the letters you have learnt are kept in your account with your flashcards, and those already in this browser join them.',
			uk: 'Після входу вивчені літери зберігаються у вашому обліковому записі разом із картками, і ті, що вже є в цьому браузері, додаються до них.'
		},
		href: '/alphabet'
	},
	{
		id: '2026-12-21-folk-tales',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Read the tales Ukrainians grow up with', uk: 'Читайте казки, на яких виростають українці' },
		body: {
			en: 'Stories has ten more, from a Kyiv children’s book of 1918: The mitten, The straw bull, Telesyk and others, each with its English and a meaning for every word you tap.',
			uk: 'В «Оповіданнях» додалося десять текстів із київської дитячої книжки 1918 року: «Рукавичка», «Солом’яний бичок», «Телесик» та інші, з англійським перекладом.'
		},
		href: '/read'
	},
	{
		id: '2026-12-21-everyday-meaning-first',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'The everyday meaning comes first', uk: 'Спершу найуживаніше значення' },
		body: {
			en: 'Some fifty common words, such as тут, як, голова and хліб, now lead with their usual meaning in practice, flashcards and lists: тут is “here”, not “mulberry”.',
			uk: 'Для близько п’ятдесяти поширених слів, як-от тут, як, голова чи хліб, вправи, картки і списки тепер дають першим найуживаніше значення: тут — це “here”, а не “mulberry”.'
		}
	},
	{
		id: '2026-12-21-verb-endings',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Practise the endings of verbs', uk: 'Тренуйте закінчення дієслів' },
		body: {
			en: 'Grammar practice has a lesson on the present tense: put читати, працювати or говорити in the form for я, ти or вони.',
			uk: 'У граматичних вправах є урок про теперішній час: поставте читати, працювати чи говорити у форму для я, ти або вони.'
		},
		href: '/practice'
	},
	{
		id: '2026-12-21-nemaie-lesson',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Say what is not there, with немає', uk: 'Новий урок: немає + родовий відмінок' },
		body: {
			en: 'A new grammar lesson teaches немає with the genitive: У мене немає брата, Тут немає води. Every lesson now introduces a new rule with one short sentence.',
			uk: 'Новий урок граматики вчить казати, чого немає: У мене немає брата, Тут немає води. Кожен урок тепер знайомить із новим правилом одним коротким реченням.'
		},
		href: '/practice'
	},
	{
		id: '2026-12-21-alphabet-chart',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Watch the alphabet fill with colour', uk: 'Дивіться, як абетка наповнюється кольором' },
		body: {
			en: 'All 33 letters now stand on one chart, in their own order. Press one to hear it; its tile is coloured in as you learn it, and practice shows it large. Buttons in grammar practice are now blue too.',
			uk: 'Усі 33 літери тепер на одній таблиці. Натисніть літеру, щоб почути її; плитка вивченої стає кольоровою, а у вправі літеру показано великою. Кнопки у вправах із граматики тепер теж сині.'
		},
		href: '/alphabet'
	},
	{
		id: '2026-12-21-russian-words',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Type a Russian word to find the Ukrainian one', uk: 'Введіть російське слово й знайдіть українське' },
		body: {
			en: 'Some forty everyday Russian words, such as кот or пожалуйста, lead to their Ukrainian word, кіт or будь ласка, with a note that they are not Ukrainian.',
			uk: 'Близько сорока повсякденних російських слів, як-от «кот» чи «пожалуйста», ведуть до українського відповідника, «кіт» чи «будь ласка», з приміткою, що це не українське слово.'
		}
	},
	{
		id: '2026-12-21-own-meanings',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Meanings for words readers looked for', uk: 'Значення слів, які шукали читачі' },
		body: {
			en: 'About 60 words with no meaning now have one, among them манівці, вечорниці and words from the Stories. A meaning Nebokrai wrote that no person has checked yet says so at the foot of its page.',
			uk: 'Близько 60 слів без значення тепер його мають, серед них манівці, вечорниці й слова з «Оповідань». Значення, яке написав Небокрай і якого ще не перевірила людина, позначено внизу сторінки.'
		}
	},
	{
		id: '2026-12-21-sentences-left-out',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'No sentences about suicide or drugs', uk: 'Без речень про самогубство й наркотики' },
		body: {
			en: 'Some 140 example sentences about suicide or taking drugs are left out of grammar practice, flashcards and word pages.',
			uk: 'Близько 140 прикладів про самогубство чи вживання наркотиків прибрано з вправ із граматики, карток і сторінок слів.'
		}
	},
	{
		id: '2026-12-21-flashcard-sound',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Hear the words on your flashcards', uk: 'Слухайте слова на картках' },
		body: {
			en: 'A new word plays as it appears, and one you know well is sometimes asked by sound alone. The loudspeaker over the card turns it off.',
			uk: 'Нове слово звучить, щойно з’являється, а добре знане іноді перевіряється лише на слух. Гучномовець над карткою вимикає звук.'
		},
		href: '/review'
	},
	{
		id: '2026-12-21-saved-practice',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'See how well you know your saved words', uk: 'Дізнайтеся, як добре ви знаєте збережені слова' },
		body: {
			en: 'The Saved page opens on practice and marks each word as new, learning or known. You can also search your words and remove several at once.',
			uk: 'Сторінка збережених слів починається з тренування й показує, які слова нові, які вивчаються, а які засвоєні. Слова можна шукати й прибирати по кілька за раз.'
		},
		href: '/saved'
	},
	{
		id: '2026-12-21-start-on-search',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'First words to say, on the search page', uk: 'Перші слова для розмови на сторінці пошуку' },
		body: {
			en: 'Under the word of the day: eight words to start with, such as привіт and так, and on a first visit the ways to begin learning.',
			uk: 'Під словом дня: вісім слів для початку, як-от привіт і так, а під час першого візиту — способи почати навчання.'
		}
	},
	{
		id: '2026-12-21-keyboard-and-readers',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'A ґ key, and more said to screen readers', uk: 'Клавіша ґ і більше підказок для програм зчитування з екрана' },
		body: {
			en: 'The on-screen keyboard has its own ґ key and keeps focus where you were. Icon buttons have captions, and quick search and saved words say what changed.',
			uk: 'Екранна клавіатура має окрему клавішу ґ і не губить фокус. Кнопки-значки мають підписи, а швидкий пошук і збережені слова повідомляють про зміни.'
		}
	},
	{
		id: '2026-12-21-show-once',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'One “Show the English” to a page', uk: 'Одне «Показати переклад» на сторінку' },
		body: {
			en: 'The words stand on the first blurred translation of a page only, and the word of the day no longer calls a word such as однаково an adjective.',
			uk: 'Напис стоїть лише на першому розмитому перекладі сторінки, а слово дня більше не називає прикметником слова на зразок «однаково».'
		}
	},
	{
		id: '2026-12-21-lesson-names',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Grammar lessons named in Ukrainian', uk: 'Уроки граматики названо українською' },
		body: {
			en: 'In the Ukrainian interface every grammar lesson has a Ukrainian name, on its page and in every list; the explanations stay in English.',
			uk: 'В українському інтерфейсі кожен урок граматики має українську назву на своїй сторінці й у всіх списках; пояснення лишаються англійською.'
		},
		href: '/grammar'
	},
	{
		id: '2026-12-21-sources-in-ukrainian',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Read where the words come from in Ukrainian', uk: 'Читайте про джерела словника українською' },
		body: {
			en: 'The page of sources and licences has a Ukrainian version, and the Ukrainian interface calls the site Небокрай throughout.',
			uk: 'Сторінка джерел і ліцензій тепер має українську версію, а український інтерфейс усюди називає сайт Небокраєм.'
		},
		href: '/sources'
	},
	{
		id: '2026-12-21-first-day',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'A gentler first day of learning', uk: 'Лагідніший перший день навчання' },
		body: {
			en: 'The placement test can end early for someone who knows no words yet, and Learn no longer greets a first day with noughts.',
			uk: 'Тест на рівень можна завершити раніше, якщо слова ще незнайомі, а «Навчання» більше не вітає першого дня нулями.'
		},
		href: '/learn'
	},
	{
		id: '2026-12-21-rude-in-search',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'See which meanings are rude in search results', uk: 'Грубі значення позначено й у пошуку' },
		body: {
			en: 'A vulgar, derogatory or highly offensive meaning says so in the search results and the quick search, as it does on the word’s page.',
			uk: 'Вульгарне, зневажливе чи вкрай образливе значення позначено в результатах пошуку й у швидкому пошуку так само, як на сторінці слова.'
		}
	},
	{
		id: '2026-12-21-copy-unstressed',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Copy Ukrainian without the stress marks', uk: 'Копіюйте українські слова без наголосів' },
		body: {
			en: 'Words and sentences copied off a page leave their stress marks behind, so they can be pasted into a message or another search as Ukrainian is written.',
			uk: 'Слова й речення, скопійовані зі сторінки, втрачають знаки наголосу, тож їх можна вставити в повідомлення чи інший пошук так, як пишуть українською.'
		}
	},
	{
		id: '2026-12-21-search-forms',
		date: '2026-12-21',
		kind: 'changed',
		title: { en: 'Find кіт for “cat”, and a word by any of its forms', uk: 'Знаходьте «кіт» за словом cat, а слово — за будь-якою формою' },
		body: {
			en: 'A word Wiktionary gives as “male cat” or “female cat” now counts as “cat”, so кіт and кішка come first, and an address such as /word/котом goes on to кіт.',
			uk: 'Слово, яке Вікісловник подає як «male cat» чи «female cat», тепер відповідає запиту cat, тож «кіт» і «кішка» йдуть першими, а адреса на зразок /word/котом веде до слова «кіт».'
		}
	},
	{
		id: '2026-12-21-why-no-meaning',
		date: '2026-12-21',
		kind: 'new',
		title: { en: 'Ask why a word has no meaning', uk: 'Дізнайтеся, чому слово не має значення' },
		body: {
			en: 'The page of a word listed with its forms but no meaning has a button that says where the word comes from and why its meaning is not written yet.',
			uk: 'На сторінці слова, яке подано з формами, але без значення, є кнопка, що пояснює, звідки це слово взято й чому його значення ще не написано.'
		}
	},
	{
		id: '2026-12-20-round-kept',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Look a word up and go on with your round', uk: 'Подивіться слово в словнику й продовжуйте раунд' },
		body: {
			en: 'A round of flashcards left for the dictionary or another page is taken up on the same card when you come back within the hour, not started again from its first.',
			uk: 'Якщо вийти з раунду карток до словника чи на іншу сторінку й повернутися протягом години, раунд продовжиться з тієї самої картки, а не почнеться спочатку.'
		},
		href: '/review'
	},
	{
		id: '2026-12-20-alike-apart',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Words alike no longer come one after another', uk: 'Схожі слова більше не йдуть одне за одним' },
		body: {
			en: 'Flashcards now keep ten cards between words that look or mean alike: verb pairs such as вирішувати and вирішити, вчити and вчитися, вона and вони, донька and дочка, великий and малий.',
			uk: 'Картки тепер тримають десять карток між словами, схожими на вигляд чи за значенням: видовими парами, як-от вирішувати й вирішити, вчити й вчитися, вона й вони, донька й дочка, великий і малий.'
		},
		href: '/review'
	},
	{
		id: '2026-12-20-first-words',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Begin with words you can say', uk: 'Починайте зі слів, які можна сказати' },
		body: {
			en: 'The first deck of flashcards now opens with привіт, дякую, так and ні, not with і and в, and the back of a card spells the word in Latin letters unless that is turned off in the settings.',
			uk: 'Перша колода карток тепер починається зі слів привіт, дякую, так і ні, а не з і та в, а на звороті картки слово записано латинкою, якщо це не вимкнено в налаштуваннях.'
		},
		href: '/review'
	},
	{
		id: '2026-12-20-alphabet-start',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Start learning the letters with one press', uk: 'Почніть вивчати літери одним натиском' },
		body: {
			en: 'The alphabet page opens on a Start button; the choice of letter groups, the kind of exercise and the sound are folded under Options.',
			uk: 'Сторінка абетки відкривається кнопкою початку, а вибір груп літер, вид вправи та звук згорнуто під «Налаштування вправи».'
		},
		href: '/alphabet'
	},
	{
		id: '2026-12-20-numeral-tables',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Numerals have tables of their own', uk: 'Числівники мають власні таблиці' },
		body: {
			en: 'Два, три and п’ять are no longer laid out as adjectives: два shows its three genders side by side, the others one column, and each case carries its question: скількох? for the genitive.',
			uk: 'Два, три й п’ять більше не подано як прикметники: два показує три роди поруч, решта має один стовпець, а біля кожного відмінка стоїть його питання: скількох? для родового.'
		}
	},
	{
		id: '2026-12-20-english-unblurred',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'English is shown at once when you read in Ukrainian', uk: 'Англійський переклад видно одразу, якщо сайт українською' },
		body: {
			en: 'With the site in Ukrainian, translations of example sentences are no longer blurred until pressed. The switch in the settings still works, and a choice already made there is kept.',
			uk: 'Коли сайт українською, переклади прикладів більше не розмиті до натискання. Перемикач у налаштуваннях працює, як і раніше, а вже зроблений там вибір зберігається.'
		}
	},
	{
		id: '2026-12-20-search-arrows',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'Walk through search results with the arrow keys', uk: 'Переходьте між результатами пошуку стрілками' },
		body: {
			en: 'Down from the search box goes to the first result and Up comes back. A phrase that finds nothing is now offered word by word.',
			uk: 'Стрілка вниз із поля пошуку веде до першого результату, стрілка вгору повертає назад. А якщо фразу не знайдено, її пропонують шукати слово за словом.'
		}
	},
	{
		id: '2026-12-20-back-in',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'See when a flashcard will come back', uk: 'Видно, коли картка повернеться' },
		body: {
			en: 'Over Again and Good, a card now says how soon each answer brings it back, and at the end of the day’s cards a button leads on to Learn.',
			uk: 'Над «Ще раз» і «Добре» картка тепер показує, як скоро кожна відповідь її поверне, а наприкінці денних карток є кнопка до розділу «Навчання».'
		},
		href: '/review'
	},
	{
		id: '2026-12-20-missing-page',
		date: '2026-12-20',
		kind: 'new',
		title: { en: 'A page that is not there says where to go', uk: 'Сторінка, якої немає, підказує, куди йти далі' },
		body: {
			en: 'A wrong address now opens a page in your language with ways on; for a word that is not in the dictionary, it offers to search for it.',
			uk: 'За хибною адресою тепер відкривається сторінка вашою мовою з подальшими кроками, а для слова, якого немає в словнику, вона пропонує пошук.'
		}
	},
	{
		id: '2026-12-20-card-layout',
		date: '2026-12-20',
		kind: 'changed',
		title: { en: 'A flashcard with its word in the middle', uk: 'Картка, де слово стоїть посередині' },
		body: {
			en: 'The speaker button has moved to the card’s corner, so the word is centred; the meaning is in heavier type, a line parts it from the example, where the word is underlined in red.',
			uk: 'Кнопку звуку перенесено в кут картки, тож слово стоїть рівно посередині; значення набрано жирнішим шрифтом, від прикладу його відділяє лінія, а саме слово в прикладі підкреслено червоним.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-day-progress',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'See how much of the day’s flashcards is done', uk: 'Видно, скільки карток на сьогодні вже зроблено' },
		body: {
			en: 'Before you start and after each round of 20, a bar shows the day in rounds, filled as far as you have got, with how many cards are done, how many are left and about how long they take.',
			uk: 'Перед початком і після кожного раунду з 20 карток смуга показує день, поділений на раунди, а під нею: скільки карток зроблено, скільки залишилося й приблизно скільки часу це займе.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-kin-apart',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'Forms of one word no longer come one after another', uk: 'Форми одного слова більше не йдуть одна за одною' },
		body: {
			en: 'Flashcards now keep apart the common words a learner takes for one, such as люди and людина or вже and уже: the second is begun a few days after the first, and two of them are not shown back to back.',
			uk: 'Картки тепер розводять поширені слова, які легко сплутати як одне, як-от люди й людина чи вже й уже: друге з’являється за кілька днів після першого, і дві такі картки не йдуть підряд.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-swipe-cue',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'See which answer a flashcard swipe gives', uk: 'Видно, яку відповідь дає змах картки' },
		body: {
			en: 'On a phone, a card you swipe turns blue with a tick for Good or grey with an arrow for Again, and a swipe may now start on the card’s text.',
			uk: 'На телефоні картка, яку ви змахуєте, синіє з позначкою для «Добре» або сіріє зі стрілкою для «Ще раз», а змах тепер можна почати й на тексті картки.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-search-order',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'Find the word you meant at the top', uk: 'Потрібне слово тепер першим у пошуку' },
		body: {
			en: 'An English word such as yes, read or Ukraine now brings up the word it means first, and україна gives the country before its old meanings.',
			uk: 'За англійським словом, як-от yes, read чи Ukraine, першим тепер стоїть слово з таким значенням, а за запитом «україна» спершу йде країна, а вже потім застарілі значення.'
		}
	},
	{
		id: '2026-12-17-calmer-start',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'Start with a short list for today', uk: 'Починайте з короткого списку на сьогодні' },
		body: {
			en: 'While you learn the letters, Learn shows just today’s steps. Each round of letters ends with real words you can now read.',
			uk: 'Поки ви вивчаєте літери, «Навчання» показує лише кроки на сьогодні. А після кожного раунду літер ви побачите справжні слова, які вже можете прочитати.'
		},
		href: '/learn'
	},
	{
		id: '2026-12-17-second-try',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'Flashcards give you a second try after a slip', uk: 'Описка на картці — ще одна спроба' },
		body: {
			en: 'Mix up one letter when you type a word and you can try again. The alphabet now leaves you time to read each answer.',
			uk: 'Якщо ви переплутали одну літеру в слові, можна спробувати ще раз. А в абетці тепер є час прочитати кожну відповідь.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-grammar-tips',
		date: '2026-12-17',
		kind: 'new',
		title: { en: 'Meet a grammar rule in one easy sentence', uk: 'Нове граматичне правило — на прикладі простого речення' },
		body: {
			en: 'Three practice lessons now open a new rule with a short example and one line of explanation over the first question. The full table is still behind the question mark.',
			uk: 'У трьох уроках знайомство з новим правилом тепер починається з короткого прикладу й одного рядка пояснення над першим запитанням. Повна таблиця, як і раніше, за знаком питання.'
		},
		href: '/practice'
	},
	{
		id: '2026-12-17-fixes',
		date: '2026-12-17',
		kind: 'fixes',
		body: {
			en: 'Typed flashcards follow your spelling settings, words learnt on one day come back on different days, links in text are underlined, undo stays for 15 seconds, and some Ukrainian wordings are corrected.',
			uk: 'Картки з введенням відповіді зважають на налаштування запису слів, слова, вивчені за один день, повертаються в різні дні, посилання підкреслено, скасувати можна протягом 15 секунд, виправлено тексти.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-flashcard-rounds',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'Clear a pile of flashcards 20 at a time', uk: 'Повторюйте картки по 20 за раз' },
		body: {
			en: 'A long review now comes in rounds of 20, the words you most likely remember first, and ends with the ones to look at again. New words are shown with their meaning before they are asked.',
			uk: 'Довге повторення тепер поділено на раунди по 20: спершу слова, які ви найімовірніше пам’ятаєте, а в кінці — перелік тих, що варто переглянути. Нові слова спершу показуються зі значенням.'
		},
		href: '/review'
	},
	{
		id: '2026-12-17-letters-count',
		date: '2026-12-17',
		kind: 'changed',
		title: { en: 'A round of the letters counts as a day practised', uk: 'Вправа з літерами зараховується як день занять' },
		body: {
			en: 'Finish a round on the alphabet page and Learn counts the day towards your weekly goal and shows your next step on the path.',
			uk: 'Завершіть раунд на сторінці абетки, і «Навчання» зарахує цей день до вашої тижневої мети та покаже наступний крок на шляху.'
		},
		href: '/learn'
	},
	{
		id: '2026-12-13-vesum-6-8-6',
		date: '2026-12-13',
		kind: 'changed',
		title: { en: 'Find the forms of about 30,000 more words', uk: 'Форми ще приблизно 30 000 слів' },
		body: {
			en: 'Word forms now come from VESUM 6.8.6 instead of a 2022 copy, so search knows words such as гітхаб and левофлоксацин, with their tables.',
			uk: 'Форми слів тепер беруться з ВЕСУМ 6.8.6, а не з копії 2022 року, тож пошук знає такі слова, як гітхаб і левофлоксацин, разом із їхніми таблицями.'
		}
	},
	{
		id: '2026-11-18-learn-redesign',
		date: '2026-11-18',
		kind: 'changed',
		title: { en: 'Find your way around Learn more easily', uk: 'Розділ «Навчання» став зрозумілішим' },
		body: {
			en: 'Learn asks where you start from, puts the cards due and the grammar points first, and shows the path only if you want it. Settings are now in three tabs.',
			uk: '«Навчання» питає, з чого ви починаєте, показує спершу картки на повторення й граматичні теми, а шлях — лише коли ви його хочете. Налаштування тепер у трьох вкладках.'
		},
		href: '/learn'
	},
	{
		id: '2026-11-18-grammar-points',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Read each grammar rule before you practise it', uk: 'Прочитайте правило, перш ніж його тренувати' },
		body: {
			en: 'Grammar points has a page for each lesson and the present tense, with the pattern, examples and its CEFR level.',
			uk: 'У «Граматичних темах» кожен урок і теперішній час мають свою сторінку: схема, приклади й рівень CEFR.'
		},
		href: '/grammar/points'
	},
	{
		id: '2026-11-18-grammar-comments',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Ask a question under a grammar rule', uk: 'Поставте запитання під граматичним правилом' },
		body: {
			en: 'Each grammar point’s page ends with comments: open them to read other learners’ questions and tips, or add your own.',
			uk: 'Унизу сторінки кожної граматичної теми є коментарі: розгорніть їх, щоб прочитати запитання й поради інших або додати свої.'
		},
		href: '/grammar/points'
	},
	{
		id: '2026-11-18-skip-the-letters',
		date: '2026-11-18',
		kind: 'changed',
		title: { en: 'Skip the letters if you can read them', uk: 'Пропустіть літери, якщо вже вмієте їх читати' },
		body: {
			en: 'Your path on Learn now offers "I can read them already" at the Letters stage, not only on the first-steps card.',
			uk: 'Ваш шлях у розділі «Навчання» тепер пропонує «Я вже вмію їх читати» на етапі «Літери», а не лише на картці перших кроків.'
		},
		href: '/learn'
	},
	{
		id: '2026-11-18-more-everyday-words',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Look up 1,500 more words', uk: 'Шукайте ще 1500 слів' },
		body: {
			en: 'Another 1,542 words that had no meaning here, such as похолодати and задаром, now have English meanings written for this dictionary, with the stress checked against the academic dictionary.',
			uk: 'Ще 1542 слова, яких тут бракувало, як-от «похолодати» і «задаром», тепер мають англійські значення, написані для цього словника, з наголосом, звіреним з академічним словником.'
		}
	},
	{
		id: '2026-11-18-stories',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Read short stories in Ukrainian', uk: 'Читайте короткі оповідання українською' },
		body: {
			en: 'Stories, under Learn, has 29 illustrated stories by level: tap any word for its meaning, see how many of its words you know, and save the new ones.',
			uk: 'У розділі «Навчання» є 29 оповідань з малюнками за рівнями: натисніть на слово, щоб побачити значення, дізнайтеся, скільки слів ви знаєте, і збережіть нові.'
		},
		href: '/read'
	},
	{
		id: '2026-11-18-levelled-path',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Follow a path in six stages, or test your level', uk: 'Ідіть шляхом у шість етапів або пройдіть тест' },
		body: {
			en: 'Learn shows your path from the letters to reading, and a 5–7 minute placement test says where your flashcards and grammar lessons should start.',
			uk: 'У розділі навчання видно ваш шлях від літер до читання, а тест на рівень за 5–7 хвилин покаже, з чого почати картки й уроки граматики.'
		},
		href: '/learn'
	},
	{
		id: '2026-11-18-ukrainian-wiktionary-words',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'About 700 more words have a meaning', uk: 'Ще близько 700 слів мають значення' },
		body: {
			en: 'Words such as мурал and набакир now show the English given on their Ukrainian Wiktionary page, with a link to it.',
			uk: 'Слова на кшталт «мурал» і «набакир» тепер показують англійські відповідники з їхньої сторінки в українському Вікісловнику та посилання на неї.'
		}
	},
	{
		id: '2026-11-18-english-plurals',
		date: '2026-11-18',
		kind: 'changed',
		title: { en: 'Search in the English plural', uk: 'Пошук англійською в множині' },
		body: {
			en: 'Searching siblings, children or knives now finds the words whose meaning is sibling, child or knife.',
			uk: 'Пошук siblings, children чи knives тепер знаходить слова зі значенням sibling, child чи knife.'
		}
	},
	{
		id: '2026-11-18-everyday-words',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'Look up 2,500 more everyday words', uk: 'Шукайте ще 2500 повсякденних слів' },
		body: {
			en: 'Common words that had no meaning here, such as облишити and класний, now have English meanings written for this dictionary, with the stress marked.',
			uk: 'Поширені слова, яких тут бракувало, як-от «облишити» і «класний», тепер мають англійські значення, написані для цього словника, з наголосом.'
		}
	},
	{
		id: '2026-11-18-forms-of-every-word',
		date: '2026-11-18',
		kind: 'new',
		title: { en: 'See the forms of words with no meaning yet', uk: 'Дивіться форми слів, для яких ще немає значення' },
		body: {
			en: 'A word the dictionary lacks, such as віконечко, now opens a page with its full table of forms from VESUM, where you can also suggest a meaning.',
			uk: 'Слово, якого бракує у словнику, як-от «віконечко», тепер відкриває сторінку з повною таблицею форм із ВЕСУМ, де можна й запропонувати значення.'
		}
	},
	{
		id: '2026-11-17-verb-patterns',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Practise which case a verb asks for', uk: 'Вправляйтеся у відмінках після дієслів' },
		body: {
			en: 'Grammar practice has ten lessons of verb patterns such as дякувати + кому?, and a verb’s page says which case it takes.',
			uk: 'У граматиці з’явилося десять уроків дієслівного керування, як-от дякувати + кому?, а на сторінці дієслова видно, якого відмінка воно вимагає.'
		},
		href: '/practice'
	},
	{
		id: '2026-11-17-chrome-extension',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Look up words on any page in Chrome', uk: 'Шукайте слова на будь-якій сторінці в Chrome' },
		body: {
			en: 'The free Nebokrai extension is in the Chrome Web Store: double-click a Ukrainian word on any page to see its meaning, stress and form.',
			uk: 'Безплатне розширення Небокрай є в Chrome Web Store: двічі клацніть українське слово на будь-якій сторінці, щоб побачити його значення, наголос і форму.'
		},
		href: '/extension'
	},
	{
		id: '2026-11-17-everyday-coverage',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'See how much everyday Ukrainian you know', uk: 'Дізнайтеся, скільки повсякденної української ви знаєте' },
		body: {
			en: 'Under your word count on Learn, a line now says what share of everyday Ukrainian your known words cover, weighted by how often each word is used.',
			uk: 'Під кількістю слів на сторінці «Навчання» тепер видно, яку частку повсякденної української охоплюють ваші засвоєні слова, з огляду на те, як часто вживають кожне.'
		},
		href: '/learn'
	},
	{
		id: '2026-11-17-add-a-missing-word',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Ask for a word the dictionary is missing', uk: 'Попросіть додати слово, якого бракує' },
		body: {
			en: 'At the end of a search in Ukrainian or English, press Add, tap the stressed vowel and say what the word means. Every word is checked before it goes in.',
			uk: 'Наприкінці пошуку українською чи англійською натисніть «Додати», позначте наголос і напишіть, що означає слово. Кожне слово перевіряють, перш ніж додати.'
		}
	},
	{
		id: '2026-11-17-suggest-a-correction',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Suggest a correction on any word page', uk: 'Запропонуйте виправлення на сторінці слова' },
		body: {
			en: 'Press the pencil beside a word, then the meaning, example or form that is wrong, and send your version. Every suggestion is read before anything changes.',
			uk: 'Натисніть олівець біля слова, потім значення, приклад чи форму з помилкою і надішліть свій варіант. Кожну пропозицію читають, перш ніж щось змінити.'
		}
	},
	{
		id: '2026-11-17-surzhyk-and-offensive-labels',
		date: '2026-11-17',
		kind: 'changed',
		title: { en: 'Word pages say when a word is surzhyk or offensive', uk: 'Сторінки слів позначають суржик і образливі слова' },
		body: {
			en: 'Meanings now carry labels such as surzhyk on канєшно and slang on about 80 words, and slurs such as хохол show a Highly offensive badge with a note.',
			uk: 'Значення тепер мають позначки, як-от «суржик» у слова канєшно та «сленг» у близько 80 слів, а образи на кшталт «хохол» позначено як «Вкрай образливе» з поясненням.'
		}
	},
	{
		id: '2026-11-17-ilearn-tutor',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'A new tutor on the Resources page', uk: 'Нова викладачка на сторінці «Ресурси»' },
		body: {
			en: 'їLearn offers small-group courses and private lessons, online or in Oxford, with a free one-to-one trial lesson.',
			uk: 'їLearn пропонує курси в малих групах та індивідуальні уроки, онлайн або в Оксфорді, з безплатним пробним індивідуальним уроком.'
		},
		href: '/resources'
	},
	{
		id: '2026-11-17-not-standard-ukrainian',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Search a Russian word, find the Ukrainian one', uk: 'Шукаєте російське слово — знайдете українське' },
		body: {
			en: 'Search for a Russian word or surzhyk, such as криша or таможня, and you get the Ukrainian word to use instead, with the word you typed struck through.',
			uk: 'Шукайте російське слово чи суржик, як-от «криша» або «таможня», і побачите українське слово, яке варто вжити, а набране слово закреслене.'
		}
	},
	{
		id: '2026-11-17-translation-table-words',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'About 13,000 more words have a meaning', uk: 'Ще близько 13 000 слів мають значення' },
		body: {
			en: 'Words with no Wiktionary entry of their own, such as шериф, now show the meanings given in the translation tables of English entries.',
			uk: 'Слова без власної статті у Вікісловнику, як-от шериф, тепер показують значення з таблиць перекладів в англійських статтях.'
		}
	},
	{
		id: '2026-11-17-other-spellings',
		date: '2026-11-17',
		kind: 'changed',
		title: { en: 'Another spelling of a word leads to its entry', uk: 'Інше написання слова веде до його статті' },
		body: {
			en: 'Searching for блоґ or указувати now opens блог and вказувати, instead of a thin entry of its own.',
			uk: 'Пошук «блоґ» чи «указувати» тепер відкриває «блог» і «вказувати», а не окрему куцу статтю.'
		}
	},
	{
		id: '2026-11-17-readlang-export',
		date: '2026-11-17',
		kind: 'new',
		title: { en: 'Take your saved words to Readlang', uk: 'Збережені слова тепер можна перенести в Readlang' },
		body: {
			en: 'Export on the Saved page now offers a Readlang file, with each word’s meanings and an example sentence where it fits, up to 200 words per file.',
			uk: 'Кнопка «Експортувати» на сторінці збережених тепер дає файл для Readlang зі значеннями слів і прикладом, де він підходить, до 200 слів у файлі.'
		},
		href: '/saved'
	},
	{
		id: '2026-11-17-fewer-edited-sentences',
		date: '2026-11-17',
		kind: 'changed',
		title: { en: 'More sentences shown as their authors wrote them', uk: 'Більше речень так, як їх написали автори' },
		body: {
			en: 'Corrections that a second check showed were not needed are gone: 217 example sentences no longer carry the "edited" mark.',
			uk: 'Прибрано виправлення, які після перевірки виявилися зайвими: 217 прикладів знову показано без позначки «виправлено».'
		}
	},
	{
		id: '2026-11-17-word-of-day-spelling',
		date: '2026-11-17',
		kind: 'changed',
		title: { en: 'Word of the day shows its Latin and phonetic spelling', uk: 'Слово дня латиницею і фонетичним записом' },
		body: {
			en: 'With Latin spelling or Phonetic spelling turned on in the settings, the word of the day shows them under the word, as a word’s page does.',
			uk: 'Якщо в налаштуваннях увімкнено «Латиницею» чи «Фонетичний запис», слово дня показує їх під словом, як і сторінка слова.'
		}
	},
	{
		id: '2026-11-16-natural-example-sentences',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Example sentences that sound natural', uk: 'Приклади речень, що звучать природно' },
		body: {
			en: 'Sentences with mistakes or Russianisms gave way to better ones; a few are shown corrected and marked "edited", with the original a press away.',
			uk: 'Речення з помилками чи русизмами замінено кращими; кілька показано виправленими, з позначкою «виправлено» й оригіналом під нею.'
		}
	},
	{
		id: '2026-11-16-english-capital-meanings',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Searching “English” finds англійський first', uk: 'Пошук «English» спершу знаходить англійський' },
		body: {
			en: 'Words whose meaning starts with a capital letter, such as англійський for English or понеділок for Monday, now come first when you search for that meaning.',
			uk: 'Слова, значення яких пишеться з великої літери, як-от англійський (English) чи понеділок (Monday), тепер ідуть першими, коли шукаєте це значення.'
		}
	},
	{
		id: '2026-11-16-quick-search-ukrainian-layout',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Ctrl+K opens search on a Ukrainian keyboard too', uk: 'Ctrl+K відкриває пошук і з українською розкладкою' },
		body: {
			en: 'Ctrl+K (⌘K on a Mac) opens the quick search whichever keyboard layout is on, and on a phone each meaning sits on its own line under the word.',
			uk: 'Ctrl+K (⌘K на Mac) відкриває швидкий пошук за будь-якої розкладки, а на телефоні кожне значення стоїть окремим рядком під словом.'
		}
	},
	{
		id: '2026-11-16-one-log-in-button',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Log in from the top of the settings', uk: 'Вхід угорі налаштувань' },
		body: {
			en: 'One Log in button offers Google or GitHub, at the top of the settings menu, on the Saved page and on Learn.',
			uk: 'Одна кнопка «Увійти» пропонує Google або GitHub: угорі меню налаштувань, на сторінці «Збережене» і в «Навчанні».'
		}
	},
	{
		id: '2026-11-16-section-names',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Read section names without the small capitals', uk: 'Читайте назви розділів без дрібних великих літер' },
		body: {
			en: 'Names such as Word of the day and Meanings, and the tabs at the top, are no longer set in small capital letters: they are larger and written as ordinary words.',
			uk: 'Назви на кшталт «Слово дня» й «Значення», а також вкладки вгорі більше не набрано дрібними великими літерами: вони більші й написані звичайними словами.'
		}
	},
	{
		id: '2026-11-16-learn-on-a-phone',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'A shorter Learn page on a phone', uk: 'Коротша сторінка «Навчання» на телефоні' },
		body: {
			en: 'Flashcards and Grammar sit side by side, the weekly goal comes right after them, and the lessons scroll sideways with the open one just below.',
			uk: 'Картки й Граматика стоять поруч, одразу за ними мета на тиждень, а уроки гортаються вбік, і відкритий урок видно просто під ними.'
		},
		href: '/learn'
	},
	{
		id: '2026-11-16-due-on-learn-tab',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'See what is due on the Learn tab', uk: 'На вкладці «Навчання» видно, що час повторювати' },
		body: {
			en: 'The count of flashcards to review moved from its own icon onto the Learn tab, and the weekly goal stands beside the settings.',
			uk: 'Кількість карток на повторення перейшла з окремої піктограми на вкладку «Навчання», а мета на тиждень стоїть біля налаштувань.'
		}
	},
	{
		id: '2026-11-16-back-to-results',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Get back to your search results from a word', uk: 'Повертайтеся від слова до результатів пошуку' },
		body: {
			en: '“Back to search” on a word’s page now returns to the results you came from, and signing in brings you back to the page you were on.',
			uk: '«До пошуку» на сторінці слова тепер повертає до результатів, з яких ви прийшли, а після входу ви опиняєтеся на сторінці, де були.'
		}
	},
	{
		id: '2026-11-16-flashcards-phone',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Review flashcards on a phone without scrolling', uk: 'Повторюйте картки на телефоні без прокручування' },
		body: {
			en: 'A card and its answers now fit one phone screen, a tap that turns a card no longer opens the link under it, and the help behind the question mark is much shorter.',
			uk: 'Картка й відповіді тепер уміщаються на одному екрані телефона, дотик, що перевертає картку, більше не відкриває посилання під нею, а довідка за знаком питання стала значно коротшою.'
		},
		href: '/review'
	},
	{
		id: '2026-11-16-pick-up',
		date: '2026-11-16',
		kind: 'new',
		title: { en: 'Pick up where you left off', uk: 'Продовжуйте з того місця, де зупинилися' },
		body: {
			en: 'Under the word of the day, the search page now leads back to your flashcards, grammar and saved words once you have begun them.',
			uk: 'Під словом дня сторінка пошуку тепер веде назад до ваших карток, граматики й збережених слів, щойно ви їх почали.'
		}
	},
	{
		id: '2026-11-16-head-line-words',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Find words listed under another word', uk: 'Знаходьте слова, подані в статті іншого слова' },
		body: {
			en: 'Searching історично or уперше now shows the word whose entry lists it, and says how the two are related.',
			uk: 'Пошук слів історично чи уперше тепер показує слово, у статті якого їх подано, і пояснює, як вони пов’язані.'
		}
	},
	{
		id: '2026-11-16-wide-screens',
		date: '2026-11-16',
		kind: 'changed',
		title: { en: 'Read more comfortably on a wide screen', uk: 'Зручніше читати на широкому екрані' },
		body: {
			en: 'Common words stand in two columns, longer pages list their sections at the side, and Grammar keeps its groups beside the rules.',
			uk: 'Уживані слова стоять у двох колонках, довші сторінки показують свої розділи збоку, а Граматика тримає групи поруч із правилами.'
		},
		href: '/grammar'
	},
	{
		id: '2026-11-15-updates-page',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'See what is new on the site', uk: 'Дивіться, що нового на сайті' },
		body: {
			en: 'This page lists what was added and what changed, newest first.',
			uk: 'На цій сторінці зібрано все, що додано і що змінилося, від найновішого.'
		}
	},
	{
		id: '2026-11-15-anki-import',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Bring your Anki decks with you', uk: 'Перенесіть свої колоди з Anki' },
		body: {
			en: 'Import Anki decks together with their progress, or a list of words from text or a CSV file.',
			uk: 'Імпортуйте колоди Anki разом із поступом або список слів із тексту чи файлу CSV.'
		},
		href: '/import'
	},
	{
		id: '2026-11-15-new-word-sources',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Choose where new words come from', uk: 'Обирайте, звідки беруться нові слова' },
		body: {
			en: 'Pick the decks that feed your new flashcards, and see how far each one has got.',
			uk: 'Обирайте колоди, з яких надходять нові картки, і дивіться, скільки з кожної вже пройдено.'
		},
		href: '/review'
	},
	{
		id: '2026-11-15-typed-answers',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Type the answer for words you know well', uk: 'Вводьте відповідь для слів, які добре знаєте' },
		body: {
			en: 'Once you know a word well, its flashcard asks you to type the answer.',
			uk: 'Коли слово вже добре знайоме, картка просить ввести відповідь з клавіатури.'
		},
		href: '/review'
	},
	{
		id: '2026-11-15-weekly-goal',
		date: '2026-11-15',
		kind: 'changed',
		title: { en: 'A weekly goal replaces the streak', uk: 'Тижнева мета замість серії днів' },
		body: {
			en: 'Flashcards now count towards a goal for the week, and show what each new card a day costs later.',
			uk: 'Картки тепер зараховуються до мети на тиждень, і видно, скільки повторень згодом дасть кожна нова картка на день.'
		},
		href: '/review'
	},
	{
		id: '2026-11-15-hint-ladder',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Hints in three steps in grammar practice', uk: 'Підказки у три кроки в граматичних вправах' },
		body: {
			en: 'Grammar practice now gives its hints in three steps, each telling a little more than the last.',
			uk: 'Граматичні вправи тепер підказують у три кроки: кожен каже трохи більше за попередній.'
		},
		href: '/practice'
	},
	{
		id: '2026-11-15-sentence-word-cards',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Look up any word in an example sentence', uk: 'Будь-яке слово з прикладу — під рукою' },
		body: {
			en: 'Any word in an example sentence now opens a small card with its meaning.',
			uk: 'Будь-яке слово в реченні-прикладі тепер відкриває невелику картку зі значенням.'
		}
	},
	{
		id: '2026-11-15-zakon-typeface',
		date: '2026-11-15',
		kind: 'changed',
		title: { en: 'Set in Zakon, Ukraine’s national typeface', uk: 'Сайт набрано «Законом», національним шрифтом України' },
		body: {
			en: 'The site is now set in Zakon; to go back, choose Sans-serif under Font in the settings menu.',
			uk: 'Сайт тепер набрано шрифтом «Закон»; щоб повернути попередній, оберіть шрифт без засічок у налаштуваннях.'
		}
	},
	{
		id: '2026-11-15-more-resources',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'Fifteen more free resources', uk: 'Ще п’ятнадцять безкоштовних ресурсів' },
		body: {
			en: 'The Resources page has fifteen new free places to learn Ukrainian.',
			uk: 'На сторінці «Ресурси» з’явилося п’ятнадцять нових безкоштовних місць, де можна вчити українську.'
		},
		href: '/resources'
	},
	{
		id: '2026-11-15-support-menu',
		date: '2026-11-15',
		kind: 'new',
		title: { en: 'More ways to support the site', uk: 'Більше способів підтримати сайт' },
		body: {
			en: 'The About page now offers Ko-fi, Liberapay and GitHub Sponsors from one menu.',
			uk: 'На сторінці «Про проєкт» тепер є одне меню з Ko-fi, Liberapay і GitHub Sponsors.'
		},
		href: '/about'
	},
	{
		id: '2026-11-15-fixes',
		date: '2026-11-15',
		kind: 'fixes',
		body: {
			en: 'Text and list pages use the whole width of a phone, the settings menu is shorter on phones, and the accessibility problems an audit found are fixed.',
			uk: 'Сторінки з текстом і списками займають усю ширину телефона, меню налаштувань на телефоні стало коротшим, а знайдені перевіркою вади доступності виправлено.'
		}
	},
	{
		id: '2026-11-14-word-page-columns',
		date: '2026-11-14',
		kind: 'changed',
		title: { en: 'The word page puts first meanings up front', uk: 'Перші значення — на початку сторінки слова' },
		body: {
			en: 'A word’s page is now laid out in two columns on wide screens, with its first meanings at the top.',
			uk: 'Сторінка слова на широких екранах тепер має дві колонки, а перші значення стоять угорі.'
		}
	},
	{
		id: '2026-11-14-learn-dashboard',
		date: '2026-11-14',
		kind: 'changed',
		title: { en: 'Learn shows your decks and lessons together', uk: '«Навчання» показує колоди й уроки разом' },
		body: {
			en: 'The Learn page is now a dashboard of your decks and lessons.',
			uk: 'Сторінка «Навчання» тепер зводить ваші колоди й уроки в один огляд.'
		},
		href: '/learn'
	}
];

/** The id of the newest entry, which a browser stores once its visitor has seen the page. */
export function latestId(list: Update[] = UPDATES): string {
	return list[0]?.id ?? '';
}

/**
 * Whether anything is newer than the entry a browser last saw. Nothing stored
 * means a first visit, and a newcomer has nothing to catch up on, so no marker.
 * Position decides, not the text of the id: two entries of one day sort by
 * hand. An id that is no longer in the list falls back to its date.
 */
export function hasUnseen(seenId: string, list: Update[] = UPDATES): boolean {
	if (!seenId || !list.length) return false;
	const at = list.findIndex((u) => u.id === seenId);
	if (at >= 0) return at > 0;
	return list[0].date > seenId.slice(0, 10);
}

/** Entries grouped under their month (`2026-11`), in the order of the list. */
export function byMonth(list: Update[] = UPDATES): { month: string; items: Update[] }[] {
	const groups: { month: string; items: Update[] }[] = [];
	for (const u of list) {
		const month = u.date.slice(0, 7);
		const last = groups.at(-1);
		if (last?.month === month) last.items.push(u);
		else groups.push({ month, items: [u] });
	}
	return groups;
}
