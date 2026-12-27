<!-- Over a page kept for use without a connection (/review/offline,
     /saved/offline, /phrases/offline): what works here, and the way back once there is one. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { ASK_AGAIN_MS, reached } from '#lib/reached.ts';
	import { useSettings } from '#lib/settings.ts';

	let { icon, works, back, link, busy, online = $bindable(false) }: {
		icon: 'cards' | 'message' | 'bookmark';
		/** What is said without a connection. */
		works: string;
		/** The page this one stands in for, and what its link says once there is a connection. */
		back: string;
		link: string;
		/** Something is under way here that is not to be cut short; otherwise the page goes back by itself. */
		busy: boolean;
		/**
		 * The site has answered. The browser's own word for it is not enough: on a
		 * network without internet the note said "You are online again", and its link
		 * led back to this page. So the site is asked, and asked again while it does not
		 * answer, as no event tells of someone logging in to a café's wifi.
		 */
		online?: boolean;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** A link was followed: a connection that came back in that moment took the visitor here again instead. */
	let leaving = false;
	/** Each look begun ends the one before it. */
	let look = 0;

	/** `then`: what to do once the site answers. */
	async function watch(then: () => void = () => {}) {
		const mine = ++look;
		for (let tries = 0; navigator.onLine; tries++) {
			// A page nobody looks at asks nothing; it is looked at again when they come back
			if (document.hidden) return;
			const answers = await reached('/favicon.ico');
			if (mine !== look) return;
			if (answers) {
				online = true;
				return then();
			}
			await new Promise((done) => setTimeout(done, ASK_AGAIN_MS[Math.min(tries, ASK_AGAIN_MS.length - 1)]));
			if (mine !== look) return;
		}
	}

	const goBack = () => {
		if (!busy && !leaving) location.replace(back);
	};

	onMount(() => {
		void watch();
		return () => void look++;
	});
</script>

<svelte:window
	onbeforeunload={() => (leaving = true)}
	onoffline={() => {
		look++;
		online = false;
	}}
	ononline={() => void watch(goBack)}
/>
<svelte:document
	onvisibilitychange={() => {
		if (!document.hidden && !online) void watch(goBack);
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
