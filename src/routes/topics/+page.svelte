<!-- /topics: the words by topic (word-topics.ts), each a row that opens it, with
     its first words. In any order: the journey may be the one needed today. How
     many of a topic's words are saved stands under those begun, and a tick by
     those practised, as by a dialogue: until 2026-12-23 it meant that all ten
     were saved, and a round left no mark at all. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import type { Progress } from '#lib/returns.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_PHRASES } from '#lib/offline.ts';
	import { useSettings } from '#lib/settings.ts';
	import { WORD_TOPICS, WORD_TOPIC_IDS, topicPath, type WordTopicId } from '#lib/word-topics.ts';

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	let m = $derived(messagesFor(settings.lang));

	let progress = $derived<Progress<WordTopicId>>(review.progress.topics?.sets ?? {});
	onMount(() => void review.load());

	const FIRST = 4;
	const savedOf = (id: WordTopicId) => WORD_TOPICS[id].filter(({ word }) => saved.has(word)).length;

	onMount(() => {
		if (!review.offline) void askToKeep(KEEP_PHRASES).catch(() => {});
	});
</script>

<PageMeta title="{m.meta.title.topics} · {m.meta.site}" description={m.meta.topics} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.topics}</h1>
		<p class="lead">{m.topics.lead}</p>
	</header>
	<LinkRows items={WORD_TOPIC_IDS}>
		{#snippet row(id)}
			{@const words = WORD_TOPICS[id]}
			{@const kept = savedOf(id)}
			<LinkRow
				href={topicPath(id)} name={m.topics.name[id]} done={progress[id] && m.dialogues.practised}
				note="{words.slice(0, FIRST).map(({ word }) => word).join(', ')}…" noteLang="uk"
				about={kept ? m.topics.kept(kept, words.length) : undefined}
			/>
		{/snippet}
	</LinkRows>
</div>

{#if !review.offline}<FeatureList end="prose" />{/if}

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
</style>
