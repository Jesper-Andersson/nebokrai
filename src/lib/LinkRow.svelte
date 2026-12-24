<!-- A link with a line that says what it is: a whole row to press, with the name
     in bold and an arrow at its end. Written as a grey underlined name with grey
     text after it, as /read had until 2026-12-23, it "does not read as clickable"
     (the owner). For a list on a card; the card or list is the caller's. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { linkTo } from '#lib/link.ts';
	import Mixed from '#lib/Mixed.svelte';

	let { href, name, about }: { href: string; name: string; about: string } = $props();
</script>

<a href={linkTo(href)}>
	<span>
		<b>{name}</b>
		<span class="about"><Mixed text={about} /></span>
	</span>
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
	a > span {
		align-self: start;
		/* Large text on a phone: a long word breaks, or the arrow was cut off */
		min-width: 0;
		overflow-wrap: anywhere;
	}

	a :global(svg) {
		flex: none;
		color: var(--accent);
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
