<!-- "Should you learn Russian or Ukrainian?" The owner's idea (2026-12-23): to
     win people who mean to learn Russian for Ukrainian, with the history and
     human rights behind the choice. What is happening now and the bans come
     first, and Russian gets one sentence, as the owner asked (2026-12-24): the
     first draft opened with when to choose each. The page still says that we
     are not neutral, and never pretends to be a page for learning Russian:
     that would be a doorway page to Google, and a trick to the reader.

     AI wrote it, and it says so at the top, not only on About: the page is about
     politics and history, where the EU's AI Act (article 50) asks for a label
     unless a person has reviewed the text and answers for it.

     Every claim of fact links to where it was read (2026-12-23). A figure or
     a finding here is changed only together with its source. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const UKRAINIAN = 'https://en.wikipedia.org/wiki/Ukrainian_language';
	const LAW = 'https://jamestown.org/program/ukraines-state-language-law-enshrines-the-lingua-franca/';
	const EXAM = 'https://www.ukrinform.net/rubric-polytics/3699113-language-history-and-constitution-zelensky-signs-law-on-exams-for-citizenship.html';
	const KIIS = 'https://www.kiis.com.ua/?lang=eng&cat=reports&id=1513&page=1';
	const SWITCHED = 'https://www.cambridge.org/core/journals/language-in-society/article/new-speakers-of-ukrainian-ideologies-of-linguistic-conversion/AFE228D943777E79329F2677B40311F0';
	const SIMILAR = 'https://journals.rudn.ru/linguistics/article/view/29737/en_US';
	const RUSSIFICATION = 'https://encyclopediaofukraine.com/pages%5CR%5CU%5CRussification.htm';
	const PRESS = 'https://www.encyclopediaofukraine.com/display.asp?linkpath=pages\\K\\Y\\KyivanCaveMonasteryPress.htm';
	const CENSORS = 'https://www.encyclopediaofukraine.com/display.asp?linkpath=pages\\C\\E\\Censorship.htm';
	const VALUEV = 'https://en.wikisource.org/wiki/Translation:Valuyev_Circular';
	const EMS = 'https://www.encyclopediaofukraine.com/pages%5CE%5CM%5CEmsUkase.htm';
	const SPELLING = 'https://en.wikipedia.org/wiki/Ukrainian_orthography_of_1933';
	const UN = 'https://news.un.org/en/story/2026/12/1169007';
	const HRW = 'https://hrw.org/news/2026/07/16/ukraine-russian-run-schools-violate-childrens-rights';
	const REASON = 'https://meduza.io/en/feature/2025/06/26/the-geopolitical-situation-has-changed';
	const COLONIAL = 'https://www.eurac.edu/it/blogs/mobile-people-and-diverse-societies/echoes-of-empire-the-resilience-of-russian-in-central-asia';
	const KAZAKH = 'https://daily.jstor.org/alpha-bravo-cyrillic';
	const KAZAKH_ABC = 'https://en.wikipedia.org/wiki/Kazakh_alphabets';
	const BELARUS = 'https://www.dbg-online.org/en/?p=4828';
	const BELARUS_NOW = 'https://www.euronews.com/2024/09/14/belarus-endures-russification-as-native-language-fades-away-in-schools';
	const RAZIN = 'https://www.hrw.org/news/2019/09/12/self-immolation-highlights-controversy-over-cultural-rights-russia';
	const PUPILS = 'https://novayagazeta.eu/articles/2023/11/30/chuvashskii-svobodnee-russkogo';
	const PRESS_WAR = 'https://www.encyclopediaofukraine.com/pages%5CP%5CR%5CPress.htm';
	const TYNYSTANOV = 'https://en.wikipedia.org/wiki/Kasym_Tynystanov';
	const BISHKEK = 'https://www.cambridge.org/core/product/CFD771330E03E48AACC07DB9CE4A6B84';
	const FSI = 'https://www.state.gov/foreign-language-training';
</script>

