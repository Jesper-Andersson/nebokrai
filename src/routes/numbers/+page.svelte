<!-- /numbers: numbers, days, months, dates, the time and prices
     (numbers/sets.ts), each a row that opens it. In any order. A tick stands by
     those practised, and a word by those to practise again. -->
<script lang="ts">
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { NUMBER_SET_IDS, numberPath, numberReturns, type NumberProgress } from '#lib/numbers/sets.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_PHRASES } from '#lib/offline.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let progress = $derived<NumberProgress>(review.progress.numbers?.sets ?? {});
	let due = $derived(numberReturns.due(progress, dayNumber(Date.now())));

	onMount(() => {
		if (!review.offline) void askToKeep(KEEP_PHRASES).catch(() => {});
		void review.load();
	});
</script>

<PageMeta title="{m.meta.title.numbers} · {m.meta.site}" description={m.meta.numbers} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.numbers}</h1>
		<p class="lead">{m.numbers.lead}</p>
	</header>
	<LinkRows items={NUMBER_SET_IDS}>
		{#snippet row(id)}
			<LinkRow
				href={numberPath(id)} name={m.numbers.name[id]} done={progress[id] && m.phrases.practised}
				about={m.numbers.scene[id]} due={due.includes(id) ? m.phrases.dueMark : undefined}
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
