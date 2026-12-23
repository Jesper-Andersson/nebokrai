<!-- /check/everyday: the check of one stage of the path (check/check.ts), made
     anew for each, so that a check of one does not go on in the next -->
<script lang="ts">
	import StageCheck from '#lib/StageCheck.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<StageCheck id={data.id} />
{/key}
