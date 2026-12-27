<!-- "Ready for more?" and what today's list has next, at the end of a round:

       Ready for more?  [Your first 5 words →]

     The end of a round of letters or of grammar offered the same again and a
     way back to its own settings: a beginner on a first day, whose list on
     /learn went on to the words, was not told so (2026-12-24). The flashcards'
     end had it already. The round's own buttons stay first, so this one is
     never the blue one. With the day's list done, that is said, and the button
     leads to /learn.

     It is in a file with the lessons' names, which a page that is only looked at
     need not fetch, so all but /practice, which has them, load it when a round ends. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import { taskText } from './today-text.ts';
	import { LearnDay } from './today.svelte.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	const day = new LearnDay(review, useSaved());
	onMount(() => day.load(page.data.user?.id ?? null));

	let next = $derived(day.next);
	let text = $derived(next && taskText(m, next, day.about));
</script>

{#if day.tasks.length}
	<p>
		{#if next && text}
			{m.phrases.onward}
			<a class="ui-btn" href={linkTo(text.href)} onclick={next.kind === 'words' && !next.due ? () => day.startWords() : undefined}>
				{text.short ?? text.name} <Icon name="arrow-right" size={16} />
			</a>
		{:else}
			{m.learn.today.allDone}
			<a class="ui-btn" href={linkTo('/learn')}>{m.check.toLearn} <Icon name="arrow-right" size={16} /></a>
		{/if}
	</p>
{/if}

<style>
	p {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem 0.9rem;
		margin: 0;
		color: var(--ink-2);
	}

	a {
		text-decoration: none;
	}
</style>
