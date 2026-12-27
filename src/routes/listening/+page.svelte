<!-- /listening, "Listen and fill in": a whole sentence is played, then shown
     with a word missing, and the learner picks the word they heard. Until this
     page the site asked by ear only single words, numbers and spelling, and the
     sentences of the practice had no sound. Clozemaster and Bunpro have the like.

     Before a round: three levels, by how common a sentence's hardest word is.
     A round is ten sentences (listen/round.ts), asked by ListeningQuestion.svelte;
     a missed one is asked once more at the end, and one that cannot be played,
     as when the connection is lost, is put off until the others are done.

     Which sentences were heard is kept in this browser alone, so that others
     come first next time. A finished round counts its day as practised. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import ListeningQuestion from '#lib/listen/ListeningQuestion.svelte';
	import {
		HEARD_KEY, LEVELS, WORDS_OF_LEVEL, answered, begin, planRound, readHeard, soundOf, withHeard,
		type Level, type ListeningRound
	} from '#lib/listen/round.ts';
	import { LISTENING_SENTENCES, type ListeningSentence } from '#lib/listen/sentences.ts';
	import { Listening } from '#lib/listening.svelte.ts';
	import type { Phrase } from '#lib/phrases.ts';
	import { cutShort, isStuck, putOff } from '#lib/put-off.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { practising } from '#lib/round-layout.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { useSettings } from '#lib/settings.ts';
	import { SLOWER } from '#lib/speak.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	let heardBefore: number[] = [];

	onMount(() => {
		void review.load();
		try {
			heardBefore = readHeard(localStorage.getItem(HEARD_KEY));
		} catch {
			// Storage blocked: nothing was heard
		}
		const leave = listening.start();
		return () => {
			hush();
			leave();
		};
	});

	function remember({ id }: ListeningSentence) {
		heardBefore = withHeard(heardBefore, id);
		try {
			localStorage.setItem(HEARD_KEY, JSON.stringify(heardBefore));
		} catch {
			// Remembered until the page is closed
		}
	}

	// --- The sound ---

	/** The player's own element, kept to set its pace. */
	let element: HTMLAudioElement | undefined;
	const player = wordPlayer(() => radio.duck(), () => (element = new Audio()));
	/** Some browsers never say that a sound has ended; the longest sentence takes under six seconds. */
	const LONGEST_MS = 9000;
	let guard: ReturnType<typeof setTimeout> | undefined;

	/** The sentence on show has been played to its end. */
	let heard = $state(false);
	let sounding = $state(false);
	/** It could not be played: a lost connection, or a browser that cannot. */
	let silent = $state(false);
	/** Counts the plays, so that what comes of an earlier one is let go. */
	let plays = 0;

	function hush() {
		plays += 1;
		clearTimeout(guard);
		sounding = false;
		player.stop();
	}

	async function hear(slowly = false) {
		const sentence = round?.queue[0];
		if (!sentence) return;
		hush();
		const mine = plays;
		silent = false;
		const whole = () => {
			if (mine !== plays) return;
			clearTimeout(guard);
			sounding = false;
			if (!heard) remember(sentence);
			heard = true;
		};
		// The pace a newly loaded sound starts with; its pitch stays as it is
		if (element) element.defaultPlaybackRate = slowly ? SLOWER : 1;
		sounding = true;
		const played = await player.play(soundOf(sentence), whole);
		if (mine !== plays) return;
		if (played === 'playing') {
			if (sounding) guard = setTimeout(whole, LONGEST_MS);
			return;
		}
		sounding = false;
		// Blocked: the browser wants a press, and the button is there for it
		silent = played === 'failed';
	}

	// --- A round ---

	let stage = $state<'setup' | 'round' | 'summary'>('setup');
	let level = $state<Level>(1);
	let round = $state.raw<ListeningRound | null>(null);
	/** Counts the questions shown, so that each has a component of its own, also the same sentence twice running. */
	let shown = $state(0);
	let page: HTMLElement | undefined = $state();

	function start(which: Level) {
		level = which;
		round = begin(planRound(which, heardBefore, Math.random));
		shown += 1;
		heard = silent = false;
		// Nothing sounds before a press on the first sentence's own button. In
		// this press Safari is given the player, and then lets the later ones play by themselves
		player.ready();
		stage = 'round';
		listening.hush();
	}

	/** What was answered, kept until the learner goes on: until then the answer is on show. */
	let wasRight = false;

	/** On to what is left of the round. */
	function goOn(next: ListeningRound) {
		hush();
		heard = silent = false;
		shown += 1;
		round = next;
		if (next.queue.length) return void hear();
		if (!next.total) return void toSetup();
		stage = 'summary';
		sendFinished('listening');
		review.finishRound(Date.now(), 'listening');
	}

	/** Back to the page's start. The button pressed is gone, so the level's Start takes the focus. */
	async function toSetup() {
		hush();
		listening.hush();
		stage = 'setup';
		await tick();
		page?.querySelector<HTMLElement>(`#start-${level}`)?.focus();
	}

	// --- The end ---

	/** The missed ones as RoundEnd.svelte shows and plays them: with the stress marks, by the file each has. */
	let missed = $derived<Phrase[]>((round?.missed ?? []).map(({ uk, en }) => ({ word: plain(uk), text: uk, meaning: en })));
	const listening = new Listening(
		radio, () => missed, () => ({}), useTellSilent(), Object.fromEntries(LISTENING_SENTENCES.map((sentence) => [sentence.uk, soundOf(sentence)]))
	);
