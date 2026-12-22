<!-- /topics/cafe: the words of one topic (WordTopic.svelte), made anew for each,
     so that a round or a sound of one does not go on in the next -->
<script lang="ts">
	import WordTopic from '#lib/WordTopic.svelte';

	let { data } = $props();
</script>

{#key data.id}
	<WordTopic id={data.id} sounds={data.sounds} />
{/key}
