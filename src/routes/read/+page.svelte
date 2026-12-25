<!-- /read: the stories to read, as a grid of covers (Figma, "Stories reader",
     List 2, picked 2026-11-18). A cover is one symbol on the colour of the
     story's level (src/lib/covers.ts). The tabs choose a level, or all of them;
     /read?level=2 is a level's own address, which the learning path links to.
     The stories people wrote come first; Nebokrai's own stand after them, under a
     heading and with smaller covers, on every tab.
     Each names the book or site it is from, or its number in the series, and
     /read?from=bayu shows one source and says whether its stories go together.
     Under each story, once the visitor has cards, the share of its words
     they know, from the cards in this browser (knownShare in texts.ts):
     nothing about the visitor is sent for it. A story marked as read at its
     end says so, with a tick. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { coverAtOnce, coverOf } from '#lib/covers.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import Icon from '#lib/Icon.svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { percent } from '#lib/coverage.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { isRead } from '#lib/review/progress.ts';
	import { useSettings } from '#lib/settings.ts';
	import Stressed from '#lib/Stressed.svelte';
	import { isOwn, knownShare, learningShare, seriesOf, SOURCES, sourceOf } from '#lib/texts.ts';

	let { data } = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	// The account may know of stories read on another device
	onMount(() => void review.load());

	/** Two rows on a laptop, and more than a phone shows. */
	const FIRST = 8;
	const LEVELS = [1, 2, 3, 4, 5];
	let asked = $derived(Number(page.url.searchParams.get('level')));
	let level = $derived(LEVELS.includes(asked) ? asked : null);
	let from = $derived(SOURCES.find((s) => s === page.url.searchParams.get('from') && sources.has(s)) ?? null);
	let sources = $derived(new Map(SOURCES.flatMap((s) => {
		const n = data.texts.filter((t) => sourceOf(t) === s).length;
		return n ? [[s, n] as const] : [];
	})));
	let shown = $derived(data.texts.filter((t) => (from ? sourceOf(t) === from : !level || t.level === level)));
	let written = $derived(shown.filter((t) => !isOwn(t)));
	let own = $derived(shown.filter(isOwn));
	let levels = $derived(LEVELS.filter((l) => data.texts.some((t) => t.level === l)));

	// The cards are read in the browser; the server page has none, so the
	// figure appears once the page is live.
	let hasCards = $state(false);
	$effect(() => {
		hasCards = [...review.cards.keys()].some((key) => !key.startsWith('grammar:'));
	});
	const now = Date.now();
	let known = $derived(
		hasCards ? new Map(data.texts.map((t) => [t.slug, {
			known: percent(knownShare(t.vocab, review.cards, now)), learning: percent(learningShare(t.vocab, review.cards, now))
		}])) : null
	);
</script>

<PageMeta title="{m.meta.title.read} · {m.meta.site}" description={m.meta.read} />

