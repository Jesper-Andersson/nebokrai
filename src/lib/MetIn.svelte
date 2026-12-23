<!-- The line of the site's own texts that a word was saved from, on the back of
     its flashcard (met.ts), with the way back to that text:

       Де́рево дрімало́ під сні́гом.
       You met it in Сни дерева -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import type { Met } from '#lib/met.ts';
	import { useSettings } from '#lib/settings.ts';

	let { met }: { met: Met } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let end = $derived(met.start + met.length);
</script>

<p class="met">
	<span lang="uk">{met.uk.slice(0, met.start)}<b>{met.uk.slice(met.start, end)}</b>{met.uk.slice(end)}</span>
	{#if met.en}<span class="muted" lang="en">{met.en}</span>{/if}
	<span class="muted from">{m.review.metIn} <a href={linkTo(met.path)} lang="uk">{met.title.replaceAll('\u0301', '')}</a></span>
</p>

<style>
	.met {
		display: grid;
		gap: 0.15rem;
		justify-self: stretch;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}

	/* As the card marks its word in the sentence above */
	.met b {
		text-decoration: underline 1px var(--stress);
		text-underline-offset: 0.2em;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* Tall enough to press */
	.from {
		line-height: 1.75;
	}

	.from a {
		display: inline-block;
		min-height: 24px;
	}
</style>
