<!-- /read/<story>: one story (Story.svelte), made anew for each. "Next story"
     kept the page in place, and with it the player: the first story went on
     being read over the second -->
<script lang="ts">
	import Story from '#lib/Story.svelte';

	let { data } = $props();
</script>

{#key data.text.slug}
	<Story text={data.text} next={data.next} series={data.series} notes={data.notes} meanings={data.meanings} />
{/key}
