<!-- /dialogues: the everyday dialogues (dialogues.ts), each a row that opens
     it. In any order: the doctor may be the one needed today. A tick stands by
     those practised, and a word by those to practise again. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { DIALOGUE_IDS, dialoguePath, dialogueReturns, type DialogueProgress } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_PHRASES } from '#lib/offline.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let progress = $derived<DialogueProgress>(review.progress.dialogues?.sets ?? {});
	let due = $derived(dialogueReturns.due(progress, dayNumber(Date.now())));

	onMount(() => {
		void review.load();
		if (!review.offline) void askToKeep(KEEP_PHRASES).catch(() => {});
	});
</script>

<PageMeta title="{m.meta.title.dialogues} · {m.meta.site}" description={m.meta.dialogues} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.dialogues}</h1>
		<p class="lead">{m.dialogues.lead}</p>
	</header>
	<ul>
		{#each DIALOGUE_IDS as id (id)}
			<li>
				<a href={linkTo(dialoguePath(id))}>
					<span class="text">
						<b>{m.dialogues.name[id]}</b>
						{#if progress[id]}<Icon name="check" size={16} /><span class="ui-sr-only">, {m.dialogues.practised}</span>{/if}
						<span class="note">{m.dialogues.scene[id]}</span>
						{#if due.includes(id)}<span class="note due">{m.dialogues.dueMark}</span>{/if}
					</span>
					<Icon name="arrow-right" size={18} />
				</a>
			</li>
		{/each}
	</ul>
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
