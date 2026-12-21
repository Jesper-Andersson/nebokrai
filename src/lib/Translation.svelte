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
     (settings.revealed).

     Until it is shown, a screen reader hears "Show the English" rather than
     the translation, as the eye sees only the blur. The word of the day's
     meanings use it too, in the ink of the meanings (`muted={false}`). -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import { useRevealHint } from '#lib/reveal-hint.svelte.ts';
	import { applySetting, useSettings } from '#lib/settings.ts';

	let { text, muted = true }: { text: string; muted?: boolean } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let shown = $state(false);
	const first = useRevealHint();

	function press() {
		shown = !shown;
		if (settings.revealed === 'off') {
			settings.revealed = 'on';
			applySetting('revealed', 'on');
		}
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
{:else}
	<span class="en" class:muted lang="en">{text}</span>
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
