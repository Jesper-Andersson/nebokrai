<!-- The end of a round of phrases or words: how many were right at once, the
     ones missed to look at and hear again, in Latin letters too as the list and
     the questions had them, and the page's own ways on. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import Headword from '#lib/Headword.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { latin } from '#lib/latin.ts';
	import type { Listening } from '#lib/listening.svelte.ts';
	import type { Round } from '#lib/phrases.ts';
	import { useSettings } from '#lib/settings.ts';

	let { round, listening, describedby, children }: {
		round: Round;
		listening: Listening;
		/** The id of the page's own line under the score, read out with it. */
		describedby: string;
		children: Snippet;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<!-- The question that had the focus is gone: the heading takes it, and the score is read with it -->
<section class="ui-card end">
	<h2 tabindex="-1" aria-describedby="phrase-score {describedby}" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
	<p id="phrase-score">{m.phrases.score(round.total - round.missed.length, round.total)}</p>
	{#if round.missed.length}
		<h3 class="ui-label">{m.alphabet.missed}</h3>
		<ul>
			{#each round.missed as phrase, i (phrase.word)}
				<li>
					<HearButton {listening} {phrase} label="missed-{i}" />
					<span class="word" id="missed-{i}"><Headword text={phrase.text} size="sm" /></span>
					{#if settings.roman === 'on'}<span class="roman">{latin(phrase.text)}</span>{/if}
					<span class="meaning" lang="en">{phrase.meaning}</span>
				</li>
			{/each}
		</ul>
	{/if}
	{@render children()}
</section>

<style>
	p,
	h2,
	h3,
	ul {
		margin: 0;
	}

	.end {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.25rem;
		text-align: center;
	}

	h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h2:focus {
		outline: none;
	}

	.ui-label {
		width: 100%;
	}

	ul {
		display: grid;
		gap: 0.25rem;
		padding: 0;
		list-style: none;
		text-align: start;
	}

	li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: 0 0.6rem;
	}

	.word,
	.roman,
	.meaning {
		grid-column: 2;
	}

	.roman {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.meaning {
		overflow-wrap: anywhere;
	}

	/* The page's own rows of buttons and links, on this card */
	.end :global(.buttons),
	.end :global(.onward) {
		justify-content: center;
	}

	.end :global(.onward) {
		color: var(--ink-2);
	}
</style>
