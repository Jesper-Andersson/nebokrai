<!-- /typing: how to add a Ukrainian keyboard to a phone or a computer, where
     the letters are that people cannot find, and ten words to try it on. People
     who search for how to type Ukrainian found no page here for it (search
     figures of December 2026).

     The steps are from the makers' own help pages, each linked under them, read
     on 2026-12-24. The menus change: look them over when a new iOS, Android,
     Windows or macOS comes out. Those pages do not say where ґ and the
     apostrophe are, so that is from Unicode's keyboard charts
     (github.com/unicode-org/cldr, release 41, keyboards/) for Windows,
     Chromebook and the Mac's Legacy layout, and from Ukrainian guides for the
     rest. None of it was tried on a real phone, Mac or Chromebook. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import TypeRound from '#lib/typing/TypeRound.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const DEVICES = [['iphone', 'iPhone'], ['android', 'Android'], ['windows', 'Windows'], ['mac', 'Mac'], ['chromebook', 'Chromebook']] as const;

	// Each maker's page in the reader's language
	const HELP = {
		en: {
			iphone: 'https://support.apple.com/guide/iphone/add-or-change-keyboards-iph73b71eb/ios',
			android: 'https://support.google.com/gboard/answer/7068494?hl=en&co=GENIE.Platform%3DAndroid',
			samsung: 'https://www.samsung.com/us/support/answer/ANS10001592/',
			windows: 'https://support.microsoft.com/en-us/windows/hardware/input-devices/manage-the-language-and-keyboard-input-layout-settings-in-windows',
			mac: 'https://support.apple.com/guide/mac-help/write-in-another-language-on-mac-mchlp1406/mac',
			chromebook: 'https://support.google.com/chromebook/answer/1059492?hl=en'
		},
		uk: {
			iphone: 'https://support.apple.com/uk-ua/guide/iphone/iph73b71eb/ios',
			android: 'https://support.google.com/gboard/answer/7068494?hl=uk&co=GENIE.Platform%3DAndroid',
			samsung: 'https://www.samsung.com/us/support/answer/ANS10001592/',
			windows: 'https://support.microsoft.com/uk-ua/windows/hardware/input-devices/manage-the-language-and-keyboard-input-layout-settings-in-windows',
			mac: 'https://support.apple.com/uk-ua/guide/mac-help/mchlp1406/mac',
			chromebook: 'https://support.google.com/chromebook/answer/1059492?hl=uk'
		}
	};
	let help = $derived(HELP[settings.lang]);
</script>

