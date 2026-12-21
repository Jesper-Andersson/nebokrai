<!-- /phrases/thanks: one group of the first phrases (PhraseGroup.svelte), made
     anew for each, so that a round or a sound of one does not go on in the next -->
<script lang="ts">
	import PhraseGroup from '#lib/PhraseGroup.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<PhraseGroup id={data.id} sounds={data.sounds} />
{/key}