{#snippet story(text: (typeof data.texts)[number], i: number)}
	{@const cover = (i < FIRST ? coverAtOnce : coverOf)(text.slug)}
	{@const share = known?.get(text.slug)}
	{@const place = seriesOf(data.texts, text.slug)}
	<li>
		<a href={linkTo(`/read/${text.slug}`)}>
			{#if cover}
				<img class="cover" src={cover} alt="" loading="lazy" width="400" height="300" />
			{:else}
				<span class="cover blank" aria-hidden="true"></span>
			{/if}
			<b lang="uk"><Stressed text={text.title} /></b>
			<span class="english" lang="en">{text.title_en}</span>
		</a>
		{#if isRead(review.progress.reading, text.slug)}
			<span class="read"><Icon name="check" size={14} /> {m.read.isRead}</span>
		{/if}
		<span class="facts">
			{#if share}
				<span class="meter" aria-hidden="true"><span style:width="{share.known}%"></span><i style:width="{share.learning}%"></i></span>
				{m.read.known(share.known)}{#if share.learning}{' · '}{m.read.learning(share.learning)}{/if}
			{:else}
				{m.read.level(text.level ?? 0)} · {m.read.words(text.tokens)}
			{/if}
		</span>
		<span class="source"><Mixed text={place ? m.read.nth(place.n, place.total) : m.read.source[sourceOf(text)]} /></span>
	</li>
{/snippet}

<div class="ui-page page">
	<h1 class="ui-title">{m.read.title}</h1>
	<p class="lead">{m.read.lead}</p>
	<!-- Over the stories, where a reader who has finished them, or finds them
	     childish, still sees the way to the rest -->
	<ul class="ui-card others">
		<li><LinkRow href="/modern-texts" name={m.pageTitle['modern-texts']} about={m.modernTexts.invite} /></li>
		<li><LinkRow href="/poems" name={m.pageTitle.poems} about={m.poems.invite} /></li>
		<li><LinkRow href="/read/your-text" name={m.ownText.title} about={m.ownText.invite} /></li>
	</ul>

	{#if data.texts.length}
		<nav class="ui-segmented levels" aria-label={m.read.levels}>
			<a class="ui-segment" href={linkTo('/read')} data-state={level === null && !from ? 'checked' : undefined}
				aria-current={level === null && !from ? 'page' : undefined}>{m.read.all}</a
			>
			{#each levels as l (l)}
				<a class="ui-segment" href={linkTo(`/read?level=${l}`)} data-state={level === l ? 'checked' : undefined}
					aria-current={level === l ? 'page' : undefined}
					><span><span class="word">{m.read.levelShort}{' '}</span>{l}</span></a
				>
			{/each}
		</nav>

		{#if sources.size > 1}
			<nav class="sources" aria-labelledby="sources">
				<span id="sources">{m.read.sources}</span>
				<ul>
					{#each sources as [s, n] (s)}
						<li><a href={linkTo(`/read?from=${s}`)} aria-current={from === s ? 'page' : undefined}><Mixed text={m.read.source[s]} /></a> {s === 'own' ? m.read.seriesOf(n) : n}</li>
					{/each}
				</ul>
			</nav>
		{/if}
		{#if from && from !== 'own'}<p class="about"><Mixed text={m.read.aboutSource[from]} /></p>{/if}

		{#if written.length}
			<ul class="grid">
				{#each written as text, i (text.slug)}{@render story(text, i)}{/each}
			</ul>
		{/if}

		{#if own.length}
			<section class="own" aria-labelledby="own-stories">
				<h2 id="own-stories">{m.read.ownTitle}</h2>
				<p>{m.read.ownLead}</p>
				<ul class="grid small">
					{#each own as text, i (text.slug)}{@render story(text, written.length + i)}{/each}
				</ul>
			</section>
		{/if}
	{:else}
		<p class="muted">{m.read.none}</p>
	{/if}
</div>

<FeatureList end="wide" />

<style>
	.page {
		max-width: var(--frame-width);
		padding-top: var(--page-top);
	}

	.lead {
		margin: 0 0 var(--gap-block);
		font-size: var(--text-lg);
		color: var(--on-page);
	}

	.others {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin: 0 0 var(--gap-block);
		padding: 0;
		overflow: hidden;
		list-style: none;
	}

	.others li {
		display: grid;
	}

	.others li + li {
		border-left: 1px solid var(--border);
	}

	@media (max-width: 760px) {
		.others {
			grid-template-columns: minmax(0, 1fr);
		}

		.others li + li {
			border-top: 1px solid var(--border);
			border-left: 0;
		}
	}

	.levels {
		margin-bottom: var(--gap-block);
	}

	.levels a {
		text-decoration: none;
	}

	.sources {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--gap-stack);
		align-items: baseline;
		margin: 0 0 var(--gap-block);
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.sources ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--gap-stack);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.sources li {
		display: block;
	}

	.sources a {
		display: inline-block;
		padding-block: var(--gap-tight);
		color: var(--ink);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.sources a[aria-current] {
		font-weight: 700;
	}

	.about {
		margin: 0 0 var(--gap-stack);
		color: var(--on-page);
	}

	.source {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--gap-block) var(--gap-stack);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.own {
		margin-top: calc(2 * var(--gap-block));
	}

	.sources + .own {
		margin-top: 0;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.own p {
		margin: var(--gap-tight) 0 var(--gap-stack);
		color: var(--on-page);
	}

	.small {
		grid-template-columns: repeat(6, minmax(0, 1fr));
	}

	.small b {
		font-size: var(--text-base);
	}

	li {
		display: flex;
		flex-direction: column;
		gap: var(--gap-tight);
	}

	li a {
		display: flex;
		flex-direction: column;
		gap: var(--gap-tight);
		color: inherit;
		text-decoration: none;
	}

	.cover {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 4 / 3;
		object-fit: cover;
		border-radius: var(--radius-md);
		border: 1px solid var(--border);
		margin-bottom: var(--gap-inline);
	}

	.blank {
		background: var(--surface-2);
	}

	li b {
		font-family: var(--font-reading);
		font-size: var(--text-lg);
	}

	li a:hover b {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.english {
		color: var(--muted);
	}

	.facts {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		font-size: var(--text-sm);
		color: var(--ink-2);
	}

	.read {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
		color: var(--right);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* Known, then what is being learnt, as the bar on /learn has them */
	.meter {
		display: inline-flex;
		width: 3.5rem;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
		overflow: hidden;
	}

	.meter span,
	.meter i {
		height: 100%;
		background: var(--accent);
	}

	.meter i {
		opacity: 0.45;
	}

	.muted {
		color: var(--muted);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.small {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}

	@media (max-width: 600px) {
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		/* Two here as well: a third column would break the longer words of a title */
		.small {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		/* "1" to "5": "Level 1" to "Level 5" do not fit beside "All" */
		.word {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
