<!-- /numbers/time: one of the pages of numbers (NumberSet.svelte), made anew for
     each, so that a round or a sound of one does not go on in the next -->
<script lang="ts">
	import NumberSet from '#lib/NumberSet.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<NumberSet id={data.id} sounds={data.sounds} />
{/key}
