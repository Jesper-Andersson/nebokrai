<!-- A round of an everyday dialogue (/dialogues/cafe): the other speaker's
     line, then the English of the learner's own. The learner says it aloud,
     looks, and says themselves whether they had it: there is more than one
     right way to order a coffee, and nothing here listens. A line not
     remembered is asked again at the end.

     Enter shows the line; then 1 is "Not yet", 2 or Enter "I said it"; R plays
     the line on show. The rules are in dialogues.ts; Dialogue.svelte keeps the
     round. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { DialogueRound, Line } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	let { lines, round, line, onanswer, onstop }: {
		lines: readonly Line[];
		/** Its first line is the one asked; it moves on only when onanswer is called. */
		round: DialogueRound;
		/** A line of the dialogue by its place, with the id its text is to have. */
		line: Snippet<[number, string]>;
		onanswer: (knew: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let asked = $derived(round.queue[0]);
	let shown = $state(false);

	// A second tap on "Show the line" lands on the buttons that take its place
	const TOO_SOON_MS = 400;
	let shownAt = 0;

	function show() {
		shown = true;
		shownAt = performance.now();
	}

	function answer(knew: boolean) {
		if (!shown || performance.now() - shownAt < TOO_SOON_MS) return;
		shown = false;
		onanswer(knew);
	}

	let card: HTMLElement | undefined = $state();

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while a word's card or the quick search is open, or something is typed
		if (target?.closest('[role="dialog"], input, textarea, select')) return;
		if (event.code === 'KeyR') {
			// The last line on show: the cue, and once it is there the learner's own
			[...(card?.querySelectorAll<HTMLButtonElement>('.ui-icon-btn') ?? [])].at(-1)?.click();
			return;
		}
		const digit = /^(?:Digit|Numpad)([12])$/.exec(event.code)?.[1];
		if (!shown || !digit) return;
		event.preventDefault();
		answer(digit === '2');
	}
</script>

<svelte:window {onkeydown} />

<div class="bar">
	<span class="ui-badge">{m.alphabet.count(round.total - round.queue.length + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop}>{m.alphabet.stop}</button>
</div>

{#key round}
	<article class="ui-card card" bind:this={card}>
		{#if asked > 0}{@render line(asked - 1, 'dialogue-cue')}{/if}
		<div class="ask">
			<p class="muted">{m.dialogues.ask}</p>
			<p class="mean" id="dialogue-asked" lang="en">{lines[asked].meaning}</p>
			{#if !shown}<p class="muted">{m.dialogues.hint}</p>{/if}
		</div>
		{#if !shown}
			<button
				type="button" class="ui-btn ui-btn-primary wide" onclick={show}
				aria-describedby={asked > 0 ? 'dialogue-cue dialogue-asked' : 'dialogue-asked'} {@attach focus}
			>
				{m.dialogues.show} <kbd class="ui-kbd">Enter</kbd>
			</button>
		{:else}
			{@render line(asked, 'dialogue-answer')}
			<p class="muted" id="dialogue-wording">{m.dialogues.wording}</p>
			<div class="buttons">
				<button type="button" class="ui-btn" onclick={() => answer(false)}><kbd class="ui-kbd">1</kbd> {m.dialogues.notYet}</button>
				<!-- Takes the focus, so the line that came is read out with it -->
				<button
					type="button" class="ui-btn ui-btn-primary" onclick={() => answer(true)}
					aria-describedby="dialogue-answer dialogue-wording" {@attach focus}
				>
					<kbd class="ui-kbd">2</kbd> {m.dialogues.knew}
				</button>
			</div>
		{/if}
	</article>
{/key}

<style>
	p {
		margin: 0;
	}

	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.1rem;
		padding: 1.25rem;
	}

	.ask {
		display: grid;
		gap: 0.3rem;
		text-align: center;
	}

	.mean {
		color: var(--ink);
		font-size: var(--text-lg);
		line-height: 1.35;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
		text-align: center;
	}

	.wide {
		justify-self: center;
		justify-content: center;
		min-width: min(100%, 14rem);
		min-height: 2.75rem;
	}

	.buttons {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
	}

	.buttons .ui-btn {
		justify-content: center;
		min-height: 2.75rem;
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
