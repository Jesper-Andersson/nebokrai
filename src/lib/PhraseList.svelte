<!-- The phrases a word is used in, on its page:

       ма́ти на ува́зі    to mean (to signify)
       зверта́ти ува́гу   to pay attention

     Those with an entry are links with their first meaning, eight of them and
     a button for the rest. Those the dictionary only names stand under them as
     plain text: until 2026-12-22 all of them were links in a row of "Derived"
     words, and most led to a search that found nothing. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { Relation } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { shortMeaning } from '#lib/short-meaning.ts';
	import Stressed from './Stressed.svelte';

	let { told, named }: { told: Relation[]; named: Relation[] } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const FIRST = 8;
	// A list only a little longer is shown whole, as in RelatedWords
	const cut = (list: Relation[], whole: boolean) => (whole || list.length <= FIRST + 3 ? list : list.slice(0, FIRST));
	let allTold = $state(false);
	let allNamed = $state(false);
	let shown = $derived(cut(told, allTold));
	let shownNamed = $derived(cut(named, allNamed));
</script>

{#if told.length}
	<ul>
		{#each shown as phrase (phrase.word)}
			<li>
				<a href={linkTo(wordPath(phrase.word))} lang="uk"><Stressed text={phrase.word} /></a>
				<span class="meaning" lang="en">{shortMeaning(phrase.meaning ?? '')}</span>
			</li>
		{/each}
	</ul>
	{#if shown.length < told.length}
		<button type="button" onclick={() => (allTold = true)}>{m.word.showAll(told.length)}</button>
	{/if}
{/if}
{#if named.length}
	<p class="named">
		{m.word.phrasesNamed}
		{#each shownNamed as phrase, i (phrase.word)}{#if i}{', '}{/if}<span class="phrase" lang="uk"><Stressed text={phrase.word} /></span>{/each}{#if shownNamed.length < named.length}…
			<button type="button" onclick={() => (allNamed = true)}>{m.word.showAll(named.length)}</button>
		{/if}
	</p>
{/if}

<style>
	ul {
		display: grid;
		gap: 0.35rem;
		margin: 0.3rem 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
	}

	/* As in RelatedWords: a word first, a link second */
	a {
		color: inherit;
		font-family: var(--font-headword);
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-decoration-color: color-mix(in srgb, var(--accent) 50%, transparent);
		text-underline-offset: 4px;
	}

	a:hover {
		color: var(--accent);
		text-decoration-color: currentColor;
	}

	.meaning {
		color: var(--ink-2);
	}

	.named {
		margin: 0.7rem 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.phrase {
		color: var(--ink-2);
		font-family: var(--font-headword);
	}

	button {
		justify-self: start;
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
</style>
