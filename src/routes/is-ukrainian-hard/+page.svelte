<!-- "Is Ukrainian hard to learn, and how long does it take?" People look for
     "learn ukrainian" with these words more than with any other question
     (Google Trends, December 2026), and no page here answered them.

     The hours are the US State Department's, for full-time classes and a level
     far above what a visitor needs to talk to people, so the page says what
     they stand for, and gives a university's beginner course beside them. The
     sums per day are ours. What is easy and what is hard is our own
     description, not a finding: no study that ranks them was found. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	// Read on 2026-12-23
	const FSI = 'https://www.state.gov/foreign-language-training';
	const INALCO = 'https://www.inalco.fr/sites/default/files/asset/document/progression_pedagogique_ukrainien.pdf';
	const ESTONIANS = 'https://journals.rudn.ru/linguistics/article/view/29737/en_US';

	const WEEKS = [
		{ en: 'Spanish', uk: 'Іспанська', weeks: 30 },
		{ en: 'Ukrainian', uk: 'Українська', weeks: 44 },
		{ en: 'Russian', uk: 'Російська', weeks: 44 },
		{ en: 'Japanese', uk: 'Японська', weeks: 88 }
	];
</script>

{#snippet weeks(caption: string, language: string, length: string)}
	<table>
		<caption>{caption}</caption>
		<thead><tr><th scope="col">{language}</th><th scope="col">{length}</th></tr></thead>
		<tbody>
			{#each WEEKS as each (each.en)}
				<tr class={{ ours: each.en === 'Ukrainian' }}>
					<th scope="row">{each[settings.lang]}</th>
					<td>{each.weeks}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<TextPage title={m.pageTitle['is-ukrainian-hard']} metaTitle={m.meta.title.isHard} description={m.meta.isHard}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			Для тих, хто говорить англійською, українська важча за іспанську, але легша за японську. Перші фрази
			можна вивчити за кілька днів, а щоб вільно говорити про складні речі, потрібні роки регулярних занять.
		</p>

		<h2 id="time">Скільки часу потрібно?</h2>
		<p>
			Державний департамент США навчає своїх дипломатів іноземних мов на інтенсивних курсах і
			<a href={FSI} rel="noopener">публікує, скільки зазвичай триває навчання</a>. Після курсу вони можуть працювати вивченою мовою.
		</p>
		{@render weeks('Звичайна тривалість навчання', 'Мова', 'Кількість тижнів')}
		<p>
			Для української це приблизно 1100 годин занять. Багато залежить від здібностей і від того, які мови ви вже знаєте.
		</p>

		<h2 id="you">Що це означає для вас?</h2>
		<p>
			Щоб познайомитися, замовити каву чи поговорити з родиною друга чи подруги, 1100 годин не потрібно. На курсі для
			початківців у паризькому університеті INALCO
			<a href={INALCO} rel="noopener">на рівень A1 відведено 60 годин занять</a>, а ще 60 годин наближають до A2.
		</p>
		<ul>
			<li>Пів години на день — це 60 годин за чотири місяці.</li>
			<li>Година на день — це 1100 годин приблизно за три роки.</li>
		</ul>
		<p>Це наші підрахунки. Домашні завдання до цих годин не входять, тож насправді часу піде більше.</p>

		<h2 id="easy">Що дається легше?</h2>
		<ul>
			<li><b>Абетка.</b> У ній 33 літери, і більшість завжди читається однаково. <a href={linkTo('/alphabet')}>Почніть із найлегших</a>.</li>
			<li><b>Немає артиклів.</b> «Книга» — це і a book, і the book.</li>
			<li><b>Один теперішній час.</b> «Я читаю» — це і I read, і I am reading.</li>
			<li><b>Дієслово «бути» в теперішньому часі зазвичай пропускають.</b> «Я студент» дослівно — I student.</li>
			<li><b>Є знайомі слова:</b> банк, музика, театр, телефон.</li>
		</ul>

		<h2 id="hard">Що дається важче?</h2>
		<ul>
			<li><b>Сім відмінків.</b> Закінчення слова залежить від його ролі в реченні. <a href={linkTo('/grammar/cases')}>Усі відмінки в таблицях</a>.</li>
			<li><b>Дієслова в парах.</b> «Читати» — про саму дію, «прочитати» — про її завершення. <a href={linkTo('/grammar/aspect')}>Як вибрати</a>.</li>
			<li><b>Наголос.</b> Він може падати на будь-який склад, і зазвичай його не позначають. На цьому сайті він позначений. <a href={linkTo('/stress')}>Потренуйте наголос</a>.</li>
			<li><b>Слова.</b> На англійські схожа лише невелика частина, решту треба вчити. <a href={linkTo('/common-words')}>Почніть із найуживаніших</a>.</li>
		</ul>

		<h2 id="slavic">А якщо ви вже знаєте іншу слов’янську мову?</h2>
		<p>
			Тоді буде легше. У <a href={ESTONIANS} rel="noopener">дослідженні за участю 30 естонців</a>, які знали
			російську на рівні B1–B2, але не вчили української, учасники дали близько 70 % правильних відповідей на завдання до українських текстів.
			Проте схожі слова часом мають різне значення: ось
			<a href={linkTo('/look-alikes')}>список таких слів для тих, хто знає російську чи польську</a>.
		</p>

		<h2 id="start">З чого почати?</h2>
		<ol>
			<li><a href={linkTo('/phrases')}>Послухайте й повторіть перші фрази</a>.</li>
			<li><a href={linkTo('/alphabet')}>Навчіться читати літери</a>.</li>
			<li><a href={linkTo('/review')}>Щодня вчіть кілька слів із картками</a>.</li>
		</ol>
		<p>Ще вагаєтеся? Прочитайте, <a href={linkTo('/russian-or-ukrainian')}>яку мову вчити: російську чи українську</a>.</p>
	{:else}
		<p class="lead">
			For an English speaker, Ukrainian is harder than Spanish and easier than Japanese. You can learn your
			first phrases in a few days. Speaking freely about difficult things takes years of regular practice.
		</p>

		<h2 id="time">How long does it take?</h2>
		<p>
			The US State Department teaches languages to its diplomats full time, and
			<a href={FSI} rel="noopener">publishes how long it usually takes</a>. By the end they can work in the
			language.
		</p>
		{@render weeks('Usual length of the course', 'Language', 'Weeks')}
		<p>
			For Ukrainian that is about 1,100 hours of class. Much depends on your talent for languages and on which ones you already know.
		</p>

		<h2 id="you">What does that mean for you?</h2>
		<p>
			You don’t need 1,100 hours to introduce yourself, order a coffee or chat with a friend’s family. In the
			beginners’ course at INALCO, a university in Paris,
			<a href={INALCO} rel="noopener">level A1 is planned for 60 hours of class</a>, and 60 more lead towards A2.
		</p>
		<ul>
			<li>Half an hour a day makes 60 hours in four months.</li>
			<li>An hour a day makes 1,100 hours in about three years.</li>
		</ul>
		<p>Those sums are ours. The hours don’t include homework, so expect it to take longer.</p>

		<h2 id="easy">What is easier than you might think?</h2>
		<ul>
			<li><b>The alphabet.</b> It has 33 letters, and most are always read the same way. <a href={linkTo('/alphabet')}>Start with the easiest ones</a>.</li>
			<li><b>No “a” or “the”.</b> <span lang="uk">Книга</span> is both “a book” and “the book”.</li>
			<li><b>One present tense.</b> <span lang="uk">Я читаю</span> is both “I read” and “I am reading”.</li>
			<li><b>“Am”, “is” and “are” are usually left out.</b> <span lang="uk">Я студент</span> is word for word “I student”.</li>
			<li><b>Some words you know already:</b> <span lang="uk">банк, музика, театр, телефон</span>.</li>
		</ul>

		<h2 id="hard">What is harder?</h2>
		<ul>
			<li><b>Seven cases.</b> The end of a word changes with its part in the sentence. <a href={linkTo('/grammar/cases')}>See all the cases in tables</a>.</li>
			<li><b>Verbs in pairs.</b> <span lang="uk">Читати</span> is about reading, <span lang="uk">прочитати</span> about finishing what you read. <a href={linkTo('/grammar/aspect')}>How to choose</a>.</li>
			<li><b>Stress.</b> It can fall on any syllable and is not usually marked. On this site it is. <a href={linkTo('/stress')}>Practise the stress</a>.</li>
			<li><b>The words.</b> Only a few look like English ones; the rest you have to learn. <a href={linkTo('/common-words')}>Start with the most common</a>.</li>
		</ul>

		<h2 id="slavic">What if you already know another Slavic language?</h2>
		<p>
			Then it is easier. In <a href={ESTONIANS} rel="noopener">a study</a>, 30 Estonians who knew Russian at level B1 to B2 but had not learned Ukrainian got about 70% right when tested on Ukrainian texts. But some words look alike and mean something else: here is
			<a href={linkTo('/look-alikes')}>a list of them for Russian and Polish</a>.
		</p>

		<h2 id="start">Where do you begin?</h2>
		<ol>
			<li><a href={linkTo('/phrases')}>Hear and say your first phrases</a>.</li>
			<li><a href={linkTo('/alphabet')}>Learn to read the letters</a>.</li>
			<li><a href={linkTo('/review')}>Learn a few words a day with flashcards</a>.</li>
		</ol>
		<p>Still choosing? Read <a href={linkTo('/russian-or-ukrainian')}>whether to learn Russian or Ukrainian</a>.</p>
	{/if}
	<p class="muted note"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
</TextPage>

<style>
	table {
		width: min(100%, 22rem);
		margin: 0.9rem 0;
		border-collapse: collapse;
	}

	caption {
		padding-bottom: 0.3rem;
		color: var(--muted);
		font-size: var(--text-sm);
		text-align: left;
	}

	th,
	td {
		padding: 0.4rem 0.6rem;
		border-bottom: 1px solid var(--border);
		font-weight: 400;
		text-align: left;
	}

	thead th {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	td,
	thead th:last-child {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.ours > * {
		font-weight: 700;
	}

	.note {
		margin-top: 1.75rem;
		font-size: var(--text-sm);
	}

	/* Large text on a phone: in Ukrainian the table was 7px wider than the screen */
	@media (max-width: 21rem) {
		th,
		td {
			padding-inline: 0;
		}
	}
</style>
