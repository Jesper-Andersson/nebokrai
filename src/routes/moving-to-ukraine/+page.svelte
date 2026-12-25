<!-- /moving-to-ukraine: the way through five situations of a first week
     (moving.ts), each a conversation and then a round of understanding the
     replies. One button leads to what is next; nothing is locked, because the
     parcel may be the one needed today.

       Moving to Ukraine
       [Start: In a taxi]   0 of 10 done
       1  In a taxi
          You take a taxi to your new address.
          The conversation ✓    Understand the replies
       … -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import OfflineReady from '#lib/OfflineReady.svelte';
	import LinkColumns from '#lib/LinkColumns.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { dialoguePath, type DialogueId } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { linkTo } from '#lib/link.ts';
	import {
		MOVING_IDS, STEP_COUNT, doneCount, isDone, isDue, nextStep, stepsOf, type RouteProgress, type Step
	} from '#lib/moving.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useSettings } from '#lib/settings.ts';
	import { topicPath, type WordTopicId } from '#lib/word-topics.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let progress = $derived<RouteProgress>(review.progress.dialogues?.sets ?? {});
	// Set in the browser: until then nothing is due
	let today = $state(0);
	let next = $derived(nextStep(progress, today));
	let done = $derived(doneCount(progress));

	onMount(() => {
		today = dayNumber(Date.now());
		void review.load();
	});

	const nameOf = ({ id, kind }: Step) =>
		kind === 'dialogue' ? m.dialogues.name[id] : m.moving.repliesOf(m.dialogues.name[id]);
	const label = (step: Step) =>
		(isDone(progress, step) ? m.moving.repeat : done ? m.moving.next : m.moving.start)(nameOf(step));

	/** What else on the site a first week asks for. */
	const DIALOGUES: DialogueId[] = ['shop', 'directions', 'doctor'];
	const TOPICS: WordTopicId[] = ['home', 'journey', 'town'];
</script>

<PageMeta title="{m.meta.title.moving} · {m.meta.site}" description={m.meta.moving} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle['moving-to-ukraine']}</h1>
		<p class="lead">{m.moving.lead}</p>
	</header>

	<div class="now">
		{#if next}
			<a class="ui-btn ui-btn-primary" href={linkTo(next.href)}>{label(next)} <Icon name="arrow-right" size={16} /></a>
			<span class="note">{m.moving.done(done, STEP_COUNT)}</span>
		{:else}
			<p>{m.moving.finished}</p>
		{/if}
	</div>

	<ol class="route">
		{#each MOVING_IDS as id (id)}
			<li>
				<h2>{m.dialogues.name[id]}</h2>
				<p class="note">{m.dialogues.scene[id]}</p>
				<ul>
					{#each stepsOf(id) as step (step.kind)}
						<li>
							<!-- Five links would all be called "The conversation": the name is read with each -->
							<a href={linkTo(step.href)}>
								{step.kind === 'dialogue' ? m.moving.conversation : m.moving.replies}<span class="ui-sr-only">: {m.dialogues.name[id]}</span>
							</a>
							{#if isDone(progress, step)}
								<Icon name="check" size={16} /><span class="ui-sr-only">{m.dialogues.practised}</span>
							{/if}
							{#if today && isDue(progress, step, today)}<span class="due">{m.dialogues.dueMark}</span>{/if}
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ol>

	<p class="note">{m.moving.rules}</p>

	<section aria-labelledby="moving-useful">
		<h2 class="ui-label" id="moving-useful">{m.moving.useful}</h2>
		<LinkColumns
			card
			links={[
				{ href: '/phrases', name: m.moving.phrases },
				{ href: '/numbers', name: m.learn.features.name.numbers },
				...DIALOGUES.map((id) => ({ href: dialoguePath(id), name: m.dialogues.name[id] })),
				...TOPICS.map((id) => ({ href: topicPath(id), name: m.moving.topic(m.topics.name[id]) }))
			]}
		/>
	</section>

	<!-- After the links: it comes a while after the page, and would push them down -->
	{#if !review.offline}<OfflineReady />{/if}
	{#if !review.offline}<p class="note"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>{/if}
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

	h2,
	p,
	ol,
	ul {
		margin: 0;
	}

	ol,
	ul {
		padding: 0;
		list-style: none;
	}

	/* A part of its own, not the end of the note above it */
	section {
		margin-top: 0.75rem;
	}

	section > .ui-label {
		margin-bottom: 0.3rem;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	/* On the page and not on a card: full ink over a background photo */
	.note {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.now {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
	}

	.now .ui-btn {
		box-sizing: border-box;
		min-height: 2.75rem;
		text-decoration: none;
	}

	/* The number of each stands in a column of its own */
	.route {
		counter-reset: place;
	}

	.route > li {
		position: relative;
		padding: 0.9rem 0 0.7rem 2rem;
		border-bottom: 1px solid var(--border);
		counter-increment: place;
	}

	.route > li::before {
		position: absolute;
		left: 0;
		color: var(--on-page);
		font-weight: 700;
		content: counter(place);
	}

	.route h2 {
		font-size: 1rem;
		font-weight: 700;
		line-height: inherit;
	}

	.route ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
	}

	.route li li {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
		min-height: 2.4rem;
	}

	.due {
		color: var(--ink);
		font-size: var(--text-sm);
		font-weight: 700;
	}

	a:not(.ui-btn) {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.note a:not(.ui-btn) {
		color: inherit;
	}
</style>
