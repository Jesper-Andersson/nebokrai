<!-- The foot of every page: the site's name as a dictionary entry of its own,
     three short lists of links under a heading each, and a last line with the
     credit, the sources, privacy and the other language. Its top edge is the
     horizon the site is named after, sky over land. -->
<script lang="ts">
	import { linkTo, pagePath } from '#lib/link.ts';
	import { EXTENSION_LIVE } from '#lib/extension.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { onMount } from 'svelte';
	import { applySetting, useSettings } from '#lib/settings.ts';
	import { hasUnseen } from '#lib/updates.ts';
	import Grammar from './Grammar.svelte';
	import Headword from './Headword.svelte';
	import LanguageLink from './LanguageLink.svelte';

	/** The id of the newest entry on /updates (+layout.server.ts) */
	let { newest }: { newest: string } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	// The dictionary has the word, so the name leads to its own page.
	const NAME = 'небокрай';
	const HEADWORD = 'небокра́й';

	// The invite to the community's Discord server. It has to be one that never
	// expires, or the button leads to "Invite invalid" a week later.
	const DISCORD = 'https://discord.gg/KFankcC5Tc';

	// Three lists of four. Until 2026-12-23 it was one row of eight links with
	// nothing to say which belonged together, and none of them led to a page for
	// learning. People come down here when they did not find a thing higher up
	// (https://www.nngroup.com/articles/footers/), so each kind of learning has
	// one page here; the whole list is on /learn and under every page in it.
	// "All words" is also how a search engine comes to the word pages from
	// anywhere. The site's own source, which its licence asks every copy to
	// offer, is linked from About and from Sources.
	const columns = $derived([
		{
			id: 'learn',
			title: m.nav.learn,
			links: [
				{ href: '/phrases', label: m.learn.features.name.phrases },
				{ href: '/alphabet', label: m.learn.features.name.alphabet },
				{ href: '/grammar/points', label: m.footer.grammar },
				{ href: '/read', label: m.learn.features.name.stories }
			]
		},
		{
			id: 'dictionary',
			title: m.nav.dictionary,
			links: [
				{ href: '/words', label: m.footer.words },
				{ href: '/common-words', label: m.learn.features.name.common },
				{ href: '/in-ukrainian', label: m.learn.features.name.which },
				...(EXTENSION_LIVE ? [{ href: '/extension', label: m.footer.extension }] : [])
			]
		},
		{
			id: 'site',
			title: m.footer.site,
			links: [
				{ href: '/about', label: m.footer.about },
				{ href: '/teachers', label: m.footer.teachers },
				{ href: '/updates', label: m.footer.updates },
				{ href: '/report', label: m.footer.report }
			]
		}
	]);

	// Something on /updates is newer than what this browser last saw there: its
	// link takes the accent colour until the page is opened. Never on a first
	// visit, when there is nothing to catch up on (hasUnseen).
	let unread = $derived(hasUnseen(settings.seen, newest));

	// A first visit: note the newest entry without showing anything, so that
	// the next thing added is the first one this visitor is told about.
	onMount(() => {
		if (settings.seen) return;
		applySetting('seen', newest);
		settings.seen = newest;
	});

	// /words is the current page on /words/п too
	const current = (href: string) => pagePath() === href || pagePath().startsWith(href + '/');
</script>

