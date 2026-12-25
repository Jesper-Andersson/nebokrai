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
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import HearButton from '#lib/HearButton.svelte';
	import HearList from '#lib/HearList.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PlayAll from '#lib/PlayAll.svelte';
	import PhraseRound from '#lib/PhraseRound.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import SaidPhrase from '#lib/SaidPhrase.svelte';
	import SayRound from '#lib/SayRound.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { Listening } from '#lib/listening.svelte.ts';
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
	import { keepPhrases } from '#lib/keep-phrases.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { SPOKEN } from '#lib/spoken.ts';

	let { id, sounds, spoken = SPOKEN }: {
		id: GroupId;
		/** By phrase: its recording, null for none; a phrase the dictionary lacks is not there. */
		sounds: Record<string, string | null>;
		/** The computer voice's files; without a connection, those kept here. */
		spoken?: Readonly<Record<string, string>>;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	const alphabet = new Alphabet(review);
	let m = $derived(messagesFor(settings.lang));

	let phrases = $derived(PHRASES[id]);
	let place = $derived(GROUP_IDS.indexOf(id));
	// svelte-ignore state_referenced_locally
	const listening = new Listening(useRadio(), () => phrases, () => sounds, useTellSilent(), spoken);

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
		if (!review.offline) void keepPhrases(phrases.flatMap(({ word, text }) => (sounds[word] ? [] : [text])));
		today = dayNumber(Date.now());
		return listening.start();
	});

	// --- The round ---

	let round = $state.raw<Round | null>(null);
	/** This round is said from memory, and not picked from four. */
	let aloud = $state(false);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		listening.hush();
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
		if (aloud) listening.hush();
		round = answered(round, right);
		if (round.queue.length) return;
		// The page may have been open since yesterday
		today = dayNumber(Date.now());
		const after = practised(progress, id, today);
		if (after !== progress) review.changeProgress('phrases', withSets(review.progress.phrases, after, Date.now()), false);
		// Also when practised before its day, which leaves the group as it was
		review.finishRound(Date.now());
	}

	function backToList() {
		listening.hush();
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
		await goto(linkTo('/review?start'));
	}
</script>

<PageMeta title="{m.phrases.group[id]} · {m.meta.title.phrases} · {m.meta.site}" {description} />

{#snippet dialogues(primary: boolean)}
	<a class={['ui-btn', { 'ui-btn-primary': primary }]} href={linkTo('/dialogues')}>{m.pageTitle.dialogues} <Icon name="arrow-right" size={16} /></a>
{/snippet}

{#snippet onward(primary: boolean)}
	{#if review.offline}
		<!-- The letters and the first words need a connection -->
		{@render dialogues(primary)}
	{:else if reads}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href={linkTo('/review?start')} onclick={firstWords}>{m.phrases.words} <Icon name="arrow-right" size={16} /></a>
	{:else}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href={linkTo('/alphabet')}>{m.phrases.letters} <Icon name="arrow-right" size={16} /></a>
	{/if}
{/snippet}

{#snippet listen(phrase: Phrase, label: string)}
	<HearButton {listening} {phrase} {label} />
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="place">{m.phrases.place(place + 1, GROUP_IDS.length)}</p>
		<h1 class="ui-title">{m.phrases.group[id]}</h1>
		{#if !round && !due.includes(id)}<p class="lead no-print">{m.phrases.lead}</p>{/if}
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
		<HearList items={phrases} {listening} href={(phrase) => (phrase.word in sounds ? wordPath(phrase.word) : undefined)} />

		<div class="buttons">
			<PlayAll {listening} play={m.phrases.playAll} stop={m.phrases.stopAll} />
			<button type="button" class={['ui-btn', { 'ui-btn-primary': !due.includes(id) }]} onclick={practise} {@attach takeBack}>
				{m.phrases.practise(phrases.length)}
			</button>
		</div>
		{#if listening.voiced}
			{@const say = review.offline ? m.offlinePhrases : m.phrases}
			<p class="small no-print">{listening.mute ? say.noVoice : say.voice}</p>
		{:else if listening.made}
			<p class="small no-print">{m.phrases.made}</p>
		{/if}

		<nav aria-labelledby="phrase-groups">
			<h2 class="ui-label" id="phrase-groups">{m.phrases.groups}</h2>
			<ol>
				{#each GROUP_IDS as group (group)}
					<li>
						<a href={linkTo(groupPath(group))} aria-current={group === id ? 'page' : undefined}>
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
		<p class="onward no-print">
			{m.phrases.onward} {@render onward(false)}
			{#if !review.offline}{@render dialogues(false)}{/if}
		</p>
	{:else if !over && aloud}
		{@const asked = round.queue[0]}
		{#snippet own(label: string)}<SaidPhrase {listening} phrase={asked} {label} />{/snippet}
		<SayRound {round} meaning={asked.meaning} show={m.phrases.show} line={own} onanswer={answer} onstop={backToList} />
	{:else if !over}
		<PhraseRound items={phrases} {round} {listen} onanswer={answer} onstop={backToList} />
	{:else}
		<RoundEnd {round} {listening} describedby="phrase-return">
			<p id="phrase-return">{left === null ? m.phrases.finished : m.phrases.returns(left)}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={backToList}>{m.phrases.back}</button>
				<button type="button" class="ui-btn" onclick={practise}>{m.alphabet.again}</button>
				{#if following}
					<a class="ui-btn ui-btn-primary" href={linkTo(groupPath(following))}>
						{m.phrases.next(m.phrases.group[following])} <Icon name="arrow-right" size={16} />
					</a>
				{:else}
					{@render onward(true)}
				{/if}
			</div>
			<!-- Not only after the fifth group: one who reads Cyrillic was led to words only then -->
			{#if following}<p class="onward">{m.phrases.onward} {@render onward(false)}</p>{/if}
		</RoundEnd>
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
	ol {
		margin: 0;
	}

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

	/* A link counts its padding beside its height where a button does not: 60px beside 44 */
	.buttons .ui-btn {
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
</style>
