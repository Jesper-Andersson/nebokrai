<!-- A round of understanding what is said back (/moving-to-ukraine/taxi): the
     learner's question is on show, a reply is heard, and its meaning is picked
     from the three there are to that question. The reply is not written out
     until it is answered, or until the learner asks for it: a deaf learner, or
     one on a bus, can do the whole round by reading. Where it cannot be heard,
     without a connection and its sound not kept, it is in writing from the start.

       YOU ASK   Де ви зараз?  Where are you now?
       [ Play the reply ]    Show it in writing
       What does the reply mean?
       1 …   2 …   3 …

     Keys 1 to 3 answer, R plays the reply, Enter goes on. The rules are in
     moving.ts; the page (Replies.svelte) keeps the round and plays each reply once. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { tick, type Snippet } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { latin } from '#lib/latin.ts';
	import { exchangeOf, type MovingId } from '#lib/moving.ts';
	import { offered as offer, type Phrase, type Round } from '#lib/phrases.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { bringIntoView, focusNext, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let { id, round, listen, heard, onanswer, onstop }: {
		id: MovingId;
		/** Its first is the reply to be heard; it moves on only when onanswer is called. */
		round: Round;
		/** The button that plays a line, described by the element with the id given. */
		listen: Snippet<[Phrase, string]>;
		/** The reply asked can be heard in this browser. */
		heard: boolean;
		/** Called when the learner goes on: until then the answer is on show. */
		onanswer: (right: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	/** Without a connection no word can be looked up. */
	const { offline } = useReview();
	let m = $derived(messagesFor(settings.lang));

	let asked = $derived(round.queue[0]);
	let exchange = $derived(exchangeOf(id, asked));
	// Drawn again for each question, also when the last one left comes round twice
	let offered = $derived.by(() => {
		void round;
		return offer(exchange.replies, asked, Math.random);
	});
	let given = $state.raw<Phrase | null>(null);
	/** The reply is written out before it is answered. */
	let written = $state(false);
	let right = $derived(given === asked);

	// A second tap on Next lands on the next question's answers: a tap this soon was not meant for them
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
		written = false;
		shownAt = performance.now();
		onanswer(was);
		void tick().then(() => bringIntoView(bar));
	}

	let bar: HTMLElement | undefined = $state();
	let card: HTMLElement | undefined = $state();

	/** Its button, or the reply itself where it is only to be read */
	const focusReply = (node: HTMLElement) => (node.querySelector<HTMLElement>('button') ?? node).focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while a word's card or the quick search is open, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (event.code === 'KeyR') {
			card?.querySelector<HTMLButtonElement>('.reply button')?.click();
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
		const phrase = offered[Number(/^(?:Digit|Numpad)([1-3])$/.exec(event.code)?.[1]) - 1];
		if (!phrase) return;
		event.preventDefault();
		choose(phrase);
	}
</script>

<svelte:window {onkeydown} />

<div class="ui-round-bar" bind:this={bar} {@attach practising}>
	<span class="ui-badge">{m.alphabet.count(round.total - round.queue.length + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
</div>

{#snippet line(text: string)}{#if offline}<span class="plain" lang="uk">{text}</span>{:else}<Sentence {text} />{/if}{/snippet}

{#key round}
	<article class="ui-card card" bind:this={card}>
		<div class="question">
			<p class="muted">{m.moving.youAsk}</p>
			<p class="uk" id="reply-question">{@render line(exchange.question.text)}</p>
			{#if settings.roman === 'on'}<p class="muted">{latin(exchange.question.text)}</p>{/if}
			<p class="muted" lang="en">{exchange.question.meaning}</p>
		</div>

		<div class="reply" tabindex="-1" {@attach focusReply}>
			{#if heard}
				<div class="play">
					{@render listen(asked, 'reply-hear')}
					<span id="reply-hear">{m.moving.hear}</span>
				</div>
			{/if}
			<!-- Its room is kept, so the answers do not move under the finger -->
			<div class="text">
				{#if given || written || !heard}
					<p class="uk" id="reply-text">{@render line(asked.text)}</p>
					{#if settings.roman === 'on'}<p class="muted">{latin(asked.text)}</p>{/if}
				{:else}
					<button type="button" class="ui-btn" onclick={() => (written = true)}>{m.moving.inWriting}</button>
				{/if}
			</div>
		</div>

		<p class="ask" id="reply-ask">{m.moving.whatSaid}</p>
		<div class="choices" role="group" aria-labelledby="reply-ask">
			{#each offered as phrase, i (phrase.text)}
				<button
					type="button"
					class="ui-btn option"
					data-is={given ? (phrase === asked ? 'right' : phrase === given ? 'wrong' : undefined) : undefined}
					disabled={given !== null}
					onclick={() => choose(phrase)}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span lang="en">{phrase.meaning}</span>
				</button>
			{/each}
		</div>

		<div class={['after', { 'ui-dock': given }]}>
			{#if given}
				<!-- Not a live region: Next takes the focus and is described by it -->
				<p class="verdict" data-right={right} id="reply-verdict">
					<Icon name={right ? 'check' : 'x'} size={18} />
					{#if right}{m.alphabet.correct}{:else}{m.alphabet.incorrect}. {m.alphabet.answerIs}
						<span lang="en">{asked.meaning}</span>{/if}
				</p>
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="reply-verdict reply-text" onclick={goOn} {@attach focusNext}>
					{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
				</button>
			{/if}
		</div>
	</article>
{/key}
<p class="keys">{heard ? m.moving.keys : m.moving.keysReading}</p>

<style>
	p {
		margin: 0;
	}

	.card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 1.1rem;
		padding: 1.5rem 1.25rem;
		text-align: center;
	}

	.muted,
	.ask {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.question {
		display: grid;
		gap: 0.2rem;
	}

	.uk {
		color: var(--ink);
		font-size: 1.15rem;
		line-height: 1.5;
	}

	/* As a sentence whose words can be pressed (Sentence.svelte) */
	.plain {
		font-family: var(--font-reading);
	}

	/* What is heard is tinted apart from what the learner asks, as in the dialogues */
	.reply {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.6rem;
		box-sizing: border-box;
		width: min(100%, 34rem);
		padding: 0.9rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}

	/* Focused by the page, not by the reader's Tab */
	.reply:focus {
		outline: none;
	}

	.play {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--ink);
		font-weight: 700;
	}

	.text {
		display: grid;
		place-content: center;
		justify-items: center;
		min-height: 3.5rem;
	}

	.choices {
		display: grid;
		gap: 0.6rem;
		width: min(100%, 34rem);
	}

	.option {
		position: relative;
		justify-content: center;
		min-height: 3rem;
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

	@media (max-width: 600px) {
		.card {
			--card-pad: calc(1rem + 1px);
			gap: 0.8rem;
			padding: 1rem 1rem 0;
		}

		.after {
			width: auto;
			min-height: 6.5rem;
		}

		.next {
			min-width: 100%;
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
