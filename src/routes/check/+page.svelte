<!-- /check, "Stage checks": the check of each stage of the path, with the best
     result of those taken. Any can be taken at any time. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Icon from '#lib/Icon.svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { CHECK_IDS, checkPath, passed } from '#lib/check/ids.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));
	let taken = $derived(review.progress.checks?.stages ?? {});

	onMount(() => void review.load());
</script>

<PageMeta title="{m.meta.title.check} · {m.meta.site}" description={m.meta.check} />

<div class="ui-page page">
	<h1 class="ui-title">{m.pageTitle.check}</h1>
	<p class="lead">{m.check.lead}</p>
	<LinkRows items={CHECK_IDS}>
		{#snippet row(id)}
			{@const best = taken[id]}
			<LinkRow href={checkPath(id)} name={m.path.stage[id]} about={m.check.can[id][0]} end={best && result} />
			{#snippet result()}
				<span class={['best', { passed: passed(best!.right, best!.total) }]}>
					{#if passed(best!.right, best!.total)}<Icon name="check" size={16} />{/if}
					{m.check.score(best!.right, best!.total)}
				</span>
			{/snippet}
		{/snippet}
	</LinkRows>
	<p class="lead small">{m.check.free}</p>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	p {
		margin: 0;
	}

	.lead {
		color: var(--on-page);
	}

	.small,
	.best {
		font-size: var(--text-sm);
	}

	.best {
		color: var(--muted);
	}

	.passed {
		color: var(--right);
		font-weight: 600;
	}

	.best :global(svg) {
		vertical-align: -0.2em;
	}
</style>
