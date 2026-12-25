<!-- /modern-texts: prose of today for adults (modern-texts.ts), the shortest
     first, each a row that opens it. A list as /poems is. -->
<script lang="ts">
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { TEXTS, TEXT_IDS, textPath, wordCount } from '#lib/modern-texts.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<PageMeta title="{m.meta.title.modernTexts} · {m.meta.site}" description={m.meta.modernTexts} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle['modern-texts']}</h1>
		<p class="lead">{m.modernTexts.lead}</p>
	</header>
	<LinkRows items={TEXT_IDS}>
		{#snippet row(id)}
			{@const text = TEXTS[id]}
			<LinkRow
				href={textPath(id)} about={m.modernTexts.about[id]}
				note="{m.modernTexts.kind[text.kind]} · {m.read.words(wordCount(text))}"
			>
				{#snippet title()}<span class="title" lang="uk"><Stressed text={text.title} /></span>{/snippet}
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
