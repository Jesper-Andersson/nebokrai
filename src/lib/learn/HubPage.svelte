<!-- A page that leads on to several others (features.ts HUBS): /vocabulary,
     /sound-and-spelling and /look-up. Each page has a row, as in the list on
     /learn, and where it leads on to pages of its own (the topics, the cases)
     those stand under it, so that the page in between can be passed over. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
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
				<a class="row" href={linkTo(FEATURES[id])}>
					<span>
						<b>{t.name[id]}</b>
						<span class="about">{t.about[id]}</span>
					</span>
					<Icon name="chevron-right" size={18} />
				</a>
				{#if further[id]}
					<ul class="further" aria-label={t.name[id]}>
						{#each further[id] as { href, name } (href)}
							<li><a class="ui-chip" href={linkTo(href)}>{name}</a></li>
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

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.9rem 1.25rem;
		color: var(--ink);
		text-decoration: none;
	}

	.row :global(svg) {
		flex: none;
		color: var(--muted);
	}

	.row:focus-visible {
		outline-offset: -3px;
	}

	.about {
		display: block;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.further {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline);
		padding: 0 1.25rem 1.1rem;
	}

	.further a {
		text-decoration: none;
	}

	@media (hover: hover) {
		.row:hover :is(b, :global(svg)) {
			color: var(--accent);
		}
	}

	@media (max-width: 640px) {
		.row {
			padding: 0.8rem 1rem;
		}

		.further {
			padding: 0 1rem 1rem;
		}
	}
</style>
