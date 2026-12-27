<!-- /spelling, "Hear it, write it": a word is played and the learner writes it.
     Made for those who know Ukrainian by ear and not on paper: nothing on the
     site asked them to write a word they had heard, and the typed flashcards
     take Latin letters as well (a review as such a visitor, 2026-12-22).

     Before a round: what to practise (all, or one of the seven things that make
     a word hard to spell), Start, and the rules. A round is ten words
     (spelling/round.ts), asked by SpellingQuestion.svelte; a missed one comes
     back at the end until it is right, and one that cannot be played for want of
     a connection is put off until the others are done (put-off.ts).

     The words missed are remembered in this browser, and come first next time.
     A finished round counts its day as practised, as the look-alikes' does. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { onMount, tick } from 'svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import SpellingQuestion from '#lib/SpellingQuestion.svelte';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { cutShort, isStuck, putOff } from '#lib/put-off.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { wordPlayer } from '#lib/review/sound.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { lacksUkrainian, speak } from '#lib/speak.ts';
	import { keyOf, planRound } from '#lib/spelling/round.ts';
	import { GROUPS, type SpellingGroup, type SpellingWord } from '#lib/spelling/words.ts';

	const settings = useSettings();
	const review = useReview();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	const MISSED_KEY = 'spelling-missed';
	const SOUNDS_WAIT_MS = 6000;
	const player = wordPlayer(() => radio.duck());

	let group = $state<SpellingGroup | ''>('');
	/** Words missed and not written right since, kept in this browser. */
	let missedBefore = new Set<string>();
	/** The words asked on this visit, so that another round brings others. */
	const asked = new Set<string>();

	onMount(() => {
		void review.load();
		try {
			const kept: unknown = JSON.parse(localStorage.getItem(MISSED_KEY) ?? '[]');
			if (Array.isArray(kept)) missedBefore = new Set(kept.filter((each) => typeof each === 'string'));
		} catch {
			// Storage blocked, or not ours: nothing was missed
		}
		return () => {
			started += 1;
			hush();
			delete document.documentElement.dataset.practising;
		};
	});

	function keepMissed() {
		try {
			localStorage.setItem(MISSED_KEY, JSON.stringify([...missedBefore]));
		} catch {
			// They last until the page is closed
		}
	}

	// --- The sound ---

	/** Each word's recording, by its plain spelling. */
	let sounds = $state.raw<Record<string, string>>({});
	/** The recordings could not be asked for: a word without one may have one after all. */
	let unasked = false;
	/**
	 * Why the word on show could not be heard, with no Ukrainian voice to read it: its recording did
	 * not come, which may pass, or it has none.
	 */
	let silent = $state<'lost' | 'never' | null>(null);
	/** It has sounded once, and can be written. */
	let heard = $state(false);
	/** Tried again after it could not be heard: the field waits for the sound, or it took the focus and went. */
	let trying = $state(false);
	let stopVoice = () => {};
	/** Counts the plays and what ends them, so that what comes of an earlier one is let go, also after the page is left. */
	let plays = 0;

	function hush() {
		plays += 1;
		player.stop();
		stopVoice();
	}

	/** `justAsked`: the recordings were asked for a moment ago, and are not asked for again at once. */
	async function hear(justAsked = false) {
		const word = queue[0];
		if (!word) return;
		hush();
		const mine = plays;
		const ask = unasked && !justAsked && !sounds[keyOf(word)];
		trying = !heard && (trying || silent !== null || (ask && lacksUkrainian()));
		silent = null;
		if (ask) {
			const asking = fetchSounds(queue);
			// A voice reads this one meanwhile
			if (lacksUkrainian()) await asking;
			if (mine !== plays) return;
		}
		const url = sounds[keyOf(word)];
		const played = url ? await player.play(url) : 'failed';
		if (mine !== plays) return;
		trying = false;
		if (played === 'playing') heard = true;
		// Blocked: the browser wants a press, and "Play again" is one
		if (played !== 'failed') return;
		if (lacksUkrainian()) silent = url || unasked ? 'lost' : 'never';
		else {
			heard = true;
			stopVoice = speak(word.word, radio.duck());
		}
	}

	async function fetchSounds(words: SpellingWord[]) {
		unasked = true;
		try {
			const res = await fetch('/api/words/cards', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ words: words.map(keyOf) }),
				signal: AbortSignal.timeout(SOUNDS_WAIT_MS)
			});
			if (!res.ok) return;
			const cards: WordCard[] = (await res.json()).words;
			unasked = false;
			sounds = { ...sounds, ...Object.fromEntries(cards.flatMap((card) => (card.audio_url ? [[card.word, card.audio_url]] : []))) };
		} catch {
			// The browser's own voice reads them, where it has a Ukrainian one
		}
	}

	// --- A round ---

	let stage = $state<'setup' | 'round' | 'summary'>('setup');
	let loading = $state(false);
	/** The words left, the first of them asked now; a missed one joins the end again. */
	let queue = $state.raw<SpellingWord[]>([]);
	let total = $state(0);
	let missed = $state.raw<SpellingWord[]>([]);
	/** Words put off one after another (put-off.ts). */
	let waiting = $state(0);
	/** Counts the questions shown, so that each has a component of its own, also the same word twice running. */
	let shown = $state(0);
	/** Sounds that arrive after the round was left, or another begun, start nothing. */
	let started = 0;
	let finished = $derived(total - queue.length);

	async function start() {
		if (loading) return;
		// In the press on Start: Safari then lets the words play by themselves
		player.ready();
		loading = true;
		const mine = ++started;
		const words = planRound(group || null, missedBefore, asked, Math.random);
		await fetchSounds(words);
		if (mine !== started) return;
		loading = false;
		for (const word of words) asked.add(keyOf(word));
		queue = words;
		total = words.length;
		missed = [];
		waiting = 0;
		heard = false;
		silent = null;
		trying = false;
		shown += 1;
		stage = 'round';
		// While a round runs, a phone's header slims down (Header.svelte)
		document.documentElement.dataset.practising = '';
		void hear(true);
	}

	function answer(right: boolean) {
		const word = queue[0];
		// The first try of a round is what is remembered
		if (missed.includes(word)) return;
		if (right) missedBefore.delete(keyOf(word));
		else {
			missedBefore.add(keyOf(word));
			missed = [...missed, word];
		}
		keepMissed();
	}

	/** On to the next word; `again` puts this one at the end. */
	function goOn(again: boolean) {
		waiting = 0;
		const [word, ...rest] = queue;
		moveTo(again ? [...rest, word] : rest);
	}

	function moveTo(next: SpellingWord[]) {
		hush();
		queue = next;
		silent = null;
		heard = trying = false;
		shown += 1;
		if (queue.length) return void hear();
		leave('summary');
		sendFinished('spelling');
		review.finishRound(Date.now());
	}

	/** A word that has no recording is left out. One missed before was counted then. */
	function skip() {
		if (!missed.includes(queue[0])) total -= 1;
		if (total === 0) return void toSetup();
		moveTo(queue.slice(1));
	}

	const asRound = () => ({ queue, total, missed, putOff: waiting });

	function later() {
		const next = putOff(asRound());
		waiting = next.putOff;
		moveTo([...next.queue]);
	}

	function end() {
		total = cutShort(asRound()).total;
		if (total === 0) return void toSetup();
		moveTo([]);
	}

	function leave(to: 'setup' | 'summary') {
		started += 1;
		hush();
		stage = to;
		loading = false;
		delete document.documentElement.dataset.practising;
	}

	let startButton: HTMLButtonElement | undefined = $state();

	/** Back to the page's start. The button pressed is gone, so Start takes the focus. */
	async function toSetup() {
		leave('setup');
		await tick();
		startButton?.focus();
	}
