<!-- What the site is and who makes it. What it keeps about a visitor is on a
     page of its own, /privacy. The profile picture here comes from GitHub,
     and that page says so: tell it if this one starts loading anything else
     from another site. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { EXTENSION_LIVE } from '#lib/extension.ts';
	import DonateMenu from '#lib/DonateMenu.svelte';
	import GitHubCard from '#lib/GitHubCard.svelte';
	import Headword from '#lib/Headword.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { SOURCE_URL } from '#lib/index.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const EMAIL = 'contact@nebokrai.app';
	// A search's address, less the word: what a browser or a reading tool is
	// given to look words up here (static/opensearch.xml names the same one).
	const SEARCH = 'https://nebokrai.app/?q=';
	const AGPL = 'https://www.gnu.org/licenses/agpl-3.0.html';
</script>

<TextPage title={m.pageTitle.about} description={m.meta.about}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			Небокрай — безкоштовний українсько-англійський словник для тих, хто вивчає українську.
		</p>

		<h2>Назва</h2>
		<p>
			<Headword text="Небокра́й" size="sm" tag="b" /> означає «горизонт», дослівно — «край неба».
		</p>

		<h2>Що тут можна робити?</h2>
		<p>
			Шукайте українською, латинкою або англійською, за будь-якою формою слова. Дивіться наголос,
			форми й приклади та слухайте вимову. А тоді тренуйтеся за допомогою <a href={linkTo('/review')}>карток</a>,
			<a href={linkTo('/practice')}>вправ із граматики</a>, <a href={linkTo('/read')}>оповідань</a> і
			<a href={linkTo('/dialogues')}>діалогів</a>.
		</p>

		<h2>Небокрай в інших програмах</h2>
		<ul>
			<li>
				<b>Адресний рядок браузера.</b> Після відвідин сайту браузер може шукати в Небокраї просто з
				адресного рядка. У Firefox клацніть правою кнопкою на адресному рядку й виберіть «Додати
				"Nebokrai"». У Chrome та Edge увімкніть Nebokrai в налаштуваннях пошукових систем, серед
				пошуку на сайтах.
			</li>
			<li>
				<b>Посилання на пошук.</b> Кожен пошук має адресу, якою можна поділитися або яку можна
				зберегти в закладках: <code>{SEARCH}kava</code>.
			</li>
			<li>
				<b>Інструменти для читання.</b> Якщо інструмент дозволяє додати власний словник, вкажіть ту
				саму адресу з його позначкою на місці слова: у Readlang це
				<code>{SEARCH}{'{{query}}'}</code>, у Language Reactor — <code>{SEARCH}WORD</code>. Небокрай
				не відкривається всередині інших сайтів, тож у Readlang скористайтеся кнопкою «Open in new
				window».
			</li>
			<li>
				<b>Anki.</b> Збережені слова можна експортувати як файл для Anki на сторінці
				<a href={linkTo('/saved')}>Збережені слова</a> або надіслати просто в Anki, якщо він відкритий і має
				додаток AnkiConnect.
			</li>
			{#if EXTENSION_LIVE}
				<li>
					<b>Браузер.</b> <a href={linkTo('/extension')}>Розширення Небокраю</a> показує картку слова на будь-якій
					сторінці: двічі клацніть українське слово або наведіть на нього вказівник, тримаючи Ctrl. Для
					Chrome, Firefox та Edge.
				</li>
			{/if}
			<li>
				<b>Телефон.</b> Небокрай можна встановити як застосунок: у меню браузера виберіть «Додати на
				головний екран». Словнику й далі потрібне з’єднання з інтернетом.
			</li>
		</ul>

		<h2>Звідки слова</h2>
		<p>
			У словнику близько 30 000 слів. Його зібрано з відкритих даних, створених волонтерами:
			значення, наголоси й таблиці — з англомовного Вікісловника, записи вимови — з Вікісховища,
			приклади речень — з Tatoeba, а частотність — із субтитрів до фільмів і серіалів. ВЕСУМ, Великий
			електронний словник української мови, допомагає розпізнавати форми слів, яких бракує у
			Вікісловнику, і дає таблиці форм для слів, яких у словнику ще немає. Докладніше на сторінці <a href={linkTo('/sources')}>Джерела й ліцензії</a>.
		</p>

		<h2 id="how-made">Як створено цей сайт</h2>
		<p>
			Оповідання, вірші, сучасні тексти й більшість прикладів у словнику написали люди: їх названо на
			сторінці <a href={linkTo('/sources')}>Джерела й ліцензії</a>. Власні тексти Небокраю написав і
			перевірив штучний інтелект, а жоден носій мови їх ще не перевіряв. Це діалоги, пояснення з граматики,
			перевірки за етапами й багато речень у вправах, а також наголоси, англійські переклади й пояснення
			слів у текстах для читання й наголоси у вправі «Послухайте й доповніть».
		</p>
		<p>
			Сторінку «<a href={linkTo('/russian-or-ukrainian')}>Яку мову вчити: російську чи українську?</a>» теж написав
			штучний інтелект, а перевірив її автор сайту, Jesper Andersson. Носій мови її ще не перевіряв.
		</p>
		<p>
			Тому якесь речення може звучати неприродно, а якийсь наголос може бути хибним. Коли йдеться про
			щось важливе, як-от візит до лікаря чи договір, порадьтеся з тим, хто добре знає українську.
			Помітили помилку? <a href={linkTo('/report')}>Повідомте про неї</a>. Особливо цінні виправлення
			від носіїв мови.
		</p>

		<h2>Про мене</h2>
		<p>
			Небокрай створив я, Jesper Andersson, як некомерційний проєкт. Я вивчаю українську з 2022 року і
			створив цей сайт, бо вважав, що українська заслуговує на зручний сайт, де можна шукати слова й
			дивитися відмінювання!
		</p>
		<GitHubCard profile={data.github} />

		<h2>Вихідний код</h2>
		<p>
			Код сайту — вільне програмне забезпечення за ліцензією
			<a href={AGPL} rel="noopener">GNU Affero General Public License</a> версії 3 або пізнішої. Він
			опублікований <a href={SOURCE_URL} rel="noopener">на GitHub</a>: там можна його прочитати,
			повідомити про помилку чи запропонувати зміну.
		</p>

		<h2>Підтримати Небокрай</h2>
		<p>
			Небокрай повністю безкоштовний, без реклами й сторонніх трекерів. Якщо він вам корисний, можете
			допомогти мені покрити витрати на хостинг. Внески цілком добровільні й не дають жодних переваг.
			Усе на сайті лишається безкоштовним для всіх. Якщо хочете натомість допомогти Україні, дивіться:
			<a href={linkTo('/support')}>Підтримати Україну</a>.
		</p>
		<p><DonateMenu lang="uk" /></p>

		<h2>Контакти</h2>
		<p>
			Пишіть на <a href="mailto:{EMAIL}">{EMAIL}</a>. Знайшли помилку в словнику?
			<a href={linkTo('/report')}>Повідомте про неї</a>. Що сайт зберігає про вас, а що ні, сказано на
			сторінці <a href={linkTo('/privacy')}>Приватність</a>.
		</p>
	{:else}
		<p class="lead">
			Nebokrai is a free Ukrainian–English dictionary for people learning Ukrainian.
		</p>

		<h2>The name</h2>
		<p>
			<Headword text="Небокра́й" size="sm" tag="b" /> means “horizon”, literally “the sky’s edge”.
		</p>

		<h2>What can you do here?</h2>
		<p>
			Search in Ukrainian, Latin letters or English, by any form of a word. See its stress, forms
			and examples, and hear it. Then practise with <a href={linkTo('/review')}>flashcards</a>,
			<a href={linkTo('/practice')}>grammar rounds</a>, <a href={linkTo('/read')}>stories</a> and
			<a href={linkTo('/dialogues')}>dialogues</a>.
		</p>

		<h2>Using Nebokrai from elsewhere</h2>
		<ul>
			<li>
				<b>Your browser’s address bar.</b> Once you have visited the site, your browser can search
				Nebokrai straight from its address bar. In Firefox, right-click the address bar and choose
				Add “Nebokrai”. In Chrome and Edge, turn Nebokrai on in the search engine settings, under
				site search.
			</li>
			<li>
				<b>A link to a search.</b> Every search has an address you can share or bookmark:
				<code>{SEARCH}kava</code>.
			</li>
			<li>
				<b>Reading tools.</b> If a tool lets you add a dictionary of your own, give it the same
				address with its placeholder where the word goes: in Readlang that is
				<code>{SEARCH}{'{{query}}'}</code>, in Language Reactor <code>{SEARCH}WORD</code>. Nebokrai
				does not open inside other sites, so in Readlang use “Open in new window”.
			</li>
			<li>
				<b>Anki.</b> Export your saved words as an Anki file from the
				<a href={linkTo('/saved')}>Saved words</a> page, or send them straight into Anki when it is open and
				has the AnkiConnect add-on.
			</li>
			{#if EXTENSION_LIVE}
				<li>
					<b>Your browser.</b> The <a href={linkTo('/extension')}>Nebokrai extension</a> shows a word’s card on any
					page: double-click a Ukrainian word, or hold Ctrl and point at it. For Chrome, Firefox and Edge.
				</li>
			{/if}
			<li>
				<b>Your phone.</b> Nebokrai can be installed as an app: choose Add to Home Screen in your
				browser’s menu. The dictionary still needs a connection.
			</li>
		</ul>

		<h2>Where the words come from</h2>
		<p>
			The dictionary has about 30,000 words and is built from open data made by volunteers. Meanings,
			stress and tables come from the English Wiktionary, recordings from Wikimedia Commons, example
			sentences from Tatoeba, and frequency ranks from film and television subtitles. VESUM, the
			Large Electronic Dictionary of Ukrainian, recognises word forms that Wiktionary lacks and gives
			the tables of forms for words the dictionary does not have yet. See
			<a href={linkTo('/sources')}>Sources and licences</a> for the credits.
		</p>

		<!-- Until 2026-12-24 fourteen kinds of page each ended with a note that AI
		     had written and checked them. It is said once, here, and the foot of
		     every page links to it. It stays true: change it only when a native
		     speaker has read the texts it names. -->
		<h2 id="how-made">How this site is made</h2>
		<p>
			The stories, the poems, the modern texts and most of the dictionary’s example sentences were
			written by people, who are named under <a href={linkTo('/sources')}>Sources and licences</a>.
			Nebokrai’s own texts were written and checked by AI, and no native speaker has checked them yet.
			These are the dialogues, the grammar explanations, the level checks and many of the sentences in
			the exercises, and also the stress marks, English translations and word notes in the reading
			texts, and the stress marks in “Listen and fill in”.
		</p>
		<p>
			The page <a href={linkTo('/russian-or-ukrainian')}>Should you learn Russian or Ukrainian?</a> was also written
			by AI, and the site’s maker, Jesper Andersson, has checked it. No native speaker has checked it yet.
		</p>
		<p>
			So a sentence may sound unnatural, or a stress mark may be wrong. For anything important, such
			as a visit to the doctor or a contract, ask someone who knows Ukrainian well. Seen a mistake?
			<a href={linkTo('/report')}>Report a problem</a>. Corrections from native speakers are
			especially welcome.
		</p>

		<h2>About me</h2>
		<p>
			Nebokrai is made by me, Jesper Andersson, as a non-commercial project. I have been learning Ukrainian since 2022 and created this site because I felt Ukrainian deserves a user-friendly site to look up words and declension!
		</p>
		<GitHubCard profile={data.github} />

		<h2>Source code</h2>
		<p>
			The code of the site is free software under the
			<a href={AGPL} rel="noopener">GNU Affero General Public License</a>, version 3 or later. It is
			published <a href={SOURCE_URL} rel="noopener">on GitHub</a>, where you can read it, report a
			problem or suggest a change.
		</p>

		<h2>Supporting Nebokrai</h2>
		<p>
			Nebokrai is completely free and has no ads or third-party trackers. If you find it useful, you can help me
			cover the hosting costs. Donations are entirely voluntary and unlock nothing. Everything on the
			site stays free for everyone. To give to Ukraine instead, see:
			<a href={linkTo('/support')}>Support Ukraine</a>.
		</p>
		<p><DonateMenu lang="en" /></p>

		<h2>Contact</h2>
		<p>
			Email <a href="mailto:{EMAIL}">{EMAIL}</a>. Found a mistake in the dictionary?
			<a href={linkTo('/report')}>Report a problem</a>. What the site keeps about you, and what it does not,
			is on the <a href={linkTo('/privacy')}>Privacy</a> page.
		</p>
	{/if}
</TextPage>

<style>
	ul {
		margin: 0.5rem 0;
		padding-left: 1.3rem;
	}

	li + li {
		margin-top: 0.25rem;
	}

	/* An address to copy: kept whole where it fits, broken anywhere on a phone
	   rather than pushing the page wider than the screen */
	code {
		padding: 0.1rem 0.35rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-sm);
		background: var(--surface);
		font-size: 0.9em;
		overflow-wrap: anywhere;
	}
</style>
