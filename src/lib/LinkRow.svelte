<!-- A link with a line that says what it is: a whole row to press, with the name
     in bold and an arrow at its end. Written as a grey underlined name with grey
     text after it, as /read had until 2026-12-23, it "does not read as clickable"
     (the owner). For a list on a card (LinkRows.svelte), or a card of the caller's. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import { linkTo } from '#lib/link.ts';
	import Mixed from '#lib/Mixed.svelte';

	let { href, name, about, title, done, note, noteLang, due, end }: {
		href: string;
		name?: string;
		about?: string;
		/** The name, where it is more than plain text: a poem's, with its stress marks. */
		title?: Snippet;
		/** Practised: a tick after the name, in words for a screen reader. */
		done?: string;
		/** A line of plain text before `about` */
		note?: string;
		noteLang?: string;
		/** A line in bold: practise again */
		due?: string;
		/** What stands before the arrow: a result */
		end?: Snippet;
	} = $props();
</script>

<a href={linkTo(href)}>
	<span>
		<b>{#if title}{@render title()}{:else}{name}{/if}</b>
		{#if done}<Icon name="check" size={16} /><span class="ui-sr-only">, {done}</span>{/if}
		{#if note}<span class="about" lang={noteLang}>{note}</span>{/if}
		{#if about}<span class="about"><Mixed text={about} /></span>{/if}
		{#if due}<span class="about due">{due}</span>{/if}
	</span>
	{#if end}<span class="end">{@render end()}</span>{/if}
	<Icon name="chevron-right" size={18} />
</a>

<style>
	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.9rem 1.25rem;
		color: var(--ink);
		text-decoration: none;
	}

	/* Side by side on /read, a name with one line under it stood lower than its
	   neighbours with two: the words begin at the top, the arrow is in the middle */
	a > span:first-child {
		flex: 1;
		align-self: start;
		/* Large text on a phone: a long word breaks, or the arrow was cut off */
		min-width: 0;
		overflow-wrap: anywhere;
	}

	a > :global(svg) {
		flex: none;
		color: var(--accent);
	}

	/* The tick */
	a > span:first-child > :global(svg) {
		vertical-align: -0.15em;
	}

	.end {
		flex: none;
	}

	/* Inside the card, whose edge would cut it */
	a:focus-visible {
		outline-offset: -3px;
	}

	.about {
		display: block;
		color: var(--ink-2);
		font-size: var(--text-sm);
		line-height: 1.4;
	}

	.due {
		color: var(--ink);
		font-weight: 700;
	}

	@media (hover: hover) {
		a:hover b {
			color: var(--accent);
		}
	}

	@media (max-width: 640px) {
		a {
			padding: 0.8rem 1rem;
		}
	}
</style>