{#snippet jump(label: string)}
	<nav class="jump" aria-label={label}>
		{#each DEVICES as [id, name] (id)}<a class="ui-btn" href="#{id}">{name}</a>{/each}
	</nav>
{/snippet}

<TextPage title={m.pageTitle.typing} metaTitle={m.meta.title.typing} description={m.meta.typing}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			Ваш телефон чи комп’ютер уже підтримує українську: клавіатуру треба лише додати в налаштуваннях. Окремий застосунок не
			потрібен.
		</p>
		{@render jump('Ваш пристрій')}

		<h2 id="try">Спробуйте тут</h2>
		<p>
			Наберіть десять коротких слів. Потрібну клавішу позначено. На комп’ютері можна друкувати на своїй
			клавіатурі, навіть якщо на ній лише латинські літери.
		</p>
		<TypeRound />

		<h2 id="iphone">iPhone та iPad</h2>
		<ol>
			<li>Відкрийте <b>Параметри › Загальні › Клавіатура › Клавіатури</b>.</li>
			<li>Торкніть <b>Додати клавіатуру</b> і виберіть українську.</li>
			<li>Щоб змінити мову під час набору, утримуйте клавішу з глобусом або емодзі й виберіть українську.</li>
		</ol>
		<p>
			В iOS 27 літери <b>ї</b>, <b>ґ</b> та апостроф мають власні клавіші. У старіших версіях, щоб набрати <b>ї</b>, утримуйте
			<b>і</b>, а щоб набрати <b>ґ</b>, утримуйте <b>г</b>. Апостроф шукайте під клавішею 123.
		</p>
		<p class="muted source"><a href={help.iphone} rel="noopener">Інструкція Apple</a></p>

		<h2 id="android">Android</h2>
		<p>На багатьох телефонах стоїть клавіатура Google, Gboard:</p>
		<ol>
			<li>Торкніть будь-яке поле для тексту, а тоді значок налаштувань над клавіатурою.</li>
			<li>Виберіть <b>Мови › Додати клавіатуру</b>, а тоді українську.</li>
			<li>Торкніть <b>Готово</b>. Щоб змінити мову, утримуйте пробіл.</li>
		</ol>
		<p>
			На Samsung відкрийте налаштування телефона, а в них — загальні налаштування, клавіатуру Samsung і її мови, та ввімкніть українську. Мову там
			перемикає клавіша з глобусом.
		</p>
		<p>
			Якщо ви не бачите <b>ґ</b>, утримуйте <b>г</b>. Апостроф буває праворуч від <b>є</b> або під клавішею ?123.
		</p>
		<p class="muted source">
			<a href={help.android} rel="noopener">Інструкція Google</a> · <a href={help.samsung} rel="noopener">Інструкція Samsung (англійською)</a>
		</p>

		<h2 id="windows">Windows 11</h2>
		<ol>
			<li>Відкрийте <b>Пуск › Налаштування › Час і мова › Мова та регіон</b>.</li>
			<li>Натисніть <b>Додати мову</b>, виберіть українську й установіть її. Мова самої Windows може лишитися такою, як була.</li>
			<li>Щоб змінити мову, утримуйте клавішу Windows і натискайте пробіл.</li>
		</ol>
		<p>
			Якщо апострофа немає ліворуч від 1, відкрийте <b>Мовні параметри</b> української та додайте клавіатуру
			<b>«Українська (розширена)»</b>.
		</p>
		<p class="muted source"><a href={help.windows} rel="noopener">Інструкція Microsoft</a>, також для Windows 10</p>

		<h2 id="mac">Mac</h2>
		<ol>
			<li>Відкрийте <b>Системні параметри › Клавіатура</b> і в розділі <b>Введення тексту</b> натисніть <b>Змінити</b>.</li>
			<li>Натисніть кнопку «+», знайдіть українську, виберіть розкладку й натисніть <b>Додати</b>.</li>
			<li>Щоб змінити мову, натисніть Control і пробіл.</li>
		</ol>
		<p>
			Розкладок кілька. Беріть звичайну українську, а не Legacy: у ній літери <b>і</b> та <b>и</b> поміняно місцями. У розкладці QWERTY літери стоять там, де
			схожі латинські, але для <b>щ</b> та <b>ї</b> потрібна клавіша Option: Option і W, Option і I.
		</p>
		<p class="muted source"><a href={help.mac} rel="noopener">Інструкція Apple</a></p>

		<h2 id="chromebook">Chromebook</h2>
		<ol>
			<li>Натисніть на годинник унизу праворуч і відкрийте налаштування.</li>
			<li>Виберіть <b>Пристрій › Клавіатура й способи введення › Налаштування введення</b>.</li>
			<li>Натисніть <b>Додати метод введення</b>, виберіть українську й натисніть <b>Додати</b>.</li>
			<li>Щоб змінити мову, натисніть Ctrl, Shift і пробіл.</li>
		</ol>
		<p class="muted source"><a href={help.chromebook} rel="noopener">Інструкція Google</a></p>

		<h2 id="letters">Де які літери на комп’ютері?</h2>
		<p>У Windows, на Mac і на Chromebook літери <b>і</b>, <b>ї</b>, <b>є</b> та <b>и</b> стоять однаково. Клавіші названо так, як на американській клавіатурі:</p>
		<ul class="keys">
			<li><b>і</b> — клавіша <kbd class="ui-kbd">S</kbd></li>
			<li><b>ї</b> — клавіша <kbd class="ui-kbd">]</kbd></li>
			<li><b>є</b> — клавіша <kbd class="ui-kbd">'</kbd></li>
			<li><b>и</b> — клавіша <kbd class="ui-kbd">B</kbd></li>
		</ul>
		<p>А літера <b>ґ</b> та апостроф — у різних місцях:</p>
		<table>
			<thead><tr><td></td><th scope="col">ґ</th><th scope="col">Апостроф</th></tr></thead>
			<tbody>
				<tr><th scope="row">Windows</th><td>правий Alt і <b>г</b></td><td>ліворуч від 1</td></tr>
				<tr><th scope="row">Mac</th><td>Option і <b>г</b></td><td>клавіша <kbd class="ui-kbd">\</kbd></td></tr>
				<tr><th scope="row">Chromebook</th><td>клавіша <kbd class="ui-kbd">\</kbd></td><td>ліворуч від 1</td></tr>
			</tbody>
		</table>
		<p>Апостроф буває прямий (') або вигнутий (’). Пошук у Небокраї розуміє обидва.</p>

		<h2 id="without">А якщо клавіатури ще немає?</h2>
		<ul>
			<li>У <a href={linkTo('/')}>пошуку</a> є екранна клавіатура, така сама, як тут. Клавіша P→п ставить літери на місця схожих латинських.</li>
			<li>Шукати можна й латинкою: за <a href={linkTo('/?q=dyakuyu')}>dyakuyu</a> знайдеться «дякую».</li>
		</ul>

		<h2 id="next">Що далі?</h2>
		<ul>
			<li><a href={linkTo('/alphabet')}>Вивчіть літери</a>. Для цього краще писати їх від руки, ніж набирати.</li>
			<li><a href={linkTo('/spelling')}>Послухайте слово й напишіть його</a>.</li>
			<li><a href="https://www.typingstudy.com/uk-ukrainian-2/lesson/1" rel="noopener">Навчіться друкувати наосліп</a> на TypingStudy, безкоштовно.</li>
		</ul>
	{:else}
		<p class="lead">
			Your phone or computer can already type in Ukrainian. You only need to add the keyboard in its settings; you don’t need
			an app.
		</p>
		{@render jump('Your device')}

		<h2 id="try">Try it here</h2>
		<p>
			Type ten short words. The key to press is marked. On a computer you can use your own keyboard, even if it only has
			Latin letters on it.
		</p>
		<TypeRound />

		<h2 id="iphone">iPhone and iPad</h2>
		<ol>
			<li>Open <b>Settings › General › Keyboard › Keyboards</b>.</li>
			<li>Tap <b>Add New Keyboard</b> and choose Ukrainian.</li>
			<li>To change language as you type, hold the globe or emoji key and choose Ukrainian.</li>
		</ol>
		<p>
			In iOS 27, <span lang="uk">ї</span>, <span lang="uk">ґ</span> and the apostrophe have keys of their own. In earlier versions,
			hold <span lang="uk">і</span> for <span lang="uk">ї</span> and <span lang="uk">г</span> for <span lang="uk">ґ</span>, and look
			for the apostrophe under 123.
		</p>
		<p class="muted source"><a href={help.iphone} rel="noopener">Apple’s instructions</a></p>

		<h2 id="android">Android</h2>
		<p>Many phones come with Google’s keyboard, Gboard:</p>
		<ol>
			<li>Tap anywhere you can type, then tap the settings icon above the keyboard.</li>
			<li>Choose <b>Languages › Add keyboard</b>, then Ukrainian.</li>
			<li>Tap <b>Done</b>. To change language, hold the space bar.</li>
		</ol>
		<p>
			On a Samsung, open <b>Settings › General management › Samsung Keyboard settings › Languages and types › Manage input
			languages</b> and turn on Ukrainian. The globe key changes language.
		</p>
		<p>
			If you don’t see <span lang="uk">ґ</span>, hold <span lang="uk">г</span>. The apostrophe may be to the right of
			<span lang="uk">є</span>, or under ?123.
		</p>
		<p class="muted source">
			<a href={help.android} rel="noopener">Google’s instructions</a> · <a href={help.samsung} rel="noopener">Samsung’s instructions</a>
		</p>

		<h2 id="windows">Windows 11</h2>
		<ol>
			<li>Open <b>Start › Settings › Time & language › Language & region</b>.</li>
			<li>Select <b>Add a language</b>, choose Ukrainian and install it. Windows itself can stay in your own language.</li>
			<li>To change language, hold the Windows key and press the space bar.</li>
		</ol>
		<p>
			If the apostrophe is not on the key left of 1, open <b>Language options</b> for Ukrainian and add the keyboard called
			<b>Ukrainian (Enhanced)</b>.
		</p>
		<p class="muted source"><a href={help.windows} rel="noopener">Microsoft’s instructions</a>, for Windows 10 too</p>

		<h2 id="mac">Mac</h2>
		<ol>
			<li>Open <b>System Settings › Keyboard</b>, and under <b>Text Input</b> click <b>Edit</b>.</li>
			<li>Click the + button, find Ukrainian, choose a layout and click <b>Add</b>.</li>
			<li>To change language, press Control and the space bar.</li>
		</ol>
		<p>
			There are several layouts. Take the plain Ukrainian one, not Legacy, where <span lang="uk">і</span> and
			<span lang="uk">и</span> have changed places. On the QWERTY one, letters are where similar Latin letters are,
			but <span lang="uk">щ</span> and <span lang="uk">ї</span> need the Option key: Option and W, Option and I.
		</p>
		<p class="muted source"><a href={help.mac} rel="noopener">Apple’s instructions</a></p>

		<h2 id="chromebook">Chromebook</h2>
		<ol>
			<li>Select the time at the bottom right, then open Settings.</li>
			<li>Choose <b>Device › Keyboard and inputs › Input settings</b>.</li>
			<li>Select <b>Add input methods</b>, choose Ukrainian, then <b>Add</b>.</li>
			<li>To change language, press Ctrl, Shift and the space bar.</li>
		</ol>
		<p class="muted source"><a href={help.chromebook} rel="noopener">Google’s instructions</a></p>

		<h2 id="letters">Which key is which on a computer?</h2>
		<p>These are in the same place on Windows, a Mac and a Chromebook. The keys are named as on a US keyboard:</p>
		<ul class="keys">
			<li><b lang="uk">і</b> is on <kbd class="ui-kbd">S</kbd></li>
			<li><b lang="uk">ї</b> is on <kbd class="ui-kbd">]</kbd></li>
			<li><b lang="uk">є</b> is on <kbd class="ui-kbd">'</kbd></li>
			<li><b lang="uk">и</b> is on <kbd class="ui-kbd">B</kbd></li>
		</ul>
		<p>The letter <span lang="uk">ґ</span> and the apostrophe are in different places:</p>
		<table>
			<thead><tr><td></td><th scope="col" lang="uk">ґ</th><th scope="col">Apostrophe</th></tr></thead>
			<tbody>
				<tr><th scope="row">Windows</th><td>right Alt and <span lang="uk">г</span></td><td>left of 1</td></tr>
				<tr><th scope="row">Mac</th><td>Option and <span lang="uk">г</span></td><td>the <kbd class="ui-kbd">\</kbd> key</td></tr>
				<tr><th scope="row">Chromebook</th><td>the <kbd class="ui-kbd">\</kbd> key</td><td>left of 1</td></tr>
			</tbody>
		</table>
		<p>An apostrophe can be straight (') or curly (’). The search on Nebokrai understands both.</p>

		<h2 id="without">What if you have no keyboard yet?</h2>
		<ul>
			<li>The <a href={linkTo('/')}>search</a> has a keyboard on the screen, the same as here. Its P→<span lang="uk">п</span> key puts the letters where similar Latin ones are.</li>
			<li>You can search in Latin letters too: <a href={linkTo('/?q=dyakuyu')}>dyakuyu</a> finds <span lang="uk">дякую</span>.</li>
		</ul>

		<h2 id="next">What next?</h2>
		<ul>
			<li><a href={linkTo('/alphabet')}>Learn the letters</a>. Writing them by hand works better for that than typing.</li>
			<li><a href={linkTo('/spelling')}>Hear a word and write it</a>.</li>
			<li><a href="https://www.typingstudy.com/uk-ukrainian-2/lesson/1" rel="noopener">Learn to touch-type</a> at TypingStudy, for free.</li>
		</ul>
	{/if}
	<p class="muted source"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
</TextPage>

<FeatureList end="prose" />

<style>
	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0.9rem 0 0;
	}

	/* They look like the site's buttons, not like links in running text */
	.jump a {
		color: var(--ink);
		text-decoration: none;
	}

	/* A jump stops under the header, which stays at the top */
	h2 {
		scroll-margin-top: 5rem;
	}

	.source {
		font-size: var(--text-sm);
	}

	.keys {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
		gap: 0.4rem 1rem;
		padding: 0;
		list-style: none;
	}

	table {
		width: 100%;
		margin: 0.9rem 0;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.5rem 0.5rem 0.5rem 0;
		border-bottom: 1px solid var(--border);
		text-align: left;
	}

	/* Large text on a phone: the three columns ran 160px off the screen. Each
	   device has a line of its own, with its two keys under it. */
	@media (max-width: 21rem) {
		tr {
			display: flex;
			flex-wrap: wrap;
			padding: 0.5rem 0;
			border-bottom: 1px solid var(--border);
		}

		th,
		td {
			flex: 1 0 0;
			box-sizing: border-box;
			min-width: 0;
			padding-block: 0;
			border: 0;
		}

		/* The longest heading, Apostrophe, whole */
		table {
			font-size: var(--text-sm);
		}

		:is(th, td):last-child {
			flex-grow: 1.2;
			padding-right: 0;
		}

		tbody th {
			flex-basis: 100%;
		}

		thead td {
			display: none;
		}
	}
</style>
