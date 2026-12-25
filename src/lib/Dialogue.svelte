<!-- One everyday dialogue (/dialogues/cafe, dialogues.ts). The whole
     conversation first, with its English in the open, each line to be heard
     and each word to be tapped; then the learner's own part, said from memory.

       Everyday dialogues · 1 of 5
       At the café
       BARISTA  (play)  До́брий день! Що бажа́єте?
                        Hello! What would you like?
       YOU      (play)  …                              (tinted)
       [Play the dialogue]  [Practise your part]

     The practice (SayRound.svelte) stands in place of the dialogue. As
     with the first phrases, a practised one comes back on later days
     (returns.ts), and on such a day its practice is offered above the text.

     Each line has a sound file made with a computer voice (spoken.ts). They
     were left to the browser's own voice until 2026-12-22, and a browser
     without a Ukrainian one, as on many Windows computers, had no buttons. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import LinkColumns from '#lib/LinkColumns.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import SayRound from '#lib/SayRound.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import {
		DIALOGUES, DIALOGUE_IDS, dialoguePath, dialogueReturns, newDialogueRound, nextDialogue, said,
		type DialogueId, type DialogueProgress, type DialogueRound as Round
	} from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { MOVING_PATH, isMoving, repliesPath } from '#lib/moving.ts';
	import { latin } from '#lib/latin.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { keepPhrases } from '#lib/keep-phrases.ts';
	import { useSettings } from '#lib/settings.ts';
	import { lacksUkrainian, play, type Ended } from '#lib/speak.ts';
	import { SPOKEN } from '#lib/spoken.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	let { id, spoken = SPOKEN }: {
		id: DialogueId;
		/** The computer voice's files; without a connection, those kept here. */
		spoken?: Readonly<Record<string, string>>;
	} = $props();

	const settings = useSettings();
	const radio = useRadio();
	const tellSilent = useTellSilent();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let lines = $derived(DIALOGUES[id]);
	const who = (mine: boolean) => (mine ? m.dialogues.you : m.dialogues.other[id]);

	let progress = $derived<DialogueProgress>(review.progress.dialogues?.sets ?? {});
	// Set in the browser: until then nothing is due
	let today = $state(0);
	let isDue = $derived(today > 0 && dialogueReturns.due(progress, today).includes(id));
	let left = $derived(dialogueReturns.daysLeft(progress, id, today));
	let following = $derived(nextDialogue(id));
	/** One of the situations of moving to Ukraine: its replies are the next step there, with a connection. */
	let replies = $derived(isMoving(id) && !review.offline ? repliesPath(id) : null);

	onMount(() => {
		today = dayNumber(Date.now());
		// The account may know dialogues practised on another device
		void review.load();
		if (!review.offline) void keepPhrases(lines.map(({ text }) => text));
		// Chrome's list of voices is empty at first and is filled in a moment later
		const look = () => (mute = lacksUkrainian());
		look();
		const voices = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
		voices?.addEventListener?.('voiceschanged', look);
		return () => {
			voices?.removeEventListener?.('voiceschanged', look);
			hush();
		};
	});

	// --- Hearing it ---

	/** The browser has no Ukrainian voice for a line without its file. */
	let mute = $state(false);
	/** Every line can be heard: always with a connection, and without one when the sound was kept. */
	let heard = $derived(!mute || lines.every(({ text }) => spoken[text]));
	/** The line sounding now, by its place. */
	let sounding = $state<number | null>(null);
	/** The whole dialogue is being played. */
	let running = $state(false);
	let stopSound = () => {};
	/** Turns the radio up again after the whole dialogue: between two lines it came back at full strength. */
	let unduckAll = () => {};
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Between two speakers, as long as a person takes to answer. */
	const BETWEEN_MS = 700;
	/** Some browsers never say that a voice has ended: the longest line takes about six seconds. */
	const LONGEST_MS = 12_000;

	function ranOut() {
		running = false;
		unduckAll();
		unduckAll = () => {};
	}

	function hush() {
		clearTimeout(timer);
		ranOut();
		stopSound();
		stopSound = () => {};
	}

	function sound(i: number, then: (how: Ended) => void = () => {}) {
		const unduck = radio.duck();
		sounding = i;
		let late = false;
		let guard: ReturnType<typeof setTimeout> | undefined;
		const stop = play(plain(lines[i].text), spoken[lines[i].text], (how) => {
			unduck();
			clearTimeout(guard);
			if (sounding === i) sounding = null;
			tellSilent(how);
			then(late ? 'heard' : how);
		});
		if (sounding === i) {
			guard = setTimeout(() => {
				late = true;
				stop();
			}, LONGEST_MS);
		}
		stopSound = stop;
	}

	function hear(i: number) {
		hush();
		sound(i);
	}

	function playAll() {
		hush();
		running = true;
		unduckAll = radio.duck(true);
		const from = (i: number) =>
			sound(i, (how) => {
				if (!running) return;
				// Not to be had, or cut short by another sound of the page: the rest would go the same way
				if (how !== 'heard' || i + 1 === lines.length) ranOut();
				else timer = setTimeout(() => from(i + 1), BETWEEN_MS);
			});
		from(0);
	}

	// --- The round ---

	let round = $state.raw<Round | null>(null);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		hush();
		round = newDialogueRound(id);
		// The button stands under the dialogue: on a phone the page stayed scrolled down
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
	}

	function answer(knew: boolean) {
		if (!round) return;
		hush();
		round = said(round, knew);
		if (round.queue.length) return;
		// The page may have been open since yesterday
		today = dayNumber(Date.now());
		const after = dialogueReturns.practised(progress, id, today);
		if (after !== progress) review.changeProgress('dialogues', withSets(review.progress.dialogues, after, Date.now()), false);
		// Also when practised before its day, which leaves the dialogue as it was
		review.finishRound(Date.now());
	}

	function backToText() {
		hush();
		returned = true;
		round = null;
	}

	const takeBack = (button: HTMLElement) => {
		if (returned) button.focus();
		returned = false;
	};
