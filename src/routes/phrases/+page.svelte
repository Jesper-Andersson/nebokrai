<!-- /phrases: the first group of the first phrases (PhraseGroup.svelte) -->
<script lang="ts">
	import PhraseGroup from '#lib/PhraseGroup.svelte';
	import { GROUP_IDS } from '#lib/phrases.ts';

	let { data } = $props();
</script>

<PhraseGroup id={GROUP_IDS[0]} sounds={data.sounds} />
