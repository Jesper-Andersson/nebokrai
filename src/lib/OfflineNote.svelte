<!-- Over a page kept for use without a connection (/review/offline,
     /phrases/offline): what works here, and the way back once there is one. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	let { icon, works, back, link, busy }: {
		icon: 'cards' | 'message';
		/** What is said without a connection. */
		works: string;
		/** The page this one stands in for, and what its link says once there is a connection. */
		back: string;
		link: string;
		/** Something is under way here that is not to be cut short; otherwise the page goes back by itself. */
		busy: boolean;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let online = $state(false);
	/** A link was followed: a connection that came back in that moment took the visitor here again instead. */
	let leaving = false;
	onMount(() => {
		online = navigator.onLine;
	});
</script>

<svelte:window
	onbeforeunload={() => (leaving = true)}
	onoffline={() => (online = false)}
	ononline={() => {
		online = true;
		if (!busy && !leaving) location.replace(back);
	}}
/>

<p class="note" role="status">
	<Icon name={icon} size={18} />
	<span>
		{#if online}
			{m.error.backOnline} <a href={back} data-sveltekit-reload>{link}</a>
		{:else}
			{works}
		{/if}
	</span>
</p>

<style>
	.note {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
		margin: 0;
		padding: 0.6rem 0.8rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		color: var(--ink-2);
		font-size: var(--text-sm);
		line-height: 1.45;
	}

	.note :global(svg) {
		flex: none;
		margin-top: 0.1rem;
	}

	a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
