<!-- /dialogues: the everyday dialogues (dialogues.ts), each a row that opens
     it. In any order: the doctor may be the one needed today. A tick stands by
     those practised, and a word by those to practise again. -->
<script lang="ts">
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import LinkRows from '#lib/LinkRows.svelte';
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
	<LinkRows items={DIALOGUE_IDS}>
		{#snippet row(id)}
			<LinkRow
				href={dialoguePath(id)} name={m.dialogues.name[id]} done={progress[id] && m.dialogues.practised}
				about={m.dialogues.scene[id]} due={due.includes(id) ? m.dialogues.dueMark : undefined}
			/>
		{/snippet}
	</LinkRows>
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

	p {
		margin: 0;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}
</style>
