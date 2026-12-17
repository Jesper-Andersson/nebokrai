<!-- Today on /learn while the letters are being learnt, in place of the whole
     dashboard (the owner's pick, "1B", 2026-12-17): the next letters, then
     five words or the cards due, in that order, and grammar named but left
     for later. Once the first is done today, the second has the blue button.
     Nothing is locked: each row leads somewhere at any time. Which learner
     sees it is showsToday in learn/start.ts. Stands inside PathCard, which
     gives the heading and "All stages". -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import Icon from '#lib/Icon.svelte';
	import { useSettings } from '#lib/settings.ts';

	let {
		met,
		known,
		total,
		lettersToday,
		due,
		wordsToday,
		begun,
		onlearnnew
	}: {
		/** Letters asked at least once, and known, out of the 33. */
		met: number;
		known: number;
		total: number;
		/** A round of the letters has been finished today. */
		lettersToday: boolean;
		/** Cards to review now. */
		due: number;
		/** New words met today. */
		wordsToday: number;
		/** Any word has ever been begun. */
		begun: boolean;
		/** Before /review?start: makes sure there is a deck new words come from. */
		onlearnnew: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** New words in a sitting; /review?start=5 keeps to it. */
	const FEW = 5;
	// Twenty letters, or five words met and asked a few times each
	const MINUTES = 3;

	// Every letter met: from then on what counts is how many are known
	let count = $derived(met < total ? met : known);
	let wordsDone = $derived(wordsToday > 0 && due === 0);
</script>

<ol class="ui-card list">
	<li>
		<div class="text">
			<h3>1. {m.learn.today.letters}</h3>
			<p>
				{met < total ? m.learn.today.met(met, total) : m.learn.today.known(known, total)} ·
				{#if lettersToday}<span class="done"><Icon name="check" size={14} /> {m.learn.today.done}</span>{:else}{m.review.aboutMinutes(MINUTES)}{/if}
			</p>
			<span class="bar" aria-hidden="true"><i style:width="{(count / total) * 100}%"></i></span>
		</div>
		<a class={['ui-btn', { 'ui-btn-primary': !lettersToday }]} href="/alphabet?next" aria-label="{lettersToday ? m.learn.today.more : m.learn.today.go}: {m.learn.today.letters}">
			{lettersToday ? m.learn.today.more : m.learn.today.go}
		</a>
	</li>
	<li>
		<div class="text">
			<h3>2. {due ? m.learn.action.cardsDue(due) : begun ? m.learn.today.newWords(FEW) : m.learn.today.firstWords(FEW)}</h3>
			<p>
				{m.learn.today.cards} ·
				{#if wordsDone}<span class="done"><Icon name="check" size={14} /> {m.learn.today.done}</span>{:else}{m.review.aboutMinutes(due ? Math.max(1, Math.round(due / 6)) : MINUTES)}{/if}
			</p>
		</div>
		{#if due}
			<a class={['ui-btn', { 'ui-btn-primary': lettersToday }]} href="/review">{m.learn.action.cardsGo}</a>
		{:else}
			<a class={['ui-btn', { 'ui-btn-primary': lettersToday && !wordsDone }]} href={wordsDone ? '/review?start' : `/review?start=${FEW}`} onclick={onlearnnew}
				aria-label="{wordsDone ? m.learn.today.more : m.learn.today.go}: {m.learn.today.cards}">
				{wordsDone ? m.learn.today.more : m.learn.today.go}
			</a>
		{/if}
	</li>
	<li class="later">
		<div class="text">
			<h3>{m.learn.grammar}</h3>
			<p>{m.learn.today.grammarNote}</p>
		</div>
		<a class="see" href="/practice">{m.learn.today.grammarGo}</a>
	</li>
</ol>

<style>
	.list {
		display: grid;
		margin: 0;
		padding: 0.2rem 1rem;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
		padding-block: 1rem;
		border-top: 1px solid var(--border);
	}

	li:first-child {
		border-top: 0;
	}

	.text {
		display: grid;
		flex: 1 1 12rem;
		gap: 0.3rem;
		min-width: 0;
	}

	h3,
	p {
		margin: 0;
	}

	h3 {
		color: var(--ink);
		font-size: 1rem;
		line-height: 1.3;
	}

	p {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.done {
		color: var(--ink);
		font-weight: 600;
		white-space: nowrap;
	}

	/* On the line of the text, not a box of its own beside it */
	.done :global(svg) {
		vertical-align: -0.1em;
	}

	.bar {
		height: 0.5rem;
		margin-top: 0.2rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
	}

	.bar i {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
	}

	.later h3 {
		color: var(--ink-2);
	}

	.see {
		color: var(--muted);
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (hover: hover) {
		.see:hover {
			color: var(--ink);
		}
	}
</style>
