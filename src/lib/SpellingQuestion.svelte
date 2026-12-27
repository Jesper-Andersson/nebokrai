<!-- One word of "Hear it, write it" (/spelling): it is heard, its meaning
     stands under the button that plays it, and it is written in a field.

             (▶)  Play again
                earth, land
             [ зимля          ]  [Check]
       ✕ Not quite   зе́мля́ with the missed letter marked
         You wrote зимля
         Without the stress, е and и sound almost the same. Compare: зе́млі
                                                            [Next]

     The meaning is there from the start, so that it is clear which word is
     meant: this asks for the spelling, not for the word. Latin letters are not
     taken, and not counted as a miss either. The page plays the word and
     decides what comes next; the comparing is spelling/round.ts. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import { inLatin, isRight, marked, written } from '#lib/spelling/round.ts';
	import type { SpellingWord } from '#lib/spelling/words.ts';
	import { changeAtCaret, erased, typedOver } from '#lib/type-at-caret.ts';

	let { word, silent, heard, trying, onhear, onanswer, onnext, onskip, onputoff, onend }: {
		word: SpellingWord;
		/** Why it cannot be heard: its recording did not come, or there is none and no voice to read it. */
		silent: 'lost' | 'never' | null;
		/** It has sounded once. */
		heard: boolean;
		/** It is being tried again, and there is nothing to write yet. */
		trying: boolean;
		onhear: () => void;
		onanswer: (right: boolean) => void;
		/** `again`: the word was missed and is to be asked once more. */
		onnext: (again: boolean) => void;
		/** On from a word that has no recording, which is left out. */
		onskip: () => void;
		/** The recording did not come, and another may: this one comes again later. Left out when none of the others came either. */
		onputoff?: () => void;
		/** Ends the round with what was answered. */
		onend: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let typed = $state('');
	let result = $state.raw<{ right: boolean; given: string } | null>(null);
	/** Written in Latin letters: said, and asked again. */
	let latin = $state(false);
	let field: HTMLInputElement | undefined = $state();
	const uid = $props.id();

	/** A touch screen: its own keyboard may have no Ukrainian, and opening it unasked hides the page. */
	const touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
	const KEYBOARD_KEY = 'nebokrai-spelling-keyboard';
	let keyboard = $state(readOpen());

	function readOpen() {
		try {
			return localStorage.getItem(KEYBOARD_KEY) !== '0';
		} catch {
			return true;
		}
	}

	function toggle() {
		keyboard = !keyboard;
		try {
			localStorage.setItem(KEYBOARD_KEY, keyboard ? '1' : '0');
		} catch {
			// The choice lasts until the next word
		}
		field?.focus({ preventScroll: true });
	}

	let hearButton: HTMLButtonElement | undefined = $state();

	/** "Try again" goes as it is pressed: the button that plays takes the focus. */
	function retry() {
		hearButton?.focus({ preventScroll: true });
		onhear();
	}

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// The on-screen keyboard's keys, and a real keyboard's through it, type where the caret stands
	const insert = (text: string) =>
		changeAtCaret(field, typed, (now, start, end) => typedOver(now, start, end, text), (now) => (typed = now));
	const backspace = () => changeAtCaret(field, typed, erased, (now) => (typed = now));

	function finish(given: string) {
		result = { right: isRight(word, given), given: written(given) };
		onanswer(result.right);
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (result || !written(typed)) return;
		latin = inLatin(typed);
		if (!latin) finish(typed);
	}
</script>

<article class="ui-card card">
	<p class="ask" id="{uid}-ask">{m.spelling.ask}</p>
	<button type="button" class="ui-btn hear" bind:this={hearButton} onclick={onhear}>
		<Icon name="speaker" size={22} />
		{m.spelling.again}
	</button>
	<p class="meaning" lang="en" id="{uid}-means">{word.means}</p>

	<!-- Heard once, it can be written: what was typed stays where it was -->
	{#if silent && heard && !result}<p role="status">{m.spelling.lost}</p>{/if}
	{#if silent && !heard && !result}
		<div class="told" role="status">
			{#if silent === 'never'}
				<p>{m.spelling.noSound}</p>
				<button type="button" class="ui-btn" onclick={onskip} {@attach focus}>{m.spelling.skip}</button>
			{:else}
				<p>{onputoff ? m.spelling.lost : m.listening.noneSound}</p>
				<div class="ways">
					<button type="button" class="ui-btn" onclick={retry} {@attach focus}>{m.listening.retry}</button>
					{#if onputoff}
						<button type="button" class="ui-btn" onclick={onputoff}>{m.listening.putOff}</button>
					{:else}
						<button type="button" class="ui-btn" onclick={onend}>{m.listening.end}</button>
					{/if}
				</div>
			{/if}
		</div>
	{:else if !result && !trying}
		<form onsubmit={submit}>
			<input
				bind:this={field}
				bind:value={typed}
				class="ui-field"
				type="text"
				lang="uk"
				aria-label={m.spelling.field}
				aria-describedby="{uid}-ask {uid}-means"
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				maxlength="40"
				inputmode={keyboard ? 'none' : undefined}
				{@attach (!touch || keyboard) && focus}
			/>
			<button type="submit" class="ui-btn ui-btn-primary" disabled={!written(typed)}>{m.spelling.check}</button>
		</form>
		<p class="hint" role="status">{latin ? m.spelling.latin : ''}</p>
		<div class="tools">
			<button type="button" class="ui-btn" aria-expanded={keyboard} aria-controls="spelling-keyboard" title={m.keyboard.toggle} onclick={toggle}>
				<Icon name="keyboard" size={20} />
				{m.practice.keyboard}
			</button>
			<button type="button" class="ui-btn" onclick={() => finish('')}>{m.spelling.giveUp}</button>
		</div>
		{#if keyboard}
			<div class="board">
				<UkrainianKeyboard id="spelling-keyboard" input={field} oninsert={insert} onbackspace={backspace} onstress={() => {}} />
			</div>
		{/if}
	{:else if result}
		<!-- Not a live region: Next takes the focus and is described by it -->
		<div class="told" id="{uid}-told">
			<p class="verdict" data-right={result.right}>
				<Icon name={result.right ? 'check' : 'x'} size={18} />
				{result.right ? m.alphabet.correct : m.alphabet.incorrect}
			</p>
			<p class="word" lang="uk">
				{#if result.right || !result.given}
					<Stressed text={word.word} />
				{:else}
					<span class="ui-sr-only">{word.word}</span>
					<span aria-hidden="true"
						>{#each marked(word, result.given) as { letter, ok }, i (i)}{#if ok}{letter}{:else}<mark>{letter}</mark>{/if}{/each}</span
					>
				{/if}
			</p>
			{#if !result.right}
				{#if result.given}<p class="given">{m.spelling.you} <s lang="uk">{result.given}</s></p>{/if}
				<p class="why">
					<Mixed text={m.spelling.rule[word.group]} />
					{#if word.hear}{m.spelling.related} <b lang="uk"><Stressed text={word.hear} /></b>.{/if}
				</p>
			{/if}
		</div>
		<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="{uid}-told" onclick={() => onnext(!result!.right)} {@attach focus}>
			{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
		</button>
	{/if}
</article>

<style>
	.ways {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}

	p {
		margin: 0;
	}

	.card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.9rem;
		padding: 1.25rem 1rem;
		text-align: center;
	}

	.ask,
	.given {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.hear {
		min-height: 2.75rem;
	}

	.hear :global(svg) {
		color: var(--play);
	}

	.meaning {
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	form {
		display: flex;
		/* With the text set large the button goes under the box, which was left three letters wide */
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: min(100%, 26rem);
	}

	form input {
		flex: 1 1 9rem;
		min-width: 0;
		min-height: 2.75rem;
		font-size: var(--text-lg);
	}

	.hint {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.hint:empty {
		display: none;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
	}

	.board {
		width: 100%;
	}

	.told {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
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

	.word {
		font-family: var(--font-headword);
		font-size: clamp(1.6rem, 9vw, 2.6rem);
		font-weight: 800;
		overflow-wrap: anywhere;
	}

	/* The letters missed: coloured, and underlined for those who do not see the colour */
	mark {
		background: none;
		color: var(--stress);
		text-decoration: underline;
		text-decoration-thickness: 0.08em;
		text-underline-offset: 0.12em;
	}

	.why {
		max-width: 34rem;
		color: var(--ink-2);
	}

	.why b {
		color: var(--ink);
		font-family: var(--font-headword);
		font-weight: 800;
	}

	.next {
		justify-content: center;
		min-width: min(70%, 14rem);
		min-height: 2.75rem;
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
