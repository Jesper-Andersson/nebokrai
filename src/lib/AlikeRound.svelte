<!-- A round of the look-alikes (/look-alikes): a sentence with one word marked,
     and its meaning picked from four. One of the four is what the word would
     mean in Russian or Polish.

       У [неді́лю] магази́н зачи́нений, бо це вихідни́й день.
       [1 Sunday]  [2 week]  [3 peace]  [4 thing]
       ✓ Right
       In Russian, неделя means “week”. In Ukrainian that is ти́ждень.

     Keys 1 to 4 answer, Enter goes on. The rules are in alike/round.ts; the
     page keeps the round. Built as PhraseRound.svelte is. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { tick } from 'svelte';
	import AlikeNote from '#lib/AlikeNote.svelte';
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { choices, parts, type Round } from '#lib/alike/round.ts';
	import type { Known } from '#lib/alike/words.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { bringIntoView, focusNext, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let { known, round, onanswer, onstop }: {
		known: Known;
		/** Its first word is the one asked; it moves on only when onanswer is called. */
		round: Round;
		/** Called when the learner goes on, not when they answer: until then the answer is on show. */
		onanswer: (right: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let asked = $derived(round.queue[0]);
	let sentence = $derived(parts(asked.uk));
	// Drawn again for each question, also when the last one left comes round twice
	let offered = $derived.by(() => {
		void round;
		return choices(asked, known, Math.random);
	});
	let given = $state<string | null>(null);
	let right = $derived(given === asked.means);

	// A second tap on the answer just given lands on the next question's
	// answers, in the same place: a tap this soon was not meant for them
	const TOO_SOON_MS = 400;
	let shownAt = performance.now();

	function choose(means: string) {
		if (given || performance.now() - shownAt < TOO_SOON_MS) return;
		given = means;
	}

	function goOn() {
		if (!given) return;
		const was = right;
		given = null;
		shownAt = performance.now();
		onanswer(was);
		void tick().then(() => bringIntoView(bar));
	}

	let bar: HTMLElement | undefined = $state();

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search is open over the page, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (given) {
			// A focused button or link is pressed by Enter itself
			if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
			if (target?.closest('button, a')) return;
			event.preventDefault();
			goOn();
			return;
		}
		const means = offered[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (!means) return;
		event.preventDefault();
		choose(means);
	}
</script>

<svelte:window {onkeydown} />

<div class="ui-round-bar" bind:this={bar} {@attach practising}>
	<span class="ui-badge">{m.alphabet.count(round.total - round.queue.length + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
</div>

{#key round}
	<article class="ui-card card">
		<p class="ask" id="alike-ask">{m.alike.ask}</p>
		<div class="shown">
			<p class="sentence" lang="uk" id="alike-shown"><Stressed text={sentence[0]} /><mark><Stressed text={sentence[1]} /></mark><Stressed text={sentence[2]} /></p>
			<!-- Its room is kept from the start; before the answer it would give it away -->
			<p class="ask english" lang="en" class:hidden={!given}>{asked.en}</p>
		</div>

		<div class="choices" role="group" aria-labelledby="alike-ask alike-shown">
			{#each offered as means, i (means)}
				<button
					type="button"
					class="ui-btn option"
					data-is={given ? (means === asked.means ? 'right' : means === given ? 'wrong' : undefined) : undefined}
					disabled={given !== null}
					onclick={() => choose(means)}
					{@attach i === 0 && focus}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span lang="en">{means}</span>
				</button>
			{/each}
		</div>

		<!-- Its room is kept from the start, so the answers do not move under the finger -->
		<div class={['after', { 'ui-dock': given }]}>
			{#if given}
				<!-- Not a live region: Next takes the focus and is described by it -->
				<div class="told" id="alike-told">
					<p class="verdict" data-right={right}>
						<Icon name={right ? 'check' : 'x'} size={18} />
						{#if right}{m.alphabet.correct}{:else}{m.alphabet.incorrect}. {m.alphabet.answerIs}
							<span lang="en">{asked.means}</span>{/if}
					</p>
					<p class="note"><AlikeNote note={{ lang: known, ...asked[known]! }} /></p>
				</div>
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="alike-told" onclick={goOn} {@attach focusNext}>
					{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
				</button>
			{/if}
		</div>
	</article>
{/key}
<p class="keys">{m.alphabet.keys}</p>

<style>
	p {
		margin: 0;
	}

	.card {
		display: grid;
		justify-items: center;
		gap: 1.1rem;
		padding: 1.5rem 1.25rem;
		text-align: center;
	}

	.ask {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shown {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.2rem;
		min-height: 5.5rem;
	}

	.sentence {
		font-family: var(--font-headword);
		font-size: var(--headword-md);
		font-weight: 600;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	/* The word asked, on the soft flag ground the grammar practice marks a word with */
	mark {
		padding: 0 0.1em;
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		box-shadow: inset 0 -2px 0 var(--flag-line);
		color: inherit;
	}

	.english.hidden {
		visibility: hidden;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
		width: min(100%, 34rem);
	}

	.option {
		position: relative;
		justify-content: center;
		min-height: 3.25rem;
		padding: 0.5rem 2.4rem;
		font-size: 1rem;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	.option kbd {
		position: absolute;
		top: 50%;
		left: 0.6rem;
		transform: translateY(-50%);
	}

	/* Answered: the right one stays in full, the wrong one pressed is struck out */
	.option:disabled {
		opacity: 1;
		color: var(--muted);
		cursor: default;
	}

	.option[data-is='right'] {
		border-color: var(--right);
		background: var(--right-soft);
		color: var(--right);
	}

	.option[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
	}

	.after {
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 0.7rem;
		width: 100%;
		min-height: 9.5rem;
	}

	.told {
		display: grid;
		gap: 0.3rem;
	}

	.note {
		font-size: var(--text-sm);
	}

	.verdict {
		color: var(--stress);
		font-weight: 700;
	}

	.verdict[data-right='true'] {
		color: var(--right);
	}

	.verdict :global(svg) {
		vertical-align: -0.2em;
	}

	.next {
		justify-content: center;
		min-width: min(100%, 14rem);
		min-height: 2.75rem;
	}

	.keys {
		color: var(--on-page);
		font-size: var(--text-sm);
		text-align: center;
	}

	/* Meanings are long: one to a line on a phone */
	@media (max-width: 600px) {
		.card {
			--card-pad: calc(1rem + 1px);
			gap: 0.9rem;
			padding: 1rem 1rem 0;
		}

		.after {
			width: auto;
			min-height: 9.5rem;
		}

		.next {
			min-width: 100%;
		}

		.choices {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		.keys,
		kbd {
			display: none;
		}

		.option {
			padding-inline: 0.75rem;
		}
	}
</style>
