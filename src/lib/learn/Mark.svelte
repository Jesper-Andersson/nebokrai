<!-- The small sign before the name of an exercise on /learn: a line icon, or a
     few letters where those say it better (АБВ for the alphabet). Which stands
     for what is in features.ts, MARKS. Decoration: the name beside it says it
     all, so a screen reader passes over it. By itself and in grey: in a tinted
     square, as until 2026-12-22, it made more of the icon than of the words. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { TEXT_MARKS, type Mark } from '#lib/learn/features.ts';

	let { mark }: { mark: Mark } = $props();
</script>

<span class="mark" aria-hidden="true">
	{#if mark === 'letters' || mark === 'digits' || mark === 'stress'}
		<span class={['letters', { one: mark === 'stress' }]} lang="uk">{TEXT_MARKS[mark]}</span>
	{:else}
		<Icon name={mark} size={20} />
	{/if}
</span>

<style>
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
		color: var(--ink-2);
	}

	.letters {
		font-family: var(--font-headword);
		font-size: 0.65rem;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	/* One letter has the room of three */
	.one {
		font-size: 1.15rem;
		line-height: 1;
	}

	/* In a narrow column, a phone's */
	@container (max-width: 34rem) {
		.mark {
			width: 1.5rem;
		}
	}
</style>
