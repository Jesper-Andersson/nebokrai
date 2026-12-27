<!-- /from-home: for someone who grew up hearing Ukrainian, understands it, and
     reads or writes it with effort. The fourth answer to /learn's "Where are
     you starting from?" leads here.

     First five steps, in an order: the letters, a story heard before it is
     read, a talk with Grandma, spelling by ear, and the cases by what the ear
     knows already. Such learners need another start than those who have never
     heard the language (Kagan and Dillon), and in a survey of 82 adults in
     Saskatchewan reading and writing were weaker than understanding; the order
     itself is a guess.

     Then the words from home (home/words.ts), each with the one used across
     Ukraine. Search and the words' own pages say the same in one line
     (HomeNote.svelte). -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { dialoguePath } from '#lib/dialogues.ts';
	import { HOME_WORDS, PARTS } from '#lib/home/words.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import Mixed from '#lib/Mixed.svelte';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';
	import { unstressed } from '#lib/stress.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const STEPS = [
		{ id: 'letters', href: '/alphabet' },
		{ id: 'listen', href: '/read' },
		{ id: 'family', href: dialoguePath('grandma') },
		{ id: 'spelling', href: '/spelling' },
		{ id: 'cases', href: '/grammar/cases/genitive' }
	] as const;
	const parts = PARTS.map((part) => ({ part, words: HOME_WORDS.filter((each) => each.part === part) }));
</script>

<PageMeta title="{m.meta.title.fromHome} · {m.meta.site}" description={m.meta.fromHome} />

<div class="ui-page page">
	<h1 class="ui-title">{m.pageTitle['from-home']}</h1>
	<p class="lead">{m.fromHome.lead}</p>

	<section aria-labelledby="home-steps">
		<h2 id="home-steps">{m.fromHome.steps}</h2>
		<ol class="steps">
			{#each STEPS as { id, href }, i (id)}
				<li>
					<a class="ui-card" href={linkTo(href)}>
						<span class="n" aria-hidden="true">{i + 1}</span>
						<span class="text">
							<b>{m.fromHome.step[id].name}</b>
							<span><Mixed text={m.fromHome.step[id].text} /></span>
						</span>
						<Icon name="arrow-right" size={20} />
					</a>
				</li>
			{/each}
		</ol>
	</section>

	<section class="words" aria-labelledby="words">
		<h2 id="words">{m.fromHome.words}</h2>
		<p class="lead">{m.fromHome.wordsLead}</p>
		{#each parts as { part, words } (part)}
			<div class="ui-card part">
				<h3 class="ui-label" id="part-{part}">{m.fromHome.part[part]}</h3>
				{#if m.fromHome.partNote[part]}<p class="note">{m.fromHome.partNote[part]}</p>{/if}
				<table aria-labelledby="part-{part}">
					<thead class="ui-sr-only">
						<tr><th scope="col">{m.fromHome.heard}</th><th scope="col">{m.fromHome.across}</th></tr>
					</thead>
					<tbody>
						{#each words as each (each.word)}
							<tr>
								<th scope="row">
									<b lang="uk">{each.word}</b>
									<span lang="en">{each.means}</span>
								</th>
								<td><a lang="uk" href={linkTo(wordPath(unstressed(each.entry ?? each.say)))}><Stressed text={each.say} /><span class="go"><Icon name="chevron-right" size={14} /></span></a></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/each}
		<p class="under">{m.fromHome.families}</p>
	</section>
</div>

<FeatureList end="prose" />

<style>
	.page,
	.words {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
	}

	.page {
		gap: 1.5rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	h2,
	h3,
	p,
	ol {
		margin: 0;
	}

	h2 {
		color: var(--on-page);
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	/* Clear of the header when a word's page leads to it */
	#words {
		scroll-margin-top: 5rem;
	}

	.lead,
	.under {
		color: var(--on-page);
	}

	.under,
	.note {
		font-size: var(--text-sm);
	}

	.note {
		margin-top: 0.3rem;
		color: var(--muted);
	}

	/* A long word breaks at large text, instead of the card growing past a phone */
	.steps {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		overflow-wrap: anywhere;
		gap: 0.6rem;
		margin-top: 0.75rem;
		padding: 0;
		list-style: none;
	}

	.steps a {
		display: flex;
		align-items: center;
		gap: 0.9rem;
		padding: 0.75rem 1rem;
		color: var(--ink);
		text-decoration: none;
	}

	@media (hover: hover) {
		.steps a:hover {
			border-color: var(--border-strong);
		}
	}

	.n {
		color: var(--accent);
		font-family: var(--font-heading);
		font-size: var(--text-lg);
		font-weight: 800;
	}

	.text {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.text > span {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.steps a :global(svg) {
		flex: none;
		color: var(--accent);
	}

	.part {
		padding: 1rem 1.25rem 0.4rem;
	}

	table {
		width: 100%;
		margin-top: 0.4rem;
		border-collapse: collapse;
		table-layout: fixed;
	}

	tbody tr + tr {
		border-top: 1px solid var(--border);
	}

	th,
	td {
		padding: 0.45rem 0;
		font-weight: 400;
		overflow-wrap: anywhere;
		text-align: left;
		vertical-align: baseline;
	}

	th {
		width: 58%;
		padding-right: 1rem;
	}

	th b,
	td a {
		font-family: var(--font-headword);
		font-weight: 800;
	}

	th span {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	/* 24px high, enough for a thumb */
	td a {
		display: inline-block;
		padding-block: 0.1rem;
		color: var(--ink);
		text-decoration: none;
	}

	/* What says that it opens something, now that it is neither blue nor underlined */
	.go {
		display: inline-flex;
		margin-left: 0.15rem;
		color: var(--accent);
		vertical-align: -0.1em;
	}

	@media (hover: hover) {
		td a:hover {
			color: var(--accent);
		}
	}
</style>
