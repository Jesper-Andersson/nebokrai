<!-- A card of rows that open pages (LinkRow.svelte), a line between them. -->
<script lang="ts" generics="Item">
	import type { Snippet } from 'svelte';

	let { items, row }: { items: readonly Item[]; row: Snippet<[Item]> } = $props();
</script>

<ul class="ui-card">
	{#each items as item (item)}
		<li>{@render row(item)}</li>
	{/each}
</ul>

<style>
	ul {
		margin: 0;
		padding: 0;
		overflow: hidden;
		list-style: none;
	}

	li + li {
		border-top: 1px solid var(--border);
	}
</style>