</script>

<PageMeta title="{m.dialogues.name[id]} · {m.meta.title.dialogues} · {m.meta.site}" description="{m.dialogues.scene[id]} {m.dialogues.lead}" />

{#snippet listen(i: number, label: string)}
	<button
		type="button"
		class={['ui-icon-btn', { sounding: sounding === i }]}
		aria-label={m.word.playVoice}
		aria-describedby={label}
		onclick={() => hear(i)}
	>
		<Icon name="speaker" size={18} />
	</button>
{/snippet}

{#snippet line(i: number, label: string)}
	<div class={['line', { mine: lines[i].mine }]}>
		{#if heard}{@render listen(i, label)}{/if}
		<div class={['said', { silent: !heard }]}>
			<span class="who">{who(lines[i].mine)}</span>
			<p class="uk" id={label}>{#if review.offline}<span class="plain" lang="uk">{lines[i].text}</span>{:else}<Sentence text={lines[i].text} />{/if}</p>
			{#if settings.roman === 'on'}<p class="small">{latin(lines[i].text)}</p>{/if}
			<p class="en" lang="en">{lines[i].meaning}</p>
		</div>
	</div>
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first line -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="place"><a href={linkTo('/dialogues')}>{m.pageTitle.dialogues}</a> · {m.dialogues.place(DIALOGUE_IDS.indexOf(id) + 1, DIALOGUE_IDS.length)}</p>
		<h1 class="ui-title">{m.dialogues.name[id]}</h1>
		<p class="lead">{m.dialogues.scene[id]}</p>
	</header>

	{#if !round}
		{#if isDue}
			<section class="ui-card again">
				<p>{m.dialogues.again}</p>
				<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>{m.dialogues.practise}</button>
			</section>
		{/if}
		<ol class="talk">
			{#each lines as { text }, i (text)}
				<li>{@render line(i, `line-${i}`)}</li>
			{/each}
		</ol>

		<div class="buttons">
			{#if heard}
				<button type="button" class="ui-btn" onclick={() => (running ? hush() : playAll())}>
					<Icon name={running ? 'stop' : 'play'} size={16} />
					{running ? m.dialogues.stopAll : m.dialogues.playAll}
				</button>
			{/if}
			<button type="button" class={['ui-btn', { 'ui-btn-primary': !isDue }]} onclick={practise} {@attach takeBack}>
				{m.dialogues.practise}
			</button>
		</div>
		<p class="note">{heard ? m.dialogues.voice : m.offlinePhrases.silent}</p>

		<aside class="ui-card tip"><p><Mixed text={m.dialogues.tip[id]} /></p></aside>
		{#if !review.offline}<p class="note"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>{/if}

		{#if replies}
			<p class="buttons">
				<a class="ui-btn" href={linkTo(replies)}>{m.moving.replies} <Icon name="arrow-right" size={16} /></a>
				<a class="ui-btn" href={linkTo(MOVING_PATH)}>{m.pageTitle['moving-to-ukraine']}</a>
			</p>
		{/if}

		<nav aria-labelledby="dialogue-all">
			<h2 class="ui-label" id="dialogue-all">{m.dialogues.all}</h2>
			<LinkColumns
				card
				links={DIALOGUE_IDS.map((other) => ({
					href: dialoguePath(other), name: m.dialogues.name[other], current: other === id,
					done: progress[other] && m.dialogues.practised
				}))}
			/>
		</nav>
	{:else if !over}
		{@const asked = round.queue[0]}
		{#snippet cue(label: string)}{@render line(asked - 1, label)}{/snippet}
		{#snippet own(label: string)}{@render line(asked, label)}{/snippet}
		<SayRound
			{round} meaning={lines[asked].meaning} show={m.dialogues.show} cue={asked > 0 ? cue : undefined} line={own}
			onanswer={answer} onstop={backToText}
		/>
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="dialogue-score dialogue-return" {@attach (heading) => heading.focus()}>{m.dialogues.done}</h2>
			<p id="dialogue-score">{m.dialogues.score(round.total - round.missed.length, round.total)}</p>
			{#if round.missed.length}
				<h3 class="ui-label">{m.dialogues.missed}</h3>
				<div class="talk missed">
					{#each round.missed as i (i)}{@render line(i, `missed-${i}`)}{/each}
				</div>
			{/if}
			<p id="dialogue-return">{left === null ? m.dialogues.finished : m.dialogues.returns(left)}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={backToText}>{m.dialogues.back}</button>
				<button type="button" class="ui-btn" onclick={practise}>{m.alphabet.again}</button>
				{#if replies}
					<a class="ui-btn ui-btn-primary" href={linkTo(replies)}>{m.moving.replies} <Icon name="arrow-right" size={16} /></a>
				{:else if following}
					<a class="ui-btn ui-btn-primary" href={linkTo(dialoguePath(following))}>
						{m.dialogues.next(m.dialogues.name[following])} <Icon name="arrow-right" size={16} />
					</a>
				{:else}
					<a class="ui-btn ui-btn-primary" href={linkTo('/dialogues')}>{m.dialogues.all} <Icon name="arrow-right" size={16} /></a>
				{/if}
			</div>
		</section>
	{/if}
</div>

{#if !review.offline && (!round || over)}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p,
	h2,
	h3,
	ol {
		margin: 0;
	}

	ol {
		padding: 0;
		list-style: none;
	}

	.place,
	.note {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.place a {
		display: inline-block;
		min-height: 1.5rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.note a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	.talk {
		display: grid;
		gap: 0.5rem;
	}

	/* Without its button the text keeps the wide column */
	.said.silent {
		grid-column: 1 / -1;
	}

	/* As a sentence whose words can be pressed (Sentence.svelte), where none can be looked up */
	.plain {
		font-family: var(--font-reading);
	}

	/* Each line a card, the learner's own tinted and set in from the left: who
	   speaks is told by the name first, and by these at a glance */
	.line {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: start;
		gap: 0 0.6rem;
		margin-inline-end: 2rem;
		padding: 0.65rem 0.9rem 0.75rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		text-align: start;
	}

	.line.mine {
		margin-inline: 2rem 0;
		border-color: transparent;
		background: var(--accent-soft);
	}

	.said {
		display: grid;
		gap: 0.1rem;
		min-width: 0;
	}

	.who {
		color: var(--ink);
		font-size: var(--text-sm);
		font-weight: 700;
	}

	.uk {
		color: var(--ink);
		font-size: 1.15rem;
		line-height: 1.5;
	}

	.small,
	.en {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.sounding {
		background: var(--accent);
		color: var(--accent-ink);
	}

	.tip {
		padding: 0.9rem 1rem;
	}

	/* A day to practise again: the words, and the button beside or under them */
	.again {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
		padding: 1rem;
	}

	.again p {
		flex: 1 1 14rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	/* A link counts its padding beside its height where a button does not: 60px beside 44 */
	.buttons .ui-btn,
	.again .ui-btn {
		box-sizing: border-box;
		min-height: 2.75rem;
	}

	a.ui-btn {
		text-decoration: none;
	}

	nav {
		display: grid;
		gap: 0.4rem;
		margin-top: 1rem;
	}

	.end {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.25rem;
		text-align: center;
	}

	.end h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	.end h2:focus {
		outline: none;
	}

	.end .ui-label,
	.missed {
		width: 100%;
	}

	.missed .line {
		margin-inline: 0;
	}

	.end .buttons {
		justify-content: center;
	}

	@media (max-width: 600px) {
		.line {
			margin-inline-end: 1rem;
		}

		.line.mine {
			margin-inline-start: 1rem;
		}
	}

	/* Text set large on a phone: beside the button a line had no room for its
	   words, which ran out of it. The button stands over them there. */
	@media (max-width: 17rem) {
		.line,
		.line.mine {
			grid-template-columns: minmax(0, 1fr);
			margin-inline: 0;
			padding-inline: 0.6rem;
		}
	}
</style>
