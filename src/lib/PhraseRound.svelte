<!-- A round of the first phrases (/phrases) or of a topic's words (/topics): each
     of them once, its meaning picked from four, a missed one again at the end until it is right.
     The list was heard and read before this, so nothing new is met here.

     Keys 1 to 4 answer, R plays the phrase, Enter goes on. The rules are in
     phrases.ts; the page (PhraseGroup.svelte, WordTopic.svelte) keeps the round. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { tick, type Snippet } from 'svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { latin } from '#lib/latin.ts';
	import { offered as offer, type Phrase, type Round } from '#lib/phrases.ts';
	import { bringIntoView, focusNext, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let { items, round, listen, onanswer, onstop }: {
		/** All that were on the list: the wrong answers are drawn from them. */
		items: readonly Phrase[];
		/** Its first phrase is the one asked; it moves on only when onanswer is called. */
		round: Round;
		/** The button that plays a phrase, described by the element with the id given. */
		listen: Snippet<[Phrase, string]>;
		/** Called when the learner goes on, not when they answer: until then the answer is on show. */
		onanswer: (right: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let asked = $derived(round.queue[0]);
	// Drawn again for each question, also when the last one left comes round twice
	let offered = $derived.by(() => {
		void round;
		return offer(items, asked, Math.random);
	});
	let given = $state.raw<Phrase | null>(null);
	let right = $derived(given === asked);
	let finished = $derived(round.total - round.queue.length);

	// A second tap on the answer just given lands on the next question's
	// answers, in the same place: a tap this soon was not meant for them
	const TOO_SOON_MS = 400;
	let shownAt = performance.now();

	function choose(phrase: Phrase) {
		if (given || performance.now() - shownAt < TOO_SOON_MS) return;
		given = phrase;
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
	let card: HTMLElement | undefined = $state();

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search is open over the page, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (event.code === 'KeyR') {
			card?.querySelector<HTMLButtonElement>('.shown button')?.click();
			return;
		}
		if (given) {
			// A focused button or link is pressed by Enter itself
			if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
			if (target?.closest('button, a')) return;
			event.preventDefault();
			goOn();
			return;
		}
		const phrase = offered[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (!phrase) return;
		event.preventDefault();
		choose(phrase);
	}
</script>

<svelte:window {onkeydown} />

<div class="ui-round-bar" bind:this={bar} {@attach practising}>
	<span class="ui-badge">{m.alphabet.count(finished + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
</div>

{#key round}
	<article class="ui-card card" bind:this={card}>
		<p class="ask" id="phrase-ask">{m.phrases.ask}</p>
		<div class="shown">
			<span class="line">
				<span id="phrase-shown"><Headword text={asked.text} /></span>
				{@render listen(asked, 'phrase-shown')}
			</span>
			{#if settings.roman === 'on'}<span class="muted">{latin(asked.text)}</span>{/if}
		</div>

		<div class="choices" role="group" aria-labelledby="phrase-ask phrase-shown">
			{#each offered as phrase, i (phrase.word)}
				<button
					type="button"
					class="ui-btn option"
					data-is={given ? (phrase === asked ? 'right' : phrase === given ? 'wrong' : undefined) : undefined}
					disabled={given !== null}
					onclick={() => choose(phrase)}
					{@attach i === 0 && focus}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span lang="en">{phrase.meaning}</span>
				</button>
			{/each}
		</div>

		<!-- Its room is kept from the start, so the answers do not move under the finger -->
		<div class={['after', { 'ui-dock': given }]}>
			{#if given}
				<!-- Not a live region: Next takes the focus and is described by it -->
				<p class="verdict" data-right={right} id="phrase-verdict">
					<Icon name={right ? 'check' : 'x'} size={18} />
					{#if right}{m.alphabet.correct}{:else}{m.alphabet.incorrect}. {m.alphabet.answerIs}
						<span lang="en">{asked.meaning}</span>{/if}
				</p>
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="phrase-verdict" onclick={goOn} {@attach focusNext}>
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

	.ask,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shown {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.2rem;
		min-height: 4.5rem;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.4rem;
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
		min-height: 5.5rem;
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
			min-height: 6.5rem;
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
