<!-- /modern-texts: prose of today for adults (modern-texts.ts), the shortest
     first, each a row that opens it. A list as /poems is. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { TEXTS, TEXT_IDS, textPath, wordCount } from '#lib/modern-texts.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<PageMeta title="{m.meta.title.modernTexts} · {m.meta.site}" description={m.meta.modernTexts} />

<div class="ui-page page">
	<header>
		<h1 class="ui-title">{m.pageTitle['modern-texts']}</h1>
		<p class="lead">{m.modernTexts.lead}</p>
	</header>
	<ul>
		{#each TEXT_IDS as id (id)}
			{@const text = TEXTS[id]}
			<li>
				<a href={linkTo(textPath(id))}>
					<span class="text">
						<b lang="uk"><Stressed text={text.title} /></b>
						<span class="note">{m.modernTexts.kind[text.kind]} · {m.read.words(wordCount(text))}</span>
						<span class="note">{m.modernTexts.about[id]}</span>
					</span>
					<Icon name="arrow-right" size={18} />
				</a>
			</li>
		{/each}
	</ul>
</div>

<FeatureList end="prose" />

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p,
	ul {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	li {
		border-bottom: 1px solid var(--border);
	}

	li a {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.8rem 0;
		color: var(--ink);
		text-decoration: none;
	}

	b {
		font-family: var(--font-reading);
		font-size: var(--text-lg);
	}

	/* On the page and not on a card: full ink over a background photo */
	.note {
		display: block;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	@media (hover: hover) {
		li a:hover b {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
</style>
