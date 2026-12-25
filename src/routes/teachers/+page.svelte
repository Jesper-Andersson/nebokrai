<!-- For teachers: what the site has for a lesson, how to set homework with it,
     and what may be copied. Read as a teacher in December 2026, no page said
     any of it: that no account is needed, that a lesson has a level and a link
     of its own, or whether a page may be printed for the class. Linked from
     the foot of every page. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<TextPage title={m.pageTitle.teachers} metaTitle={m.meta.title.teachers} description={m.meta.teachers}>
	{#if settings.lang === 'uk'}
		<p class="lead">
			Небокрай безкоштовний, без реклами, і вашим учням не потрібен обліковий запис. Ось що стане
			в пригоді на уроці та вдома.
		</p>

		<h2 id="lesson">На уроці</h2>
		<ul>
			<li>
				<a href={linkTo('/grammar/points')}>Пояснення граматики</a> впорядковано за рівнями від A1 до B1
				згідно з державним стандартом 2024 року; кілька рівнів, яких у стандарті немає, визначили ми самі. Самі
				пояснення написано англійською. У кожного своя адреса, тож учневі можна надіслати саме потрібну сторінку, наприклад
				<a href={linkTo('/grammar/cases/accusative')}>знахідний відмінок</a>.
			</li>
			<li>
				<a href={linkTo('/read')}>Оповідання</a> відкриваються без англійського перекладу; його можна
				ввімкнути, коли він знадобиться. У словнику переклад прикладів приховано, доки на нього не натиснути.
			</li>
			<li>
				<a href={linkTo('/dialogues')}>Діалоги</a>, <a href={linkTo('/phrases')}>перші фрази</a> й
				<a href={linkTo('/topics')}>слова за темами</a> мають наголоси, і їх можна послухати.
			</li>
			<li>На великому екрані збільште сторінку в браузері до 200 %: текст перебудується й не вийде за край.</li>
		</ul>

		<h2 id="homework">Домашнє завдання</h2>
		<ol>
			<li>На сторінці <a href={linkTo('/practice')}>вправ із граматики</a> відкрийте урок і натисніть «{m.practice.homework.make}».</li>
			<li>Виберіть увесь урок або одне правило, а також спосіб відповіді: вибирати чи вводити.</li>
			<li>Надішліть учням посилання. Усі отримають ті самі десять речень.</li>
			<li>
				Наприкінці учень бачить усі свої відповіді разом із правильними й може надіслати їх вам одним
				повідомленням. На сайті цей результат не зберігається.
			</li>
		</ol>

		<h2 id="words">Список слів для групи</h2>
		<p>
			Збережіть слова до списку на сторінці <a href={linkTo('/saved')}>збережених слів</a> і поділіться
			ним за посиланням: учні зможуть тренувати ці слова й зберегти їх собі. В одному посиланні може бути до 200 слів.
		</p>

		<h2 id="print">Друк</h2>
		<p>
			Пояснення, оповідання, діалоги, теми, абетку, сторінки слів і ваші власні списки слів можна друкувати просто з браузера. Меню й
			кнопки на папір не потрапляють, а текст завжди темний на білому. Прихований переклад не друкується: якщо він
			потрібен, спершу відкрийте його.
		</p>

		<h2 id="copying">Чи можна копіювати?</h2>
		<p>
			Так, для навчання. Пояснення граматики, діалоги, фрази й добірки слів можна безкоштовно друкувати
			та копіювати для своїх учнів; просимо лише вказати nebokrai.app. Словник, речення-приклади,
			оповідання й записи мають власні ліцензії, і деякі не дозволяють комерційного використання. Їх описано на
			сторінці <a href={linkTo('/sources')}>«Джерела й ліцензії»</a>.
		</p>

		<h2 id="wrong">Щось звучить неправильно?</h2>
		<p>
			Якщо пояснення, речення чи наголос здається вам хибним, <a href={linkTo('/report')}>напишіть нам</a>.
			Ми також будемо раді почути, чого бракує для ваших уроків.
		</p>
	{:else}
		<p class="lead">
			Nebokrai is free and has no ads, and your students need no account. Here is what you can use
			in a lesson and at home.
		</p>

		<h2 id="lesson">In a lesson</h2>
		<ul>
			<li>
				The <a href={linkTo('/grammar/points')}>grammar explanations</a> are sorted by level, A1 to B1, after
				Ukraine’s State Standard of 2024; a few that the Standard does not list are our own estimate. Each has its
				own address, so you can send a student the very page they need, such as
				<a href={linkTo('/grammar/cases/accusative')}>the accusative</a>.
			</li>
			<li>
				<a href={linkTo('/read')}>Stories</a> open without the English, which you can switch on when it is
				needed. In the dictionary, the English of an example stays hidden until you press it.
			</li>
			<li>
				The <a href={linkTo('/dialogues')}>dialogues</a>, <a href={linkTo('/phrases')}>first phrases</a> and
				<a href={linkTo('/topics')}>words by topic</a> have stress marks and can be listened to.
			</li>
			<li>On a big screen, zoom the page to 200% in your browser: the text rearranges itself and stays inside the edges.</li>
		</ul>

		<h2 id="homework">Homework</h2>
		<ol>
			<li>In <a href={linkTo('/practice')}>grammar practice</a>, open a lesson and press “{m.practice.homework.make}”.</li>
			<li>Pick the whole lesson or one rule, and whether to answer by choosing or by typing.</li>
			<li>Send your students the link. They all get the same ten sentences.</li>
			<li>
				At the end, a student sees all their answers beside the right ones and can send them to you in one
				message. The site does not keep this result.
			</li>
		</ol>

		<h2 id="words">A word list for your class</h2>
		<p>
			Put words in a list on your <a href={linkTo('/saved')}>saved words</a> page and share it by link. Your
			students can practise the words and save them for themselves. One link holds up to 200 words.
		</p>

		<h2 id="print">Printing</h2>
		<p>
			You can print the explanations, stories, dialogues, topics, the alphabet, the word pages and your own word
			lists straight from your browser. Menus and buttons stay off the paper, and the text is always dark on white. Hidden English is not
			printed, so show it first if you want it on the page.
		</p>

		<h2 id="copying">May I copy it?</h2>
		<p>
			Yes, for teaching. You may print and copy the grammar explanations, dialogues, phrases and word topics
			for your students, free of charge; we only ask that you name nebokrai.app. The dictionary, the example
			sentences, the stories and the recordings have licences of their own, and some do not allow commercial use. See
			<a href={linkTo('/sources')}>Sources and licences</a>.
		</p>

		<h2 id="wrong">Does something sound wrong?</h2>
		<p>
			If an explanation, a sentence or a stress mark looks wrong to you, <a href={linkTo('/report')}>tell us</a>.
			We would also like to hear what your lessons still lack.
		</p>
	{/if}
</TextPage>
