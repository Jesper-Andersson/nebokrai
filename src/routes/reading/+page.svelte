<!-- /reading: everything there is to read, behind one link of /learn. The owner
     asked for "a single reading page" that branches out (2026-12-23): a few of
     each kind, and a link to all of it. /read, /modern-texts, /poems and
     /read/your-text are where they were. The stories shown are the first four
     not read yet. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { coverAtOnce } from '#lib/covers.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { FEATURES } from '#lib/learn/features.ts';
	import { TEXTS, TEXT_IDS, textPath } from '#lib/modern-texts.ts';
	import { AUTHORS, POEMS, POEM_IDS, poemPath } from '#lib/poems.ts';
	import { isRead } from '#lib/review/progress.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));
	let t = $derived(m.learn.features);
	onMount(() => void review.load());

	const COVERS = 4;
	const ROWS = 3;
	let stories = $derived.by(() => {
		const unread = data.stories.filter((story) => !isRead(review.progress.reading, story.slug));
		return (unread.length ? unread : data.stories).slice(0, COVERS);
	});
</script>

<PageMeta title="{m.meta.title.reading} · {m.meta.site}" description={m.meta.reading} />

{#snippet head(id: 'stories' | 'modern' | 'poems', count: number)}
	<div class="head">
		<div>
			<h2>{t.name[id]}</h2>
			<p>{t.about[id]}</p>
		</div>
		<a class="all" href={linkTo(FEATURES[id])}>{t.all(count)}<span class="ui-sr-only">: {t.name[id]}</span> <Icon name="chevron-right" size={16} /></a>
	</div>
{/snippet}

{#snippet row(href: string, title: string, about: string)}
	<li>
		<a class="row" href={linkTo(href)}>
			<span><b lang="uk"><Stressed text={title} /></b><small>{about}</small></span>
			<Icon name="chevron-right" size={16} />
		</a>
	</li>
{/snippet}

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.reading}</h1>
		<p>{t.lead.reading}</p>
	</header>

	{#if data.stories.length}
		<section>
			{@render head('stories', data.stories.length)}
			<ul class="covers">
				{#each stories as story (story.slug)}
					{@const cover = coverAtOnce(story.slug)}
					<li>
						<a href={linkTo(`/read/${story.slug}`)}>
							{#if cover}<img src={cover} alt="" width="400" height="300" />{:else}<span class="blank" aria-hidden="true"></span>{/if}
							<b lang="uk"><Stressed text={story.title} /></b>
							<small lang="en">{story.title_en}</small>
							<small class="source"><Mixed text={story.series ? m.read.partOf(m.read.source[story.source], story.series.n, story.series.total) : m.read.source[story.source]} /></small>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<div class="two">
		<section>
			{@render head('modern', TEXT_IDS.length)}
			<ul>{#each TEXT_IDS.slice(0, ROWS) as id (id)}{@render row(textPath(id), TEXTS[id].title, m.modernTexts.about[id])}{/each}</ul>
		</section>
		<section>
			{@render head('poems', POEM_IDS.length)}
			<ul>{#each POEM_IDS.slice(0, ROWS) as id (id)}{@render row(poemPath(id), POEMS[id].title, AUTHORS[POEMS[id].author][settings.lang])}{/each}</ul>
		</section>
	</div>

	<div class="ui-card"><LinkRow href={FEATURES.own} name={t.name.own} about={t.about.own} /></div>
</div>

<FeatureList end="wide" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 2rem;
		max-width: var(--frame-width);
		padding-block: var(--page-top) 1rem;
	}

	p,
	ul,
	h2 {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	header p {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	h2 {
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.75rem;
	}

	/* On the page and not on a card: full ink over a background photo */
	.head p,
	small {
		display: block;
		color: var(--on-page);
		font-size: var(--text-sm);
		line-height: 1.4;
	}

	a {
		color: var(--ink);
		text-decoration: none;
	}

	a :global(svg) {
		flex: none;
		color: var(--accent);
	}

	.all {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: 0.15rem;
		min-height: 2.75rem;
		font-weight: 700;
	}

	.covers {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1rem;
	}

	.covers a {
		display: block;
	}

	img,
	.blank {
		display: block;
		width: 100%;
		height: auto;
		margin-bottom: 0.4rem;
		border-radius: var(--radius-md);
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}

	.blank {
		background: var(--surface);
	}

	b {
		display: block;
		line-height: 1.35;
	}

	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2rem 2.5rem;
	}

	li .row {
		border-top: 1px solid var(--border);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.65rem 0;
	}

	@media (hover: hover) {
		a:hover b,
		.all:hover {
			color: var(--accent);
		}
	}

	@media (max-width: 640px) {
		.page {
			gap: 1.5rem;
		}

		.covers {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.two {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}
	}

	/* Large text on a phone: beside its heading, "All 51" ran off the screen */
	@media (max-width: 21rem) {
		.head {
			flex-wrap: wrap;
			gap: 0 1rem;
		}
	}
</style>
