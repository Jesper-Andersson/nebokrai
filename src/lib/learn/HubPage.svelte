<!-- A page that leads on to several others (features.ts HUBS): /vocabulary,
     /sound-and-spelling and /look-up. Each page has a row, as in the list on
     /learn, and where it leads on to pages of its own (the topics, the cases)
     those stand under it, so that the page in between can be passed over. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import LinkRow from '#lib/LinkRow.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { FEATURES, HUBS, type Feature, type Hub } from '#lib/learn/features.ts';
	import { useSettings } from '#lib/settings.ts';

	let { hub, title, further = {} }: {
		hub: Exclude<Hub, 'reading'>;
		title: string;
		/** The pages a page leads on to. */
		further?: Partial<Record<Feature, readonly { href: string; name: string }[]>>;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let t = $derived(m.learn.features);
	let inside = $derived<readonly Feature[]>(HUBS[hub].inside);
</script>

<PageMeta title="{m.meta.title[hub]} · {m.meta.site}" description={m.meta[hub]} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{title}</h1>
		<p>{t.lead[hub]}</p>
	</header>
	<ul class="ui-card rows">
		{#each inside as id (id)}
			<li>
				<LinkRow href={FEATURES[id]} name={t.name[id]} about={t.about[id]} />
				{#if further[id]}
					<ul class="further" aria-label={t.name[id]}>
						{#each further[id] as { href, name } (href)}
							<li><a href={linkTo(href)}>{name}<Icon name="chevron-right" size={14} /></a></li>
						{/each}
					</ul>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.25rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	header p {
		margin: 0.3rem 0 0;
		color: var(--on-page);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.rows {
		overflow: hidden;
	}

	.rows > li + li {
		border-top: 1px solid var(--border);
	}

	/* In straight columns: as chips, each as wide as its name, twelve topics
	   were "hard to parse at a glance" (the owner, 2026-12-24) */
	.further {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0 1.25rem;
		padding: 0 1.25rem 0.9rem;
	}

	.further li {
		display: grid;
		border-top: 1px solid var(--border);
	}

	.further a {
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

	.further :global(svg) {
		flex: none;
		color: var(--accent);
	}

	@media (hover: hover) {
		.further a:hover {
			color: var(--accent);
		}
	}

	@media (max-width: 640px) {
		.further {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0 1rem;
			padding: 0 1rem 0.7rem;
		}
	}

	/* Large text on a phone: a word such as "celebration" is wider than half the card */
	@media (max-width: 21rem) {
		.further {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
