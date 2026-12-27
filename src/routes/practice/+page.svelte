<!-- Grammar practice: real sentences with a noun left out after a
     preposition, to be put in the case the preposition asks for (без цукру,
     на столі), nouns to be put in the form a number asks for, and verbs to
     be given the ending of their subject (я читаю, ти читаєш), and pairs of
     verbs to choose from (щодня читав, нарешті прочитав). A round is
     ten sentences (PracticeRound.svelte) over a few rules: those whose day
     has come, and up to two not met before. What was missed comes back at the
     end as another sentence of the same rule.

     Each rule is scheduled as a flashcard is (FSRS, src/lib/review/fsrs.ts)
     and kept with the flashcards (review.svelte.ts), so an account holds it
     and a sentence answered counts towards the day's reviews and the streak.

     For one who cannot read the letters yet, and has met no rule, a line on top
     leads to the alphabet first, in the words /learn has for it.

     Before a round: a toolbar (how to answer, Weak spots, Start), the lesson
     to practise next as /learn names it, a box to find a lesson by a word, and
     the lessons in eight groups, each a row that opens. With all 44 in sight
     the page was eight screens of a phone (the owner found it "very long",
     2026-12-23). A group opens to a row per lesson (lessonRows in lessons.ts):
     its short name, the words it teaches, a bar of one segment per rule
     coloured by how well it is held, and a button for a round of that lesson.
     A lesson opens in turn to its rules, each of which starts a round of that
     rule alone. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { RadioGroup } from 'bits-ui';
	import { onMount, tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { knownAmong, metAmong } from '#lib/alphabet/drill.ts';
	import { ALPHABET_LETTERS } from '#lib/alphabet/letters.ts';
	import HomeworkLink from '#lib/HomeworkLink.svelte';
	import Icon from '#lib/Icon.svelte';
	import KeptNote from '#lib/KeptNote.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PracticeRound from '#lib/PracticeRound.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { lettersFirst, readChoice, readsLetters, type PathChoice } from '#lib/learn/start.ts';
	import {
		LESSONS, isChosen, lessonRows, newPicks, openLesson, readOpenLesson, rememberOpenLesson
	} from '#lib/practice/lessons.ts';
	import { finds, isAsked } from '#lib/find.ts';
	import { homeworkName } from '#lib/practice/homework-name.ts';
	import { parseSet, type Homework } from '#lib/practice/homework.ts';
	import { POINTS_PATH, introPath, lessonHref, lessonName } from '#lib/practice/intros.ts';
	import { POINTS, cardKey, isPointKey, meaningOfPoint, pointOf, ruleOf, type Point } from '#lib/practice/points.ts';
	import { parseAnswer, stateOf, type Answer, type PointState } from '#lib/practice/round.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import type { PageProps } from './$types';
	import { WhenReady } from '#lib/when-ready.svelte.ts';

	let { data }: PageProps = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	/** Ids of the rules that have sentences, in the order they are best met. */
	let offered = $derived(POINTS.filter((point) => data.sentences[point.id]).map((point) => point.id));
	let met = $derived(offered.filter((id) => review.cards.has(cardKey(id))).length);
	/** What a round may start as new: not the rules of lessons the placement test placed out, unless asked for by name. */
	let picks = $derived(newPicks(offered, review.placedLessons, (id) => review.cards.has(cardKey(id))));
	// --- The letters, for one who cannot read them yet ---

	const LETTERS = ALPHABET_LETTERS.map(({ letter }) => letter);
	const alphabet = new Alphabet(review);
	let choice = $state<PathChoice>(null);
	let words = $derived([...review.cards.keys()].filter((key) => !isPointKey(key)).length);
	// Only the browser knows what was begun, so the server draws the line for
	// everyone without an account, and nothing moves for a newcomer. Where
	// something was begun it is not shown until the cards are read (data-begun,
	// app.html). With an account, not before its first answer: on a new device
	// one who had learnt the letters was sent to them for a second.
	let toLetters = $derived(review.ready
		? review.hasCopy && lettersFirst({
			reads: readsLetters({ known: knownAmong(alphabet.progress, LETTERS), total: LETTERS.length, skipped: alphabet.skipped }, review.start),
			words, rules: met, choice
		})
		: !data.user);

	/** The line goes with the button that was pressed, so Start takes the focus. */
	async function readsAlready() {
		alphabet.skip();
		await tick();
		startButton?.focus();
	}

	/** When the lessons were last drawn: how well a rule is held depends on the day. */
	let now = $state(Date.now());

	const held = (point: Point): PointState =>
		review.ready ? stateOf(review.cards.get(cardKey(point.id)), now) : 'new';

	// How to answer is this browser's to remember, as the alphabet trainer's choices are
	const ANSWER_KEY = 'practice-answer';
	let answers = $state<Answer>('auto');
	/** The lesson last opened when the page was, here or on /learn: the next one named must not change while lessons are looked through. */
	let last = $state<string | null>(null);
	/** The group and the lesson open now. */
	let openGroup = $state<string | null>(null);
	let opened = $state<string | null>(null);
	/** What was typed to find a lesson. */
	let query = $state('');
	let asked = $derived(isAsked(query));

	onMount(() => {
		void review.load();
		alphabet.load();
		choice = readChoice();
		last = readOpenLesson();
		try {
			answers = parseAnswer(localStorage.getItem(ANSWER_KEY));
		} catch {
			// Storage blocked: each rule is answered as suits it
		}
	});

	function setAnswer(value: string) {
		answers = parseAnswer(value);
		try {
			localStorage.setItem(ANSWER_KEY, answers);
		} catch {
			// Storage blocked: the choice lasts until the page is closed
		}
	}

	// --- The lessons ---

	let lessons = $derived(lessonRows(offered, held, review.placedLessons));
	let next = $derived(openLesson(lessons, last));
	/** The lists, each under its heading: the cases after prepositions, the verbs' own endings, which of two verbs, their patterns (дякувати + кому?), sentences of two parts, and the harder pronouns and numbers. */
	let groups = $derived(
		[
			{ id: 'practice-cases', label: m.learn.cases, rows: lessons.filter((lesson) => lesson.group === 'preposition') },
			{ id: 'practice-endings', label: m.learn.verbEndings, rows: lessons.filter((lesson) => lesson.group === 'endings') },
			{ id: 'practice-nouns', label: m.learn.nouns, rows: lessons.filter((lesson) => lesson.group === 'nouns') },
			{ id: 'practice-adjectives', label: m.learn.adjectives, rows: lessons.filter((lesson) => lesson.group === 'adjectives') },
			{ id: 'practice-choice', label: m.learn.verbChoice, rows: lessons.filter((lesson) => lesson.group === 'choice') },
			{ id: 'practice-verbs', label: m.learn.verbPatterns, rows: lessons.filter((lesson) => lesson.group === 'government') },
			{ id: 'practice-joining', label: m.learn.joining, rows: lessons.filter((lesson) => lesson.group === 'joining') },
			{ id: 'practice-finer', label: m.learn.finer, rows: lessons.filter((lesson) => lesson.group === 'finer') }
		].filter((group) => group.rows.length)
	);
	const meaning = (point: Point) => meaningOfPoint(m.practice.meaning, point, settings.lang);

	/** The groups with the lessons that what was typed finds; all of them while nothing is. */
	let shown = $derived(asked
		? groups.map((group) => ({ ...group, rows: group.rows.filter((lesson) => finds(query, [
			group.label, lessonName(lesson.id, settings.lang), ...lesson.cues,
			...lesson.points.flatMap(({ point }) => [ruleOf(point), takes(point) ?? '', meaning(point) ?? '', point.example])
		])) })).filter((group) => group.rows.length)
		: groups);
	let found = $derived(shown.reduce((n, group) => n + group.rows.length, 0));

	/** A group's first lessons, by name, while it is closed. */
	const NAMED = 3;

	function choose(id: string) {
		opened = opened === id ? null : id;
		if (opened) rememberOpenLesson(id);
	}

	/** What a rule asks for: the case of the noun, a verb's endings, or the verbs to choose between. */
	const takes = (point: Point) =>
		point.case
			? m.grammar.terms[point.case].name.toLocaleLowerCase(settings.lang)
				+ (point.number ? ` ${m.practice.ofNumber[point.number]}` : '')
			: (point.verbs ?? point.endings);

	// --- A round ---

	/** The round being answered: of rules chosen, of the weak spots, or of whatever is due. */
	let round = $state.raw<{ only?: readonly string[]; weak?: boolean; homework?: Homework } | null>(null);
	/** The round is answered and its score is on show (PracticeRound.svelte). */
	let over = $state(false);

	// /practice?rule=<id> and ?lesson=<id>, where /learn's lessons lead: a
	// round of that rule or that lesson starts at once. ?start, where the rules
	// due on /learn and the search page lead, is the round Start begins: every
	// rule whose day has come, mixed. Mixing rules over several days beat one
	// rule at a time for verb endings; within a single day it made no difference
	// (https://sc-pan.github.io/pdf/PTLOR_2019W.pdf). Not before the cards
	// are read: a round grades from them, and an empty map would make every
	// rule new again. Once for each time the link is followed: stopping must not
	// start it over, and neither does changing the language in the middle.
	let linked = $derived.by(() => {
		const rule = page.url.searchParams.get('rule');
		if (rule) return pointOf(rule) ? [rule] : null;
		const lesson = LESSONS.find((each) => each.id === page.url.searchParams.get('lesson'));
		return lesson ? lesson.points : null;
	});
	let mixed = $derived(page.url.searchParams.has('start'));
	/** With &set=…, the link is homework: the same sentences for everyone, answered the way the link says. */
	let homework = $derived.by((): Homework | undefined => {
		const { searchParams: asked } = page.url;
		const set = parseSet(asked.get('set'));
		if (!set || !linked) return undefined;
		return {
			set, rule: asked.get('rule') ?? undefined, lesson: asked.get('lesson') ?? undefined, typing: asked.get('answer') === 'type'
		};
	});
	/** The lesson whose homework box is open. */
	let setting = $state<string | null>(null);
	/** The part of the address the last linked round was begun for; '' for none. */
	let begun = $state.raw('');
	$effect(() => {
		if (!review.ready) return;
		const asked = linked || mixed ? page.url.search : '';
		if (asked === begun) return;
		begun = asked;
		// Back from a linked round to the page without one: the lessons again
		round = !asked ? null : linked ? { only: linked, homework } : {};
	});
	// The page stays in place from one linked round to the next, so a teacher who
	// had stopped one round and pressed "Open" on new homework got the list
	// again. The same link pressed a second time begins its round once more.
	afterNavigate(({ from, to }) => {
		if (from?.url.pathname === to?.url.pathname && from?.url.search === to?.url.search) begun = '';
	});

	// Not before the cards are read, for the same reason; a press meanwhile waits
	const whenReady = new WhenReady(() => review.ready);

	let startButton: HTMLButtonElement | undefined = $state();

	/** Back to the lessons. The button pressed is gone, so Start takes the focus. */
	async function stop() {
		round = null;
		now = Date.now();
		await tick();
		startButton?.focus();
	}
</script>

<PageMeta title="{m.meta.title.practice} · {m.meta.site}" description={m.meta.practice} />

<div class="ui-page page">
	<h1 class="ui-title" class:playing={round}>{m.pageTitle.practice}</h1>

	{#if !offered.length}
		<p class="note">{m.practice.none}</p>
	{:else if round}
		{#if round.homework && !over}
			<p class="muted homework">{m.practice.homework.is(homeworkName(round.homework, settings.lang))}</p>
		{/if}
		{#key round}
			<PracticeRound offered={round.only ? offered : picks} {...round} answers={round.homework ? (round.homework.typing ? 'type' : 'choice') : answers} bind:over onstop={stop} />
		{/key}
	{:else}
		{#if toLetters}
			<section class={['ui-card next letters', { unsure: !review.ready }]} aria-labelledby="practice-letters">
				<div class="next-text">
					<p class="muted">{m.practice.lettersFirst}</p>
					<h2 id="practice-letters">{m.home.start.letters}</h2>
					<p class="muted">{m.learn.today.met(metAmong(alphabet.progress, LETTERS), LETTERS.length)}</p>
				</div>
				<div class="letters-ways">
					<a class="ui-btn" href={linkTo('/alphabet')} aria-label="{m.home.start.lettersGo}: {m.home.start.letters}">
						{m.home.start.lettersGo} <Icon name="arrow-right" size={16} />
					</a>
					<button type="button" class="reads" aria-busy={whenReady.waiting === 'reads'} onclick={() => whenReady.press('reads', readsAlready)}>{m.learn.start.reads.name}</button>
				</div>
			</section>
		{/if}
		<section class="ui-card toolbar" aria-busy={!review.ready}>
			<div class="answer">
				<span class="label" id="practice-answer">{m.practice.answerLabel}</span>
				<RadioGroup.Root
					class="ui-segmented"
					orientation="horizontal"
					aria-labelledby="practice-answer"
					aria-describedby={answers === 'auto' ? 'practice-auto' : undefined}
					value={answers}
					onValueChange={setAnswer}
				>
					<RadioGroup.Item class="ui-segment" value="auto">{m.practice.answer.auto}</RadioGroup.Item>
					<RadioGroup.Item class="ui-segment" value="choice">
						<Icon name="list" size={16} />
						{m.practice.answer.choice}
					</RadioGroup.Item>
					<RadioGroup.Item class="ui-segment" value="type">
						<Icon name="keyboard" size={16} />
						{m.practice.answer.type}
					</RadioGroup.Item>
				</RadioGroup.Root>
			</div>
			<div class="go">
				{#if review.ready}<span class="muted met">{m.practice.met(met, offered.length)}</span>{/if}
				{#if met}
					<button type="button" class="ui-btn" title={m.practice.weakTitle} onclick={() => (round = { weak: true })}>
						<Icon name="target" size={16} />
						{m.practice.weak}
					</button>
				{/if}
				<button type="button" bind:this={startButton} class="ui-btn ui-btn-primary" aria-busy={whenReady.waiting === 'start'} onclick={() => whenReady.press('start', () => (round ??= {}))}>
					<Icon name="play" size={16} filled />
					{m.practice.start}
				</button>
			</div>
			{#if answers === 'auto'}<p class="muted auto" id="practice-auto">{m.practice.autoNote}</p>{/if}
		</section>
		<p class="all"><a href={linkTo(POINTS_PATH)}><Icon name="book" size={16} /> {m.intro.points}</a></p>

		{#if next}
			<div class="ui-card next">
				<div class="next-text">
					<p class="muted">{m.learn.points.next}</p>
					<h2>{lessonName(next.id, settings.lang)}</h2>
					<p class="cues" lang="uk">{next.cues.join(' · ')}</p>
				</div>
				<!-- As on /learn: a lesson not begun opens its page first -->
				<a class="ui-btn" href={linkTo(review.ready ? lessonHref(next, lessons) : `/practice?lesson=${next.id}`)}
					aria-label={m.practice.practiseLesson(lessonName(next.id, settings.lang))}>
					{m.learn.practise} <Icon name="arrow-right" size={16} />
				</a>
			</div>
		{/if}

		<div class="find">
			<input class="ui-field" type="search" bind:value={query} placeholder={m.practice.find.hint} aria-label={m.practice.find.label} autocomplete="off" />
			<p class="muted" role="status">{asked ? (found ? m.practice.find.found(found) : m.practice.find.none) : ''}</p>
		</div>

		{#if shown.length}
		<div class="ui-card groups">
		{#each shown as group (group.id)}
		{@const unfolded = asked || openGroup === group.id}
		{@const known = group.rows.filter((lesson) => lesson.known === lesson.points.length).length}
		<section aria-labelledby={group.id}>
		<!-- While a word is being looked for every group left is open, and there is nothing to press -->
		{#if asked}
			<h2 class="found" id={group.id}>{group.label}</h2>
		{:else}
			<h2>
				<button type="button" class="group" aria-expanded={unfolded} aria-controls="{group.id}-lessons"
					onclick={() => (openGroup = unfolded ? null : group.id)}>
					<span class="group-text">
						<span id={group.id}>{group.label}</span>
						{#if !unfolded}
							<small>{group.rows.slice(0, NAMED).map((lesson) => lessonName(lesson.id, settings.lang)).join(' · ')}{#if group.rows.length > NAMED}{' '}{m.practice.andMore(group.rows.length - NAMED)}{/if}</small>
						{/if}
					</span>
					<span class="muted">{known ? m.practice.lessonsKnown(known, group.rows.length) : m.learn.features.note.lessons(group.rows.length)}</span>
					<span class="fold-mark"><Icon name="chevron-down" size={18} /></span>
				</button>
			</h2>
		{/if}
		{#if unfolded}
		<div class="rows" id="{group.id}-lessons">
			{#each group.rows as lesson (lesson.id)}
				{@const isOpen = lesson.id === opened}
				{@const name = lessonName(lesson.id, settings.lang)}
				<div class="row" class:open={isOpen}>
					<div class="head">
						<button
							type="button"
							class="toggle"
							aria-expanded={isOpen}
							aria-controls="lesson-{lesson.id}"
							onclick={() => choose(lesson.id)}
						>
							<span class="chevron"><Icon name="chevron-right" size={16} /></span>
							<span class="n">{lesson.n}</span>
							<span class="names">
								<b>{name}</b>
								<small lang="uk">{lesson.cues.join(' · ')}</small>
								{#if lesson.placed}<small class="placed">{m.path.knownFromTest}</small>{/if}
							</span>
							<span class="segments" aria-hidden="true">
								{#each lesson.points as { point, state } (point.id)}<i data-state={state}></i>{/each}
							</span>
							{#if review.ready}
								<span class="muted count" aria-hidden="true">{m.practice.ofTotal(lesson.known, lesson.points.length)}</span>
								<span class="ui-sr-only">{m.learn.rulesKnown(lesson.known, lesson.points.length)}</span>
							{/if}
						</button>
						<button
							type="button"
							class="ui-btn small"
							aria-label={m.practice.practiseLesson(name)}
							title={m.practice.practiseLesson(name)}
							aria-busy={whenReady.waiting === lesson.id}
							onclick={() => whenReady.press(lesson.id, () => (round = { only: lesson.points.map(({ point }) => point.id) }))}
						>
							<Icon name="play" size={14} filled />
							<span class="wide" aria-hidden="true">{m.learn.practise}</span>
						</button>
					</div>

					{#if isOpen}
						<div class="fold" id="lesson-{lesson.id}">
							<!-- The lesson's page, which explains its rules before or after a round -->
							<a class="explain" href={linkTo(introPath(lesson.id))}>
								<Icon name="book" size={16} />
								{m.intro.explain}
							</a>
							{#if setting === lesson.id}
								<HomeworkLink lesson={lesson.id} points={lesson.points.map(({ point }) => point)} onclose={() => (setting = null)} />
							{:else}
								<button type="button" class="explain set" onclick={() => (setting = lesson.id)}>
									<Icon name="share" size={16} />
									{m.practice.homework.make}
								</button>
							{/if}
							<!-- Wide: the table, as on /learn -->
							<table>
								<thead>
									<tr>
										<th>{lesson.group === 'preposition' ? m.learn.column.after : isChosen(lesson.group) ? m.practice.verb.clues : lesson.group === 'adjectives' ? m.grammar.terms.adjective.name : lesson.group === 'nouns' ? m.learn.column.word : m.learn.column.verb}</th>
										<!-- A choice's verbs are in the lesson's row above, and a column of them pushed the button off the card -->
										{#if !isChosen(lesson.group)}<th>{lesson.group === 'endings' || lesson.group === 'nouns' || lesson.group === 'adjectives' ? m.practice.rule.endings : m.learn.column.takes}</th>{/if}
										<th>{m.learn.column.means}</th>
										<th>{m.learn.column.example}</th>
										<th>{m.learn.column.state}</th>
										<th><span class="ui-sr-only">{m.learn.practise}</span></th>
									</tr>
								</thead>
								<tbody>
									{#each lesson.points as { point, state } (point.id)}
										<tr>
											<td class="cue" lang="uk">{ruleOf(point)}</td>
											{#if !point.verbs}<td lang={point.endings ? 'uk' : undefined}>{takes(point)}</td>{/if}
											<td>{meaning(point)}</td>
											<td class="example" lang="uk">{point.example}</td>
											<td><span class="state" data-state={state}><i></i>{m.learn.state[state]}</span></td>
											<td>
												<button
													type="button"
													class="practise"
													title={m.practice.only}
													aria-busy={whenReady.waiting === point.id}
													onclick={() => whenReady.press(point.id, () => (round = { only: [point.id] }))}
												>
													{m.learn.practise} <Icon name="arrow-right" size={16} />
												</button>
											</td>
										</tr>
									{/each}
								</tbody>
							</table>

							<!-- A phone: one line a rule, the whole line starting its round -->
							<ul class="list">
								{#each lesson.points as { point, state } (point.id)}
									<li>
										<button
											type="button"
											title={m.practice.only}
											aria-busy={whenReady.waiting === point.id}
											onclick={() => whenReady.press(point.id, () => (round = { only: [point.id] }))}
										>
											<span class="cue" lang="uk">{ruleOf(point)}</span>
											<span class="mid">
												<span lang={point.endings || point.verbs ? 'uk' : undefined}>{takes(point)}</span>
												<small>
													{#if meaning(point)}{meaning(point)}{' · '}{/if}<b lang="uk">{point.example}</b>
												</small>
											</span>
											<span class="state" data-state={state}>
												<i></i><span class="ui-sr-only">{m.learn.state[state]}</span>
											</span>
											<Icon name="chevron-right" size={16} />
										</button>
									</li>
								{/each}
							</ul>
						</div>
					{/if}
				</div>
			{/each}
		</div>
		{/if}
		</section>
		{/each}
		</div>
		{/if}

		<KeptNote />
	{/if}
</div>

{#if !round || over}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		/* One column, never wider than the screen: something too wide inside it
		   wraps or shrinks instead of pushing the card past the edge */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: 1.75rem;
	}

	/* During a round on a phone the title gives its room to the sentence; it
	   stays for screen readers. The card then reaches the foot of the screen
	   with the sentence in the middle (PracticeGap.svelte). */
	@media (max-width: 600px) {
		.page:has(h1.playing) {
			padding-top: 0.75rem;
		}

		h1.playing {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}

	p,
	ul {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.note,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* Every lesson's explanation, for someone who came to read and not to be asked */
	.all a {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
		min-height: 1.5rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* The colours of how well a rule is held, as /learn showed them until 2026-11-18:
	   known in full, being learnt a tint of it, shaky amber, not begun an empty box */
	[data-state='known'] {
		--state: var(--pill-1-line);
	}

	[data-state='learning'] {
		--state: color-mix(in srgb, var(--pill-1-line) 45%, var(--surface));
	}

	[data-state='weak'] {
		--state: var(--pill-3-line);
	}

	[data-state='new'] {
		--state: var(--surface-2);
	}

	/* --- The toolbar: how to answer on the left, what to start on the right --- */
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1rem;
		padding: 0.75rem 1rem;
	}

	/* On a line of its own under the choices */
	.auto {
		flex-basis: 100%;
	}

	.answer,
	.go {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.label {
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-size: 1rem;
		font-weight: 700;
		line-height: 1.35;
	}

	/* --- The lesson to practise next --- */
	.next {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.8rem 1rem;
	}

	/* The letters first: the way there, and under it the word of one who reads
	   them. On a phone they go under the text, which they left a few letters'
	   width at 320 pixels in Ukrainian. */
	.letters {
		flex-wrap: wrap;
		gap: 0.6rem 1rem;
	}

	.letters .next-text {
		flex: 1 1 18rem;
	}

	:global(:root[data-begun]) .letters.unsure {
		display: none;
	}

	.letters-ways {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 1rem;
	}

	.reads {
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	.next-text {
		min-width: 0;
	}

	.next .ui-btn {
		flex: none;
	}

	.cues {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	/* --- The box that finds a lesson, and how many it found --- */
	.find p:empty {
		display: none;
	}

	.find p {
		margin-top: 0.4rem;
	}

	/* --- A group of lessons: a row that opens --- */
	.groups {
		overflow: hidden;
	}

	section + section {
		border-top: 1px solid var(--border);
	}

	.found {
		padding: 0.75rem 1rem 0.4rem;
	}

	.group {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.8rem 1rem;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.group:focus-visible {
		outline-offset: -3px;
	}

	.group-text {
		display: grid;
		gap: 0.1rem;
	}

	.group small {
		color: var(--ink-2);
		font-size: var(--text-sm);
		font-weight: 400;
		line-height: 1.4;
	}

	.group .muted {
		font-weight: 400;
		white-space: nowrap;
	}

	.fold-mark {
		display: flex;
		color: var(--muted);
		transition: transform var(--duration);
	}

	.group[aria-expanded='true'] .fold-mark {
		transform: rotate(180deg);
	}

	/* --- A row per lesson --- */
	.rows {
		border-top: 1px solid var(--border);
	}

	.row + .row {
		border-top: 1px solid var(--border);
	}

	.row.open {
		background: color-mix(in srgb, var(--accent-soft) 45%, transparent);
	}

	.head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.6rem;
		padding-right: 1rem;
	}

	/* The row opens its lesson: chevron, number, names, bar and count */
	.toggle {
		display: grid;
		grid-template-columns: 1rem 1.2rem minmax(0, 1fr) 9rem 3.5rem;
		align-items: center;
		gap: 0.6rem;
		padding: 0.7rem 0 0.7rem 1rem;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.chevron {
		display: flex;
		color: var(--muted);
		transition: transform var(--duration);
	}

	.open .chevron {
		transform: rotate(90deg);
	}

	.n {
		/* On a phone 10 stood as a 1 over a 0 */
		white-space: nowrap;
		color: var(--muted);
		font-weight: 700;
	}

	/* The words under the name: beside it they broke a long name into three lines */
	.names {
		display: grid;
		min-width: 0;
	}

	.names b {
		font-weight: 650;
	}

	.names small {
		/* In a column on a phone it would otherwise keep its full width and run under the bar */
		max-width: 100%;
		overflow: hidden;
		color: var(--muted);
		font-size: var(--text-sm);
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	/* A lesson the placement test placed out (lessons.ts, placed) */
	.names small.placed {
		flex: none;
		color: var(--right);
	}

	.segments {
		display: flex;
		gap: 3px;
	}

	.segments i {
		flex: 1;
		height: 0.4rem;
		border-radius: 2px;
		background: var(--state);
	}

	.segments [data-state='new'],
	.state[data-state='new'] i {
		box-shadow: inset 0 0 0 1px var(--border-strong);
	}

	.count {
		text-align: right;
		white-space: nowrap;
	}

	.ui-btn.small {
		padding: 0.3rem 0.65rem;
	}

	/* --- The open lesson's rules --- */
	.fold {
		padding: 0 1rem 0.9rem 3.6rem;
	}

	/* The lesson's page, above its rules */
	.explain {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0.1rem 0 0.4rem;
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* The button beside the lesson's link looks like it: both are things to do with the lesson */
	.set {
		min-height: 24px;
		margin-left: 1rem;
		padding: 0;
		border: 0;
		background: none;
		font-family: inherit;
		cursor: pointer;
	}

	.homework {
		margin: 0;
	}

	.state {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		white-space: nowrap;
	}

	.state i {
		flex: none;
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 2px;
		background: var(--state);
	}

	.cue {
		font-family: var(--font-headword);
		font-weight: 800;
		white-space: nowrap;
	}

	/* No frame round the table: rules between the rows only, as on /learn */
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--text-sm);
	}

	th {
		padding: 0 0.75rem 0.4rem 0;
		color: var(--muted);
		font-size: var(--text-xs);
		font-weight: 600;
		text-align: left;
		white-space: nowrap;
	}

	td {
		padding: 0.5rem 0.75rem 0.5rem 0;
		border-top: 1px solid var(--border);
		vertical-align: middle;
	}

	td:last-child,
	th:last-child {
		padding-right: 0;
		text-align: right;
	}

	td.cue {
		font-size: 1rem;
	}

	.example {
		font-family: var(--font-headword);
		font-weight: 600;
		white-space: nowrap;
	}

	.practise {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}

	.practise:disabled,
	.list button:disabled {
		cursor: default;
	}

	/* On a phone the list takes the table's place */
	.list {
		display: none;
	}

	.list button {
		display: grid;
		grid-template-columns: 4.6rem minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.6rem;
		width: 100%;
		padding: 0.6rem 0;
		border: 0;
		border-top: 1px solid var(--border);
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.list .cue {
		font-size: 1rem;
		white-space: normal;
	}

	.mid {
		display: grid;
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.mid small {
		color: var(--muted);
		font-weight: 400;
	}

	.mid b {
		color: var(--ink);
		white-space: nowrap;
	}

	.list button > :global(svg) {
		color: var(--muted);
	}

	@media (hover: hover) {
		.toggle:hover b,
		.group:hover [id] {
			color: var(--accent);
		}

		.practise:hover:not(:disabled) {
			color: var(--link-hover);
		}
	}

	/* A phone: the toolbar stacked, the rows without their count, the rules as a list */
	@media (max-width: 640px) {
		.page {
			gap: 0.8rem;
			padding-top: 1rem;
		}

		.toolbar {
			flex-direction: column;
			align-items: stretch;
			gap: 0.7rem;
			padding: 0.8rem;
		}

		/* The three ways need the whole line: under their label, without their marks */
		.answer {
			display: grid;
			gap: 0.4rem;
		}

		.answer :global(.ui-segment svg) {
			display: none;
		}

		/* What Automatic means stays by it, over Start */
		.auto {
			flex-basis: auto;
		}

		.go {
			order: 1;
		}

		.answer :global(.ui-segmented) {
			flex: 1;
		}

		.go {
			flex-wrap: wrap;
			gap: 0.6rem;
		}

		.met {
			flex-basis: 100%;
		}

		.go .ui-btn {
			flex: 1;
			justify-content: center;
		}

		.head {
			padding-right: 0.8rem;
		}

		.toggle {
			grid-template-columns: 1rem 1rem minmax(0, 1fr) 4.5rem;
			gap: 0.5rem;
			padding: 0.65rem 0 0.65rem 0.8rem;
		}

		.count,
		.wide {
			display: none;
		}

		.fold {
			padding: 0 0.8rem 0.6rem;
		}

		table {
			display: none;
		}

		.list {
			display: grid;
		}
	}
</style>
