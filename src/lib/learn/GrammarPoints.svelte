<!-- The grammar on /learn (user's pick in Figma, "B4a merged", 2026-11-18):
     the lesson to practise next with its button, and over it, on a day when
     rules met before are to be practised again, how many and a round of them
     all. That was said on the search page alone until 2026-12-22, and the one
     button here kept to one lesson. Every point is on
     /grammar/points and every lesson on /practice, one link each. The lesson
     shown is the path's next, as in today's list; for one who hid the path or
     has done them all, the one last opened here or on /practice, or else the
     first not yet known (openLesson in lessons.ts). A lesson not begun opens its page
     first (lessonHref in intros.ts). -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { INTROS, POINTS_PATH, introOf, introPath, lessonHref, lessonName, parts } from '#lib/practice/intros.ts';
	import { LESSONS, lessonRows, openLesson, readOpenLesson } from '#lib/practice/lessons.ts';
	import { dueRules } from '#lib/practice/due.ts';
	import { cardKey, type Point } from '#lib/practice/points.ts';
	import { stateOf, type PointState } from '#lib/practice/round.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		offered,
		path,
		now,
		ready
	}: {
		/** Ids of the rules that have sentences: a rule without is never asked. */
		offered: readonly string[];
		/** The id of the path's next lesson. */
		path: string | undefined;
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
	let next = $derived(openLesson(lessons, path ?? chosen));
	let nextIntro = $derived(next ? introOf(next.id) : undefined);

	let due = $derived(ready ? dueRules(offered, review.cards, now) : []);
	const SHOWN_RULES = 3;
</script>

<!-- An example as the points page writes it: Ukrainian, its changing ending in bold -->
{#snippet example(text: string)}
	{#each parts(text) as part, i (i)}{#if part.mark}<b lang="uk">{part.text}</b>{:else if part.uk}<span lang="uk">{part.text}</span>{:else}{part.text}{/if}{/each}
{/snippet}

<section class="part" aria-labelledby="learn-points">
	<div class="head">
		<h2 id="learn-points">{m.learn.points.title}</h2>
		<span class="links">
			<a href={linkTo('/practice')}>{m.learn.points.allLessons(LESSONS.length)}</a>
			<a href={linkTo(POINTS_PATH)}>{m.learn.points.allPoints(INTROS.length)}</a>
		</span>
	</div>

	{#if next}
		<div class="ui-card">
		{#if due.length}
			<div class="next due">
				<span class="mark" aria-hidden="true"><Icon name="target" size={24} /></span>
				<div class="next-text">
					<h3>{m.learn.action.rulesDue(due.length)}</h3>
					<!-- By their examples: у / в asks for one case or another, and stood here twice -->
					<p class="muted">
						{#each due.slice(0, SHOWN_RULES) as point, i (point.id)}{i ? ' · ' : ''}<span class="example" lang="uk">{point.example}</span>{/each}
						{#if due.length > SHOWN_RULES}· +{due.length - SHOWN_RULES}{/if}
					</p>
				</div>
				<a class="ui-btn" href={linkTo('/practice?start')} aria-label="{m.learn.action.rulesGo}: {m.learn.action.rulesDue(due.length)}">
					{m.learn.action.rulesGo} <Icon name="arrow-right" size={16} />
				</a>
			</div>
		{/if}
		<div class="next">
			<span class="mark" aria-hidden="true"><Icon name="book" size={24} /></span>
			<div class="next-text">
				<p class="label">{m.learn.points.next}</p>
				<h3><a href={linkTo(introPath(next.id))}>{lessonName(next.id, settings.lang)}</a></h3>
				<p class="muted">
					{ready ? m.learn.rulesKnown(next.known, next.points.length) : ''}
					{#if ready && next.placed}· {m.path.knownFromTest}{/if}
					{#if nextIntro}· <span lang="en">{nextIntro.pattern}</span> · <span class="example">{@render example(nextIntro.example)}</span>{/if}
				</p>
			</div>
			<!-- A lesson not begun opens its page first (intros.ts, lessonHref) -->
			<a class="ui-btn" href={linkTo(ready ? lessonHref(next, lessons) : `/practice?lesson=${next.id}`)}>
				{m.learn.practise} <Icon name="arrow-right" size={16} />
			</a>
		</div>
		</div>
	{/if}
</section>

<style>
	.part {
		display: grid;
		gap: 0.6rem;
	}

	.part > .ui-card {
		margin-bottom: 0.4rem;
		padding: 0;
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
		padding: 1rem 1.25rem;
	}

	.due {
		border-bottom: 1px solid var(--border);
	}

	/* The icon by itself. It stood in a tinted square until 2026-12-22, which
	   made more of the icon than of the words beside it. */
	.mark {
		display: grid;
		place-items: center;
		width: 2rem;
		color: var(--ink-2);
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
