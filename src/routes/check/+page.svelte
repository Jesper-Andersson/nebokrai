<!-- /check, "Stage checks": the check of each stage of the path, with the best
     result of those taken. Any can be taken at any time. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { CHECK_IDS, checkPath, passed } from '#lib/check/ids.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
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
	<ul>
		{#each CHECK_IDS as id (id)}
			{@const best = taken[id]}
			<li class="ui-card">
				<div>
					<h2><a href={linkTo(checkPath(id))}>{m.path.stage[id]}</a></h2>
					<p class="muted"><Mixed text={m.check.can[id][0]} /></p>
				</div>
				{#if best}
					<p class={['best', { passed: passed(best.right, best.total) }]}>
						{#if passed(best.right, best.total)}<Icon name="check" size={16} />{/if}
						{m.check.score(best.right, best.total)}
					</p>
				{/if}
			</li>
		{/each}
	</ul>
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

	p,
	h2,
	ul {
		margin: 0;
	}

	.lead {
		color: var(--on-page);
	}

	.small,
	.muted,
	.best {
		font-size: var(--text-sm);
	}

	ul {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	li {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem 1.25rem;
		padding: 0.9rem 1rem;
	}

	li > div {
		display: grid;
		flex: 1 1 14rem;
		gap: 0.2rem;
	}

	h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	h2 a {
		color: var(--accent);
	}

	/* The whole card is the link */
	h2 a::after {
		position: absolute;
		inset: 0;
		content: '';
	}

	.muted,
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
