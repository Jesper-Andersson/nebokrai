<!-- Plays one page of a story or one paragraph of a text, and stops it
     (part-player.svelte.ts). Not there when the text has no sound. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import type { PartPlayer } from '#lib/part-player.svelte.ts';

	let { player, index, play, stop }: { player: PartPlayer; index: number; play: string; stop: string } = $props();

	let playing = $derived(player.isPlaying(index));
	let label = $derived(playing ? stop : play);
</script>

{#if player.ready}
	<button type="button" class={['ui-icon-btn part-play', { playing }]} onclick={() => player.toggle(index)} aria-label={label} title={label}>
		<Icon name={playing ? 'stop' : 'play'} size={14} filled />
	</button>
{/if}

<style>
	button {
		flex: none;
		width: 2rem;
		color: var(--muted);
	}

	.playing {
		color: var(--accent);
	}
</style>
