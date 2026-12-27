<!-- One button that downloads the sound of the whole way through moving to
     Ukraine, for whoever is about to travel: opening ten pages one by one was
     the only way before 2026-12-27. The size is on the button, as what a
     download costs is for the visitor to weigh
     (https://web.dev/articles/offline-ux-design-guidelines). -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { routeSound as sound } from '#lib/route-sound.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang).offlinePhrases.sound);

	onMount(() => void sound.look());

	let done = $derived(sound.left === 0 && !sound.working);

	let said = $state<HTMLElement>();
	/** The button is gone once all is here: a keyboard goes on from what is said in its place. */
	async function download(event: MouseEvent) {
		const button = event.currentTarget;
		await sound.download();
		const had = document.activeElement === button || document.activeElement === document.body;
		await tick();
		if (done && had) said?.focus({ preventScroll: true });
	}
</script>

{#if sound.left !== null}
	<div class="sound">
		{#if !done}
			<!-- Not disabled while it works, or a keyboard would lose its place -->
			<button type="button" class="ui-btn" aria-disabled={sound.working} onclick={download}>
				<Icon name="download" size={16} />
				{sound.working ? m.working(sound.total - sound.left, sound.total) : m.download(sound.mb)}
			</button>
			{#if sound.working}<progress max={sound.total} value={sound.total - sound.left} aria-hidden="true"></progress>{/if}
		{/if}
		<!-- The count is on the button and not read out at every file; how it ended is -->
		<p bind:this={said} class={{ 'ui-sr-only': !done && !sound.failed }} role="status" tabindex="-1">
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

	p:focus {
		outline: none;
	}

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