</script>

<PageMeta title="{m.meta.title.listening} · {m.meta.site}" description={m.meta.listening} />

<div class="ui-page page" bind:this={page}>
	<h1 class={stage === 'round' ? 'ui-sr-only' : 'ui-title'}>{m.pageTitle.listening}</h1>

	{#if stage === 'setup'}
		<p class="lead">{m.listening.lead}</p>
		<ul class="levels">
			{#each LEVELS as each (each)}
				<li class="ui-card level">
					<div>
						<h2 id="level-{each}">{m.listening.level(each)}</h2>
						<p class="muted" id="words-{each}">{m.listening.words(WORDS_OF_LEVEL[each])}</p>
					</div>
					<button type="button" id="start-{each}" class="ui-btn ui-btn-primary" aria-describedby="level-{each} words-{each}" onclick={() => start(each)}>
						<Icon name="play" size={16} filled />
						{m.listening.start}
					</button>
				</li>
			{/each}
		</ul>
		<p class="kept">{m.listening.kept}</p>
		<p class="kept">{m.listening.voice}</p>
	{:else if stage === 'round' && round?.queue[0]}
		{@const now = round}
		<div class="ui-round-bar" {@attach practising}>
			<span class="ui-badge">{m.alphabet.count(now.total - now.queue.length + 1, now.total)}</span>
			<button type="button" class="ui-btn" onclick={toSetup} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
		{#key shown}
			<ListeningQuestion
				sentence={now.queue[0]}
				{heard}
				{sounding}
				{silent}
				onhear={hear}
				onanswer={(right) => (wasRight = right)}
				onnext={() => goOn(answered(now, wasRight))}
				onputoff={isStuck(now) ? undefined : () => goOn(putOff(now))}
				onend={() => goOn(cutShort(now))}
			/>
		{/key}
	{:else if round}
		<RoundEnd round={{ queue: [], total: round.total, missed }} {listening} describedby="listening-end">
			<p class="muted" id="listening-end">{missed.length ? m.listening.words(WORDS_OF_LEVEL[level]) : m.alphabet.allRight}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={toSetup}>{m.listening.back}</button>
				<button type="button" class="ui-btn ui-btn-primary" onclick={() => start(level)}>{m.alphabet.again}</button>
			</div>
			<!-- Its file comes when it is needed: the lessons' names are in it -->
			{#await import('#lib/learn/NextToday.svelte') then { default: NextToday }}<NextToday />{:catch}{/await}
		</RoundEnd>
	{/if}
</div>

{#if stage !== 'round'}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	p,
	h2,
	ul {
		margin: 0;
	}

	.lead,
	.kept {
		color: var(--on-page);
	}

	.kept,
	.muted {
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
	}

	.levels {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	.level {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.9rem 1.25rem;
	}

	/* With large text Start goes under the words, not out of the screen */
	.level > div {
		flex: 1 1 9rem;
	}

	.level h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
