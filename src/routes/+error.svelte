<!-- What an address with nothing behind it shows, and a page that failed.
     Until 2026-12 this was SvelteKit's own page: "404" and "Not Found", in
     English whatever the language, with no way on but the header.

     A missing word is the common case (a link from elsewhere, an address
     typed by hand): its page offers the search for that word, which finds a
     near spelling or lets the reader ask for the word. -->
<script lang="ts">
	import { page } from '$app/state';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let missing = $derived(page.status === 404);
	/** The word of /word/<word>, as it was asked for */
	let word = $derived.by(() => {
		const asked = /^\/word\/([^/]+)\/?$/.exec(page.url.pathname)?.[1];
		if (!missing || !asked) return '';
		try {
			return decodeURIComponent(asked);
		} catch {
			return '';
		}
	});
</script>

<TextPage title={missing ? m.error.missingTitle : m.error.failedTitle} description={m.error.description}>
	<p class="lead">
		{#if word}{m.error.noWord(word)}{:else if missing}{m.error.missing}{:else}{m.error.failed}{/if}
	</p>
	<p class="ways">
		{#if word}
			<a class="ui-btn ui-btn-primary" href="/?q={encodeURIComponent(word)}">{m.error.searchFor(word)}</a>
		{/if}
		<a class="ui-btn" class:ui-btn-primary={!word} href="/">{m.error.toDictionary}</a>
		<a class="ui-btn" href="/learn">{m.error.toLearn}</a>
	</p>
	{#if !missing}
		<p class="muted"><a href="/report">{m.error.report}</a></p>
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
	.ways a {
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
