<!-- Text from docs/sources-and-licences.md. The per-item credits it describes
     (Wiktionary, Tatoeba and Commons links) are on each word's Details page.
     The radio stations are named from the player's own list, so the two
     cannot differ. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { SOURCE_URL } from '#lib/index.ts';
	import { STATIONS } from '#lib/radio.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<TextPage title={m.pageTitle.sources} description={m.meta.sources}>
	<!-- In Ukrainian since 2026-12-21: until then the page stayed in English as
	     the licences' own wording, and a reader who came by the Ukrainian
	     footer's «Джерела» met a page they might not read. The licences' names
	     and VESUM's citation keep the wording their authors give them. -->
	{#if settings.lang === 'uk'}
		<p class="lead">
			Небокрай зібрано з відкритих даних, які створили волонтери. Дякуємо кожному з них.
		</p>
		<!-- Назви ліцензій і цитування ВЕСУМ лишаються такими, як їх подають автори -->

		<h2>Звідки взято словник</h2>

		<dl>
			<dt>Слова, значення, вимова й таблиці відмінювання</dt>
			<dd>
				<a href="https://en.wiktionary.org/">Вікісловник</a> (англійський), вільний словник, з якого дані
				видобуто за допомогою <a href="https://github.com/tatuylonen/wiktextract">Wiktextract</a> і
				опубліковано на <a href="https://kaikki.org/">kaikki.org</a>. Доступний за ліцензією
				<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">Creative Commons Attribution-ShareAlike 4.0</a>.
				Авторів кожної статті видно в історії її сторінки у Вікісловнику.
				Близько п’ятдесяти поширених скорочень, яких у Вікісловнику немає (км, англ., ЗМІ), написано для
				Небокраю; вони мають ту саму ліцензію, а на їхніх сторінках джерелом зазначено Небокрай. Те
				саме стосується близько 4100 поширених слів, для яких у Вікісловнику ще немає статті: їхні англійські
				значення написано для Небокраю, а якщо значення ще не перевірила людина, на сторінці це зазначено. Близько
				13 000 слів, для яких там ще немає статті, показано зі значеннями, які Вікісловник дає їм у таблицях
				перекладів англійських слів (шериф — під «sheriff»); на їхніх сторінках це зазначено й дано посилання на
				пошук, що перелічує ці англійські сторінки.
				Ще близько 700 слів, яких немає ні там, ні там, беруть значення з англійських слів у таблицях
				перекладів <a href="https://uk.wiktionary.org/">українського Вікісловника</a> (мурал — «mural»),
				за тією ж ліцензією; на їхніх сторінках це зазначено й дано посилання на сторінку українського Вікісловника,
				в історії якої видно авторів. Більше з тих сторінок нічого не взято.
			</dd>

			<dt>Аудіозаписи</dt>
			<dd>
				Розміщено на <a href="https://commons.wikimedia.org/">Вікісховищі</a>. Кожен запис має свого
				автора й ліцензію, зазначені на його сторінці у Вікісховищі. Літери на
				<a href={linkTo('/alphabet')}>сторінці абетки</a> читає
				<a href="https://commons.wikimedia.org/wiki/Category:Ukrainian_pronunciation_of_letters_by_a_young_male_uploaded_by_Tabrus">Tabrus</a>
				(<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">CC BY-SA 4.0</a>); сайт
				відтворює копії, обрізані до самої літери й очищені від шуму, за тією ж ліцензією.
				Народні казки, казки Франка й Коцюбинського, сучасні тексти, діалоги, речення вправи «Послухайте й доповніть», відповіді з розділу про переїзд до України, а також перші фрази й числа, запису яких немає, читає комп’ютерний голос: модель
				<a href="https://huggingface.co/rhasspy/piper-voices" lang="en">ukrainian_tts для Piper</a>, навчена на записах,
				переданих у суспільне надбання (<a href="https://creativecommons.org/publicdomain/zero/1.0/" lang="en">CC0</a>).
			</dd>

			<dt>Приклади речень</dt>
			<dd>
				<a href="https://tatoeba.org/">Tatoeba</a>, за ліцензією
				<a href="https://creativecommons.org/licenses/by/2.0/fr/" lang="en">Creative Commons Attribution 2.0 France</a>.
				На сторінці кожного речення в Tatoeba названо його автора. Речення дібрано за автоматичною оцінкою
				того, наскільки природно вони звучать. Де всі речення до слова мали помилки, кілька з них
				показано виправленими: такі позначено «виправлено», і ця позначка показує оригінал із Tatoeba.
				Для поширених слів, до яких у Tatoeba немає вдалого речення, приклади написано для Небокраю: під ними
				стоїть «Джерело: Небокрай», а ліцензія в них та сама, що й у словника:
				<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">CC BY-SA 4.0</a>.
			</dd>

			<dt>Оповідання</dt>
			<dd>
				29 текстів у розділі <a href={linkTo('/read')}>«Оповідання»</a> — це українські оповідання
				<a href="https://storybookscanada.ca/">Storybooks Canada</a> (Global Storybooks) за ліцензіями
				<a href="https://creativecommons.org/licenses/by/3.0/" lang="en">CC BY 3.0</a> або
				<a href="https://creativecommons.org/licenses/by/4.0/" lang="en">CC BY 4.0</a>; ті, що мають
				некомерційну ліцензію, не взято. На сторінці кожного оповідання названо автора,
				перекладача й читця, а також подано посилання на джерело й ліцензію. Небокрай додав наголоси,
				поділив сторінки на речення й виправив кілька описок. Ще дванадцять текстів узято з «Баю-баю», читанки для маленьких дітей, яку
				уклав О. Білоусенко (Олександр Лотоцький) і яку видано в Києві 1918 року; вона є суспільним надбанням, а
				її текст подають
				<a href="https://uk.wikisource.org/wiki/%D0%86%D0%BD%D0%B4%D0%B5%D0%BA%D1%81:%D0%91%D0%B0%D1%8E-%D0%B1%D0%B0%D1%8E_(1918).djvu">українські Вікіджерела</a>.
				Десять казок написали Михайло Коцюбинський (<a href="https://uk.wikisource.org/wiki/%D0%9F%27%D1%8F%D1%82%D1%8C_%D0%BA%D0%B0%D0%B7%D0%BE%D1%87%D0%BE%D0%BA">п’ять казочок</a>) та Іван Франко
				(п’ять казок зі збірки <a href="https://uk.wikisource.org/wiki/%D0%A2%D0%B2%D0%BE%D1%80%D0%B8_%28%D0%A4%D1%80%D0%B0%D0%BD%D0%BA%D0%BE%2C_1956%E2%80%931962%29/7">«Коли ще звірі говорили»</a>); їхні твори теж є суспільним
				надбанням, а тексти взято з Вікіджерел. Небокрай подав усі ці казки сучасним правописом, місцями
				скоротив, замінив слова, яких уже не вживають, і переклав англійською.
				Двадцять два оповідання про Олю та її сусідів Небокрай написав сам. Їхня ліцензія —
				<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">CC BY-SA 4.0</a>.
			</dd>

			<dt>Вірші</dt>
			<dd>
				<a href={linkTo('/poems')}>Вірші</a> Тараса Шевченка, Лесі Українки, Івана Франка, Павла Грабовського, Олександра
				Олеся й Богдана Лепкого є суспільним надбанням. Їхні тексти взято з книжок 1876–1922 років, скани яких подають українські
				Вікіджерела; на сторінці кожного вірша названо книжку й подано посилання на неї. Небокрай подав вірші
				сучасним правописом, додав наголоси, англійський переклад і пояснення слів.
				Вірш Павла Тичини <a href={linkTo('/poems/groves')}>«Гаї шумлять...»</a> досі захищений авторським правом. Його
				взято без змін із порталу <a href="https://posestry.eu/chitalniy-zal/statya/gai-shumlyat">posestry.eu</a>, який поширює свої тексти на умовах ліцензії
				<a href="https://creativecommons.org/licenses/by-nc-nd/3.0/pl/" rel="license">CC BY-NC-ND 3.0 PL</a>.
			</dd>

			<dt>Сучасні тексти</dt>
			<dd>
				<a href={linkTo('/modern-texts')}>Сучасні тексти</a> взято з
				<a href="https://github.com/grammarly/ua-gec">UA-GEC</a>, корпусу текстів, які передали волонтери й
				виправили коректори (автори корпусу — Олексій Сивокон, Олена Нагорна, Павло Кучмійчук і Анастасія Осідач,
				Grammarly), за ліцензією <a href="https://creativecommons.org/licenses/by/4.0/deed.uk" rel="license">CC BY 4.0</a>.
				Небокрай виправив ще кілька помилок, місцями скоротив тексти, додав наголоси, англійський переклад і пояснення слів.
			</dd>

			<dt>Частотність слів</dt>
			<dd>
				<a href="https://github.com/hermitdave/FrequencyWords">FrequencyWords</a> Герміта Дейва
				(<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">CC BY-SA 4.0</a>), на
				основі субтитрів до фільмів і телепередач з <a href="https://www.opensubtitles.org/">OpenSubtitles</a>,
				зібраних у корпусі <a href="https://opus.nlpl.eu/">OPUS</a>.
			</dd>

			<dt>Розпізнавання форм, яких немає у Вікісловнику, слів поза літературною нормою й форм слів без статті</dt>
			<dd>
				<!-- Як просить цитувати README ВЕСУМ; версія — DICT_UK_VERSION у data/import_vesum.py -->
				<span lang="en">Rysin, A., Starko, V. Large Electronic Dictionary of Ukrainian (VESUM). Version 6.8.6.
				2005–2026. Available
				at:</span> <a href="https://vesum.nlp.net.ua/">https://vesum.nlp.net.ua/</a>
			</dd>
			<dd>
				Автори — Андрій Рисін, Василь Старко й команда БрУК; дані опубліковано на
				<a href="https://github.com/brown-uk/dict_uk">brown-uk/dict_uk</a> за ліцензією
				<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" lang="en">Creative Commons Attribution-NonCommercial-ShareAlike 4.0</a>.
				Небокрай читає список слів, опублікований з випуском 6.8.6. Українські слова, які пропонуються
				замість російського слова чи суржику («митниця» замість «таможня»), узято зі списку
				спотворених слів того самого проєкту станом на листопад 2026 року; ті кілька, що додав сам
				Небокрай («дах» замість «криша»), мають ліцензію словника. Слово, яке знає ВЕСУМ, але не
				знає словник (книжечка), має сторінку з таблицею форм із ВЕСУМ і без значення, а стаття,
				написана для Небокраю без власних форм, позичає таблицю у ВЕСУМ; на обох сторінках це зазначено
				під таблицею.
			</dd>
		</dl>

		<h2>Фонові світлини</h2>
		<p>
			Дві світлини, які можна вибрати тлом у налаштуваннях, —
			<a href="https://unsplash.com/photos/Y4aVJso5J_c">поле жовтих квітів під синім небом</a>
			Ігоря Карімова на Unsplash (<a href="https://unsplash.com/license" lang="en">Unsplash Licence</a>) і
			<a href="https://www.pexels.com/photo/28041738/">зелений пагорб з деревами в тумані</a>
			авторства neslihan на Pexels (<a href="https://www.pexels.com/license/" lang="en">Pexels Licence</a>).
		</p>

		<h2>Логотипи фондів</h2>
		<p>
			Логотипи на сторінці <a href={linkTo('/support')}>«Підтримати Україну»</a> належать організаціям, які вони
			позначають. Кожен узято з власного сайту організації й показано лише для того, щоб було видно,
			чиє це посилання. Жодна з наведених вище ліцензій на них не поширюється.
		</p>

		<h2>Банер збору</h2>
		<p>
			Зображення в банері під заголовком сайту — це зображення кампанії
			<a href="https://auroraaid.eu/volt4victory/">Volt 4 Victory</a>, збору Aurora Frontline Aid.
			Воно належить їм, завантажується з нашого сайту й показане лише для того, щоб було видно, чия це
			кампанія. Жодна з наведених вище ліцензій на нього не поширюється.
		</p>

		<h2>Значки навчальних ресурсів</h2>
		<p>
			Невеликі значки на сторінці <a href={linkTo('/resources')}>«Ресурси»</a> належать сайтам, які вони
			позначають. Кожен один раз узято з власного значка сайту й завантажується з нашого, тож ваш браузер
			нічого в тих сайтів не запитує. Вони показані лише для того, щоб було видно, чиє це посилання, і
			жодна з наведених вище ліцензій на них не поширюється.
		</p>

		<h2>Значки способів підтримки</h2>
		<p>
			Значки в меню пожертв на сторінці <a href={linkTo('/about')}>«Про проєкт»</a> належать Ko-fi, Liberapay і
			GitHub. Значки Liberapay і GitHub — ті самі, що й на їхніх сайтах; значок Ko-fi — чашка з
			сердечком із набору наліпок Sammy Doo, який Ko-fi дає своїм авторам. Усі вони завантажуються з нашого сайту й
			показані лише для того, щоб було видно, чиє це посилання; жодна з наведених вище ліцензій на них
			не поширюється.
		</p>

		<h2>Шрифт</h2>
		<p>
			Заголовки, приклади речень і текстові сторінки набрано шрифтом
			<a href="https://mincult.gov.ua/zakon/">«Закон»</a>, національним шрифтом України, який створили
			Олексій Чекаль, Геннадій Заречнюк, Дмитро Растворцев і Андрій Шевченко для Міністерства культури
			України, що дає його у вільне користування всім. Він завантажується з нашого сайту, тож ваш браузер не
			звертається по нього до жодного сервісу шрифтів.
		</p>
		<p>
			Рукописні літери на <a href={linkTo('/alphabet')}>сторінці абетки</a> намальовано спеціально для Небокраю за
			зразком шкільних прописів.
		</p>

		<h2>Радіо</h2>
		<p>
			Радіо, яке можна ввімкнути в налаштуваннях, грає українські станції:
			{#each STATIONS as station, i (station.id)}
				{#if i}{i === STATIONS.length - 1 ? ' і ' : ', '}{/if}<a href={station.home}>{station.name}</a
				>{/each}. Кожен потік належить станції й іде просто з її сервера до вашого браузера; Небокрай
			нічого не зберігає й не ретранслює. Програми, а також реклама в них належать станціям, і Небокрай
			нічого на них не заробляє. Назва пісні — це власний текст станції: те, що вона надсилає разом із
			потоком, або те, що показує її власний плеєр. Рухомі смужки, які показують, що станція в ефірі,
			повторюють анімацію Сема Герберта
			(<a href="https://github.com/SamHerbert/SVG-Loaders">SVG Loaders</a>,
			<a href="https://github.com/SamHerbert/SVG-Loaders/blob/master/LICENSE.md" lang="en">MIT licence</a>).
		</p>

		<p>
			Шестірня, що відкриває налаштування тижневої мети, — це значок «settings» з
			<a href="https://lucide.dev/">Lucide</a>
			(<a href="https://github.com/lucide-icons/lucide/blob/main/LICENSE" lang="en">ISC licence</a>).
			Інші контурні значки сайту намальовано для нього.
		</p>

		<p>
			Символи на обкладинках оповідань узято з <a href="https://game-icons.net/" lang="en">Game-icons.net</a>
			(<a href="https://creativecommons.org/licenses/by/3.0/" lang="en">CC BY 3.0</a>), їхні автори —
			<span lang="en">Delapouite, Lorc, Skoll, Caro Asercion</span> і <span lang="en">Quoting</span>. Крокодила й гіпопотама взято з
			<a href="https://github.com/microsoft/fluentui-emoji" lang="en">Fluent Emoji</a> компанії Microsoft
			(<a href="https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE">ліцензія MIT</a>).
			Небокрай змінив їхні кольори й додав тло.
		</p>

		<h2>Як використовувати наші дані</h2>
		<p>
			Дані словника, показані на цьому сайті, крім ВЕСУМ, доступні за ліцензією
			<a href="https://creativecommons.org/licenses/by-sa/4.0/" lang="en">CC BY-SA 4.0</a>. Їх можна
			копіювати й змінювати, якщо ви зазначаєте авторство й поширюєте свою версію за тією самою
			ліцензією. Дані ВЕСУМ мають власну ліцензію,
			<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" lang="en">CC BY-NC-SA 4.0</a>: їх
			теж можна копіювати й змінювати з тим самим зазначенням авторства й поширенням на тих самих
			умовах, але не для комерційного використання.
		</p>
		<p>Небокрай — некомерційний проєкт.</p>

		<h2>Код сайту</h2>
		<p>
			Код сайту — вільне програмне забезпечення за ліцензією
			<a href="https://www.gnu.org/licenses/agpl-3.0.html" lang="en">GNU Affero General Public License</a>
			версії 3 або новішої; його опубліковано <a href={SOURCE_URL}>на GitHub</a>. Дані, шрифти, світлини
			й логотипи мають ліцензії, названі на цій сторінці.
		</p>

		<h2>Знайшли помилку?</h2>
		<p>
			Більшість помилок походить із джерел. Ви можете <a href={linkTo('/report')}>повідомити про помилку</a>, а
			багато помилок можна виправити просто у Вікісловнику чи Tatoeba, і тоді вони виправляться для
			всіх.
		</p>
	{:else}
		<p class="lead">
			Nebokrai is built from open data made by volunteers. Thank you to all of them.
		</p>

		<h2>Where the dictionary comes from</h2>

		<dl>
			<dt>Words, meanings, pronunciation and inflection tables</dt>
			<dd>
				<a href="https://en.wiktionary.org/">Wiktionary</a>, the free dictionary, extracted with
				<a href="https://github.com/tatuylonen/wiktextract">Wiktextract</a> and published by
				<a href="https://kaikki.org/">kaikki.org</a>. Available under the
				<a href="https://creativecommons.org/licenses/by-sa/4.0/">Creative Commons Attribution-ShareAlike 4.0</a>
				licence. The authors of each entry are listed in its Wiktionary page history.
				About fifty common abbreviations that Wiktionary has no page for (<span lang="uk">км</span>,
				<span lang="uk">англ.</span>, <span lang="uk">ЗМІ</span>) were written for Nebokrai and are
				under the same licence; their pages name Nebokrai as the source. So do about 4,100
				common words Wiktionary has no page for yet, whose English meanings were written for Nebokrai;
				a page says when no person has checked its meaning yet. About 13,000 words that have
				no entry there yet are shown with the meanings Wiktionary gives them in the translation tables
				of English words (<span lang="uk">шериф</span> under “sheriff”); their pages say so and link to
				a search that lists those English pages.
				About 700 more, which are in neither place, take their meanings from the English in the translation
				tables of <a href="https://uk.wiktionary.org/">Ukrainian Wiktionary</a>
				(<span lang="uk">мурал</span>, “mural”), under the same licence; their pages say so and link
				to the Ukrainian Wiktionary page, whose history lists its authors. Nothing else is taken from
				those pages.
			</dd>

			<dt>Audio recordings</dt>
			<dd>
				Hosted by <a href="https://commons.wikimedia.org/">Wikimedia Commons</a>. Each recording has
				its own author and licence, shown on its Commons page. The letters on the
				<a href={linkTo('/alphabet')}>alphabet page</a> are read by
				<a href="https://commons.wikimedia.org/wiki/Category:Ukrainian_pronunciation_of_letters_by_a_young_male_uploaded_by_Tabrus">Tabrus</a>
				(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>); the site plays
				copies cut down to the letter and cleaned of noise, under the same licence.
				The folk tales, the tales by Franko and Kotsiubynsky, the modern texts, the dialogues, the sentences of “Listen and fill in”, the replies in “Moving to Ukraine”, and the first phrases and numbers that have no
				recording, are read by a computer voice:
				<a href="https://huggingface.co/rhasspy/piper-voices">ukrainian_tts for Piper</a>, trained on recordings
				given to the public domain (<a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>).
			</dd>

			<dt>Example sentences</dt>
			<dd>
				<a href="https://tatoeba.org/">Tatoeba</a>, available under the
				<a href="https://creativecommons.org/licenses/by/2.0/fr/">Creative Commons Attribution 2.0 France</a>
				licence. Each sentence’s Tatoeba page names its author. Sentences are chosen by an automated rating
				of how natural they sound. Where a word's only sentences had mistakes, a few are shown corrected:
				those are marked “edited”, and the mark shows Tatoeba’s original. For common words that Tatoeba has no
				fitting sentence for, the examples were written for Nebokrai: they are marked “Written by Nebokrai” and
				have the dictionary’s own licence,
				<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
			</dd>

			<dt>Stories</dt>
			<dd>
				29 of the stories on <a href={linkTo('/read')}>Stories</a> are the Ukrainian stories of
				<a href="https://storybookscanada.ca/">Storybooks Canada</a> (Global Storybooks) that are under
				<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a> or
				<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; those under a non-commercial
				licence are left out. Each story’s page names its writer, translator and reader and links
				its source and licence. Nebokrai added the stress marks, split the pages into sentences and corrected a few slips. Twelve more
				are from «<span lang="uk">Баю-баю</span>», a reader for small children compiled by
				<span lang="uk">О. Білоусенко</span> (Oleksandr Lototsky) and
				published in Kyiv in 1918, which is in the public domain, as
				<a href="https://uk.wikisource.org/wiki/%D0%86%D0%BD%D0%B4%D0%B5%D0%BA%D1%81:%D0%91%D0%B0%D1%8E-%D0%B1%D0%B0%D1%8E_(1918).djvu">Ukrainian Wikisource</a>
				has it. Ten tales are by two classic writers, also in the public domain and from Wikisource:
				<a href="https://uk.wikisource.org/wiki/%D0%9F%27%D1%8F%D1%82%D1%8C_%D0%BA%D0%B0%D0%B7%D0%BE%D1%87%D0%BE%D0%BA">five very short ones</a> by Mykhailo Kotsiubynsky and five by Ivan Franko from
				<a href="https://uk.wikisource.org/wiki/%D0%A2%D0%B2%D0%BE%D1%80%D0%B8_%28%D0%A4%D1%80%D0%B0%D0%BD%D0%BA%D0%BE%2C_1956%E2%80%931962%29/7">«<span lang="uk">Коли ще звірі говорили</span>»</a> (When the Animals Still Talked).
				Nebokrai put all these tales into today’s spelling, shortened them in places, replaced words no longer in
				use, and translated them into English.
				The twenty-two stories about Olia and her neighbours are Nebokrai’s own, under
				<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.
			</dd>

			<dt>Poems</dt>
			<dd>
				The <a href={linkTo('/poems')}>poems</a> by Taras Shevchenko, Lesya Ukrainka, Ivan Franko, Pavlo
				Hrabovskyi, Oleksandr Oles and Bohdan Lepky are in the public domain. Their texts are from books printed between 1876 and 1922 whose scans are on
				Ukrainian Wikisource; each poem’s page names its book and links to it. Nebokrai put the poems into today’s
				spelling and added the stress marks, the English and the notes on the words.
				<a href={linkTo('/poems/groves')} lang="uk">«Гаї шумлять...»</a> by Pavlo Tychyna is still in copyright. It is
				from <a href="https://posestry.eu/chitalniy-zal/statya/gai-shumlyat">posestry.eu</a>, unchanged: that portal publishes its texts under the
				<a href="https://creativecommons.org/licenses/by-nc-nd/3.0/pl/" rel="license">CC BY-NC-ND 3.0 PL licence</a>.
			</dd>

			<dt>Modern texts</dt>
			<dd>
				The <a href={linkTo('/modern-texts')}>modern texts</a> are from
				<a href="https://github.com/grammarly/ua-gec">UA-GEC</a>, a corpus of texts given by volunteers and corrected by
				proofreaders (by Oleksiy Syvokon, Olena Nahorna, Pavlo Kuchmiichuk and Nastasiia Osidach, Grammarly), under the
				<a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0 licence</a>. Nebokrai corrected a
				few more mistakes, shortened the texts in places, and added the stress marks, the English and the notes on the
				words.
			</dd>

			<dt>Word frequency</dt>
			<dd>
				<a href="https://github.com/hermitdave/FrequencyWords">FrequencyWords</a> by Hermit Dave
				(<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>), based on film
				and television subtitles from <a href="https://www.opensubtitles.org/">OpenSubtitles</a>
				collected in the <a href="https://opus.nlpl.eu/">OPUS</a> corpus.
			</dd>

			<dt>Recognising word forms missing from Wiktionary, words that are not standard Ukrainian, and the forms of words with no entry</dt>
			<dd>
				<!-- Worded as VESUM's README asks to be cited. The version is the dict_uk
				     release vesum.db is built from: DICT_UK_VERSION in data/import_vesum.py. -->
				Rysin, A., Starko, V. Large Electronic Dictionary of Ukrainian (VESUM). Version 6.8.6.
				2005–2026. Available
				at: <a href="https://vesum.nlp.net.ua/">https://vesum.nlp.net.ua/</a>
			</dd>
			<dd>
				By Andriy Rysin, Vasyl Starko and the BrUK team, with the data published at
				<a href="https://github.com/brown-uk/dict_uk">brown-uk/dict_uk</a> under the
				<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">Creative Commons Attribution-NonCommercial-ShareAlike 4.0</a>
				licence. Nebokrai reads the word list published with release 6.8.6. The
				Ukrainian words offered instead of a Russian word or surzhyk (<span lang="uk">митниця</span> for
				<span lang="uk">таможня</span>) come from the same project’s list of distorted words, as of
				November 2026; the few Nebokrai adds itself (<span lang="uk">дах</span> for
				<span lang="uk">криша</span>) are under the dictionary’s licence. A word VESUM knows and
				the dictionary does not (<span lang="uk">книжечка</span>) has a page with VESUM’s table of its
				forms and no meaning, and an entry written for Nebokrai with no forms of its own borrows
				VESUM’s table; both pages say so under the table.
			</dd>
		</dl>

		<h2>Background photos</h2>
		<p>
			The two photos you can choose as a background in the settings are
			<a href="https://unsplash.com/photos/Y4aVJso5J_c">a field of yellow flowers under a blue sky</a>
			by Igor Karimov on Unsplash (<a href="https://unsplash.com/license">Unsplash Licence</a>) and
			<a href="https://www.pexels.com/photo/28041738/">a green hill with trees and fog</a>
			by neslihan on Pexels (<a href="https://www.pexels.com/license/">Pexels Licence</a>).
		</p>

		<h2>Logos of the funds</h2>
		<p>
			The logos on the <a href={linkTo('/support')}>Support Ukraine</a> page belong to the organisations they
			stand for. Each was taken from that organisation’s own site and is shown only to say whose link
			it is. None of the licences above covers them.
		</p>

		<h2>The fundraiser banner</h2>
		<p>
			The picture in the banner under the header is the campaign image of
			<a href="https://auroraaid.eu/volt4victory/">Volt 4 Victory</a>, a fundraiser by Aurora
			Frontline Aid. It belongs to them, is served from here and is shown only to say whose
			campaign it is. None of the licences above covers it.
		</p>

		<h2>Icons of learning resources</h2>
		<p>
			The small icons on the <a href={linkTo('/resources')}>Resources</a> page belong to the sites they stand
			for. Each was taken once from that site’s own icon and is served from here, so your browser
			asks none of them for anything. They are shown only to say whose link it is, and none of the
			licences above covers them.
		</p>

		<h2>Icons of ways to donate</h2>
		<p>
			The icons in the donation menu on the <a href={linkTo('/about')}>About</a> page belong to Ko-fi,
			Liberapay and GitHub. Liberapay’s and GitHub’s are the marks their own sites serve; Ko-fi’s is
			the heart cup from the sticker set by Sammy Doo that Ko-fi gives its creators. All are served
			from here and shown only to say whose link it is, and none of the licences above covers them.
		</p>

		<h2>Typeface</h2>
		<p>
			Titles, example sentences and pages of text are set in
			<a href="https://mincult.gov.ua/zakon/">Zakon</a>, Ukraine’s national typeface, made by Oleksii
			Chekal, Hennadii Zarechniuk, Dmytro Rastvortsev and Andrii Shevchenko for the Ministry of Culture
			of Ukraine, which gives it for free use by anyone. It is served from here, so your browser asks
			no font service for it.
		</p>
		<p>
			The handwritten letters on the <a href={linkTo('/alphabet')}>alphabet page</a> were drawn for Nebokrai, in the
			shapes that school copybooks teach.
		</p>

		<h2>Radio</h2>
		<p>
			The radio you can switch on in the settings plays Ukrainian stations:
			{#each STATIONS as station, i (station.id)}
				{#if i}{i === STATIONS.length - 1 ? ' and ' : ', '}{/if}<a href={station.home} lang="uk">{station.name}</a
				>{/each}. Each stream is the station’s own and comes straight from the station’s server to your
			browser; Nebokrai stores and re-broadcasts nothing. The programmes, and any advertising in
			them, belong to the stations, and Nebokrai earns nothing from them. The name of the song is the
			station’s own text: what it sends with its stream, or what its own player lists. The moving bars that show a
			station is on air follow an animation by Sam Herbert
			(<a href="https://github.com/SamHerbert/SVG-Loaders">SVG Loaders</a>,
			<a href="https://github.com/SamHerbert/SVG-Loaders/blob/master/LICENSE.md">MIT licence</a>).
		</p>

		<p>
			The cog that opens the weekly goal’s settings is the “settings” icon from
			<a href="https://lucide.dev/">Lucide</a>
			(<a href="https://github.com/lucide-icons/lucide/blob/main/LICENSE">ISC licence</a>). The site’s other
			line icons were drawn for it.
		</p>

		<p>
			The symbols on the covers of the stories are from <a href="https://game-icons.net/">Game-icons.net</a>
			(<a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>), made by Delapouite, Lorc, Skoll,
			Caro Asercion and Quoting. The crocodile and the hippo are from Microsoft’s
			<a href="https://github.com/microsoft/fluentui-emoji">Fluent Emoji</a>
			(<a href="https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE">MIT licence</a>). Nebokrai changed
			their colours and added the backgrounds.
		</p>

		<h2>Using our data</h2>
		<p>
			The dictionary data shown on this site, apart from VESUM, is available under
			<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. You may copy and
			adapt it if you give credit and share your version under the same licence. VESUM data stays
			under its own licence,
			<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>: you may
			copy and adapt it too, with the same credit and share-alike, but not for commercial use.
		</p>
		<p>Nebokrai is a non-commercial project.</p>

		<h2>The site’s code</h2>
		<p>
			The code of the site is free software under the
			<a href="https://www.gnu.org/licenses/agpl-3.0.html">GNU Affero General Public License</a>,
			version 3 or later, and is published <a href={SOURCE_URL}>on GitHub</a>. The data, fonts,
			photos and logos keep the licences named on this page.
		</p>

		<h2>Found a mistake?</h2>
		<p>
			Most mistakes come from the sources. You can <a href={linkTo('/report')}>report a problem</a>, and many
			mistakes can be fixed directly on Wiktionary or Tatoeba, which improves them for everyone.
		</p>
	{/if}
</TextPage>

<style>
	dt {
		margin-top: 1rem;
		font-weight: 700;
	}

	dd {
		margin: 0.2rem 0 0;
	}

</style>
