<!-- Over the flashcards on /review/offline: that they work without a
     connection, where the answers go, and the way back once there is one. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	/** `busy`: a round is under way, which is not to be cut short; `account`: the cards are an account's. */
	let { busy, account }: { busy: boolean; account: boolean } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang).review.offline);
	let back = $derived(linkTo(`/review${page.url.search}`));

	let online = $state(false);
	onMount(() => {
		online = navigator.onLine;
	});
</script>

<svelte:window
	onoffline={() => (online = false)}
	ononline={() => {
		online = true;
		if (!busy) location.replace(back);
	}}
/>

<p class="note" role="status">
	<Icon name="cards" size={18} />
	<span>
		{#if online}
			{m.back} <a href={back} data-sveltekit-reload>{account ? m.send : m.open}</a>
		{:else}
			{m.works} {account ? m.later : m.here}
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
