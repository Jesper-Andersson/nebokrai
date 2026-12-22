<!-- /look-alikes: Ukrainian words that mean one thing here and another in
     Russian or Polish, for learners who know one of them. The language is
     chosen once and remembered in the browser. A round of ten asks for the
     words in sentences (AlikeRound.svelte); the list under it has them all.

     A finished round counts its day as practised. What was missed is not
     kept: the bookmark beside a word puts it among the flashcards, which
     bring it back. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, tick } from 'svelte';
	import { RadioGroup } from 'bits-ui';
	import AlikeRound from '#lib/AlikeRound.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import SaveButton from '#lib/SaveButton.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { alikesFor, answered, planRound, type Round } from '#lib/alike/round.ts';
	import { KNOWN, type Known, type LookAlike } from '#lib/alike/words.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { unstressed } from '#lib/stress.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	const KNOWN_KEY = 'look-alikes-know';
	let known = $state<Known>('ru');
	let words = $derived(alikesFor(known));

	onMount(() => {
		try {
			const kept = localStorage.getItem(KNOWN_KEY);
			if (KNOWN.includes(kept as Known)) known = kept as Known;
		} catch {
			// Storage blocked: Russian, the first of the two
		}
	});

	function choose(value: string) {
		known = value as Known;
		try {
			localStorage.setItem(KNOWN_KEY, value);
		} catch {
			// The choice lasts until the page is closed
		}
	}

	let round = $state.raw<Round | null>(null);
	/** A round has ended, and its score is on show. */
	let done = $derived(round !== null && !round.queue.length);
	let running = $derived(round !== null && !done);
	/** The words asked on this visit, so that another round brings others. */
	const asked = new Set<string>();

	function start() {
		round = planRound(known, asked, Math.random);
		for (const each of round.queue) asked.add(each.word);
	}

	function answer(right: boolean) {
		round = answered(round!, right);
		if (round.queue.length) return;
		sendFinished('look-alikes');
		review.finishRound(Date.now());
	}

	let startButton: HTMLButtonElement | undefined = $state();

	/** Back to the list. The button pressed is gone, so Start takes the focus. */
	async function toList() {
		round = null;
		await tick();
		startButton?.focus();
	}
</script>

{#snippet row(each: LookAlike)}
	{@const foreign = each[known]!}
	<li>
		<div class="pair">
			<p>
				<Headword text={each.word} size="sm" href={wordPath(unstressed(each.word))} />
				<span lang="en">{each.means}</span>
			</p>
			<p class="other">
				<span class="ui-sr-only">{m.alike.inLang[known]}</span>
				<b lang={known}>{foreign.word}</b>
				<span lang="en">{foreign.means}</span>
				<Icon name="arrow-right" size={14} />
				<span class="ui-sr-only">{m.alike.say}</span>
				<a lang="uk" href={linkTo(wordPath(unstressed(foreign.say)))}>{foreign.say}</a>
			</p>
		</div>
		<SaveButton word={unstressed(each.word)} headword={each.word} size={20} />
	</li>
{/snippet}

<PageMeta title="{m.meta.title.alike} · {m.meta.site}" description={m.meta.alike} />

<div class="ui-page page">
	<h1 class={running ? 'ui-sr-only' : 'ui-title'}>{m.pageTitle['look-alikes']}</h1>

	{#if round && !done}
		<AlikeRound {known} {round} onanswer={answer} onstop={toList} />
	{:else if round}
		<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="alike-score" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="alike-score">{m.phrases.score(round.total - round.missed.length, round.total)}</p>
			{#if round.missed.length}
				<h3 class="ui-label">{m.alphabet.missed}</h3>
				<ul>
					{#each round.missed as each (each.word)}{@render row(each)}{/each}
				</ul>
				<p class="note">{m.alike.saveHint}</p>
			{:else}
				<p class="note">{m.alphabet.allRight}</p>
			{/if}
			<div class="answers">
				<button type="button" class="ui-btn" onclick={toList}>{m.stress.back}</button>
				<button type="button" class="ui-btn ui-btn-primary" onclick={start}>{m.alphabet.again}</button>
			</div>
		</section>
	{:else}
		<p class="lead">{m.alike.lead}</p>
		<div class="begin">
			<div class="know">
				<span id="alike-know">{m.alike.know}</span>
				<RadioGroup.Root class="ui-segmented" orientation="horizontal" aria-labelledby="alike-know" value={known} onValueChange={choose}>
					{#each KNOWN as lang (lang)}
						<RadioGroup.Item class="ui-segment" value={lang}>{m.alike.lang[lang]}</RadioGroup.Item>
					{/each}
				</RadioGroup.Root>
			</div>
			<button type="button" bind:this={startButton} class="ui-btn ui-btn-primary start" onclick={start}>
				<Icon name="play" size={16} filled />
				{m.stress.start}
			</button>
		</div>
		<section class="ui-card list" aria-labelledby="alike-all">
			<h2 class="ui-label" id="alike-all">{m.alike.all(words.length)}</h2>
			<ul>
				{#each words as each (each.word)}{@render row(each)}{/each}
			</ul>
		</section>
		<p class="note under">{m.alike.unchecked}</p>
	{/if}
</div>

{#if !running}<FeatureList end="prose" />{/if}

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
	ul {
		margin: 0;
	}

	.lead,
	.know,
	.under {
		color: var(--on-page);
	}

	.note {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* On the page and not on a card: full ink over a background photo */
	.note.under {
		color: var(--on-page);
	}

	.begin {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.9rem 1.5rem;
	}

	.know {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
	}

	.start {
		flex: 1 1 14rem;
		justify-content: center;
		max-width: 20rem;
		padding: 0.7rem 1.5rem;
		font-size: var(--text-lg);
	}

	@media (max-width: 30rem) {
		.start {
			flex-basis: 100%;
			max-width: none;
		}
	}

	.list {
		padding: 1rem 1.25rem 0.25rem;
	}

	ul {
		width: 100%;
		padding: 0;
		list-style: none;
		text-align: left;
	}

	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-block: 0.6rem;
	}

	li + li {
		border-top: 1px solid var(--border);
	}

	/* The Ukrainian word, and beside it (on a phone, under it) the other language's */
	.pair {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: baseline;
		gap: 0.15rem 1rem;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.pair p {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.5rem;
	}

	.other {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.other :global(svg) {
		align-self: center;
		color: var(--muted);
	}

	/* 24px high, enough for a thumb */
	.other a {
		padding-block: 0.15rem;
		color: var(--accent);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (hover: hover) {
		.other a:hover {
			color: var(--link-hover);
		}
	}

	@media (max-width: 600px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}

		.list {
			padding-inline: 1rem;
		}
	}

	.end {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.25rem;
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

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
