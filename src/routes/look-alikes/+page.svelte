<!-- /look-alikes: Ukrainian words that mean one thing here and another in
     Russian or Polish, for learners who know one of them. The language is
     chosen once and remembered in the browser. A round of ten asks for the
     words in sentences (AlikeRound.svelte); the list under it has them all, in
     parts that open one at a time, with a box that finds a word. Until
     2026-12-24 it was one list of 30 rows, three screens on a phone; with 54 for
     Russian and 67 for Polish it would have been twice that. Now it is one.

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
	import { alikesFor, answered, planRound, textsOf, type Round } from '#lib/alike/round.ts';
	import { KNOWN, PARTS, type Known, type LookAlike, type Part } from '#lib/alike/words.ts';
	import { finds, isAsked } from '#lib/find.ts';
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

	/** What was typed to find a word, and the part of the list open now. */
	let query = $state('');
	let asking = $derived(isAsked(query));
	let openPart = $state<Part | null>(null);
	/** The parts with the words that what was typed finds; all of them while nothing is. */
	let shown = $derived(PARTS
		.map((part) => ({ part, words: words.filter((each) => each.part === part && (!asking || finds(query, textsOf(each, known)))) }))
		.filter((group) => group.words.length));
	let found = $derived(shown.reduce((n, group) => n + group.words.length, 0));

	/** A part's first words, while it is closed. */
	const NAMED = 3;

	let round = $state.raw<Round | null>(null);
	/** The part of the list the round is of; none for a round of them all. */
	let of: Part | undefined;
	/** A round has ended, and its score is on show. */
	let done = $derived(round !== null && !round.queue.length);
	let running = $derived(round !== null && !done);
	/** The words asked on this visit, so that another round brings others. */
	const asked = new Set<string>();

	function start(part?: Part) {
		of = part;
		round = planRound(known, asked, Math.random, part);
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
		<SaveButton word={unstressed(each.word)} headword={each.word} size={20} columns />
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
				<button type="button" class="ui-btn ui-btn-primary" onclick={() => start(of)}>{m.alphabet.again}</button>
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
			<button type="button" bind:this={startButton} class="ui-btn ui-btn-primary start" onclick={() => start()}>
				<Icon name="play" size={16} filled />
				{m.stress.start}
			</button>
		</div>
		<div class="find">
			<h2 class="ui-label">{m.alike.all(words.length)}</h2>
			<input class="ui-field" type="search" bind:value={query} placeholder={m.alike.find.hint[known]} aria-label={m.alike.find.label} autocomplete="off" />
			<p class="note" role="status">{asking ? (found ? m.alike.find.found(found) : m.alike.find.none) : ''}</p>
		</div>
		{#if shown.length}
			<div class="ui-card parts">
				{#each shown as { part, words } (part)}
					{@const unfolded = asking || openPart === part}
					<section aria-labelledby="alike-{part}">
						<!-- While a word is being looked for every part left is open, and there is nothing to press -->
						{#if asking}
							<h3 class="found" id="alike-{part}">{m.alike.part[part]}</h3>
						{:else}
							<h3>
								<button type="button" class="part" aria-expanded={unfolded} aria-controls="alike-{part}-words"
									onclick={() => (openPart = unfolded ? null : part)}>
									<span class="part-text">
										<span id="alike-{part}">{m.alike.part[part]}</span>
										{#if !unfolded}
											<small><span lang="uk">{words.slice(0, NAMED).map((each) => unstressed(each.word)).join(' · ')}</span>{#if words.length > NAMED}{' '}{m.practice.andMore(words.length - NAMED)}{/if}</small>
										{/if}
									</span>
									<span class="note">{m.alike.words(words.length)}</span>
									<span class="fold-mark"><Icon name="chevron-down" size={18} /></span>
								</button>
							</h3>
						{/if}
						<!-- In the page while closed as well: a search engine reads the words -->
						<div class="rows" id="alike-{part}-words" hidden={!unfolded}>
							<ul>
								{#each words as each (each.word)}{@render row(each)}{/each}
							</ul>
							{#if !asking}
								<button type="button" class="ui-btn" onclick={() => start(part)}>
									<Icon name="play" size={14} filled />
									{m.alike.practisePart}
								</button>
							{/if}
						</div>
					</section>
				{/each}
			</div>
		{/if}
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
	.know {
		color: var(--on-page);
	}

	.note {
		color: var(--muted);
		font-size: var(--text-sm);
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

	/* --- The box that finds a word, and how many it found --- */
	.find {
		display: grid;
		gap: 0.4rem;
		margin-top: 0.5rem;
	}

	.find p:empty {
		display: none;
	}

	/* --- A part of the list: a row that opens, as the lessons on /practice do --- */
	.parts {
		overflow: hidden;
	}

	section + section {
		border-top: 1px solid var(--border);
	}

	h3 {
		color: var(--ink);
		font-size: 1rem;
		font-weight: 700;
		line-height: 1.35;
	}

	.found {
		padding: 0.75rem 1.25rem 0.2rem;
	}

	.part {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.8rem 1.25rem;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.part:focus-visible {
		outline-offset: -3px;
	}

	.part-text {
		display: grid;
		gap: 0.1rem;
	}

	.part small {
		color: var(--ink-2);
		font-size: var(--text-sm);
		font-weight: 400;
		line-height: 1.4;
	}

	.part .note {
		font-weight: 400;
		white-space: nowrap;
	}

	.fold-mark {
		display: flex;
		color: var(--muted);
		transition: transform var(--duration);
	}

	.part[aria-expanded='true'] .fold-mark {
		transform: rotate(180deg);
	}

	.rows {
		padding: 0 1.25rem 0.25rem;
	}

	.rows > .ui-btn {
		margin: 0.4rem 0 0.75rem;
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
		/* The buttons have room of their own around their icons */
		gap: 0.25rem;
		padding-block: 0.6rem;
	}

	li + li {
		border-top: 1px solid var(--border);
	}

	/* The Ukrainian word, and beside it (on a phone, under it) the other language's */
	.pair {
		display: grid;
		flex: 1;
		/* The second holds three words. With these widths every pair keeps to one line on a laptop */
		grid-template-columns: minmax(0, 14fr) minmax(0, 15fr);
		align-items: baseline;
		gap: 0.15rem 0.5rem;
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

		.found,
		.part,
		.rows {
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
