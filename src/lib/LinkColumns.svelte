<!-- Links that are only a name, in straight columns of three, two on a phone.
     As chips, each as wide as its name, twelve topics were "hard to parse at a
     glance" (the owner, 2026-12-24); so were the underlined names that ended
     where they liked under a dialogue. Under a row of a card (HubPage.svelte),
     or a card of its own. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { linkTo } from '#lib/link.ts';

	interface Link {
		href: string;
		name: string;
		/** Practised: the tick beside the name, in words. */
		done?: string;
		/** The page it stands on */
		current?: boolean;
	}

	let { links, card = false, label, labelledby }: {
		links: readonly Link[];
		card?: boolean;
		label?: string;
		labelledby?: string;
	} = $props();
</script>

<div class={{ 'ui-card': card }}>
	<ul aria-label={label} aria-labelledby={labelledby}>
		{#each links as { href, name, done, current } (href)}
			<li>
				<a href={linkTo(href)} aria-current={current ? 'page' : undefined}>
					<span>{name}{#if done}&nbsp;<Icon name="check" size={14} /><span class="ui-sr-only">, {done}</span>{/if}</span>
					{#if !current}<span class="go"><Icon name="chevron-right" size={14} /></span>{/if}
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	ul {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 1.25rem;
		margin: 0;
		padding: 0 1.25rem 0.9rem;
		list-style: none;
	}

	/* The line over the first row is the card's own edge */
	.ui-card {
		overflow: hidden;
	}

	.ui-card ul {
		margin-top: -1px;
		padding-block: 0 0.2rem;
	}

	li {
		display: grid;
		border-top: 1px solid var(--border);
	}

	a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.4rem;
		min-height: 2.6rem;
		padding-block: 0.3rem;
		color: var(--ink);
		font-size: var(--text-sm);
		line-height: 1.3;
		text-decoration: none;
	}

	a[aria-current] {
		font-weight: 700;
	}

	a > span:first-child :global(svg) {
		vertical-align: -0.15em;
	}

	.go {
		display: inline-flex;
		flex: none;
		color: var(--accent);
	}

	@media (hover: hover) {
		a:hover {
			color: var(--accent);
		}
	}

	@media (max-width: 640px) {
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0 1rem;
			padding: 0 1rem 0.7rem;
		}
	}

	/* Large text on a phone: a word such as "celebration" is wider than half the card */
	@media (max-width: 21rem) {
		ul {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
