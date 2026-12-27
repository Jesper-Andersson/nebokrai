<!-- One sentence of "Listen and fill in" (/listening): it is heard first, then
     stands there with a word missing, and the word heard is chosen among four.

              ( ▶ )                        ( ▶ )  [Slower]
       Press to hear a sentence        Він читає ______ .
                                       [1 книги] [2 книгу]
                                       [3 книга] [4 нога ]
       ✓ Right                                       [Next]
       Він чита́є кни́гу.
       He is reading a book.   Tatoeba #512282

     The sentence is kept back until it has been played once: with the words in
     sight from the start there would be nothing to listen for. The English
     comes only after the answer, or it would say which word is meant.

     Keys 1 to 4 choose, R plays it again, Enter goes on. The page has the
     player and decides what comes next; the rules are listen/round.ts. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { focusNext } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';
	import { choicesOf, gapOf } from './round.ts';
	import type { ListeningSentence } from './sentences.ts';

	let { sentence, heard, sounding, silent, onhear, onanswer, onnext, onputoff, onend }: {
		sentence: ListeningSentence;
		/** It has been played to its end once. */
		heard: boolean;
		sounding: boolean;
		/** It could not be played. */
		silent: boolean;
		onhear: (slowly: boolean) => void;
		onanswer: (right: boolean) => void;
		onnext: () => void;
		/** It could not be played, and another may: this one comes again later. Left out when none of the others could be played either. */
		onputoff?: () => void;
		/** Ends the round with what was answered. */
		onend: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let gap = $derived(gapOf(sentence));
	let choices = $derived(choicesOf(sentence, Math.random));
	let given = $state<string | null>(null);
	let right = $derived(given === gap.answer);

	const uid = $props.id();
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// A second tap on Next lands on the next question's answers, in the same
	// place: a tap this soon was not meant for them
	const TOO_SOON_MS = 400;
	let shownAt = 0;
	$effect(() => {
		if (heard) shownAt = performance.now();
	});

	let hearButton: HTMLButtonElement | undefined = $state();

	/** "Try again" goes as it is pressed: the button that plays takes the focus. */
	function retry() {
		hearButton?.focus({ preventScroll: true });
		onhear(false);
	}

	function choose(choice: string | undefined) {
		if (!choice || !heard || given !== null || performance.now() - shownAt < TOO_SOON_MS) return;
		given = choice;
		onanswer(choice === gap.answer);
	}

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		// Enter held down on Next would play the next sentence over and over
		if (event.repeat && event.key === 'Enter' && event.target instanceof Element && event.target.closest('article button')) {
			event.preventDefault();
		}
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search or a word's card is open over the page, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (event.code === 'KeyR') return onhear(false);
		if (given !== null) {
			if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
			// A focused button or link is pressed by Enter itself
			if (target?.closest('button, a')) return;
			event.preventDefault();
			onnext();
			return;
		}
		const n = Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]);
		if (!n || !heard) return;
		event.preventDefault();
		choose(choices[n - 1]);
	}
</script>

<svelte:window {onkeydown} />

