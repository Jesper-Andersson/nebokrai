<!-- Finding the keys, on /typing: ten short words to copy, one at a time.

             1 of 10
             ї ж а          the letters typed so far in green, the next underlined
             food
       [ ї              ]  [Next]
       (⌨ Keyboard)
       й ц у к е …         the key to press is marked

     The on-screen keyboard reads a computer's own keys by their place, so a
     visitor with an English keyboard types Ukrainian here at once. Put away, it
     leaves the field to the keyboard the visitor has just added, a phone's too:
     a way to see that it works.

     Next has to be pressed: emptying the field by itself, in the middle of a
     word that a phone's keyboard is still composing, puts the old letters back. -->
<script lang="ts">
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { useSettings } from '#lib/settings.ts';
	import { tick } from 'svelte';
	import { changeAtCaret, erased, typedOver } from '#lib/type-at-caret.ts';
	import { TYPING_WORDS, nextStep } from './words.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	const uid = $props.id();

	let at = $state(0);
	let typed = $state('');
	let keyboard = $state(true);
	let field: HTMLInputElement | undefined = $state();

	let word = $derived(TYPING_WORDS[at]);
	let step = $derived(word ? nextStep(word.word, typed) : null);
	let letters = $derived(word ? [...word.word.replaceAll('\u0301', '')] : []);

	const insert = (text: string) =>
		changeAtCaret(field, typed, (now, start, end) => typedOver(now, start, end, text), (now) => (typed = now));
	const backspace = () => changeAtCaret(field, typed, erased, (now) => (typed = now));

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (step?.kind !== 'right') return;
		at += 1;
		typed = '';
		field?.focus({ preventScroll: true });
	}

	function toggle() {
		keyboard = !keyboard;
		field?.focus({ preventScroll: true });
	}

	/** The button pressed is gone, so the field takes the focus. */
	async function restart() {
		at = 0;
		typed = '';
		await tick();
		field?.focus({ preventScroll: true });
	}
</script>

<div class="round">
	{#if word && step}
		<p class="count">{m.alphabet.count(at + 1, TYPING_WORDS.length)}</p>
		<p class="word" lang="uk" id="{uid}-word">
			<span class="ui-sr-only">{letters.join('')}</span>
			<span aria-hidden="true"
				>{#each letters as letter, i (i)}<span class={{ done: i < step.done, next: i === step.done }}>{letter}</span>{/each}</span
			>
		</p>
		<p class="means" lang="en" id="{uid}-means">{word.means}</p>
		<form onsubmit={submit}>
			<input
				bind:this={field}
				bind:value={typed}
				class="ui-field"
				type="text"
				lang="uk"
				aria-label={m.typing.field}
				aria-describedby="{uid}-word {uid}-means"
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				maxlength="40"
				inputmode={keyboard ? 'none' : undefined}
			/>
			<button type="submit" class="ui-btn ui-btn-primary" disabled={step.kind !== 'right'}>{m.alphabet.next}</button>
		</form>
		<!-- The focus stays in the field from one word to the next, so a screen
		     reader would not say that the word above has changed -->
		<p class="told" role="status">
			{#if step.kind === 'delete'}{m.typing.wrong}{:else if step.kind === 'right'}{m.typing.right}{:else if at && !typed}
				<span class="ui-sr-only">
					{m.alphabet.count(at + 1, TYPING_WORDS.length)}: <span lang="uk">{letters.join('')}</span>, <span lang="en">{word.means}</span>
				</span>
			{/if}
		</p>
		<button type="button" class="ui-btn" aria-expanded={keyboard} aria-controls="{uid}-keyboard" title={m.keyboard.toggle} onclick={toggle}>
			<Icon name="keyboard" size={20} />
			{m.practice.keyboard}
		</button>
		{#if keyboard}
			<div class="board">
				<UkrainianKeyboard
					id="{uid}-keyboard"
					input={field}
					next={step.kind === 'letter' ? step.letter : step.kind === 'delete' ? 'backspace' : undefined}
					oninsert={insert}
					onbackspace={backspace}
					onstress={() => {}}
				/>
			</div>
		{/if}
	{:else}
		<h3 tabindex="-1" {@attach (heading) => heading.focus()}>{m.typing.done}</h3>
		<ul>
			{#each TYPING_WORDS as each (each.word)}
				<li><Headword text={each.word} size="sm" href={wordPath(plain(each.word))} /> <span class="means" lang="en">{each.means}</span></li>
			{/each}
		</ul>
		<button type="button" class="ui-btn" onclick={restart}>{m.alphabet.again}</button>
	{/if}
</div>

<style>
	.round {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.7rem;
		margin: 1rem 0;
		padding: 1rem 0 0;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		text-align: center;
		overflow: hidden;
	}

	.round p,
	h3,
	ul {
		margin: 0;
		font-family: var(--font-text);
	}

	.count,
	.means {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.word {
		font-size: 2.2rem;
		font-weight: 800;
		line-height: 1.2;
	}

	.round .word {
		font-family: var(--font-headword);
	}

	.done {
		color: var(--right);
	}

	.next {
		text-decoration: underline;
		text-decoration-thickness: 3px;
		text-underline-offset: 6px;
	}

	form {
		display: flex;
		/* With the text set large the button goes under the box, which was left three letters wide */
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		box-sizing: border-box;
		width: min(100%, 24rem);
		padding: 0 1rem;
	}

	input {
		flex: 1 1 9rem;
		min-width: 0;
		min-height: 2.75rem;
		font-size: var(--text-lg);
	}

	/* Keeps its line when empty, so the keyboard does not jump under a finger */
	.told {
		min-height: 1.5em;
		padding: 0 1rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.board {
		width: 100%;
	}

	/* Focused by the page, not by the reader's Tab */
	h3:focus {
		outline: none;
	}

	ul {
		display: grid;
		gap: 0.4rem;
		padding: 0;
		list-style: none;
	}

	/* The keyboard fills the foot of the card; without it the last button needs room */
	.round > :global(.ui-btn:last-child) {
		margin-bottom: 1rem;
	}
</style>
