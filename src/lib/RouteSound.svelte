<!-- One button that downloads the sound of the whole way through moving to
     Ukraine, for whoever is about to travel: opening ten pages one by one was
     the only way before 2026-12-27. The size is on the button, as what a
     download costs is for the visitor to weigh
     (https://web.dev/articles/offline-ux-design-guidelines). -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { routeSound as sound } from '#lib/route-sound.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang).offlinePhrases.sound);

	onMount(() => void sound.look());

	/** There was something to download: only then is its coming in told aloud. */
	let done = $derived(sound.left === 0 && !sound.working);
</script>

{#if sound.left !== null}
	<div class="sound">
		{#if !done}
			<!-- Not disabled while it works, or a keyboard would lose its place -->
			<button type="button" class="ui-btn" aria-disabled={sound.working} onclick={() => void sound.download()}>
				<Icon name="download" size={16} />
				{sound.working ? m.working(sound.total - sound.left, sound.total) : m.download(sound.mb)}
			</button>
			{#if sound.working}<progress max={sound.total} value={sound.total - sound.left} aria-hidden="true"></progress>{/if}
		{/if}
		<!-- The count is on the button and not read out at every file; how it ended is -->
		<p role="status">
			{#if done}<Icon name="check" size={16} /> <span>{m.done}</span>{:else if sound.failed}{m.failed}{/if}
		</p>
	</div>
{/if}

<style>
	.sound {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
	}

	.ui-btn {
		min-height: 2.75rem;
		font-variant-numeric: tabular-nums;
	}

	progress {
		width: 8rem;
		accent-color: var(--accent);
	}

	p {
		display: flex;
		gap: 0.4rem;
		margin: 0;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	p:empty {
		display: none;
	}

	p :global(svg) {
		flex: none;
		margin-top: 0.15rem;
	}
</style>
