<!-- The bar that plays a whole text, held under the header while the text
     scrolls (part-player.svelte.ts):

       [▶  Page 3 of 11 · Read by Oksana Duchak ─ 1×  |  Listen first ○  English ○]

     The switches are given to it. Without a sound to play they are all there is,
     and it is no bar. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { PartPlayer } from '#lib/part-player.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let { player, where, by = '', children }: {
		player: PartPlayer;
		/** "Page 3 of 11" */
		where: string;
		/** "Read by Oksana Duchak", where a person does. */
		by?: string;
		/** The switches. */
		children: Snippet;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let label = $derived(player.playing ? m.read.pause : m.read.play);

	/** The site header's height, which the bar stands under. */
	let header = $state(0);
	onMount(() => {
		const bar = document.querySelector('header');
		const measure = () => (header = bar?.getBoundingClientRect().height ?? 0);
		measure();
		const watch = new ResizeObserver(measure);
		if (bar) watch.observe(bar);
		return () => watch.disconnect();
	});
</script>

<div class="player no-print" class:bare={!player.ready} style:top="{header}px">
	{#if player.ready}
		<button type="button" class="round" onclick={() => player.toggle()} aria-label={label} title={label}>
			<Icon name={player.playing ? 'stop' : 'play'} size={18} filled />
		</button>
		<span class="where">
			<b>{where}</b>
			{#if by}<span class="by">{by}</span>{/if}
		</span>
		<span class="track" aria-hidden="true"><span style:width="{player.progress * 100}%"></span></span>
		<button type="button" class="speed" onclick={() => player.nextSpeed()} title={m.read.speed} aria-label="{m.read.speed}: {player.speed}×">{player.speed}×</button>
		<span class="divider" aria-hidden="true"></span>
	{/if}
	<div class="switches">{@render children()}</div>
</div>

<style>
	.player {
		position: sticky;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: var(--gap-stack);
		padding: var(--gap-inline) var(--gap-stack);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--panel);
		margin-bottom: var(--gap-inline);
	}

	/* No recordings on the site yet: the switches alone, no bar */
	.player.bare {
		position: static;
		padding: 0;
		border: 0;
		background: none;
	}

	.round {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: var(--radius-pill);
		background: var(--accent);
		color: var(--bg);
		cursor: pointer;
	}

	.where {
		display: flex;
		flex-direction: column;
		font-size: var(--text-sm);
	}

	.by {
		color: var(--muted);
	}

	.track {
		flex: 1;
		min-width: 3rem;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
		overflow: hidden;
	}

	.track span {
		display: block;
		height: 100%;
		background: var(--accent);
	}

	.speed {
		min-width: 24px;
		min-height: 24px;
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.divider {
		width: 1px;
		align-self: stretch;
		background: var(--border);
	}

	/* Together, so that on a phone they go to a row of their own */
	.switches {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline) var(--gap-stack);
		margin-left: auto;
	}

	@media (max-width: 760px) {
		.player {
			flex-wrap: wrap;
			gap: var(--gap-inline);
		}

		/* One row of buttons, the track under it; who reads is in the credits */
		.track {
			flex-basis: 100%;
			order: 9;
		}

		.by {
			display: none;
		}

		.divider {
			display: none;
		}
	}
</style>
