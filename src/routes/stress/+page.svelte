<!-- /stress: practice in where a word is stressed. Ukrainian is written
     without stress marks and the stress can fall on any syllable, so a word
     learnt from print is often said wrong, and in many nouns it moves from one
     form to another (рука́, ру́ки).

     Before a round: what to know, in three examples, and Start. A round is ten
     questions (StressQuestion.svelte, rules in stress/round.ts): words from
     the learner's flashcards, nouns in the plural and the accusative, and a
     word told from another by its stress. A missed one comes back at the end
     until it is right, and first in a later round.

     What was missed is a progress record (review/progress.ts), kept in the
     account when signed in, as the first phrases' progress is. It is not a flashcard: the word's card asks for its meaning,
     and a miss of the stress must not send that back to the start. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { Switch } from 'bits-ui';
	import { onMount, tick } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import KeptNote from '#lib/KeptNote.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PlayAll from '#lib/PlayAll.svelte';
	import StressQuestion from '#lib/StressQuestion.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { Listening } from '#lib/listening.svelte.ts';
	import type { Phrase } from '#lib/phrases.ts';
	import { isPointKey } from '#lib/practice/points.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { COMMON_DECKS } from '#lib/review/decks.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { withAnswer } from '#lib/review/progress.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import {
		planRound, wordQuestion, wordsToAsk, type Progress, type Question
	} from '#lib/stress/round.ts';
	import { WhenReady } from '#lib/when-ready.svelte.ts';

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	/** The commonest words, for a learner with few flashcards or none. */
	const COMMON = COMMON_DECKS[0].id;
	const SOUND_KEY = 'stress-sound';
	/** How long Start waits, in all, for the learner's cards, the common words and their meanings before it asks the nouns alone. */
	const WORDS_WAIT_MS = 4000;

	let progress = $derived<Progress>(review.progress.stress?.asked ?? {});
	let sound = $state(true);

	const player = wordPlayer(() => radio.duck());
	const tellSilent = useTellSilent();

	onMount(() => {
		void review.load();
		review.fetchDecks([COMMON]);
		try {
			sound = localStorage.getItem(SOUND_KEY) !== '0';
		} catch {
			// Storage blocked: the sound stays on
		}
		return () => {
			started += 1;
			player.stop();
			listening.hush();
			delete document.documentElement.dataset.practising;
		};
	});

	function setSound(on: boolean) {
		sound = on;
		if (!on) player.stop();
		try {
			localStorage.setItem(SOUND_KEY, on ? '1' : '0');
		} catch {
			// The choice lasts until the page is closed
		}
	}

	// --- A round ---

	let stage = $state<'setup' | 'round' | 'summary'>('setup');
	/** Start was pressed and the words are on their way. */
	let loading = $state(false);
	/** The questions left, the first of them on show; a missed one joins the end again. */
	let queue = $state.raw<Question[]>([]);
	let total = $state(0);
	let missed = $state.raw<Question[]>([]);
	let given = $state<number | null>(null);
	/** Counts the questions shown, so that each has a component of its own, also the same one twice running. */
	let shown = $state(0);
	/** Words that arrive after the round was left, or another begun, are dropped. */
	let started = 0;

	let question = $derived(queue[0]);
	let finished = $derived(total - queue.length);

	const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

	/** Start pressed at once must not mean a round without words: the flashcards and the common words may still be coming. */
	async function wordsHere(until: number) {
		review.fetchDecks([COMMON]); // asked again if it failed when the page opened
		await Promise.race([review.load(), pause(until - Date.now())]);
		while (!review.common.has(COMMON) && Date.now() < until) await pause(50);
	}

	async function fetchWords(): Promise<Question[]> {
		const until = Date.now() + WORDS_WAIT_MS;
		await wordsHere(until);
		const own = [...review.cards.keys()].filter((key) => !isPointKey(key));
		const words = wordsToAsk(own, review.common.get(COMMON) ?? [], progress, Math.random);
		if (!words.length) return [];
		try {
			const res = await fetch('/api/words/cards', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ words }),
				signal: AbortSignal.timeout(Math.max(500, until - Date.now()))
			});
			if (!res.ok) return [];
			const cards: WordCard[] = (await res.json()).words;
			return cards.map(wordQuestion).filter((each) => each !== null);
		} catch {
			return []; // the round is of the nouns, which the page has with it
		}
	}

	// A round is drawn from what is known already: a press before that is read waits
	const whenReady = new WhenReady(() => review.ready);

	async function start() {
		if (loading) return;
		// In the press on Start: Safari then lets the words play by themselves
		player.ready();
		listening.hush();
		loading = true;
		const mine = ++started;
		const words = await fetchWords();
		if (mine !== started) return;
		// A missed word may have been played while the round was on its way
		listening.hush();
		loading = false;
		queue = planRound(words, progress, Math.random);
		total = queue.length;
		missed = [];
		given = null;
		shown += 1;
		stage = 'round';
		// While a round runs, a phone's header slims down (Header.svelte)
		document.documentElement.dataset.practising = '';
	}

	async function hear(url: string) {
		if ((await player.play(url)) === 'failed') tellSilent('failed');
	}

	function answer(syllable: number) {
		if (given !== null || !question) return;
		given = syllable;
		const right = question.right.includes(syllable);
		// The first try of a round is what is remembered: right the second time, just told, says little
		if (!missed.includes(question)) {
			if (!right) missed = [...missed, question];
			// Sent with the round's end, or when the page is left
			review.changeProgress('stress', withAnswer(review.progress.stress, question.id, right, Date.now()), false);
		}
		if (sound && question.audio) void player.play(question.audio);
	}

	function goOn() {
		if (given === null || !question) return;
		player.stop();
		const right = question.right.includes(given);
		queue = right ? queue.slice(1) : [...queue.slice(1), question];
		given = null;
		shown += 1;
		if (queue.length) return;
		leave('summary');
		sendFinished('stress');
		// The day counts as practised, and the answers go to the account with it
		review.finishRound(Date.now(), 'stress');
	}

	function leave(to: 'setup' | 'summary') {
		started += 1;
		player.stop();
		listening.hush();
		stage = to;
		loading = false;
		delete document.documentElement.dataset.practising;
	}

	// --- The end ---

	/**
	 * The missed ones as a list to listen to. In a trial with 30 learners, who
	 * heard each Spanish word again after answering, stress was told better after
	 * the training (https://www.isca-archive.org/speechprosody_2022/schwab22_speechprosody.pdf);
	 * it had no group without that.
	 */
	const heardAs = ({ text, word, meaning }: Question): Phrase => ({ word, text, meaning });
	let missedWords = $derived(missed.map(heardAs));
	const listening = new Listening(radio, () => missedWords, () => Object.fromEntries(missed.map(({ word, audio }) => [word, audio])), tellSilent);
	// The stress is what is learnt here
	listening.recordingsOnly = true;

	let startButton: HTMLButtonElement | undefined = $state();

	/** Back to the page's start. The button pressed is gone, so Start takes the focus. */
	async function toSetup() {
		leave('setup');
		await tick();
		startButton?.focus();
	}