<TextPage title={m.pageTitle['russian-or-ukrainian']} metaTitle={m.meta.title.russianOr} description={m.meta.russianOr}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			Вчіть українську. Її століттями забороняли й обмежували, а на окупованих територіях її вилучають зі шкіл
			і сьогодні. Кожен, хто її вчить, її підтримує.
		</p>
		<p>
			Ми робимо українсько-англійський словник, тож ми не нейтральні. Тому біля фактів є посилання на джерела.
		</p>
		<p class="muted">Цю сторінку написав і перевірив штучний інтелект. <a href={linkTo('/about#how-made')}>Як створено цей сайт</a></p>

		<h2 id="now">Що відбувається тепер</h2>
		<p>
			У грудні 2026 року комісія ООН з розслідування оприлюднила висновки про
			<a href={UN} rel="noopener">школи на окупованих територіях України</a>. Вона спиралася на 161 інтерв’ю.
		</p>
		<ul class="facts">
			<li><b>Українську мову вилучили.</b> 2025 року її викладання припинили повністю за наказом Міністерства освіти Росії. Українську історію й літературу теж прибрали з програми.</li>
			<li><b>Підручники знищували.</b> Українські підручники забирали або знищували, а добре відгукуватися про Україну заборонили.</li>
			<li><b>Вибору не лишили.</b> Сотні тисяч дітей мусили піти до шкіл із російською програмою. Батькам погрожували позбавленням батьківських прав.</li>
			<li><b>Це злочин проти людяності.</b> Комісія дійшла висновку, що нав’язування російської програми є переслідуванням, а державну політику формувало найвище керівництво, зокрема Володимир Путін.</li>
		</ul>
		<p>
			Учні та вчителі розповіли організації Human Rights Watch про <a href={HRW} rel="noopener">цькування й покарання за українську мову</a>.
			У проєкті наказу, яким вилучали українську, Міністерство освіти Росії пояснило це рішення
			<a href={REASON} rel="noopener">«зміною геополітичної ситуації у світі»</a>.
		</p>

		<h2 id="banned">Понад 300 років заборон і обмежень</h2>
		<p>Ті, хто правив Україною з Росії, знову й знову обмежували її мову.</p>
		<dl>
			<dt>1720</dt>
			<dd>Цар Петро I дозволяє друкарні Києво-Печерської лаври <a href={PRESS} rel="noopener">друкувати лише релігійні книжки</a> і запроваджує для них <a href={CENSORS} rel="noopener">цензуру, щоб вони не відрізнялися від російських</a>.</dd>
			<dt>1769</dt>
			<dd>Синод <a href={RUSSIFICATION} rel="noopener">не дозволяє Києво-Печерській лаврі друкувати українські букварі</a>.</dd>
			<dt>1863</dt>
			<dd>
				Міністр внутрішніх справ Російської імперії Валуєв зупиняє друк релігійних і навчальних книжок та книжок для простого народу українською мовою. Художні твори ще дозволено.
				У його циркулярі наведено думку, що
				<a href={VALUEV} rel="noopener">окремої української мови «не було, немає і бути не може»</a>.
			</dd>
			<dt>1876</dt>
			<dd>
				Цар Олександр II <a href={EMS} rel="noopener">забороняє майже весь друк українською, ввезення українських книжок з-за кордону та українські вистави</a>. Художні твори можна друкувати лише російським правописом і з дозволу цензури.
			</dd>
			<dt>1914–1917</dt>
			<dd>З початком Першої світової війни царська влада <a href={PRESS_WAR} rel="noopener">закриває більшість українських періодичних видань</a>.</dd>
			<dt>1932–1933</dt>
			<dd>
				Радянська влада згортає українізацію й береться за тих, хто її проводив: їх <a href={RUSSIFICATION} rel="noopener">заарештовують, ув’язнюють або розстрілюють</a>. Правопис
				<a href={SPELLING} rel="noopener">наближають до російського, а літеру ґ вилучають</a>.
			</dd>
			<dt>1959</dt>
			<dd>За новим законом батьки обирають між російською школою і школою рідною мовою. За «Енциклопедією України», закон мав зробити неросійські народи <a href={RUSSIFICATION} rel="noopener">знаряддям власної русифікації</a>.</dd>
			<dt>1987</dt>
			<dd>
				У Києві та обласних центрах <a href={RUSSIFICATION} rel="noopener">лише 16 % шкіл українськомовні, а 72 % — російськомовні</a>. Решта — змішані.
			</dd>
			<dt>1989</dt>
			<dd>Закон <a href={RUSSIFICATION} rel="noopener">надає українській статус державної мови республіки</a>.</dd>
		</dl>

		<h2 id="others">Не лише українська</h2>
		<p>
			Так витісняли й інші мови Російської імперії та Радянського Союзу. Значною мірою саме тому російською
			сьогодні говорить так багато людей інших народів.
		</p>
		<ul>
			<li>
				<b>Білоруська.</b> Російська імперія <a href={BELARUS} rel="noopener">забороняла друкувати й навчати білоруською</a>. 1933 року радянська влада
				наблизила білоруську мову до російської, а за одну ніч 1937-го в Мінську вбили <a href={BELARUS} rel="noopener">132 діячів культури й науки та урядовців</a>. 1994 року білоруською навчалося близько 40 % учнів, а 2024-го — <a href={BELARUS_NOW} rel="noopener">менше ніж 9 %</a>.
			</li>
			<li>
				<b>Казахська.</b> 1940 року її <a href={KAZAKH_ABC} rel="noopener">перевели на кирилицю</a>. Мовознавця Ахмета Байтурсинова,
				який упорядкував казахську писемність, <a href={KAZAKH} rel="noopener">стратили за звинуваченням у націоналізмі</a>.
			</li>
			<li>
				<b>Киргизька.</b> Касима Тинистанова, який уклав киргизьку абетку й перший підручник,
				<a href={TYNYSTANOV} rel="noopener">стратили 1938 року</a>. Навіть 1993 року, уже після здобуття незалежності, у столиці
				<a href={BISHKEK} rel="noopener">46 із 72 шкіл були російськомовні й лише 7 — киргизькомовні</a>.
			</li>
			<li>
				<b>Мови народів Росії.</b> 2018 року закон <a href={RAZIN} rel="noopener">скасував обов’язкове вивчення мов республік у школах</a>. Удмуртський
				учений Альберт Разін протестував проти цього й 2019 року віддав за свою мову життя. У Республіці Комі
				кількість учнів, які вивчають комі як рідну мову, <a href={PUPILS} rel="noopener">за десять років зменшилася вчетверо</a>.
			</li>
		</ul>
		<p>
			У Казахстані й Киргизстані російська досі поширена, але державні мови там — казахська й киргизька. У статті на
			сайті дослідницького центру Eurac панування російської в Центральній Азії названо
			<a href={COLONIAL} rel="noopener">колоніальною спадщиною</a>.
		</p>

		<h2 id="dialect">Чи українська — це діалект російської?</h2>
		<p>
			Ні. Це дві окремі мови однієї групи, східнослов’янської. За підрахунками мовознавця Костянтина Тищенка,
			<a href={SIMILAR} rel="noopener">їхній словниковий склад збігається на 62 %</a>; інші підрахунки дають інші цифри. <a href={UKRAINIAN} rel="noopener">Білоруська до української ближча</a>, ніж російська.
		</p>

		<h2 id="both">Хіба в Україні не говорять російською?</h2>
		<p>
			Багато хто нею володіє, але вдома нею говорить дедалі менше людей. У
			<a href={KIIS} rel="noopener">опитуванні КМІС на початку 2025 року</a> 63 % сказали, що вдома говорять
			українською, 13 % — російською, 19 % — обома мовами. У 2020 році українську назвали 52 %, а російську — 25 %.
			Опитування не охоплювало окупованих територій, де російська була дуже поширена, тож насправді зміна, на думку КМІС, імовірно, дещо менша.
		</p>
		<p>
			Після 2014 року, а надто після 2022-го, чимало людей перейшли з російської на українську. У <a href={SWITCHED} rel="noopener">дослідженні, що спирається на інтерв’ю з такими людьми</a>, українську названо символом національної солідарності. Проте російськомовні українці — такі самі українці.
		</p>

		<h2 id="why">Навіщо вчити українську?</h2>
		<ul>
			<li>Щоб говорити з українцями — рідними, друзями, колегами, сусідами — їхньою державною мовою.</li>
			<li>
				Щоб жити, працювати чи волонтерити в Україні.
				<a href={LAW} rel="noopener">Українською працюють державні установи, школи й державні лікарні</a>, а щоб отримати
				громадянство, зазвичай треба <a href={EXAM} rel="noopener">скласти іспит з української мови</a>.
			</li>
			<li>Щоб читати українські книжки, слухати українську музику й розуміти новини без перекладу.</li>
		</ul>
		<p>Буває, що російська потрібна для роботи чи в родині. Але якщо ви обираєте мову заради України, обирайте українську.</p>

		<h2 id="harder">Яка з них важча?</h2>
		<p>
			Для англомовних вони приблизно однаково важкі: Державний департамент США відводить
			<a href={FSI} rel="noopener">на кожну близько 44 тижнів інтенсивних занять</a>. Докладніше:
			<a href={linkTo('/is-ukrainian-hard')}>чи важко вивчити українську</a>.
		</p>

		<h2 id="know">Ви вже знаєте російську?</h2>
		<p>
			Тоді українська дасться легше, бо багато слів і правил схожі. Почніть зі
			<a href={linkTo('/look-alikes')}>слів, які схожі, але означають різне</a>.
		</p>

		<h2 id="start">Почніть з української</h2>
		<p>
			<a href={linkTo('/phrases')}>Послухайте перші фрази</a>, вивчіть <a href={linkTo('/alphabet')}>абетку</a>
			або подивіться, <a href={linkTo('/learn')}>що ще тут є</a>. Усе безкоштовно.
		</p>
	{:else}
		<p class="lead">
			Learn Ukrainian. For centuries it was banned and restricted, and in the occupied territories it is being taken
			out of schools today. Everyone who learns it supports it.
		</p>
		<p>
			We make a Ukrainian dictionary, so we are not neutral. That is why the facts below have links to their sources.
		</p>
		<p class="muted">This page was written and checked by AI. <a href={linkTo('/about#how-made')}>How this site is made</a></p>

		<h2 id="now">What is happening now</h2>
		<p>
			In December 2026 a UN commission of inquiry published its findings on
			<a href={UN} rel="noopener">schools in the occupied territories of Ukraine</a>. It drew on 161 interviews.
		</p>
		<ul class="facts">
			<li><b>Ukrainian was removed.</b> In 2025 the teaching of it was dropped entirely by order of Russia’s Ministry of Education. Ukrainian history and literature were taken out too.</li>
			<li><b>Books were destroyed.</b> Ukrainian textbooks were taken away or destroyed, and speaking well of Ukraine was banned.</li>
			<li><b>Families had no choice.</b> Hundreds of thousands of children had to go to schools with the Russian curriculum. Parents were threatened with losing their parental rights.</li>
			<li><b>It is a crime against humanity.</b> The commission concluded that forcing the Russian curriculum on children is persecution, under a policy set at the highest levels, including by Vladimir Putin.</li>
		</ul>
		<p>
			Students and teachers described to Human Rights Watch
			<a href={HRW} rel="noopener">harassment and penalties for speaking Ukrainian</a>. In a draft of the order that dropped Ukrainian, the
			Russian ministry gave its reason as <a href={REASON} rel="noopener">“changes in the geopolitical situation in the world”</a>.
		</p>

		<h2 id="banned">Over 300 years of bans and restrictions</h2>
		<p>Those who ruled Ukraine from Russia restricted its language again and again.</p>
		<dl>
			<dt>1720</dt>
			<dd>Tsar Peter I allows the press of the Kyivan Cave Monastery <a href={PRESS} rel="noopener">to print only religious books</a>, and has them <a href={CENSORS} rel="noopener">censored, so that they do not differ from the Russian ones</a>.</dd>
			<dt>1769</dt>
			<dd>The Holy Synod <a href={RUSSIFICATION} rel="noopener">does not let the Kyivan Cave Monastery print Ukrainian primers</a>.</dd>
			<dt>1863</dt>
			<dd>
				Valuev, the Russian Empire’s interior minister, stops the printing of religious books, schoolbooks and books for ordinary people in Ukrainian. Fiction is still allowed. His order repeats the view that a separate Ukrainian language
				<a href={VALUEV} rel="noopener">“has never existed, does not exist and cannot exist”</a>.
			</dd>
			<dt>1876</dt>
			<dd>
				Tsar Alexander II <a href={EMS} rel="noopener">bans most printing in Ukrainian, bringing in Ukrainian books from abroad and putting on plays in Ukrainian</a>. Fiction may be printed only in Russian spelling and with the censor’s approval.
			</dd>
			<dt>1914–1917</dt>
			<dd>When the First World War begins, the tsarist authorities <a href={PRESS_WAR} rel="noopener">close most Ukrainian periodicals</a>.</dd>
			<dt>1932–1933</dt>
			<dd>
				The Soviet leadership turns against the Ukrainian language it had supported. Those who had promoted it are
				<a href={RUSSIFICATION} rel="noopener">arrested, imprisoned or shot</a>. The spelling is
				<a href={SPELLING} rel="noopener">brought closer to Russian, and the letter <span lang="uk">ґ</span> is removed</a>.
			</dd>
			<dt>1959</dt>
			<dd>A new law has parents choose between Russian schools and schools in their own language. The Encyclopedia of Ukraine says it was designed to make non-Russians <a href={RUSSIFICATION} rel="noopener">the agents of their own Russification</a>.</dd>
			<dt>1987</dt>
			<dd>
				In Kyiv and the regional capitals, <a href={RUSSIFICATION} rel="noopener">only 16% of schools teach in Ukrainian and 72% in Russian</a>. The rest are mixed.
			</dd>
			<dt>1989</dt>
			<dd>A law <a href={RUSSIFICATION} rel="noopener">makes Ukrainian the republic’s state language</a>.</dd>
		</dl>

		<h2 id="others">Not only Ukrainian</h2>
		<p>
			Other languages of the Russian Empire and the Soviet Union were pushed aside in the same way. That is a large part
			of why so many people of other nations speak Russian today.
		</p>
		<ul>
			<li>
				<b>Belarusian.</b> The Russian Empire <a href={BELARUS} rel="noopener">banned printing and schools in Belarusian</a>. In 1933 the Soviet authorities
				brought the language closer to Russian, and in one night in 1937, <a href={BELARUS} rel="noopener">132 people from culture, science and government</a> were killed in Minsk. In 1994 about 40% of pupils were taught in Belarusian; in 2024 it was <a href={BELARUS_NOW} rel="noopener">under 9%</a>.
			</li>
			<li>
				<b>Kazakh.</b> In 1940 it was <a href={KAZAKH_ABC} rel="noopener">switched to the Cyrillic alphabet</a>. The linguist Akhmet
				Baitursynov, who had shaped written Kazakh, was <a href={KAZAKH} rel="noopener">executed on charges of nationalism</a>.
			</li>
			<li>
				<b>Kyrgyz.</b> Kasym Tynystanov, who made a Kyrgyz alphabet and the first textbook, was
				<a href={TYNYSTANOV} rel="noopener">executed in 1938</a>. Even in 1993, after independence,
				<a href={BISHKEK} rel="noopener">46 of the capital’s 72 schools taught in Russian and only 7 in Kyrgyz</a>.
			</li>
			<li>
				<b>The languages of peoples in Russia.</b> In 2018 a law <a href={RAZIN} rel="noopener">ended compulsory lessons in the languages of the republics</a>.
				The Udmurt scholar Albert Razin protested against it, and in 2019 gave his life for his language. In the Komi
				Republic the number of pupils studying Komi as their native language <a href={PUPILS} rel="noopener">fell to a quarter in ten years</a>.
			</li>
		</ul>
		<p>
			Russian is still widely used in Kazakhstan and Kyrgyzstan, but their state languages are Kazakh and Kyrgyz. An article
			published by the Eurac research centre calls the dominance of Russian in Central Asia <a href={COLONIAL} rel="noopener">a colonial heritage</a>.
		</p>

		<h2 id="dialect">Is Ukrainian a dialect of Russian?</h2>
		<p>
			No. They are two languages of the same group, East Slavic. By the linguist Kostiantyn Tyshchenko’s count,
			<a href={SIMILAR} rel="noopener">their vocabularies are 62% alike</a>; other counts differ. <a href={UKRAINIAN} rel="noopener">Belarusian is closer</a> to Ukrainian than Russian is.
		</p>

		<h2 id="both">Don’t people in Ukraine speak Russian?</h2>
		<p>
			Many can, but fewer and fewer speak it at home. In
			<a href={KIIS} rel="noopener">a survey by the Kyiv International Institute of Sociology in early 2025</a>, 63%
			said they speak Ukrainian at home, 13% Russian and 19% both. In 2020 it was 52% for Ukrainian and 25% for
			Russian. The survey did not cover the occupied territories, where Russian was widely used, so the real change is probably somewhat smaller, the institute says.
		</p>
		<p>
			After 2014, and even more after 2022, many people changed from Russian to Ukrainian. A <a href={SWITCHED} rel="noopener">study based on interviews with some who did</a> describes Ukrainian as a symbol of national solidarity. Ukrainians who speak Russian are no less Ukrainian for it.
		</p>

		<h2 id="why">Why learn Ukrainian?</h2>
		<ul>
			<li>To talk to Ukrainians, whether family, friends, colleagues or neighbours, in the language of their state.</li>
			<li>
				To live, work or volunteer in Ukraine.
				<a href={LAW} rel="noopener">Public offices, schools and state hospitals work in Ukrainian</a>, and to become a citizen you
				normally have to <a href={EXAM} rel="noopener">pass an exam in it</a>.
			</li>
			<li>To read Ukrainian books, listen to Ukrainian music and follow the news without a translation.</li>
		</ul>
		<p>Your work or your family may need Russian. But if you are choosing a language because of Ukraine, choose Ukrainian.</p>

		<h2 id="harder">Which is harder?</h2>
		<p>
			For English speakers they are about the same: the US State Department plans
			<a href={FSI} rel="noopener">about 44 weeks of full-time classes for each</a>. Read more:
			<a href={linkTo('/is-ukrainian-hard')}>is Ukrainian hard to learn?</a>
		</p>

		<h2 id="know">Do you already know Russian?</h2>
		<p>
			Then Ukrainian will be easier, because many words and rules are alike. Start with
			<a href={linkTo('/look-alikes')}>the words that look alike and mean different things</a>.
		</p>

		<h2 id="start">Start with Ukrainian</h2>
		<p>
			<a href={linkTo('/phrases')}>Hear your first phrases</a>, learn to read <a href={linkTo('/alphabet')}>the
			alphabet</a>, or see <a href={linkTo('/learn')}>what else is here</a>. All of it is free.
		</p>
	{/if}
	<p class="muted note"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
</TextPage>

<style>
	/* The findings stand out from the running text: they are what the page is for */
	.facts {
		display: grid;
		gap: 0.7rem;
		margin: 0.9rem 0;
		padding: 1rem 1.1rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-lg);
		list-style: none;
	}

	.facts b {
		display: block;
		font-size: var(--text-lg);
		line-height: 1.3;
	}

	dl {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.6rem 1.1rem;
		margin: 0.75rem 0;
	}

	dt {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	dd {
		margin: 0;
	}

	/* The year over its text: beside it, 1932–1933 took a third of a phone's line */
	@media (max-width: 600px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}

		dd {
			margin-bottom: 0.7rem;
		}
	}

	.note {
		margin-top: 1.75rem;
		font-size: var(--text-sm);
	}
</style>
