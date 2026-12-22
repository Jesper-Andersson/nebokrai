<!-- /dialogues/cafe: one dialogue (Dialogue.svelte), made anew for each, so
     that a round or a voice of one does not go on in the next -->
<script lang="ts">
	import Dialogue from '#lib/Dialogue.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<Dialogue id={data.id} />
{/key}
