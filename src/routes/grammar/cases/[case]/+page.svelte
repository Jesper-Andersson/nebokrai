<!-- A case's page: what the case is for, use by use with examples, then its
     endings, the words that ask for it, and what is easy to mix up. Made of the
     parts of a grammar point's page (../../[lesson]), so the two read as one set.

       The genitive case
       Grammar explanations · кого? чого?
       The genitive often does the work of…       ← lead
       When to use it · Endings · Words that ask for it · Easy to mix up
       [Start practising →]
       ← Nominative                    Dative →

     The text is in practice/cases.ts, English in either interface language. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import CaseList from '#lib/CaseList.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { CASES, CASES_PATH, HINTS, casePath } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { casePageOf, verbsAsking, wordsAsking, type CasePage } from '#lib/practice/cases.ts';
	import { POINTS_PATH, introOf, introPath, introTitle, markedParts, parts, type Part } from '#lib/practice/intros.ts';
	import { meaningOfPoint } from '#lib/practice/points.ts';
	import { endingsOfCase } from '#lib/practice/rules.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let kase = $derived(casePageOf(data.id)!);
	let name = $derived(m.grammar.terms[data.id].name);
	let question = $derived(HINTS[data.id]);
	let words = $derived(wordsAsking(data.id));
	let verbs = $derived(verbsAsking(data.id));

	let at = $derived(CASES.indexOf(data.id));
	let previous = $derived(CASES[at - 1]);
	let next = $derived(CASES[at + 1]);
</script>

