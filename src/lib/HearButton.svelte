<!-- The button that plays a phrase or a word of a list (listening.svelte.ts).
     Not there when it cannot be heard in this browser. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { Listening } from '#lib/listening.svelte.ts';
	import type { Phrase } from '#lib/phrases.ts';
	import { useSettings } from '#lib/settings.ts';

	let { listening, phrase, label }: {
		listening: Listening;
		phrase: Phrase;
		/** The id of the element that shows the phrase. */
		label: string;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

{#if listening.heard.includes(phrase)}
	<button
		type="button"
		class={['ui-icon-btn', { sounding: listening.sounding === phrase.word }]}
		aria-label={listening.recorded(phrase.word) ? m.word.playRecording : m.word.playVoice}
		aria-describedby={label}
		onclick={() => listening.hear(phrase)}
	>
		<Icon name="speaker" size={18} />
	</button>
{/if}

<style>
	.sounding {
		background: var(--accent-soft);
		color: var(--accent);
	}
</style>
