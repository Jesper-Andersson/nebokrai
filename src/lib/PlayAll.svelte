<!-- Plays a whole list, one after another with time to say each, and stops it
     (listening.svelte.ts). Not there when none of them can be heard. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import type { Listening } from '#lib/listening.svelte.ts';

	let { listening, play, stop }: { listening: Listening; play: string; stop: string } = $props();
</script>

{#if listening.heard.length}
	<button type="button" class="ui-btn" onclick={() => (listening.running ? listening.hush() : listening.playAll())}>
		<Icon name={listening.running ? 'stop' : 'play'} size={16} />
		{listening.running ? stop : play}
	</button>
{/if}

<style>
	button {
		min-height: 2.75rem;
	}
</style>
