<!-- The English words that have a page saying what they are in Ukrainian
     (in-ukrainian/list.ts), by group, each with its Ukrainian words beside it:

       People
       friend        друг · по́друга · при́ятель · това́риш                  -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { GROUPS, answerPath, termOf, type AnswerGroup } from '#lib/in-ukrainian/list.ts';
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
					<a href={linkTo(answerPath(id))} lang="en">{termOf(id).charAt(0).toUpperCase() + termOf(id).slice(1)}</a>
					<span lang="uk">{#each data.words[id] as word, i (word)}{#if i}{' · '}{/if}<Stressed text={word} />{/each}</span>
					<i class="go"><Icon name="chevron-right" size={16} /></i>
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
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0 1rem;
		padding: 0.4rem 0;
		border-top: 1px solid var(--border);
	}

	li a {
		justify-self: start;
		padding-block: 0.15rem;
		font-weight: 700;
	}

	li { position: relative; grid-template-columns: 11rem minmax(0, 1fr) auto; padding: 0.55rem 0; }
	li a { color: var(--ink); text-decoration: none; }
	li a::after { content: ''; position: absolute; inset: 0; }
	li:hover a, li:hover .go { color: var(--accent); }
	.go { display: grid; align-self: center; color: var(--muted); }

	@media (max-width: 600px) {
		li {
			grid-template-columns: 8.5rem minmax(0, 1fr) auto;
		}
	}
</style>
