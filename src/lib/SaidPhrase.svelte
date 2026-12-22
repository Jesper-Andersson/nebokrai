<!-- The phrase or word as the answer of a round said from memory (SayRound.svelte) -->
<script lang="ts">
	import HearButton from '#lib/HearButton.svelte';
	import Headword from '#lib/Headword.svelte';
	import { latin } from '#lib/latin.ts';
	import type { Listening } from '#lib/listening.svelte.ts';
	import type { Phrase } from '#lib/phrases.ts';
	import { useSettings } from '#lib/settings.ts';

	let { listening, phrase, label }: { listening: Listening; phrase: Phrase; label: string } = $props();

	const settings = useSettings();
</script>

<div class="own">
	<span class="line"><span id={label}><Headword text={phrase.text} /></span> <HearButton {listening} {phrase} {label} /></span>
	{#if settings.roman === 'on'}<span class="roman">{latin(phrase.text)}</span>{/if}
</div>

<style>
	.own {
		display: grid;
		justify-items: center;
		gap: 0.2rem;
		text-align: center;
	}

	.line {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.roman {
		color: var(--muted);
		font-size: var(--text-sm);
	}
</style>
