<!-- A list to listen to: the first phrases, or the words of a topic. Each with
     a button to hear it, its Latin letters and its meaning in the open, and at
     the end of the row what the page puts there (`action`: the bookmark). -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import Headword from '#lib/Headword.svelte';
	import { latin } from '#lib/latin.ts';
	import type { Listening } from '#lib/listening.svelte.ts';
	import type { Phrase } from '#lib/phrases.ts';
	import { useSettings } from '#lib/settings.ts';

	let { items, listening, href, action, name = 'phrase' }: {
		items: readonly Phrase[];
		listening: Listening;
		/** The page of one that has a page. */
		href: (phrase: Phrase) => string | undefined;
		action?: Snippet<[Phrase]>;
		/** What the ids of its rows begin with: one of its own for each list of a page. */
		name?: string;
	} = $props();

	const settings = useSettings();
</script>

<ul class={{ acts: action }}>
	{#each items as phrase, i (phrase.word)}
		<li class:silent={!listening.heard.includes(phrase)}>
			<HearButton {listening} {phrase} label="{name}-{i}" />
			<div class="phrase">
				<span id="{name}-{i}"><Headword text={phrase.text} size="sm" href={href(phrase)} /></span>
				{#if settings.roman === 'on'}<span class="roman">{latin(phrase.text)}</span>{/if}
			</div>
			<span class="meaning" lang="en">{phrase.meaning}</span>
			{#if action}<span class="action">{@render action(phrase)}</span>{/if}
		</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The button, the phrase over its Latin letters, the meaning in a column
	   of its own; on a phone the meaning goes under the phrase */
	li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		gap: 0 0.75rem;
		padding: 0.55rem 0;
		border-bottom: 1px solid var(--border);
	}

	.acts li {
		grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) auto;
	}

	/* No button: the words keep their columns, under those that have one */
	.silent .phrase {
		grid-column: 2;
	}

	.phrase {
		display: grid;
		min-width: 0;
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
		li {
			grid-template-columns: auto minmax(0, 1fr);
		}

		.acts li {
			grid-template-columns: auto minmax(0, 1fr) auto;
		}

		.meaning {
			grid-column: 2;
		}

		.action {
			grid-row: 1 / span 2;
			grid-column: 3;
		}
	}

	/* On paper there is nothing to press, so the word and its Latin letters
	   share a line and the meaning has the rest of it: a list of 120 words
	   took nine sheets. After the phone's rules, which a small sheet meets too. */
	@media print {
		li,
		.acts li {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			align-items: baseline;
			padding: 0.25rem 0;
		}

		.phrase,
		.silent .phrase {
			display: flex;
			flex-wrap: wrap;
			grid-column: 1;
			align-items: baseline;
			gap: 0 0.6rem;
		}

		.meaning {
			grid-column: 2;
		}

		.action {
			display: none;
		}
	}
</style>
