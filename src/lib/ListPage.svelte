<!-- A sheet with a title, for pages that are lists of words (the commonest
     words, the words under a letter). Like TextPage, but as wide as a
     dictionary page, and its links are left to the lists: a column of six
     hundred words is not six hundred underlined links. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		title,
		/** For the browser tab and search results, when it says more than the heading: which page of several. */
		metaTitle = title,
		description,
		children
	}: { title: string; metaTitle?: string; description: string; children: Snippet } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<PageMeta title="{metaTitle} · {m.meta.site}" {description} />

<article class="ui-card">
	<h1 class="ui-title">{title}</h1>
	{@render children()}
</article>

<style>
	article {
		box-sizing: border-box;
		/* Leaves a 1rem gutter on each side of a narrow window */
		width: min(var(--frame-width), 100% - 2rem);
		margin: 1.5rem auto 2rem;
		padding: 1.5rem 1.75rem 1.75rem;
		line-height: 1.6;
	}

	h1 {
		margin-bottom: 0.75rem;
	}

	article :global(.lead) {
		margin: 0.5rem 0;
		font-size: var(--text-lg);
	}

	article :global(.muted) {
		margin: 0.5rem 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* A link in a sentence, as on a page of text */
	article :global(p a) {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	article :global(p a:hover) {
		color: var(--link-hover);
	}

	@media (max-width: 600px) {
		/* --sheet-pad is the side padding, which a row that scrolls sideways
		   (`ui-scroll-row`, app.css) gives back to reach the sheet's edges */
		article {
			--sheet-pad: 1.1rem;
			margin-top: 1rem;
			padding: 1.1rem var(--sheet-pad) 1.3rem;
		}

		/* As on a page of text (TextPage.svelte): no frame on a phone, except
		   over a background photo */
		:global(:root:not([data-bg])) article {
			--sheet-pad: 1rem;
			width: 100%;
			margin: 0.25rem 0 1.5rem;
			padding: 0.75rem var(--sheet-pad) 1rem;
			border: 0;
			border-radius: 0;
			background: none;
			box-shadow: none;
		}
	}
</style>
