<!-- /dialogues: the everyday dialogues (dialogues.ts), each a row that opens
     it. In any order: the doctor may be the one needed today. A tick stands by
     those practised, and a word by those to practise again. -->
<script lang="ts">
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { DIALOGUES_KEY, DIALOGUE_IDS, dialoguePath, dialogueReturns, type DialogueProgress } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let progress = $state.raw<DialogueProgress>({});
	let due = $derived(dialogueReturns.due(progress, dayNumber(Date.now())));

	onMount(() => {
		try {
			progress = dialogueReturns.parse(localStorage.getItem(DIALOGUES_KEY));
		} catch {
			// Storage blocked: no ticks
		}
	});
</script>

<PageMeta title="{m.pageTitle.dialogues} · {m.meta.site}" description={m.meta.dialogues} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle.dialogues}</h1>
		<p class="lead">{m.dialogues.lead}</p>
	</header>
	<ul>
		{#each DIALOGUE_IDS as id (id)}
			<li>
				<a href={dialoguePath(id)}>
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
	<p class="note">{m.dialogues.unchecked} <a href="/report">{m.dialogues.report}</a></p>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: 1.75rem 2rem;
	}

	p,
	ul {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.note a {
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 0.2em;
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
