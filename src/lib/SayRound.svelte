<!-- A round of saying things from memory: the learner's lines of an everyday
     dialogue (/dialogues/cafe), after the other speaker's, or the first phrases
     (/phrases) from their second round on. The English is shown; the learner
     says it aloud in Ukrainian, looks, and says themselves whether they had it:
     there is more than one right way to order a coffee, and nothing here
     listens. What was not remembered is asked again at the end.

     Enter shows the line; then 1 is "Not yet", 2 or Enter "I said it"; R plays
     the line on show. The rules are in dialogues.ts and phrases.ts; the page
     (Dialogue.svelte, PhraseGroup.svelte) keeps the round. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { tick, type Snippet } from 'svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { bringIntoView, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let { round, meaning, show: showLabel, cue, line, onanswer, onstop }: {
		/** Its first is the one asked; it moves on only when onanswer is called. */
		round: { queue: readonly unknown[]; total: number };
		/** The English of the one asked. */
		meaning: string;
		/** What the button that shows the Ukrainian says. */
		show: string;
		/** What is said to the learner first, if anything, with the id its text is to have. */
		cue?: Snippet<[string]>;
		/** The one asked, in Ukrainian, with the id its text is to have. */
		line: Snippet<[string]>;
		onanswer: (knew: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let shown = $state(false);

	// A second tap on "Show the line" lands on the buttons that take its place
	const TOO_SOON_MS = 400;
	let shownAt = 0;

	function show() {
		shown = true;
		shownAt = performance.now();
		// The line that came stands under the question, on a phone below the screen
		void tick().then(() => bringIntoView(answerLine));
	}

	function answer(knew: boolean) {
		if (!shown || performance.now() - shownAt < TOO_SOON_MS) return;
		shown = false;
		onanswer(knew);
		void tick().then(() => bringIntoView(bar));
	}

	let bar: HTMLElement | undefined = $state();
	let answerLine: HTMLElement | undefined = $state();
	let card: HTMLElement | undefined = $state();

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while a word's card or the quick search is open, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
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

<div class="ui-round-bar" bind:this={bar} {@attach practising}>
	<span class="ui-badge">{m.alphabet.count(round.total - round.queue.length + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
</div>

{#key round}
	<article class="ui-card card" bind:this={card}>
		{@render cue?.('say-cue')}
		<div class="ask">
			<p class="muted">{m.dialogues.ask}</p>
			<p class="mean" id="say-asked" lang="en">{meaning}</p>
			{#if !shown}<p class="muted">{m.dialogues.hint}</p>{/if}
		</div>
		{#if !shown}
			<div class="foot ui-dock">
				<button
					type="button" class="ui-btn ui-btn-primary wide" onclick={show}
					aria-describedby={cue ? 'say-cue say-asked' : 'say-asked'} {@attach focus}
				>
					{showLabel} <kbd class="ui-kbd">Enter</kbd>
				</button>
			</div>
		{:else}
			<div class="answer" bind:this={answerLine}>
				{@render line('say-answer')}
				<p class="muted" id="say-wording">{m.dialogues.wording}</p>
			</div>
			<div class="buttons ui-dock">
				<button type="button" class="ui-btn" onclick={() => answer(false)}><kbd class="ui-kbd">1</kbd> {m.dialogues.notYet}</button>
				<!-- Takes the focus, so the line that came is read out with it -->
				<button
					type="button" class="ui-btn ui-btn-primary" onclick={() => answer(true)}
					aria-describedby="say-answer say-wording" {@attach focus}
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

	.answer {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.1rem;
	}

	.foot {
		display: grid;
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

	@media (max-width: 600px) {
		.card {
			--card-pad: calc(1rem + 1px);
			gap: 0.9rem;
			padding: 1rem 1rem 0;
		}

		.answer {
			gap: 0.6rem;
		}

		.wide {
			min-width: 100%;
		}
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
