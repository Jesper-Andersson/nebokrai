<!-- /poems: poems for adults to read (poems.ts), the shortest first, each a row
     that opens it: its title, who wrote it and what it is about. -->
<script lang="ts">
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { AUTHORS, POEMS, POEM_IDS, isLicensed, lineCount, poemPath } from '#lib/poems.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<PageMeta title="{m.meta.title.poems} · {m.meta.site}" description={m.meta.poems} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.poems}</h1>
		<p class="lead">{m.poems.lead}</p>
	</header>
	<LinkRows items={POEM_IDS}>
		{#snippet row(id)}
			{@const poem = POEMS[id]}
			<LinkRow
				href={poemPath(id)} about={m.poems.about[id]}
				note="{AUTHORS[poem.author][settings.lang]}, {poem.year} · {m.poems.lines(lineCount(poem))}{isLicensed(poem) ? `, ${m.poems.onlyUkrainian}` : ''}"
			>
				{#snippet title()}<span class="title" lang="uk"><Stressed text={poem.title} /></span>{/snippet}
			</LinkRow>
		{/snippet}
	</LinkRows>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p {
		margin: 0;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	.title {
		font-family: var(--font-reading);
		font-size: var(--text-lg);
	}
</style>