{#snippet rich(list: Part[])}{#each list as part, i (i)}{#if part.mark}<b class="e" lang="uk">{part.text}</b>{:else if part.uk}<span class="uk" lang="uk">{part.text}</span>{:else}<Mixed text={part.text} lang="en" />{/if}{/each}{/snippet}

{#snippet notes(list: CasePage['notes'])}
	{#each list as item (item.title)}
		<h3 lang="en"><Mixed text={item.title} lang="en" /></h3>
		<p lang="en">{@render rich(parts(item.body))}</p>
	{/each}
{/snippet}

<!-- The other six, beside the page or folded under it, as TextPage places them -->
{#snippet aside()}
	<nav class="ui-card side" aria-label={m.intro.sevenCases}>
		<p class="title">{m.intro.sevenCases}</p>
		<CaseList current={data.id} />
		<p class="all"><a href={linkTo(CASES_PATH)}>{m.intro.caseTables}</a></p>
	</nav>
	<details class="ui-card panel">
		<summary class="title">{m.intro.sevenCases}</summary>
		<nav aria-label={m.intro.sevenCases}>
			<CaseList current={data.id} />
			<p class="all"><a href={linkTo(CASES_PATH)}>{m.intro.caseTables}</a></p>
		</nav>
	</details>
{/snippet}

<TextPage title={m.intro.caseTitle(name)} metaTitle={m.meta.caseTitle(name)} description={m.meta.casePage(name, question)} {aside}>
	<p class="meta">
		<a href={linkTo(POINTS_PATH)}>{m.intro.points}</a>
		{#if question}· <span class="uk" lang="uk">{question}</span>{/if}
	</p>
	{#if m.intro.englishOnly}<p class="muted note">{m.intro.englishOnly}</p>{/if}

	<p class="lead" lang="en">{@render rich(parts(kase.lead))}</p>

	<h2>{m.intro.caseUses}</h2>
	{#each kase.uses as item (item.title)}
		<h3 lang="en"><Mixed text={item.title} lang="en" /></h3>
		<p lang="en">{@render rich(parts(item.body))}</p>
		<ul class="examples">
			{#each item.examples as example (example.uk)}
				<li><span class="sentence">{@render rich(markedParts(example.uk))}</span><span class="en" lang="en">{example.en}</span></li>
			{/each}
		</ul>
	{/each}

	<h2>{m.practice.rule.endings}</h2>
	<div class="rule">
		<table>
			<caption class="ui-sr-only">{m.intro.endings(name)}</caption>
			<tbody>
				{#each endingsOfCase(data.id) as row, i (i)}
					<tr>
						<th scope="row">
							{#if row.ending}<span class="e" lang="uk">{row.ending}</span>{:else}<span class="muted">{m.practice.rule.same}</span>{/if}
						</th>
						<td class="uk" lang="uk"><Stressed text={row.words} /></td>
						<td class="kind">{row.kinds.map((kind) => m.grammar.terms[kind].name).join(' · ')}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#each kase.endings as text (text)}<p lang="en">{@render rich(parts(text))}</p>{/each}

	{#if words.length || verbs.length}
		<h2>{m.intro.caseWords}</h2>
		{#if words.length}
			<div class="rule">
				<table class="words">
					<tbody>
						{#each words as { point, lesson } (point.id)}
							<tr>
								<th scope="row"><a href={linkTo(introPath(lesson))} lang="uk">{point.cue}</a></th>
								<td class="means">{meaningOfPoint(m.practice.meaning, point, settings.lang)}</td>
								<td class="uk" lang="uk">{point.example}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
		{#if verbs.length}
			<p>{m.intro.caseVerbs}</p>
			<ul class="verbs">
				{#each verbs as { lesson, verbs: list } (lesson)}
					<li>
						<span class="uk" lang="uk">{list.join(', ')}</span>
						<a href={linkTo(introPath(lesson))}><Mixed text={introTitle(introOf(lesson)!, settings.lang)} /></a>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}

	<h2>{m.intro.caseMixUps}</h2>
	{@render notes(kase.notes)}

	{#if kase.practise}
		<div class="go no-print">
			<a class="ui-btn ui-btn-primary" href={linkTo(`/practice?lesson=${kase.practise}`)}>{m.intro.start} <Icon name="arrow-right" size={16} /></a>
			<a class="skip" href={linkTo(introPath(kase.practise))}><Mixed text={introTitle(introOf(kase.practise)!, settings.lang)} /></a>
		</div>
	{/if}

	<nav class="neighbours" aria-label={m.intro.sevenCases}>
		{#if previous}<a class="prev" href={linkTo(casePath(previous))}>← {m.grammar.terms[previous].name}</a>{/if}
		{#if next}<a class="next" href={linkTo(casePath(next))}>{m.grammar.terms[next].name} →</a>{/if}
	</nav>

	<p class="sources">
		{m.intro.sources}
		{#each kase.sources as source, i (source.url)}{#if i}{' · '}{/if}<a href={source.url} target="_blank" rel="noopener"><Mixed text={source.title} lang="en" /></a>{/each}
	</p>
</TextPage>

<FeatureList end="prose" />

<style>
	.side,
	.panel {
		box-sizing: border-box;
		padding: 0.9rem;
	}

	.title {
		margin: 0 0 0.5rem;
		font-family: var(--font-heading);
		font-size: var(--text-md);
		font-weight: 700;
	}

	summary.title {
		margin: 0;
		cursor: pointer;
	}

	.all {
		margin: 0.5rem 0 0;
		padding: 0.35rem 0.5rem;
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.all a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.panel[open] summary {
		margin-bottom: 0.6rem;
	}

	.meta,
	.note {
		margin-top: -0.25rem;
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	h3 {
		margin: 1.1rem 0 0.25rem;
		font-family: var(--font-text);
		font-size: var(--text-md);
		font-weight: 700;
		line-height: 1.3;
	}

	.uk {
		font-family: var(--font-reading);
	}

	.e {
		color: var(--accent);
		font-family: var(--font-reading);
		font-weight: 700;
	}

	/* A use's examples stand in from its explanation */
	.examples,
	.verbs {
		display: grid;
		gap: 0.5rem;
		margin: 0.5rem 0 0;
		padding: 0;
		list-style: none;
	}

	.examples {
		padding-left: 0.9rem;
		border-left: 3px solid var(--border-strong);
	}

	.examples li,
	.verbs li {
		display: grid;
	}

	.sentence {
		font-size: var(--text-lg);
	}

	.en {
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.verbs a {
		justify-self: start;
		padding-block: 0.15rem;
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	/* The tables on a soft panel, as on a grammar point's page */
	.rule {
		margin: 0.75rem 0;
		padding: 0.6rem 1.25rem;
		border-radius: var(--radius-lg);
		background: var(--surface-2);
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-family: var(--font-text);
	}

	th,
	td {
		padding: 0.4rem 0.75rem 0.4rem 0;
		border-bottom: 1px solid var(--border-strong);
		text-align: left;
		vertical-align: baseline;
	}

	tr:last-child > * {
		border-bottom: 0;
	}

	th {
		width: 7.5rem;
		font-weight: 400;
	}

	.words th a {
		font-family: var(--font-reading);
		font-weight: 700;
	}

	.kind,
	.means {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The last column of both tables begins at the same place */
	td:last-child {
		width: 40%;
	}

	.go {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		margin-top: 2rem;
		font-family: var(--font-text);
	}

	.go .ui-btn {
		color: var(--accent-ink);
		text-decoration: none;
	}

	.go .skip {
		padding-block: 0.25rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.neighbours {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 1.5rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.neighbours a {
		padding-block: 0.25rem;
	}

	.neighbours .next {
		margin-left: auto;
	}

	.sources {
		margin-top: 1rem;
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	@media (max-width: 600px) {
		.rule {
			padding-inline: 0.9rem;
		}

		th {
			width: 4.75rem;
		}

		td:last-child {
			width: 30%;
		}

		.go {
			flex-direction: column;
			align-items: stretch;
			text-align: center;
		}

		.go .ui-btn {
			justify-content: center;
		}
	}

	/* The narrowest phones, and any with its text set large: what a row is for goes under it */
	@media (max-width: 21rem) {
		tr {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			border-bottom: 1px solid var(--border-strong);
		}

		tr:last-child,
		:is(th, td) {
			border-bottom: 0;
		}

		:is(th, td:last-child) {
			width: auto;
		}
	}
</style>
