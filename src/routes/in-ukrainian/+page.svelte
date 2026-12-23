<!-- The English words that have a page saying what they are in Ukrainian
     (in-ukrainian/list.ts), by group, each with its Ukrainian words beside it:

       People
       friend        друг · по́друга · при́ятель · това́риш                  -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { GROUPS, answerPath, termOf, type AnswerGroup } from '#lib/in-ukrainian/list.ts';
	import { numberPath } from '#lib/numbers/sets.ts';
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
					<a href={linkTo(answerPath(id))} lang="en">{termOf(id)}</a>
					<span lang="uk">{#each data.words[id] as word, i (word)}{#if i}{' · '}{/if}<Stressed text={word} />{/each}</span>
				</li>
			{/each}
		</ul>
	{/each}
	<!-- Asked for as often as these words ("months in Ukrainian"), and told on pages of their own -->
	<p class="also">{m.intro.seeAlso}: <a href={linkTo(numberPath('months'))}>{m.numbers.title.months}</a> · <a href={linkTo(numberPath('days'))}>{m.numbers.title.days}</a></p>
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

	.also {
		margin-top: 1.5rem;
	}

	li a {
		justify-self: start;
		padding-block: 0.15rem;
		font-weight: 700;
	}

	@media (max-width: 600px) {
		li {
			grid-template-columns: 8.5rem minmax(0, 1fr);
		}
	}
</style>
