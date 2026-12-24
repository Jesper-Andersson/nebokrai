<!-- /sound-and-spelling: listening to sentences, word stress, writing what is
     heard, and the page for those who grew up hearing Ukrainian, behind one
     link of /learn. -->
<script lang="ts">
	import { messagesFor } from '#lib/i18n.ts';
	import HubPage from '#lib/learn/HubPage.svelte';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<HubPage hub="sound" title={m.pageTitle['sound-and-spelling']} />
