<!-- What an address with nothing behind it shows, and a page that failed.
     Until 2026-12 this was SvelteKit's own page: "404" and "Not Found", in
     English whatever the language, with no way on but the header.

     A missing word is the common case (a link from elsewhere, an address
     typed by hand): its page offers the search for that word, which finds a
     near spelling or lets the reader ask for the word.

     A link followed without a connection can end here too, when the page's
     script cannot be fetched (a page with data from the server is asked for
     anew, and gets static/offline.html from the service worker). It said "Something went wrong" with no way to
     ask again; now it names the connection, and goes on when it is back. -->
<script lang="ts">
	import { linkTo, pagePath } from '#lib/link.ts';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { OFFLINE_PHRASES, standIn } from '#lib/offline.ts';
	import { reached } from '#lib/reached.ts';
	import { OFFLINE_REVIEW } from '#lib/review/offline.ts';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let missing = $derived(page.status === 404);
	/** The browser says there is no connection. That it says there is one proves nothing, so then the page says no more than that it failed. */
	let online = $state(true);
	let offline = $derived(!missing && !online);
	/** The flashcards are kept in this browser, and open without a connection. */
	let flashcards = $state(false);
	/** So are the phrases, which the installed app keeps from its first opening. */
	let phrases = $state(false);
	/** Asked again, and there is still no connection: said, or the button would seem to do nothing. */
	let stillOffline = $state(false);
	let trying = $state(false);

	onMount(() => {
		online = navigator.onLine;
		if (!('caches' in window)) return;
		// A page that is kept, reached by a link: asked for in full, the service worker answers with it
		const kept = !missing && !navigator.onLine && navigator.serviceWorker?.controller ? standIn(pagePath()) : null;
		if (kept) void caches.match(kept.page, { ignoreVary: true }).then((found) => found && location.reload()).catch(() => {});
		void caches.match(OFFLINE_REVIEW, { ignoreVary: true }).then((kept) => (flashcards = !!kept)).catch(() => {});
		void caches.match(OFFLINE_PHRASES, { ignoreVary: true }).then((kept) => (phrases = !!kept)).catch(() => {});
	});

	/**
	 * Ask for the page again, as a full load: the script it lacked is one the
	 * browser may remember as failed. Only once the site is reached, as a load
	 * that fails would lose even this page, with its header and its way to the
	 * flashcards.
	 */
	async function retry() {
		if (trying) return;
		trying = true;
		if (await reached(location.href)) return location.reload();
		trying = false;
		online = false;
		stillOffline = true;
	}

	// A browser says "online" as soon as there is a network, a moment before
	// anything gets through it: seen in the first try of this page
	async function onOnline() {
		if (!offline) return void (online = true);
		for (const wait of [0, 1000, 2000, 4000, 8000]) {
			await new Promise((done) => setTimeout(done, wait));
			if (trying || !navigator.onLine) return;
			if (await reached(location.href)) return location.reload();
		}
	}

	/** The word of /word/<word>, as it was asked for */
	let word = $derived.by(() => {
		const asked = /^\/word\/([^/]+)\/?$/.exec(pagePath())?.[1];
		if (!missing || !asked) return '';
		try {
			return decodeURIComponent(asked);
		} catch {
			return '';
		}
	});
</script>

<svelte:window ononline={onOnline} onoffline={() => (online = false)} />

<TextPage title={missing ? m.error.missingTitle : offline ? m.error.offlineTitle : m.error.failedTitle} description={m.error.description}>
	<p class="lead" role={missing ? undefined : 'status'}>
		{#if word}{m.error.noWord(word)}{:else if missing}{m.error.missing}{:else if offline}{#if stillOffline}{m.error.stillOffline}{' '}{/if}{m.error.offline}{:else}{m.error.failed}{/if}
	</p>
	<p class="ways">
		{#if word}
			<a class="ui-btn ui-btn-primary" href={linkTo(`/?q=${encodeURIComponent(word)}`)}>{m.error.searchFor(word)}</a>
		{/if}
		{#if !missing}
			<button type="button" class="ui-btn ui-btn-primary" aria-disabled={trying} onclick={retry}>{m.error.retry}</button>
		{/if}
		{#if offline && flashcards}
			<!-- A full page load: only then does the service worker answer with the kept page -->
			<a class="ui-btn" href={linkTo('/review')} data-sveltekit-reload>{m.error.toFlashcards}</a>
		{/if}
		{#if offline && phrases}
			<a class="ui-btn" href={linkTo(OFFLINE_PHRASES)} data-sveltekit-reload>{m.offlinePhrases.title}</a>
		{/if}
		<a class="ui-btn" class:ui-btn-primary={missing && !word} href={linkTo('/')}>{m.error.toDictionary}</a>
		<a class="ui-btn" href={linkTo('/learn')}>{m.error.toLearn}</a>
	</p>
	{#if !missing && !offline}
		<p class="muted"><a href={linkTo('/report')}>{m.error.report}</a></p>
	{/if}
</TextPage>

<style>
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline);
		margin-top: var(--gap-stack);
	}

	/* Buttons, not links in a sentence: the sheet's underline and reading
	   face are for the latter */
	.ways a,
	.ways button {
		font-family: var(--font-text);
		text-decoration: none;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.muted a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
