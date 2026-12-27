<!-- Today on /learn: what there is to do today in one short list (today.ts),
     each row with how long it takes and a button. What is done gets a tick and
     passes the blue button on to the row after it, so there is one thing to
     press and never two that say "first". The rows and their order are the
     owner's pick "1B" (2026-12-17), made for the letters' stage alone; since
     2026-12-22 every learner has the list, as one who came back after three
     months found 150 cards a screen below a button that said something else.
     Each has the sign its exercise has in the list below (features.ts). Until
     2026-12-24 a number stood there instead, and "1. 350 cards" and "2. 5 rules"
     were two numbers to read before the first word; the blue button says what
     comes first, and a screen reader still counts the rows.
     Nothing is locked: each row leads somewhere at any time. Which learner
     sees the list alone, without the page under it, is showsToday in start.ts. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import Icon from '#lib/Icon.svelte';
	import { MARKS } from '#lib/learn/features.ts';
	import Mark from '#lib/learn/Mark.svelte';
	import type { LearnDay } from '#lib/learn/today.svelte.ts';
	import { taskMark, taskText } from '#lib/learn/today-text.ts';
	import type { Task } from '#lib/learn/today.ts';
	import { useSettings } from '#lib/settings.ts';

	let { day }: { day: LearnDay } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let known = $derived(day.known);
	let share = $derived(((day.met < day.total ? day.met : known) / day.total) * 100);
	/** The grammar is named, and left for later, while the letters are new. */
	let later = $derived(day.tasks.some(({ kind }) => kind === 'letters') && !day.tasks.some(({ kind }) => kind === 'grammar'));

	/** A row done today still goes on: another round of the same. */
	const more = (task: Task) => task.kind === 'letters' || (task.kind === 'phrases' && task.next !== null);
</script>

<!-- The role is said outright: Safari takes a list without its numbers for no list -->
<ol class="ui-card list" role="list" aria-busy={!day.tasks.length}>
	{#each day.tasks as task (task.kind)}
		{@const text = taskText(m, task, day.about)}
		{@const go = task.done && more(task) ? m.learn.today.more : text.go}
		<li>
			<Mark mark={taskMark(task)} />
			<div class="text">
				<h3>{text.name}</h3>
				{#if text.about || text.minutes || task.done}
					<p>
						{#if text.about}{text.about}{#if task.done || text.minutes}{' · '}{/if}{/if}
						{#if task.done}<span class="done"><Icon name="check" size={14} /> {m.learn.today.done}</span>
						{:else if text.minutes}{m.review.aboutMinutes(text.minutes)}{/if}
					</p>
				{/if}
				{#if task.kind === 'letters'}<span class="bar" aria-hidden="true"><i style:width="{share}%"></i></span>{/if}
			</div>
			<a class={['ui-btn', { 'ui-btn-primary': task === day.next }]} href={linkTo(text.href)} aria-label="{go}: {text.name}"
				onclick={task.kind === 'words' && !task.done && !task.due ? () => day.startWords() : undefined}>{go}</a>
		</li>
	{/each}
	{#if later}
		<li class="later">
			<Mark mark={MARKS.practice} />
			<div class="text">
				<h3>{m.learn.grammar}</h3>
				<p>{m.learn.today.grammarNote}</p>
			</div>
			<a class="see" href={linkTo('/practice')}>{m.learn.today.grammarGo}</a>
		</li>
	{/if}
</ol>
{#if day.tasks.length && !day.next}<p class="all-done">{m.learn.today.allDone}</p>{/if}

<style>
	.list {
		display: grid;
		margin: 0;
		padding: 0.2rem 1rem;
		/* For the sign's width (Mark.svelte) */
		container-type: inline-size;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 0.75rem;
		padding-block: 1rem;
		border-top: 1px solid var(--border);
	}

	li:first-child {
		border-top: 0;
	}

	/* A phone: the sign takes room from the words, some of which then need a
	   line more. Closer together, the list is no longer than it was without. */
	@container (max-width: 34rem) {
		li {
			column-gap: 0.5rem;
			padding-block: 0.8rem;
		}
	}

	.text {
		display: grid;
		flex: 1 1 9rem;
		gap: 0.3rem;
		min-width: 0;
	}

	h3,
	p {
		margin: 0;
	}

	h3 {
		color: var(--ink);
		font-size: 1rem;
		line-height: 1.3;
	}

	p {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.done {
		color: var(--ink);
		font-weight: 600;
		white-space: nowrap;
	}

	/* On the line of the text, not a box of its own beside it */
	.done :global(svg) {
		vertical-align: -0.1em;
	}

	.bar {
		height: 0.5rem;
		margin-top: 0.2rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
	}

	.bar i {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
	}

	/* Under the card, on the page itself */
	.all-done {
		color: var(--on-page);
	}

	.later h3 {
		color: var(--ink-2);
	}

	.see {
		color: var(--muted);
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	@media (hover: hover) {
		.see:hover {
			color: var(--ink);
		}
	}
</style>
