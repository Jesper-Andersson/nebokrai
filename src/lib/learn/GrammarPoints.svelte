<!-- The grammar on /learn (user's pick in Figma, "B4a merged", 2026-11-18):
     the lesson to practise next with its one button. Every point is on
     /grammar/points and every lesson on /practice, one link each. The lesson
     shown is the one last opened here or on /practice, or else the first not
     yet known (openLesson in lessons.ts); a lesson not begun opens its page
     first (lessonHref in intros.ts). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { INTROS, POINTS_PATH, introOf, introPath, lessonHref, lessonName, parts } from '#lib/practice/intros.ts';
	import { LESSONS, lessonRows, openLesson, readOpenLesson } from '#lib/practice/lessons.ts';
	import { cardKey, type Point } from '#lib/practice/points.ts';
	import { stateOf, type PointState } from '#lib/practice/round.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		offered,
		now,
		ready
	}: {
		/** Ids of the rules that have sentences: a rule without is never asked. */
		offered: readonly string[];
		now: number;
		ready: boolean;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	const held = (point: Point): PointState => (ready ? stateOf(review.cards.get(cardKey(point.id)), now) : 'new');
	let lessons = $derived(lessonRows(offered, held, review.placedLessons));

	let chosen = $state<string | null>(null);
	onMount(() => {
		chosen = readOpenLesson();
	});
	let next = $derived(openLesson(lessons, chosen));
	let nextIntro = $derived(next ? introOf(next.id) : undefined);
</script>

<!-- An example as the points page writes it: Ukrainian, its changing ending in bold -->
{#snippet example(text: string)}
	{#each parts(text) as part, i (i)}{#if part.mark}<b lang="uk">{part.text}</b>{:else if part.uk}<span lang="uk">{part.text}</span>{:else}{part.text}{/if}{/each}
{/snippet}

<section class="part" aria-labelledby="learn-points">
	<div class="head">
		<h2 id="learn-points">{m.learn.points.title}</h2>
		<span class="links">
			<a href="/practice">{m.learn.points.allLessons(LESSONS.length)}</a>
			<a href={POINTS_PATH}>{m.learn.points.allPoints(INTROS.length)}</a>
		</span>
	</div>

	{#if next}
		<div class="ui-card next">
			<span class="mark" aria-hidden="true"><Icon name="book" size={24} /></span>
			<div class="next-text">
				<p class="label">{m.learn.points.next}</p>
				<h3><a href={introPath(next.id)}>{lessonName(next.id, settings.lang)}</a></h3>
				<p class="muted">
					{ready ? m.learn.rulesKnown(next.known, next.points.length) : ''}
					{#if ready && next.placed}· {m.path.knownFromTest}{/if}
					{#if nextIntro}· <span lang="en">{nextIntro.pattern}</span> · <span class="example">{@render example(nextIntro.example)}</span>{/if}
				</p>
			</div>
			<!-- A lesson not begun opens its page first (intros.ts, lessonHref) -->
			<a class="ui-btn ui-btn-primary" href={ready ? lessonHref(next, lessons) : `/practice?lesson=${next.id}`}>
				{m.learn.practise} <Icon name="arrow-right" size={16} />
			</a>
		</div>
	{/if}
</section>

<style>
	.part {
		display: grid;
		gap: 0.6rem;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.4rem 1rem;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.links {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
	}

	.links a {
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* The lesson to practise next, and its button */
	.next {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		margin-bottom: 0.4rem;
		padding: 1rem 1.25rem;
	}

	.mark {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: var(--radius-md);
		background: color-mix(in srgb, var(--pill-1-line) 14%, var(--surface));
		color: var(--pill-1-line);
	}

	.next-text p,
	.next h3 {
		margin: 0;
	}

	.label {
		color: var(--accent);
		font-size: var(--text-xs);
		font-weight: 700;
	}

	.next h3 {
		font-family: var(--font-heading);
		font-size: 1.3rem;
		font-weight: 700;
		line-height: 1.25;
		/* A long word breaks rather than leave the card when the text is made large */
		overflow-wrap: break-word;
	}

	.next h3 a {
		color: var(--ink);
		text-decoration: none;
	}

	@media (hover: hover) {
		.next h3 a:hover {
			color: var(--accent);
			text-decoration: underline;
		}
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.example {
		font-family: var(--font-reading);
	}

	.example b {
		color: var(--accent);
	}

	@media (max-width: 640px) {
		.next {
			grid-template-columns: auto minmax(0, 1fr);
			padding: 0.9rem 1rem;
		}

		.next .ui-btn {
			grid-column: 1 / -1;
			justify-content: center;
		}
	}
</style>
