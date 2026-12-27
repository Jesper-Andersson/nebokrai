<!-- A round of the numbers (/numbers): one is heard, and typed in figures or
     picked from four; a missed one is asked again at the end until it is right.

       (play again)            [Show it in writing]
       What time is it? Type it in figures, such as 7:30.
       [      7:30      ] [Check]
       ✓ Right
       пів на во́сьму
       piv na vós’mu

     What cannot be heard in this browser, or by a learner who chose to read, is
     asked in writing. The rules are in numbers/sets.ts; the page
     (NumberSet.svelte) keeps the round. Built as PhraseRound.svelte is. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { onMount, tick } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { latin } from '#lib/latin.ts';
	import type { Listening } from '#lib/listening.svelte.ts';
	import { NUMBER_SETS, numberChoices, typedRight, type Item, type NumberSetId } from '#lib/numbers/sets.ts';
	import type { Round } from '#lib/phrases.ts';
	import { bringIntoView, focusNext, practising } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let { id, round, listening, byEar, onanswer, onstop }: {
		id: NumberSetId;
		/** Its first item is the one asked; it moves on only when onanswer is called. */
		round: Round;
		listening: Listening;
		/** The learner wants to hear them, where that can be done. */
		byEar: boolean;
		/** Called when the learner goes on, not when they answer: until then the answer is on show. */
		onanswer: (right: boolean) => void;
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let kind = $derived(NUMBER_SETS[id].answer);
	let asked = $derived(round.queue[0] as Item);
	let audible = $derived(byEar && listening.heard.includes(asked));
	// Drawn again for each question, also when the last one left comes round twice
	let offered = $derived.by(() => {
		void round;
		return kind === 'pick' ? numberChoices(id, asked, Math.random) : [];
	});

	let typed = $state('');
	/** What was typed cannot be read as an answer: said, and not counted. */
	let unread = $state(false);
	let result = $state.raw<{ given: string; right: boolean } | null>(null);
	/** Asked to see the words before answering. */
	let peeked = $state(false);
	let shown = $derived(!audible || peeked || result !== null);

	const sound = () => {
		if (audible) listening.hear(asked);
	};
	onMount(sound);

	// A second tap on the answer just given lands on the next question's
	// answers, in the same place: a tap this soon was not meant for them
	const TOO_SOON_MS = 400;
	let shownAt = performance.now();

	function choose(meaning: string) {
		if (result || performance.now() - shownAt < TOO_SOON_MS) return;
		result = { given: meaning, right: meaning === asked.meaning };
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (result || kind === 'pick' || !typed.trim()) return;
		const right = typedRight(kind, typed, asked);
		unread = right === null;
		if (right !== null) result = { given: typed.trim(), right };
	}

	function goOn() {
		if (!result) return;
		const was = result.right;
		result = null;
		typed = '';
		peeked = false;
		unread = false;
		shownAt = performance.now();
		listening.hush();
		onanswer(was);
		void tick().then(() => {
			// The round is over once the last one is right, and this is gone from the page
			if (!bar) return;
			bringIntoView(bar);
			sound();
		});
	}

	let bar: HTMLElement | undefined = $state();
	let card: HTMLElement | undefined = $state();
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	function show() {
		peeked = true;
		// The button is gone: back to where the answer goes
		card?.querySelector<HTMLElement>('input, .option')?.focus({ preventScroll: true });
	}

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search is open over the page, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (event.code === 'KeyR') {
			card?.querySelector<HTMLButtonElement>('.shown .ui-icon-btn')?.click();
			return;
		}
		if (result) {
			// A focused button or link is pressed by Enter itself
			if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
			if (target?.closest('button, a')) return;
			event.preventDefault();
			goOn();
			return;
		}
		const meaning = offered[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (!meaning) return;
		event.preventDefault();
		choose(meaning);
	}
</script>

<svelte:window {onkeydown} />

<div class="ui-round-bar" bind:this={bar} {@attach practising}>
	<span class="ui-badge">{m.alphabet.count(round.total - round.queue.length + 1, round.total)}</span>
	<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
</div>

{#key round}
	<article class="ui-card card" bind:this={card}>
		<p class="ask" id="number-ask">{m.numbers.ask[kind]}</p>
		<div class="shown">
			<span class="line">
				<!-- Before the answer the button is named by the question: to name the words would give them away -->
				<HearButton {listening} phrase={asked} label={shown ? 'number-shown' : 'number-ask'} />
				{#if shown}<span id="number-shown"><Headword text={asked.text} /></span>{/if}
			</span>
			{#if !shown}
				<button type="button" class="ui-btn" onclick={show}>{m.numbers.show}</button>
			{:else if settings.roman === 'on'}
				<span class="muted">{latin(asked.text)}</span>
			{/if}
		</div>

		{#if kind === 'pick'}
			<div class="choices" role="group" aria-labelledby={shown ? 'number-ask number-shown' : 'number-ask'}>
				{#each offered as meaning, i (meaning)}
					<button
						type="button"
						class="ui-btn option"
						data-is={result ? (meaning === asked.meaning ? 'right' : meaning === result.given ? 'wrong' : undefined) : undefined}
						disabled={result !== null}
						onclick={() => choose(meaning)}
						{@attach i === 0 && focus}
					>
						<kbd class="ui-kbd">{i + 1}</kbd>
						<span lang="en">{meaning}</span>
					</button>
				{/each}
			</div>
		{:else}
			<form class="typing" onsubmit={submit}>
				<input
					bind:value={typed}
					class="ui-field"
					type="text"
					inputmode="numeric"
					aria-label={m.alphabet.yourAnswer}
					aria-describedby={shown ? 'number-ask number-shown' : 'number-ask'}
					autocomplete="off"
					maxlength="12"
					disabled={result !== null}
					data-is={result ? (result.right ? 'right' : 'wrong') : undefined}
					{@attach focus}
				/>
				<button type="submit" class="ui-btn" disabled={result !== null || !typed.trim()}>{m.alphabet.check}</button>
			</form>
		{/if}

		<!-- Its room is kept from the start, so the answers do not move under the finger -->
		<div class={['after', { 'ui-dock': result }]}>
			<p class="ask" role="status">{#if unread}{m.numbers.unread[kind === 'time' ? 'time' : 'number']}{/if}</p>
			{#if result}
				<!-- Not a live region: Next takes the focus and is described by it -->
				<p class="verdict" data-right={result.right} id="number-verdict">
					<Icon name={result.right ? 'check' : 'x'} size={18} />
					{#if result.right}{m.alphabet.correct}{:else}{m.alphabet.incorrect}. {m.alphabet.answerIs}
						<span lang="en">{asked.meaning}</span>{/if}
				</p>
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="number-verdict number-shown" onclick={goOn} {@attach focusNext}>
					{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
				</button>
			{/if}
		</div>
	</article>
{/key}
{#if kind === 'pick'}<p class="keys">{m.alphabet.keys}</p>{/if}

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

	/* Room for the words, so that showing them moves nothing */
	.shown {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 0.3rem;
		min-height: 6rem;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.typing {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: min(100%, 24rem);
	}

	.typing input {
		flex: 1 1 8rem;
		min-width: 0;
		font-size: var(--text-lg);
		text-align: center;
	}

	.typing input[data-is='right'] {
		border-color: var(--right);
	}

	.typing input[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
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
		min-height: 6.5rem;
	}

	.after .ask:empty {
		display: none;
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
