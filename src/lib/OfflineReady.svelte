<!-- Says that this page and the others of /phrases/offline are now in the
     browser, once they are, and not before: whoever is about to travel relies on
     it. Asking for them to be kept is part of it. On /moving-to-ukraine, the
     page of those who need it most. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { version } from '$app/env';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import RouteSound from '#lib/RouteSound.svelte';
	import { askToKeep } from '#lib/keep-page.ts';
	import { phrasesKept } from '#lib/keep-phrases.ts';
	import { KEEP_PHRASES } from '#lib/offline.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let kept = $state(false);

	/** The service worker does not say when it is done. On 400 kbit/s it took 22 seconds. */
	const LOOK_MS = 2000;
	const LOOKS = 90;

	onMount(() => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let gone = false;
		async function look(left: number) {
			kept = await phrasesKept(version);
			if (!kept && left && !gone) timer = setTimeout(() => void look(left - 1), LOOK_MS);
		}
		void askToKeep(KEEP_PHRASES).catch(() => {});
		void look(LOOKS);
		return () => {
			gone = true;
			clearTimeout(timer);
		};
	});
</script>

<!-- Always in the page, so that its coming is read out -->
<p class={{ 'ui-sr-only': !kept }} role="status">
	{#if kept}<Icon name="check" size={16} /> <span>{m.offlinePhrases.kept}</span>{/if}
</p>
{#if kept}<RouteSound />{/if}

<style>
	p:not(:global(.ui-sr-only)) {
		display: flex;
		gap: 0.4rem;
		margin: 0;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	p :global(svg) {
		flex: none;
		margin-top: 0.15rem;
	}
</style>