<article class="ui-card card">
	<p class="ask" id="{uid}-ask">{heard ? m.listening.ask : m.listening.listen}</p>
	<div class="sound">
		<button
			type="button"
			class={['ui-btn ui-btn-primary hear', { sounding }]}
			aria-label={heard ? m.listening.again : m.listening.play}
			aria-describedby="{uid}-ask"
			onclick={() => onhear(false)}
			bind:this={hearButton}
			{@attach focus}
		>
			<Icon name={heard ? 'speaker' : 'play'} size={32} filled={!heard} />
		</button>
		{#if heard}
			<button type="button" class="ui-btn slower" onclick={() => onhear(true)}>{m.listening.slower}</button>
		{/if}
	</div>

	{#if silent}
		<div class="told" role="status">
			<p>{onputoff || heard ? m.listening.noSound : m.listening.noneSound}</p>
			<!-- Once it was heard it can be answered, and the way on is under it -->
			{#if !heard}
				<div class="ways">
					<button type="button" class="ui-btn" onclick={retry}>{m.listening.retry}</button>
					{#if onputoff}
						<button type="button" class="ui-btn" onclick={onputoff}>{m.listening.putOff}</button>
					{:else}
						<button type="button" class="ui-btn" onclick={onend}>{m.listening.end}</button>
					{/if}
				</div>
			{/if}
		</div>
	{/if}

	<!-- Its room is kept while it is hidden, so the button to play it stays where it was -->
	<div class="shown" class:unheard={!heard} inert={!heard}>
		<!-- Read out as it appears: the focus is still on the button that played it -->
		<div class="room" role="status">
			{#if heard}
				<p class="sentence" lang="uk">
					{#if given === null}{gap.before}<span class="blank"><span class="ui-sr-only" lang={settings.lang}>{m.practice.gap}</span></span>{gap.after}
					{:else}<Sentence text={sentence.uk} />{/if}
				</p>
			{:else}
				<p class="sentence" aria-hidden="true">&nbsp;</p>
			{/if}
		</div>

		<div class="choices" role="group" aria-labelledby="{uid}-ask">
			{#each choices as choice, i (choice)}
				<button
					type="button"
					class="ui-btn option"
					data-is={given === null ? undefined : choice === gap.answer ? 'right' : choice === given ? 'wrong' : undefined}
					disabled={given !== null}
					onclick={() => choose(choice)}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span lang="uk">{choice}</span>
				</button>
			{/each}
		</div>

		<!-- The English and the credit keep their room too: the answers do not move under the finger -->
		<div class="after">
			{#if given !== null}
				<p class="english" lang="en" id="{uid}-english">{sentence.en}</p>
				<a class="credit" href="https://tatoeba.org/sentences/show/{sentence.id}">Tatoeba #{sentence.id}</a>
			{/if}
		</div>
		<div class={['go', { 'ui-dock': given !== null }]}>
			{#if given !== null}
				<!-- Not a live region: Next takes the focus and is described by it -->
				<p class="verdict" data-right={right} id="{uid}-verdict">
					<Icon name={right ? 'check' : 'x'} size={18} />
					{#if right}{m.alphabet.correct}{:else}{m.alphabet.incorrect}. {m.alphabet.answerIs} <span lang="uk">{gap.answer}</span>{/if}
				</p>
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="{uid}-verdict {uid}-english" onclick={onnext} {@attach focusNext}>
					{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
				</button>
			{/if}
		</div>
	</div>
</article>
<p class="keys">{m.listening.keys}</p>

<style>
	p {
		margin: 0;
	}

	.card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 1rem;
		padding: 1.5rem 1.25rem;
		text-align: center;
	}

	.ask {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The round button stays in the middle when "Slower" comes beside it */
	.sound {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
	}

	.hear {
		grid-column: 2;
		justify-content: center;
		width: 4.5rem;
		height: 4.5rem;
		padding: 0;
		border-radius: 50%;
	}

	.slower {
		justify-self: start;
	}

	/* It sounds now: a ring that stands still, for those who cannot hear that it does */
	.sounding {
		box-shadow: 0 0 0 0.3rem var(--accent-soft);
	}

	.told,
	.shown {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.9rem;
		width: 100%;
	}

	.ways {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}

	.unheard {
		visibility: hidden;
	}

	/* Room for two lines, which most sentences fit in on a phone */
	.room {
		display: grid;
		align-content: center;
		min-height: 3.75rem;
	}

	.sentence {
		font-family: var(--font-reading);
		font-size: var(--text-xl);
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	/* One width for every word, as its length would tell the forms apart */
	.blank {
		display: inline-block;
		width: 5em;
		margin-inline: 0.1em;
		border-bottom: 2px solid var(--flag-line);
		vertical-align: baseline;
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
		padding: 0.5rem 2.2rem;
		font-size: var(--text-lg);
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
		gap: 0.2rem;
		width: 100%;
		min-height: 3.5rem;
	}

	/* 24px high, enough for a thumb */
	.credit {
		padding-block: 0.2rem;
		color: var(--muted);
		font-size: var(--text-xs);
	}

	.go {
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.6rem;
		width: 100%;
		min-height: 5rem;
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
			padding: 1rem 1rem 0;
		}

		.go {
			width: auto;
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
