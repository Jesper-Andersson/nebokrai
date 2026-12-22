<!-- /moving-to-ukraine/taxi: understanding the replies in one situation
     (Replies.svelte), made anew for each, so that a round of one does not go on
     in the next -->
<script lang="ts">
	import Replies from '#lib/Replies.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<Replies id={data.id} />
{/key}
