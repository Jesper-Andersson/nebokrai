<!-- What the site keeps about a visitor. It says what the code does: read it
     again whenever users.ts (accounts and comments), review/progress.ts (what an account keeps of the practice), oauth.ts, reports.ts, suggestions.ts, deleted.ts, the backups (keeper/), missing-words.ts, stats.ts, the browser extension (extension/), own-text.ts (a pasted text), shared-list.ts (a list shared by link) or the report endpoint
     changes what is kept, a page starts loading something from another
     site, or the recorder (record.ts) does anything with a recording but play it.
     Google Play links to #delete-account as the way to delete an account without
     the Android app, so that id stays. It was a section of the About page until 2026-11-13. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const EMAIL = 'contact@nebokrai.app';
</script>

<TextPage title={m.pageTitle.privacy} description={m.meta.privacy}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			У Небокраї немає реклами й сторонніх трекерів; відвідування ми рахуємо самі, анонімно.
			Файли cookie потрібні лише для входу й налаштувань, а також щоб пам’ятати, яке оновлення сайту
			ви бачили останнім, і відрізняти людей від ботів.
		</p>

		<h2>Збережені слова й обліковий запис</h2>
		<p>
			Збережені слова та списки, у які ви їх розклали, зберігаються у вашому браузері. Якщо ви
			входите через Google або GitHub, ми зберігаємо ваш ідентифікатор у цьому сервісі, ваше ім’я,
			збережені слова й те, які їхні значення ви вивчаєте, те, з якого рядка наших оповідань, віршів чи текстів ви зберегли слово, назви ваших списків, те, які слова ви експортували, ваші повторення на
			картках, результат тесту на рівень, те, наскільки добре ви знаєте кожну літеру абетки, те,
			які оповідання ви позначили прочитаними, які перші фрази, діалоги, теми, числа й набори речень ви тренували й коли, ваш найкращий результат у кожній перевірці, вашу
			останню відповідь на кожне запитання у вправах на наголос і дні, у які ви займалися, щоб усе це було на всіх ваших
			пристроях. Ми не просимо вашу електронну адресу й ніколи не бачимо вашого пароля. «Видалити обліковий запис» у
			налаштуваннях одразу видаляє все це. Щоб знати, скільки людей продовжує вчитися, ми рахуємо,
			у скількох облікових записах за останній день, тиждень і місяць повторювали картки, зберігали
			слова чи просувалися в навчанні, наприклад проходили тест на рівень: лише загальні числа, без
			зазначення окремих облікових записів.
		</p>
		<p>
			Щоб картки працювали без інтернету, ваш браузер також зберігає ті, які знадобляться вам
			найближчими днями, а також значення збережених слів. З тією ж метою він зберігає тексти фраз, діалогів і слів за темами, щойно ви
			відкриєте щось із них, і комп’ютерне озвучення фраз та діалогів, які ви відкрили або завантажили. Якщо строк дії входу закінчиться або ви вийдете з облікового запису раніше,
			ніж у ньому збережуться ваші відповіді, вони залишаться в цьому браузері й нікому не
			показуватимуться, доки ви знову не ввійдете в той самий обліковий запис. Так само в
			браузері залишаються зміни до списку збережених слів, доки не потраплять до облікового запису.
			Незакінчений тест на рівень залишається в цьому браузері до двох тижнів, щоб ви могли його
			продовжити. Слова, у яких ви робите помилки у вправі на правопис, залишаються лише в цьому браузері.
		</p>

		<h2>Список за посиланням</h2>
		<p>
			Коли ви ділитеся списком, його назва й слова містяться в самому посиланні. Нам при цьому нічого
			не надсилається: ми не зберігаємо посилання й не знаємо, що ви поділилися списком. Кожен, хто має
			посилання, може побачити назву й слова, але не те, хто склав список, хіба що ви самі вкажете своє
			ім’я в назві. Оскільки список міститься в самому посиланні, надіслане посилання не можна вимкнути:
			воно працює навіть після того, як ви видалите список чи обліковий запис. Коли хтось відкриває
			посилання, сторінка надсилає нам слова, але не назву списку, щоб знайти їхні значення й записи
			вимови; ці слова ми не зберігаємо.
		</p>

		<h2 id="delete-account">Видалення облікового запису</h2>
		<p>
			Ви можете будь-коли самостійно видалити свій обліковий запис Небокраю в будь-якому браузері.
		</p>
		<ol>
			<li>Відкрийте nebokrai.app і ввійдіть через Google або GitHub — так, як ви входите зазвичай.</li>
			<li>Відкрийте «Налаштування».</li>
			<li>Унизу натисніть «Видалити обліковий запис» і підтвердьте.</li>
		</ol>
		<p>
			Одразу буде видалено ваше ім’я, зв’язок із Google чи GitHub, збережені слова та списки,
			повторення карток і весь інший поступ в обліковому записі. Cloudflare, де працює наша база
			даних, зберігає її резервні копії до 30 днів, і стільки ж зберігаються копії, які робимо ми самі
			(див. «Резервні копії» нижче); після цього даних не буде й у цих копіях. Надіслані вами
			виправлення залишаються, але без вашого імені й без зв’язку з обліковим записом; про ті, що вже
			внесено до словника, сказано нижче, у розділі «Виправлення». Коментарі та
			повідомлення про помилки не пов’язані з обліковим записом, тому вони залишаються. Якщо
			хочете прибрати щось із них або не можете ввійти, напишіть на <a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Повідомлення про помилки</h2>
		<p>
			Повідомлення про помилку зберігається разом зі словом чи запитом, якого воно стосується,
			сторінкою, з якої ви прийшли, вашими налаштуваннями мови й розкладки та назвою й версією
			браузера, щоб ми могли знайти проблему. Електронну адресу ми зберігаємо, лише якщо ви її
			вкажете, і видаляємо, щойно повідомлення закрито.
		</p>

		<h2>Виправлення</h2>
		<p>
			Виправлення чи нове слово, яке ви пропонуєте, зберігається разом зі словом, якого воно
			стосується, вашим поясненням, мовою, якою ви користуєтеся сайтом, позначкою, що ви носій мови, та
			ім’ям, якщо ви їх додасте. Якщо ви ввійшли, ми також зберігаємо, з якого облікового запису його
			надіслано. Коли ви видаляєте обліковий запис, виправлення залишається, але без вашого імені й без
			зв’язку з цим обліковим записом. Якщо виправлення вже внесено до словника й підписано вашим
			ім’ям, підпис залишається; щоб прибрати його, напишіть на <a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Коментарі</h2>
		<p>
			Коментар під сторінкою граматики видно всім, щойно ви його надіслали. Ми зберігаємо лише його
			текст, ім’я, якщо ви його вкажете, сторінку й час, але не вашу IP-адресу чи обліковий запис, тож
			видалення облікового запису його не видаляє. Щоб прибрати свій коментар, напишіть на
			<a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Резервні копії</h2>
		<p>
			Щоб збій чи помилка не знищили ваших слів і поступу, ми щоночі робимо резервну копію облікових
			записів, коментарів, повідомлень про помилки й виправлень. Копії зберігаються в Європейському
			Союзі, у закритому сховищі Cloudflare, і кожну ми видаляємо щонайпізніше через 30 днів. Тож те,
			що ви видалили на сайті або попросили видалити, може лишатися в них до 30 днів. Копією ми
			скористаємося, лише якщо дані на сайті буде втрачено чи пошкоджено. Щоб видалений обліковий
			запис після цього не з’явився знову, ми до 30 днів зберігаємо присвоєний йому випадковий номер,
			але без вашого імені й без жодних інших даних.
		</p>

		<h2>Імпорт</h2>
		<p>
			Файл, який ви імпортуєте, читається у вашому браузері й нікуди не надсилається. Ми отримуємо лише
			слова, які зберігаємо, і поступ карток. Слова, яких немає в словнику, надсилаються окремо, без
			решти картки й без жодних відомостей про вас, щоб ми могли додати їх до словника. Слово, яке ви
			вилучили з імпорту, не надсилається.
		</p>

		<h2>Читання свого тексту</h2>
		<p>
			Текст, який ви вставляєте, щоб прочитати, лишається у вашому браузері: ми його не отримуємо. Щоб
			знайти його слова в словнику, сторінка надсилає нам їхній перелік: кожне слово один раз, за
			абеткою. Коли ви натискаєте на слово або наводите на нього вказівник, надсилається це слово і по
			одному слову з кожного боку від нього, щоб пару на кшталт «будь ласка» було прочитано як одне
			ціле. Слова, які ми пропонуємо вивчити, надсилаються ще раз, щоб отримати їхні значення. Нічого з
			цього ми не зберігаємо, зокрема й слів, яких немає в словнику. Якщо ви збережете слово або
			відкриєте його сторінку, це буде так само, як деінде на сайті. Браузер пам’ятає текст, лише доки
			відкрито цю вкладку: повернувшись зі сторінки слова, ви знайдете його на місці.
		</p>

		<h2>Ваше ім’я українською</h2>
		<p>
			Ім’я, яке ви вводите, щоб побачити його українською, лишається у вашому браузері: ми його не
			отримуємо. Озвучує його лише синтезатор мовлення, встановлений на вашому пристрої.
		</p>

		<h2>Запис вашого голосу</h2>
		<p>
			На сторінці слова можна записати свою вимову й порівняти її зі зразком. Мікрофон вмикається
			лише після того, як ви натиснете «Записати», і тільки якщо ви дозволили це браузеру, а
			вимикається, щойно запис закінчено. Запис лишається в пам’яті вашого браузера: ми його не
			отримуємо, не зберігаємо й не оцінюємо, і він зникає, коли ви робите новий запис, закриваєте
			панель запису або залишаєте сторінку.
		</p>

		<h2>Підрахунок відвідувань</h2>
		<p>
			Щоб знати, скільки людей користується сайтом, ми рахуємо показані сторінки й пошукові запити,
			без файлів cookie і без збереження вашої IP-адреси: протягом дня відвідувач — це зашифрований
			код, з якого не можна відновити адресу, і наприкінці дня його видаляємо. Запити до 40 символів
			зберігаються 90 днів, без зв’язку з тим, хто їх зробив. Браузер з увімкненим Do Not Track або
			Global Privacy Control ми не рахуємо.
		</p>
		<p>
			Щоб відрізнити людей від програм, які відкривають сторінки тисячами, сторінка надсилає ще
			один сигнал для підрахунку, щойно на ній хтось є: після першого клацання, дотику, натискання
			клавіші чи гортання або після десяти секунд на екрані. Друга сторінка під час того самого
			відвідування враховується одразу. Сигнал повідомляє лише, що на цій сторінці сталося щось із
			переліченого, а не що саме і не що ви робили. Слова пошукових запитів ми зберігаємо лише з
			таких відвідувань.
		</p>
		<p>
			Коли ми вперше за день зараховуємо відвідувача як людину, що справді перебуває на сторінці,
			до підсумків цього дня додаються ще кілька чисел: країна, яку Cloudflare визначає для запиту,
			телефон це чи комп’ютер, сайт, з якого ви прийшли, — лише його назва, наприклад google.com,
			без адреси сторінки, — і те, чи є першою мовою вашого браузера польська або шведська; жодної
			іншої мови ми не записуємо. Це окремі лічильники: вони не пов’язані ні між собою, ні з вашими
			запитами чи сторінками.
		</p>
		<p>
			Ще ми рахуємо, лише як загальні числа за кожен день і без жодних відомостей про вас, скільки
			завершено раундів на тренажері абетки,
			у граматичних вправах, у вправах на наголос, на правопис і на складання речень, скільки пройдено перевірок за етапами, скільки завершено сеансів
			повторення карток і скільки разів кожну сторінку слова, для якого ще немає значення,
			відкривала людина, а не програма.
		</p>
		<p>
			Якщо у вашому браузері дає збій код самого сайту, ми рахуємо і це, щоб його виправити: вид
			помилки, місце в нашому коді та розділ сайту, наприклад оповідання. Ми не отримуємо ні тексту
			помилки, ні повної адреси сторінки, ні того, що ви вводили, ні жодних відомостей, які вказували б на
			вас. Ці загальні числа зберігаються 400 днів. Так само ми рахуємо збої на нашому сервері: лише
			вид помилки й тип сторінки, наприклад сторінка слова, але не те, яке саме це слово.
		</p>

		<h2>Інші сайти</h2>
		<p>
			Дещо завантажується з інших сайтів, які бачать ваш запит так само, як будь-який сайт: записи
			вимови — з Вікісховища, коли ви натискаєте кнопку відтворення або коли слово
			автоматично озвучує картка чи вправа на наголос (і там, і там звук можна вимкнути) або вправа на правопис, фото профілю на сторінці
			<a href={linkTo('/about')}>Про проєкт</a> — з GitHub, а перевірка,
			яка відрізняє людину від програми, — з Cloudflare (Turnstile). Вона є на сторінці повідомлення про
			помилку, а якщо ви не ввійшли, то й у формах для коментаря, виправлення та нового слова.
		</p>
		<p>
			Сайт працює на Cloudflare, через який проходить кожен запит. Ми не зберігаємо вашу IP-адресу:
			вона потрібна лише на кілька хвилин, щоб обмежити кількість повідомлень поспіль, і для денного
			підрахунку відвідувань.
		</p>
		<p>
			Щоб відрізняти людей від ботів, Cloudflare виконує у вашому браузері коротку перевірку, коли ви
			відкриваєте сторінку. Її результат зберігається у файлі cookie з назвою <code>cf_clearance</code>,
			який може лишатися у вашому браузері до року. Ми не читаємо цей файл і не використовуємо його
			ні для чого іншого.
		</p>
		<p>
			Радіо, яке можна ввімкнути в налаштуваннях, грає просто із сервера станції: коли ви вмикаєте
			станцію, ваш браузер з’єднується з нею, і вона бачить вашу IP-адресу, як будь-який сайт, який
			ви відкриваєте. Доки ви не натиснули «Слухати», жодна станція нічого не отримує.
		</p>

		<h2>Розширення для браузера</h2>
		<p>
			Розширення Небокраю надсилає щось лише тоді, коли ви питаєте про слово: двічі клацаєте його
			або наводите на нього вказівник, тримаючи вибрану клавішу. Надсилається це слово і по одному
			слову з кожного боку від нього, щоб пару на кшталт «будь ласка» було прочитано як одне ціле.
			Сторінку, її адресу чи будь-що інше з прочитаного розширення не надсилає; ці запити не містять
			файлів cookie, ми їх не рахуємо й не зберігаємо. Коли ви натискаєте закладку, щоб зберегти
			слово, цей запит виконується з вашим входом на цьому сайті, так само, як коли ви зберігаєте
			слово тут. Налаштування розширення зберігає ваш браузер.
		</p>
		<p>
			Отримані дані розширення використовує лише для того, щоб показувати й зберігати слова, про які ви
			питаєте. Ми нічого не продаємо, не передаємо іншим і не використовуємо для реклами.
			Використання ваших даних відповідає правилам Chrome Web Store щодо даних користувачів, зокрема
			вимогам про обмежене використання.
		</p>

		<h2>Запитання</h2>
		<p>Пишіть на <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
	{:else}
		<p class="lead">
			Nebokrai has no ads and no third-party trackers; we count visits ourselves, anonymously.
			Cookies are used only for logging in, for your settings, to remember the last site update
			you saw and to tell people from bots.
		</p>

		<h2>Saved words and your account</h2>
		<p>
			Saved words, and the lists you sort them into, are kept in your browser. If you log in with
			Google or GitHub, we store that service’s id for you, your name, your saved words and
			which of their meanings you are learning, which line of our own stories, poems and texts you saved a word from, the names you give your lists, which words you have exported, your flashcard reviews, your placement
			test result, how well you know each letter of the alphabet, which stories you have marked as
			read, which first phrases, dialogues, topics, numbers and sets of sentences you have practised and when, your best result in each stage check, your last answer to
			each question of the stress practice, and the days you practised on, so that they follow
			you to every device. We do not ask for your email address and never see your password. “Delete account” in the settings removes all of it at once. To know how many people keep learning, we count how
			many accounts reviewed flashcards, saved words or made progress such as the placement test in
			the last day, week and month: totals only, naming no account.
		</p>
		<p>
			So that flashcards work without a connection, your browser also keeps the cards you will need
			in the coming days, and what your saved words mean. For the same reason it keeps the text of the phrases, dialogues and words by
			topic once you have opened any of them, and the computer voice of the phrases and dialogues you opened or downloaded. If you are logged out before your answers have reached your account, those
			answers stay in this browser, shown to no one, until you log in to the same account again. So
			does a change to your saved words that has not reached it. A placement test you have not
			finished stays in this browser for up to two weeks, so that you can go on with it. The words
			you misspell in the spelling practice stay in this browser only.
		</p>

		<h2>Sharing a list by link</h2>
		<p>
			When you share a list, its name and its words are inside the link itself. Sharing sends us
			nothing: we do not keep the link, and do not know that you shared the list. Anyone with the link
			can see the name and the words, but not who made the list, unless you put your own name in the
			list’s name. Because the list is inside the link, a link you have sent cannot be switched off: it
			works even after you delete the list or your account. When someone opens the link, the page sends
			us the words, but not the list’s name, to look up their meanings and recordings; we do not keep
			these words.
		</p>

		<h2 id="delete-account">Deleting your account</h2>
		<p>
			You can delete your Nebokrai account yourself at any time, in any browser.
		</p>
		<ol>
			<li>Open nebokrai.app and log in with the Google or GitHub account you use here.</li>
			<li>Open Settings.</li>
			<li>Press “Delete account” at the bottom and confirm.</li>
		</ol>
		<p>
			This deletes your name, the link to Google or GitHub, your saved words and lists, your
			flashcard reviews and all other progress in the account at once. Cloudflare, which runs our
			database, keeps recovery copies of it for up to 30 days, and so do we (see Backups below);
			after that the data is gone from those too. Corrections you sent stay, without your name or the link to your account; one
			already in the dictionary is explained under Corrections below. Comments and reports are not
			tied to an account, so they stay. To have one removed,
			or if you cannot log in, write to <a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Reports</h2>
		<p>
			A report you send is stored with the word or search it is about, the page you came from, your
			language and keyboard settings and your browser’s name and version, so that we can find the
			problem. Your email address is stored only if you give it, and is deleted once the report is
			closed.
		</p>

		<h2>Corrections</h2>
		<p>
			A correction or a new word you suggest is stored with the word it is about, your explanation,
			the language you use the site in and, if you give them, your name and that you are a native
			speaker. If you are logged in, we also keep which account sent it. When you delete your account,
			the correction stays, but without its link to the account and without your name. If it has already
			been added to the dictionary with your name as the credit, the credit stays; to have it removed,
			write to <a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Comments</h2>
		<p>
			A comment under a grammar page is shown to everyone as soon as you send it. We keep only its
			text, the name you give (if any), the page and the time, not your IP address or your account,
			so deleting your account does not remove it. To have a comment of yours taken down, write to
			<a href="mailto:{EMAIL}">{EMAIL}</a>.
		</p>

		<h2>Backups</h2>
		<p>
			So that a fault or a mistake cannot wipe out your words and progress, we make a backup every
			night of the accounts, comments, reports and corrections. The backups are kept in the European
			Union, in private storage at Cloudflare, and each is deleted within 30 days. Something you
			deleted on the site, or asked us to delete, can therefore remain in them for up to 30 days. We
			use a backup only if the data on the site is lost or damaged. So that a deleted account does not
			come back when we do, we keep its random number for up to 30 days, without your name or anything else.
		</p>

		<h2>Importing</h2>
		<p>
			A file you import is read in your browser and is not sent anywhere. We receive only the words
			to save and the progress of their cards. Words the dictionary does not have are sent on their
			own, without the rest of the card and without anything about you, so that we can add them to
			the dictionary. A word you leave out of the import is not sent.
		</p>

		<h2>Reading your own text</h2>
		<p>
			A text you paste to read stays in your browser: we never receive it. To look its words up, the
			page sends us a list of them, each once and in alphabetical order. When you press a word, or rest
			the mouse on it, that word and the word on each side of it are sent, so that a pair such as
			<span lang="uk">будь ласка</span> is read as one. The words offered for learning are sent once more, for their meanings. We
			keep none of this, nor the words the dictionary lacks. Saving a word or opening its page works as
			it does anywhere else on the site. Your browser keeps the text for as long as this tab is open, so
			that it is still there when you come back from a word’s page.
		</p>

		<h2>Your name in Ukrainian</h2>
		<p>
			A name you type to see it in Ukrainian stays in your browser: we never receive it. It is read
			aloud only by a voice installed on your device.
		</p>

		<h2>Recording your voice</h2>
		<p>
			On a word’s page you can record yourself and compare it with the speaker. The microphone is
			on only after you press Record and your browser has your permission, and goes off as soon as
			the recording ends. The recording stays in your browser’s memory: we do not receive, store or
			score it, and it is gone when you record again, close the recorder or leave the page.
		</p>

		<h2>Counting visits</h2>
		<p>
			To know how many people use the site, we count the pages shown and the searches made, without
			a cookie and without storing your IP address: for one day a visitor is a scrambled code that
			cannot be turned back into an address, and it is deleted when the day ends. Searches of up to
			40 characters are kept for 90 days, with nothing that says who made them. A browser set to Do
			Not Track or Global Privacy Control is not counted.
		</p>
		<p>
			To tell people from programs that open pages by the thousand, a page also sends one more
			count once someone is there: at the first click, tap, key or scroll, or after ten seconds in
			view. A second page in the same visit counts at once. The count says only that this happened
			on that page, not which it was or what you did. The words of a search are kept only from such
			visits.
		</p>
		<p>
			The first time on a day that a visitor is counted as someone who is there, a few more numbers
			go up in that day’s totals: the country Cloudflare names for the request, whether it came from
			a phone or a desktop, the site that sent you here, by its name only (google.com, say), never
			the address of the page, and whether your browser’s first language is Polish or Swedish; no
			other language is noted. They are separate tallies, tied neither to each other nor to your
			searches or pages.
		</p>
		<p>
			We also count, as totals for each day with nothing about you: rounds of the alphabet trainer,
			of grammar, stress, spelling and sentence practice finished, stage checks finished, flashcard sessions finished, and how often each word page
			that has no meaning yet is opened by someone who is there.
		</p>
		<p>
			When the site’s own script fails in your browser, we count that too, so that we can mend it:
			the kind of error, the place in our code and the part of the site, such as stories. We do not
			receive the error’s message, the full address of the page, anything you typed, or anything
			that says who you are. These totals are kept for 400 days. Failures on our server are counted
			the same way: only the kind of error and the type of page, such as a word’s page, but not which word.
		</p>

		<h2>Other sites</h2>
		<p>
			Three things are loaded from other sites, which see the request as any site would: recordings
			come from Wikimedia Commons when you press play, or when a flashcard or the stress practice
			plays a word by itself (both can be turned off), or in the spelling practice, the profile picture on the
			<a href={linkTo('/about')}>About</a> page comes from GitHub, and the check that
			tells a person from a program comes from Cloudflare (Turnstile). That check is on the report page, and on
			the forms for a comment, a correction or a new word when you are not logged in.
		</p>
		<p>
			The site runs on Cloudflare, which every request passes through. We do not store your IP
			address: it is used only for a few minutes, to limit how many reports can be sent in a row, and
			for the day’s visit count.
		</p>
		<p>
			To tell people from bots, Cloudflare runs a short check in your browser when you open a page.
			It keeps the result in a cookie called <code>cf_clearance</code>, which can stay in your
			browser for up to a year. We do not read this cookie or use it for anything else.
		</p>
		<p>
			The radio you can switch on in the settings plays straight from each station’s server: when
			you start a station, your browser connects to it, and it sees your IP address as any site you
			visit does. Until you press Play, no station hears from you.
		</p>

		<h2>The browser extension</h2>
		<p>
			The Nebokrai extension sends something only when you ask about a word, by double-clicking it
			or by holding the key you chose with the pointer on it: that word and the word on each side
			of it, so that a pair such as <span lang="uk">будь ласка</span> is read as one. It does not send the page, its
			address or anything else you read; these requests carry no cookie, and we neither count nor
			store them. When you press the bookmark to save a word, that request is made with your
			login on this site, just as when you save a word here. The extension’s settings are kept by
			your browser.
		</p>
		<p>
			The extension uses what it receives only to show and save the words you ask about. Nothing is
			sold, passed on or used for advertising. Its use of your data follows the Chrome Web Store
			User Data Policy, including the Limited Use requirements.
		</p>

		<h2>Questions</h2>
		<p>Email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
	{/if}
</TextPage>
