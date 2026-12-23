<!-- A page's title, description and picture, as browsers, search results and link
     previews (the og: lines) show them. Every page has one. What is the same
     on all pages, such as the canonical address, is in routes/+layout.svelte.
     The strings come from `meta` in i18n.ts. -->
<script lang="ts">
	import { page } from '$app/state';
	import { pageLang, pagePath } from '#lib/link.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { SITE_PICTURE, picturePath } from '#lib/picture/address.ts';

	let { title, description }: { title: string; description: string } = $props();

	// A page that is not there has no picture of its own
	let picture = $derived(page.status === 200 ? picturePath(pagePath(), pageLang()) : SITE_PICTURE);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<!-- The picture a chat or a social network puts beside a link, with its full
	     address, because the networks do not resolve a relative one
	     (src/lib/picture/draw.ts draws it). The last line asks for it at full
	     width instead of as a thumbnail. -->
	<meta property="og:image" content={page.url.origin + picture} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={picture === SITE_PICTURE || pagePath() === '/' ? messagesFor(pageLang()).meta.picture : title} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