</script>

<PageMeta title="{m.meta.title.spelling} · {m.meta.site}" description={m.meta.spelling} />

<div class="ui-page page">
	<h1 class={stage === 'round' ? 'ui-sr-only' : 'ui-title'}>{m.pageTitle.spelling}</h1>

	{#if stage === 'setup'}
		<p class="lead">{m.spelling.lead}</p>
		<div class="begin">
			<label>
				{m.spelling.choose}
				<select class="ui-field" bind:value={group}>
					<option value="">{m.spelling.all}</option>
					{#each GROUPS as id (id)}<option value={id}>{m.spelling.group[id]}</option>{/each}
				</select>
			</label>
			<button type="button" bind:this={startButton} class="ui-btn ui-btn-primary start" aria-busy={loading} onclick={start}>
				<Icon name="play" size={16} filled />
				{m.spelling.start}
			</button>
		</div>
		<section class="ui-card rules" aria-labelledby="spelling-rules">
			<h2 class="ui-label" id="spelling-rules">{m.spelling.rules}</h2>
			<dl>
				{#each GROUPS as id (id)}
					<div>
						<dt><Mixed text={m.spelling.group[id]} /></dt>
						<dd><Mixed text={m.spelling.rule[id]} /></dd>
					</div>
				{/each}
			</dl>
			<p><Mixed text={m.spelling.verbs} /></p>
		</section>
		<p class="kept">{m.spelling.kept}</p>
	{:else if stage === 'round' && queue[0]}
		<div class="bar">
			<span class="ui-badge">{m.alphabet.count(finished + 1, total)}</span>
			<button type="button" class="ui-btn" onclick={toSetup} {@attach pressedByBack}>{m.practice.stop}</button>
		</div>
		{#key shown}
			<SpellingQuestion
				word={queue[0]} {silent} {heard} {trying} onhear={() => hear()} onanswer={answer} onnext={goOn} onskip={skip}
				onputoff={isStuck(asRound()) ? undefined : later} onend={end}
			/>
		{/key}
	{:else}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="spelling-score" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="spelling-score">{m.phrases.score(total - missed.length, total)}</p>
			{#if missed.length}
				<h3 class="ui-label">{m.alphabet.missed}</h3>
				<ul>
					{#each missed as each (each.word)}
						<li>
							<Headword text={each.word} size="sm" href={wordPath(keyOf(each))} />
							<span class="muted" lang="en">{each.means}</span>
						</li>
					{/each}
				</ul>
			{:else}
				<p class="muted">{m.alphabet.allRight}</p>
			{/if}
			<div class="answers">
				<button type="button" class="ui-btn" onclick={toSetup}>{m.stress.back}</button>
				<button type="button" class="ui-btn ui-btn-primary" aria-busy={loading} onclick={start}>{m.alphabet.again}</button>
			</div>
		</section>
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
	h3,
	ul,
	dl,
	dd {
		margin: 0;
	}

	.lead,
	.kept,
	label {
		color: var(--on-page);
	}

	.kept,
	.muted {
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
	}

	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.9rem 1.25rem;
	}

	label {
		display: grid;
		flex: 1 1 14rem;
		gap: 0.25rem;
		font-size: var(--text-sm);
	}

	/* As tall as the button beside it */
	select,
	.start {
		min-height: 2.75rem;
	}

	select {
		width: 100%;
	}

	.start {
		justify-content: center;
	}

	@media (max-width: 30rem) {
		.start {
			flex: 1 1 100%;
		}
	}

	.rules,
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
		grid-template-columns: 11rem minmax(0, 1fr);
		gap: 0.1rem 1rem;
	}

	dt {
		font-weight: 700;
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

	ul {
		display: grid;
		gap: 0.7rem;
		padding: 0;
		list-style: none;
	}

	li {
		display: grid;
		justify-items: center;
	}

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
