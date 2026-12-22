<!-- The flashcards without a connection. The service worker keeps this page,
     asked for without cookies, and answers with it when /review cannot be
     reached (src/service-worker/index.ts). So it comes signed out and in
     the system's theme, whoever opens it, and here it takes the settings from
     the browser. The language is in its address, as on every page. The cards are the ones /review shows, from
     what is kept in the browser (src/lib/review/kept.ts); the answers go to
     the account from the next page opened with a connection. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { OFFLINE_REVIEW } from '#lib/review/offline.ts';
	import { localPath } from '#lib/address.ts';
	import { applySetting, readSettings, useSettings } from '#lib/settings.ts';
	import Review from '../+page.svelte';

	const settings = useSettings();

	onMount(() => {
		const cookies = new Map(document.cookie.split('; ').map((pair) => {
			const at = pair.indexOf('=');
			return [pair.slice(0, at), pair.slice(at + 1)] as const;
		}));
		// Opened at the bare address by someone who reads the site in Ukrainian
		// (offline.html's link): the Ukrainian page is kept beside this one.
		if (cookies.get('lang') === 'uk' && settings.lang === 'en') return location.replace(localPath(OFFLINE_REVIEW + location.search, 'uk'));
		const { lang, ...own } = readSettings((name) => cookies.get(name), settings.lang);
		Object.assign(settings, own);
		// Those that <html> shows as well
		for (const name of ['theme', 'background', 'font'] as const) {
			if (cookies.has(name === 'background' ? 'bg' : name)) applySetting(name, own[name]);
		}
	});

	// Every way out is a page loaded in full. The frame round this one takes
	// nobody to be signed in and sends nothing, and would go on so on the next
	// page, connected or not.
	beforeNavigate((navigation) => {
		if (navigation.willUnload || !navigation.to?.url) return;
		if (navigation.to.route.id === OFFLINE_REVIEW) return;
		navigation.cancel();
		location.href = navigation.to.url.href;
	});
</script>

<Review />
