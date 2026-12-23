<!-- The English under an example sentence. With "Hide translations" on (the
     default) it is blurred, so the learner reads the Ukrainian first; a press
     shows it, and another press blurs it again. With the setting off it is
     plain text, as it always was.

       Дайте, будь ласка, склянку води.
       ░░░░░ ░░░░ ░░ ░ ░░░░░ ░░ ░░░░░░      → Please give me a glass of water.

     Until a visitor has pressed one, the first blurred line of a page carries
     the words "Show the English" on it: a child on a phone took the grey
     smear under the word of the day for a fault (2026-12), since the tooltip
     that says what it is never shows without a pointer. Only the first
     (reveal-hint.svelte.ts): on every line, the word of the day said it four
     times. After the first press the words are gone for good
     (settings.revealed). Under that first one stands a way to have them all
     shown from then on: the setting is in a menu nothing here points to.

     Until it is shown, a screen reader hears "Show the English" rather than
     the translation, as the eye sees only the blur. The word of the day's
     meanings use it too, in the ink of the meanings (`muted={false}`). -->
<script lang="ts">
	import { tick } from 'svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useRevealHint } from '#lib/reveal-hint.svelte.ts';
	import { applySetting, useSettings } from '#lib/settings.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';

	let { text, muted = true }: { text: string; muted?: boolean } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let shown = $state(false);
	const first = useRevealHint();
	const toaster = useToasts();
	/** This is the first one the visitor ever pressed. */
	let offer = $state(false);
	let plain = $state<HTMLElement>();

	function press() {
		shown = !shown;
		if (settings.revealed === 'off') {
			settings.revealed = 'on';
			applySetting('revealed', 'on');
			offer = true;
		}
	}

	function hide(on: boolean) {
		settings.blur = on ? 'on' : 'off';
		applySetting('blur', settings.blur);
	}

	async function always() {
		hide(false);
		offer = false;
		toaster.addToast({ closeDelay: UNDO_DELAY, data: { title: m.word.alwaysShown, undo: () => hide(true) } });
		// The button is gone: a keyboard goes on from the line it stood under
		await tick();
		if (!plain) return;
		plain.tabIndex = -1;
		plain.focus();
	}
</script>

{#if settings.blur === 'on'}
	<button
		type="button"
		class="en reveal"
		class:muted
		class:shown
		aria-pressed={shown}
		aria-label={shown ? undefined : m.word.reveal}
		title={shown ? undefined : m.word.reveal}
		onclick={press}
		><span class="text" lang="en">{text}</span>{#if settings.revealed === 'off' && !shown && first()}<span class="hint" aria-hidden="true">{m.word.reveal}</span>{/if}</button
	>
	{#if offer && shown}<button type="button" class="always" onclick={always}>{m.word.always}</button>{/if}
{:else}
	<span class="en" class:muted lang="en" bind:this={plain}>{text}</span>
{/if}

<style>
	/* A button's own colour is the system's, not the text's around it */
	.en {
		display: block;
		color: inherit;
	}

	.muted {
		color: var(--muted);
	}

	/* Laid out as the plain line would be: same place, same wrapping */
	.reveal {
		position: relative;
		/* Room for the words on a meaning of one short word */
		min-width: min(100%, 11rem);
		/* A finger's target: a meaning's line on a card is 21.6px */
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	/* Blurred past reading, but its length still shows a line is there */
	.reveal .text {
		filter: blur(5px);
		user-select: none;
		transition: filter var(--duration);
	}

	@media (hover: hover) {
		.reveal:not(.shown):hover .text {
			filter: blur(4px);
		}
	}

	.reveal.shown .text {
		filter: none;
		user-select: text;
	}

	/* Focus is sent here, it is not a control */
	span.en:focus {
		outline: none;
	}

	.always {
		display: block;
		min-height: 24px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font-family: var(--font-text);
		font-size: var(--text-xs);
		font-style: normal;
		font-weight: 600;
		text-align: left;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}

	/* What the blur is, said on it, at the start of the line */
	.hint {
		position: absolute;
		top: 50%;
		left: 0;
		translate: 0 -50%;
		padding: 0.05rem 0.55rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--raised);
		color: var(--ink-2);
		font-family: var(--font-text);
		font-size: var(--text-xs);
		font-style: normal;
		font-weight: 600;
		white-space: nowrap;
	}
</style>