{#snippet to(href: string, label: string)}
	{#if href === '/updates' && unread}
		<a class="unread" href={linkTo(href)}>{label}<span class="ui-sr-only">{', '}{m.footer.updatesUnread}</span></a>
	{:else}
		<a href={linkTo(href)} aria-current={current(href) ? 'page' : undefined}>{label}</a>
	{/if}
{/snippet}

<footer>
	<div class="inner">
		<div class="name">
			<p class="entry">
				<Headword text={HEADWORD} size="sm" href={wordPath(NAME)} />
				<Grammar pos="noun" inline />
				<span class="gloss">{m.footer.nameGloss}</span>
			</p>
			<a class="ui-btn discord" href={DISCORD} rel="noopener">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path
					fill="currentColor"
					d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
				/>
			</svg>
				{m.footer.discord}
			</a>
		</div>

		<!-- The headings are not h2: they would end every page's outline with
		     three headings that are not about the page. Each names its list. -->
		<nav aria-label={m.footer.label}>
			{#each columns as column (column.id)}
				<div class="column {column.id}">
					<p class="title" id="footer-{column.id}">{column.title}</p>
					<ul aria-labelledby="footer-{column.id}">
						{#each column.links as link (link.href)}
							<li>{@render to(link.href, link.label)}</li>
						{/each}
					</ul>
				</div>
			{/each}
		</nav>

		<div class="last">
			<p>© 2026 Jesper Andersson · {m.footer.data}</p>
			<div class="small">
				{@render to('/sources', m.footer.sources)}
				{@render to('/about#how-made', m.footer.howMade)}
				{@render to('/privacy', m.footer.privacy)}
				<LanguageLink />
			</div>
		</div>
	</div>
</footer>

<style>
	/* Frosted like the header, so its small text reads over a background photo */
	footer {
		position: relative;
		background: var(--frame);
		backdrop-filter: blur(14px);
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The top edge: a plain hairline in the grey of every other border */
	footer::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 1px;
		background: var(--border);
	}

	.inner {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 1.5rem var(--gap-section);
		box-sizing: border-box;
		max-width: var(--frame-width);
		margin: 0 auto;
		padding: 1.5rem 1rem 0.6rem;
	}

	p {
		margin: 0;
	}

	.entry {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.1rem 0.55rem;
	}

	.gloss {
		color: var(--ink-2);
		font-size: 1rem;
	}

	nav {
		display: flex;
		gap: var(--gap-section);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.title {
		margin-bottom: 0.2rem;
		color: var(--ink);
		font-weight: 600;
	}

	/* Padding for a taller tap area. :global, as one of the links is
	   LanguageLink's own. */
	nav a,
	.small :global(a) {
		display: inline-block;
		padding-block: 0.25rem;
		color: var(--ink-2);
	}

	.last {
		display: flex;
		flex: 1 0 100%;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0 var(--gap-block);
		padding-top: 0.6rem;
		border-top: 1px solid var(--border);
	}

	.small {
		display: flex;
		flex-wrap: wrap;
		gap: 0 1.5rem;
	}

	/* The page being read has the header's gold line. Bold would make it look
	   like one more heading. */
	footer a[aria-current='page'] {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-decoration-color: var(--gold);
		text-underline-offset: 4px;
	}

	/* Something new on /updates: the accent colour and nothing more, the way
	   the header shows how many flashcards are due */
	nav a.unread {
		color: var(--accent);
	}

	/* The same line under whatever the pointer is on */
	@media (hover: hover) {
		nav a:hover,
		.small :global(a:hover) {
			color: var(--ink);
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-decoration-color: var(--gold);
			text-underline-offset: 4px;
		}
	}

	nav a:focus-visible,
	.small :global(a:focus-visible) {
		border-radius: var(--radius-sm);
	}

	/* The way out to the community: the one link here that leaves the site, so
	   it is a button and not one more word in a list. Smaller than a button
	   in a form. */
	.discord {
		margin-top: 0.75rem;
		padding: 0.3rem 0.7rem;
		color: var(--ink-2);
		text-decoration: none;
	}

	.discord svg {
		flex: none;
		width: 1rem;
		height: 1rem;
	}

	@media (hover: hover) {
		.discord:hover {
			color: var(--ink);
		}
	}

	/* On a phone only the pages about the site, two and two, as the owner asked
	   (2026-12-23): with all three lists the foot was 533px high, most of a
	   screen, where the row of links had been 253px. The pages for learning are
	   under Learn, in the header. The one list left stands right under the
	   site's name, so its heading is left out too. */
	@media (max-width: 600px) {
		.inner {
			row-gap: 0.75rem;
			padding-top: 1rem;
		}

		/* The button beside the name, not on a row of its own */
		.name {
			display: flex;
			flex: 1 0 100%;
			/* With large text the button goes under the name: in Ukrainian it
			   stood 8px past the screen's edge, and every page scrolled sideways */
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem 1rem;
		}

		.entry {
			flex: 1;
		}

		.discord {
			flex: none;
			margin-top: 0;
		}

		nav {
			flex: 1 0 100%;
		}

		.learn,
		.dictionary,
		.title {
			display: none;
		}

		.site {
			flex: 1;
		}

		/* Four links on one row at 390px; in Ukrainian the wider gap put the last on a row of its own */
		.small {
			column-gap: 1rem;
		}

		.site ul {
			display: grid;
			grid-template-columns: 1fr 1fr;
			column-gap: 1rem;
		}
	}

	@media (pointer: coarse) {
		nav a,
		.small :global(a) {
			padding-block: 0.45rem;
		}

		.discord {
			padding-block: 0.55rem;
		}
	}
</style>
