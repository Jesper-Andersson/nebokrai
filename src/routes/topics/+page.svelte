<!-- /topics: the words by topic (word-topics.ts), each a row that opens it, with
     its first words. In any order: the journey may be the one needed today. How
     many of a topic's words are saved stands under those begun, and a tick by
     those practised, as by a dialogue: until 2026-12-23 it meant that all ten
     were saved, and a round left no mark at all. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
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
	<ul>
		{#each WORD_TOPIC_IDS as id (id)}
			{@const words = WORD_TOPICS[id]}
			{@const kept = savedOf(id)}
			<li>
				<a href={linkTo(topicPath(id))}>
					<span class="text">
						<b>{m.topics.name[id]}</b>
						{#if progress[id]}<Icon name="check" size={16} /><span class="ui-sr-only">, {m.dialogues.practised}</span>{/if}
						<span class="note" lang="uk">{words.slice(0, FIRST).map(({ word }) => word).join(', ')}…</span>
						{#if kept}<span class="note">{m.topics.kept(kept, words.length)}</span>{/if}
					</span>
					<Icon name="arrow-right" size={18} />
				</a>
			</li>
		{/each}
	</ul>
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

	p,
	ul {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	li {
		border-bottom: 1px solid var(--border);
	}

	li a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		min-height: 3.75rem;
		padding: 0.7rem 0;
		color: var(--ink);
		text-decoration: none;
	}

	/* On the page and not on a card: full ink over a background photo */
	.note {
		display: block;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	@media (hover: hover) {
		li a:hover b {
			color: var(--accent);
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
</style>
