<!-- One group of the first phrases (/phrases, phrases.ts), as the owner picked
     it ("B", 2026-12-21): the whole list first, each phrase with its meaning in
     the open and a button to hear it, and practice only when asked for.

       First phrases · 1 of 5
       Hello and goodbye
       (play)  приві́т        hi, hello (to a friend)
               pryvít
       …
       [Play all]  [Practise these 9]

     The practice is one round in place of the list, then the next group. The
     first time it asks what each phrase means (PhraseRound.svelte), and from
     then on the learner says them (SayRound.svelte). Nothing is locked: every group is a link under the list.

     A practised group comes back on later days (returns.ts GAPS). On such a
     day its practice is offered above the list: trying to remember first does
     more than hearing them all again. What was practised, and when, is a
     progress record (review/progress.ts), kept in the account when signed in. -->
<script lang="ts">
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PhraseRound from '#lib/PhraseRound.svelte';
	import SayRound from '#lib/SayRound.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { latin } from '#lib/latin.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import {
		GROUP_IDS, PHRASES, answered, daysLeft, dueGroups, groupPath, isSaid, newRound, nextGroup,
		practised, type GroupId, type Phrase, type Progress, type Round
	} from '#lib/phrases.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { ALPHABET_LETTERS } from '#lib/alphabet/letters.ts';
	import { knownAmong } from '#lib/alphabet/drill.ts';
	import { readsLetters } from '#lib/learn/start.ts';
	import { withStartDeck } from '#lib/review/decks.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { lacksUkrainian, play } from '#lib/speak.ts';

	let { id, sounds }: {
		id: GroupId;
		/** By phrase: its recording, null for none; a phrase the dictionary lacks is not there. */
		sounds: Record<string, string | null>;
	} = $props();

	const settings = useSettings();
	const radio = useRadio();
	const review = useReview();
	const alphabet = new Alphabet(review);
	let m = $derived(messagesFor(settings.lang));

	let phrases = $derived(PHRASES[id]);
	let place = $derived(GROUP_IDS.indexOf(id));
	let voiced = $derived(phrases.some(({ word }) => !sounds[word]));
	/** The browser has voices, and none of them reads Ukrainian: only the recordings can be heard. */
	let mute = $state(false);
	let heard = $derived(phrases.filter(({ word }) => sounds[word] || !mute));

	let progress = $derived<Progress>(review.progress.phrases?.sets ?? {});
	// Set in the browser: until then nothing is due
	let today = $state(0);
	let due = $derived(today ? dueGroups(progress, today) : []);
	/** After a round: another group to practise again today, or the first not practised yet. */
	let following = $derived(due.find((group) => group !== id) ?? nextGroup(progress));
	let left = $derived(daysLeft(progress, id, today));

	onMount(() => {
		alphabet.load();
		// The account may know groups practised on another device
		void review.load();
		today = dayNumber(Date.now());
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

	// --- Hearing them ---

	/** The phrase sounding now, by `word`. */
	let sounding = $state<string | null>(null);
	/** "Play all" is going through the list. */
	let running = $state(false);
	let stopSound = () => {};
	let timer: ReturnType<typeof setTimeout> | undefined;

	/**
	 * Between two phrases: a moment's wait, then time to say the one just heard.
	 * Saying a new word at once was found to get in the way of learning its
	 * sounds, and saying it two to four seconds later was not
	 * (https://medicalxpress.com/news/2023-01-words-loud-isnt.pdf).
	 */
	const BETWEEN_MS = 4000;
	/** Some browsers never say that a voice has ended: the longest phrase takes under three seconds. */
	const LONGEST_MS = 8000;

	function hush() {
		clearTimeout(timer);
		running = false;
		stopSound();
		stopSound = () => {};
	}

	function sound(phrase: Phrase, then: () => void = () => {}) {
		const unduck = radio.duck();
		sounding = phrase.word;
		const stop = play(phrase.word, sounds[phrase.word], () => {
			unduck();
			clearTimeout(guard);
			if (sounding === phrase.word) sounding = null;
			then();
		});
		const guard = setTimeout(() => stop(), LONGEST_MS);
		stopSound = stop;
	}

	function hear(phrase: Phrase) {
		hush();
		sound(phrase);
	}

	function playAll() {
		hush();
		running = true;
		const list = heard;
		const from = (i: number) => {
			sound(list[i], () => {
				if (!running) return;
				if (i + 1 === list.length) running = false;
				else timer = setTimeout(() => from(i + 1), BETWEEN_MS);
			});
		};
		from(0);
	}

	// --- The round ---

	let round = $state.raw<Round | null>(null);
	/** This round is said from memory, and not picked from four. */
	let aloud = $state(false);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		hush();
		aloud = isSaid(progress, id);
		round = newRound(id, Math.random);
		// The button stands under a list longer than the round: on a phone the
		// page stayed scrolled down, with the phrase asked hidden by the header
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
	}

	function answer(right: boolean) {
		if (!round) return;
		// Played from the answer, and still sounding: the next one would be asked over it
		if (aloud) hush();
		round = answered(round, right);
		if (round.queue.length) return;
		// The page may have been open since yesterday
		today = dayNumber(Date.now());
		const after = practised(progress, id, today);
		if (after !== progress) review.changeProgress('phrases', withSets(review.progress.phrases, after, Date.now()));
	}

	function backToList() {
		hush();
		returned = true;
		round = null;
	}

	// The first page is about them all; each later one names its own first
	// phrases, or five pages would say the same in a list of search results.
	let description = $derived(id === GROUP_IDS[0] ? m.meta.phrases : m.meta.phraseGroup(
		PHRASES[id].slice(0, 3).map((phrase) => phrase.word).join(', ')));

	const takeBack = (button: HTMLElement) => {
		if (returned) button.focus();
		returned = false;
	};

	// --- The way on: the letters, or for one who reads them the first words ---

	let reads = $derived(readsLetters({
		known: knownAmong(alphabet.progress, ALPHABET_LETTERS.map(({ letter }) => letter)),
		total: ALPHABET_LETTERS.length,
		skipped: alphabet.skipped
	}, review.start));

	/** As the home page's "First words" does (PickUp.svelte): the deck they are in is switched on first. */
	async function firstWords(event: MouseEvent) {
		event.preventDefault();
		await review.load();
		const decks = withStartDeck(review.settings, review.start);
		if (decks) review.change(decks);
		await goto('/review?start');
	}
</script>

<PageMeta title="{m.phrases.group[id]} · {m.meta.title.phrases} · {m.meta.site}" {description} />

{#snippet onward(primary: boolean)}
	{#if reads}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href="/review?start" onclick={firstWords}>{m.phrases.words} <Icon name="arrow-right" size={16} /></a>
	{:else}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href="/alphabet">{m.phrases.letters} <Icon name="arrow-right" size={16} /></a>
	{/if}
{/snippet}

{#snippet listen(phrase: Phrase, label: string)}
	{#if heard.includes(phrase)}
		<button
			type="button"
			class={['ui-icon-btn', { sounding: sounding === phrase.word }]}
			aria-label={sounds[phrase.word] ? m.word.playRecording : m.word.playVoice}
			aria-describedby={label}
			onclick={() => hear(phrase)}
		>
			<Icon name="speaker" size={18} />
		</button>
	{/if}
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="place">{m.phrases.place(place + 1, GROUP_IDS.length)}</p>
		<h1 class="ui-title">{m.phrases.group[id]}</h1>
		{#if !round && !due.includes(id)}<p class="lead">{m.phrases.lead}</p>{/if}
	</header>

	{#if !round}
		{#if due.includes(id)}
			<section class="ui-card again">
				<p>{m.phrases.again}</p>
				<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>
					{m.phrases.practise(phrases.length)}
				</button>
			</section>
		{/if}
		<ul class="list">
			{#each phrases as phrase (phrase.word)}
				<li class:silent={!heard.includes(phrase)}>
					{@render listen(phrase, `phrase-${phrases.indexOf(phrase)}`)}
					<div class="phrase">
						<span id="phrase-{phrases.indexOf(phrase)}">
							<Headword text={phrase.text} size="sm" href={phrase.word in sounds ? wordPath(phrase.word) : undefined} />
						</span>
						{#if settings.roman === 'on'}<span class="roman">{latin(phrase.text)}</span>{/if}
					</div>
					<span class="meaning" lang="en">{phrase.meaning}</span>
				</li>
			{/each}
		</ul>

		<div class="buttons">
			{#if heard.length}
				<button type="button" class="ui-btn" onclick={() => (running ? hush() : playAll())}>
					<Icon name={running ? 'stop' : 'play'} size={16} />
					{running ? m.phrases.stopAll : m.phrases.playAll}
				</button>
			{/if}
			<button type="button" class={['ui-btn', { 'ui-btn-primary': !due.includes(id) }]} onclick={practise} {@attach takeBack}>
				{m.phrases.practise(phrases.length)}
			</button>
		</div>
		{#if voiced}<p class="small">{mute ? m.phrases.noVoice : m.phrases.voice}</p>{/if}

		<nav aria-labelledby="phrase-groups">
			<h2 class="ui-label" id="phrase-groups">{m.phrases.groups}</h2>
			<ol>
				{#each GROUP_IDS as group (group)}
					<li>
						<a href={groupPath(group)} aria-current={group === id ? 'page' : undefined}>
							{m.phrases.group[group]}
							{#if progress[group]}
								<Icon name="check" size={16} /><span class="ui-sr-only">, {m.phrases.practised}</span>
							{/if}
						</a>
						{#if due.includes(group)}<span class="small">{m.phrases.dueMark}</span>{/if}
					</li>
				{/each}
			</ol>
		</nav>
		<p class="onward">
			{m.phrases.onward} {@render onward(false)}
			<a class="ui-btn" href="/dialogues">{m.pageTitle.dialogues} <Icon name="arrow-right" size={16} /></a>
		</p>
	{:else if !over && aloud}
		{@const asked = round.queue[0]}
		{#snippet own(label: string)}
			<div class="own">
				<span class="line"><span id={label}><Headword text={asked.text} /></span> {@render listen(asked, label)}</span>
				{#if settings.roman === 'on'}<span class="roman">{latin(asked.text)}</span>{/if}
			</div>
		{/snippet}
		<SayRound {round} meaning={asked.meaning} show={m.phrases.show} line={own} onanswer={answer} onstop={backToList} />
	{:else if !over}
		<PhraseRound {id} {round} {listen} onanswer={answer} onstop={backToList} />
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="phrase-score phrase-return" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="phrase-score">{m.phrases.score(round.total - round.missed.length, round.total)}</p>
			{#if round.missed.length}
				<h3 class="ui-label">{m.alphabet.missed}</h3>
				<ul class="missed">
					{#each round.missed as phrase, i (phrase.word)}
						<li>
							{@render listen(phrase, `missed-${i}`)}
							<span id="missed-{i}"><Headword text={phrase.text} size="sm" /></span>
							<span class="meaning" lang="en">{phrase.meaning}</span>
						</li>
					{/each}
				</ul>
			{/if}
			<p id="phrase-return">{left === null ? m.phrases.finished : m.phrases.returns(left)}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={backToList}>{m.phrases.back}</button>
				<button type="button" class="ui-btn" onclick={practise}>{m.alphabet.again}</button>
				{#if following}
					<a class="ui-btn ui-btn-primary" href={groupPath(following)}>
						{m.phrases.next(m.phrases.group[following])} <Icon name="arrow-right" size={16} />
					</a>
				{:else}
					{@render onward(true)}
				{/if}
			</div>
			<!-- Not only after the fifth group: one who reads Cyrillic was led to words only then -->
			{#if following}<p class="onward">{m.phrases.onward} {@render onward(false)}</p>{/if}
		</section>
	{/if}
</div>

{#if !round || over}<FeatureList end="prose" />{/if}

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
	ul,
	ol {
		margin: 0;
	}

	ul,
	ol {
		padding: 0;
		list-style: none;
	}

	.place,
	.small {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	/* The button, the phrase over its Latin letters, the meaning in a column
	   of its own; on a phone the meaning goes under the phrase */
	.list li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: 0 0.75rem;
		padding: 0.55rem 0;
		border-bottom: 1px solid var(--border);
	}

	/* No button: the words keep their columns, under those that have one */
	.list .silent .phrase,
	.missed li > span:first-child {
		grid-column: 2;
	}

	.phrase {
		display: grid;
		min-width: 0;
	}

	/* The phrase as the answer of a round said from memory */
	.own {
		display: grid;
		justify-items: center;
		gap: 0.2rem;
		text-align: center;
	}

	.own .line {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.own .roman {
		color: var(--muted);
	}

	/* On the page and not on a card: full ink over a background photo */
	.roman {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.meaning {
		overflow-wrap: anywhere;
	}

	@media (max-width: 600px) {
		.list li {
			grid-template-columns: auto minmax(0, 1fr);
		}

		.list .meaning {
			grid-column: 2;
		}
	}

	.sounding {
		background: var(--accent-soft);
		color: var(--accent);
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

	.again .ui-btn {
		min-height: 2.75rem;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	.buttons .ui-btn {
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

	nav ol {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1.5rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		min-height: 2.25rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	nav a[aria-current] {
		color: var(--ink);
		font-weight: 700;
		text-decoration: none;
	}

	.onward {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.9rem;
		color: var(--on-page);
	}

	/* On the round's card, not on the page */
	.end .onward {
		justify-content: center;
		color: var(--ink-2);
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

	.end .ui-label {
		width: 100%;
	}

	.missed {
		display: grid;
		gap: 0.25rem;
		text-align: start;
	}

	.missed li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0 0.6rem;
	}

	.missed .meaning {
		grid-column: 2;
	}

	.end .buttons {
		justify-content: center;
	}
</style>