</script>

<PageMeta title="{m.meta.title.stress} · {m.meta.site}" description={m.meta.stress} />

<div class="ui-page page">
	<h1 class={stage === 'round' ? 'ui-sr-only' : 'ui-title'}>{m.pageTitle.stress}</h1>

	{#if stage === 'setup'}
		<p class="lead">{m.stress.lead}</p>
		<div class="begin">
			<button type="button" bind:this={startButton} class="ui-btn ui-btn-primary start" aria-busy={loading || whenReady.waiting !== null} onclick={() => whenReady.press('start', start)}>
				<Icon name="play" size={16} filled />
				{m.stress.start}
			</button>
			<label class="switch">
				<Switch.Root class="ui-switch" aria-labelledby="stress-sound" checked={sound} onCheckedChange={setSound}>
					<Switch.Thumb class="ui-switch-thumb" />
				</Switch.Root>
				<span id="stress-sound">{m.stress.sound}</span>
			</label>
		</div>

		<section class="ui-card know" aria-labelledby="stress-know">
			<h2 class="ui-label" id="stress-know">{m.stress.know}</h2>
			<dl>
				<div>
					<dt lang="uk"><Stressed text="рука́" /> <Icon name="arrow-right" size={16} /> <Stressed text="ру́ки" /></dt>
					<dd>{m.stress.knowMoves}</dd>
				</div>
				<div>
					<dt lang="uk"><Stressed text="маши́на" /> <Icon name="arrow-right" size={16} /> <Stressed text="маши́ни" /></dt>
					<dd>{m.stress.knowStays}</dd>
				</div>
				<div>
					<dt lang="uk"><Stressed text="за́мок" /> · <Stressed text="замо́к" /></dt>
					<dd>{m.stress.knowMeaning}</dd>
				</div>
			</dl>
		</section>
		<p class="kept">{m.stress.kept}</p>
		<KeptNote />
	{:else if stage === 'round' && question}
		<div class="bar">
			<span class="ui-badge">{m.alphabet.count(finished + 1, total)}</span>
			<button type="button" class="ui-btn" onclick={toSetup} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
		{#key shown}
			<StressQuestion {question} {given} onanswer={answer} onnext={goOn} onplay={hear} />
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="stress-score" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="stress-score">{m.phrases.score(total - missed.length, total)}</p>
			{#if missed.length}
				<h3 class="ui-label">{m.alphabet.missed}</h3>
				<ul class="missed">
					{#each missed as each, i (each.id)}
						<li>
							<span class="pair">
								<HearButton {listening} phrase={missedWords[i]} label="missed-{i}" />
								<span class="pair" id="missed-{i}">
								{#if each.base}
									<Headword text={each.base} size="sm" href={wordPath(each.word)} />
									<Icon name="arrow-right" size={16} />
									<Headword text={each.text} size="sm" />
								{:else}
									<Headword text={each.text} size="sm" href={wordPath(each.word)} />
								{/if}
								</span>
							</span>
							<span class="muted" lang="en">{each.meaning}</span>
						</li>
					{/each}
				</ul>
				{#if listening.heard.length > 1}<PlayAll {listening} play={m.phrases.playAll} stop={m.phrases.stopAll} />{/if}
			{:else}
				<p class="muted">{m.alphabet.allRight}</p>
			{/if}
			<div class="answers">
				<button type="button" class="ui-btn" onclick={toSetup}>{m.stress.back}</button>
				<button type="button" class="ui-btn ui-btn-primary" aria-busy={loading} onclick={start}>{m.alphabet.again}</button>
			</div>
			<!-- Its file comes when it is needed: the lessons' names are in it -->
			{#await import('#lib/learn/NextToday.svelte') then { default: NextToday }}<NextToday />{:catch}{/await}
		</section>
	{/if}
</div>

{#if stage !== 'round'}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		/* One column, never wider than the screen */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	p,
	h2,
	h3,
	ul,
	dl,
	dd {
		margin: 0;
	}

	.lead,
	.kept {
		color: var(--on-page);
	}

	.kept {
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
	}

	.start {
		justify-content: center;
		min-height: 2.75rem;
	}

	@media (max-width: 30rem) {
		.start {
			flex: 1 1 100%;
		}
	}

	.switch {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.know,
	.end {
		display: grid;
		gap: 0.75rem;
		padding: 1rem 1.25rem;
	}

	dl {
		display: grid;
		gap: 0.75rem;
	}

	dl > div {
		display: grid;
		grid-template-columns: 13rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.1rem 1rem;
	}

	dt {
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
	}

	dt :global(svg) {
		color: var(--muted);
		vertical-align: -0.1em;
	}

	@media (max-width: 600px) {
		dl > div {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* How far the round has come, and the way out of it */
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.end {
		gap: 1rem;
		padding: 1.25rem;
		justify-items: center;
		text-align: center;
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	.end h2:focus {
		outline: none;
	}

	.end h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.end .ui-label {
		width: 100%;
	}

	.missed {
		display: grid;
		gap: 0.7rem;
		padding: 0;
		list-style: none;
	}

	.missed li {
		display: grid;
		justify-items: center;
	}

	.pair {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 0.5rem;
		color: var(--muted);
	}

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
