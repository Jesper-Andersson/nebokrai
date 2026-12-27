<!-- The saved words without a connection. The service worker keeps this page,
     asked for without cookies, and answers with it when /saved cannot be
     reached, as it does with /review/offline, whose notes hold here too. The
     words, their lists and their progress are the browser's own copy; what they
     mean was kept by src/lib/saved-kept.ts. It is for reading and finding:
     what changes the list, exports it or looks a word up needs a connection. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { takeSettings } from '#lib/offline-settings.ts';
	import { OFFLINE_SAVED } from '#lib/offline.ts';
	import { useSettings } from '#lib/settings.ts';
	import Saved from '../+page.svelte';

	const settings = useSettings();

	onMount(() => takeSettings(settings, OFFLINE_SAVED));

	// Every way out is a page loaded in full, as on /review/offline: the frame
	// round this one takes nobody to be signed in.
	beforeNavigate((navigation) => {
		if (navigation.willUnload || !navigation.to?.url) return;
		if (navigation.to.route.id === OFFLINE_SAVED) return;
		navigation.cancel();
		location.href = navigation.to.url.href;
	});
</script>

<Saved />
