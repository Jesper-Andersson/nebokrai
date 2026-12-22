<!-- /numbers: numbers, days, months, dates, the time and prices
     (numbers/sets.ts), each a row that opens it. In any order. A tick stands by
     those practised, and a word by those to practise again. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { NUMBER_SET_IDS, numberPath, numberReturns, type NumberProgress } from '#lib/numbers/sets.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let progress = $derived<NumberProgress>(review.progress.numbers?.sets ?? {});
	let due = $derived(numberReturns.due(progress, dayNumber(Date.now())));

	onMount(() => void review.load());
</script>

<PageMeta title="{m.meta.title.numbers} · {m.meta.site}" description={m.meta.numbers} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.numbers}</h1>
		<p class="lead">{m.numbers.lead}</p>
	</header>
	<ul>
		{#each NUMBER_SET_IDS as id (id)}
			<li>
				<a href={linkTo(numberPath(id))}>
					<span class="text">
						<b>{m.numbers.name[id]}</b>
						{#if progress[id]}<Icon name="check" size={16} /><span class="ui-sr-only">, {m.phrases.practised}</span>{/if}
						<span class="note"><Mixed text={m.numbers.scene[id]} /></span>
						{#if due.includes(id)}<span class="note due">{m.phrases.dueMark}</span>{/if}
					</span>
					<Icon name="arrow-right" size={18} />
				</a>
			</li>
		{/each}
	</ul>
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
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.text .note {
		display: block;
	}

	.text .due {
		color: var(--ink);
		font-weight: 700;
	}

	@media (hover: hover) {
		li a:hover b {
			color: var(--accent);
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
</style>
