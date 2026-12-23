<!-- The English words that have a page saying what they are in Ukrainian
     (in-ukrainian/list.ts), by group, each with its Ukrainian words beside it:

       People
       Friend        друг · по́друга · при́ятель · това́риш      >

     The whole row is the link: its name stands in the text's own colour, with
     an arrow at the end. A column of blue underlined words looked like a page
     without a design (the owner, 2026-12-23). -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { GROUPS, answerPath, headingOf, type AnswerGroup } from '#lib/in-ukrainian/list.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	const groups = Object.keys(GROUPS) as AnswerGroup[];
</script>

<TextPage title={m.answers.listTitle} metaTitle={m.answers.listMeta} description={m.answers.listDescription}>
	<p class="lead">{m.answers.listLead}</p>
	{#each groups as group (group)}
		<h2>{m.answers.group[group]}</h2>
		<ul>
			{#each GROUPS[group] as id (id)}
				<li>
					<a href={linkTo(answerPath(id))} lang="en">{headingOf(id)}</a>
					<span lang="uk">{#each data.words[id] as word, i (word)}{#if i}{' · '}{/if}<Stressed text={word} />{/each}</span>
					<span class="go"><Icon name="chevron-right" size={16} /></span>
				</li>
			{/each}
		</ul>
	{/each}
</TextPage>

<FeatureList end="prose" />

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr) auto;
		align-items: baseline;
		gap: 0 1rem;
		padding: 0.4rem 0;
		border-top: 1px solid var(--border);
	}

	li a {
		justify-self: start;
		padding-block: 0.15rem;
		color: var(--ink);
		font-weight: 700;
		text-decoration: none;
	}

	/* The link reaches over its row, for a finger and for the pointer */
	li a::after {
		position: absolute;
		inset: 0;
		content: '';
	}

	li a:focus-visible {
		outline: none;
	}

	li a:focus-visible::after {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	.go {
		display: flex;
		align-self: center;
		color: var(--muted);
	}

	@media (hover: hover) {
		li:hover :is(a, .go) {
			color: var(--accent);
		}
	}

	@media (max-width: 600px) {
		li {
			grid-template-columns: 8.5rem minmax(0, 1fr) auto;
			column-gap: 0.75rem;
		}
	}
</style>
