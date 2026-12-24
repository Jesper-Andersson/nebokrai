<!-- /grammar/cases: the seven cases side by side, to look up or to print.
     First what each is for, then the endings of nouns, adjectives and personal
     pronouns, a table each (practice/case-tables.ts). A case's name leads to
     its own page, which explains it.

     Until 2026-12-23 the address led on to the glossary, whose table has each
     case's question and an example but no endings. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { CASES, EXAMPLES, HINTS, casePath, type TermId } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { ADJECTIVE_TABLE, NOUN_TABLES, PRONOUN_TABLES, formParts, type CaseTable } from '#lib/practice/case-tables.ts';
	import { POINTS_PATH, introPath } from '#lib/practice/intros.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** Називний відмінок is Називний here: under "Case" the second word is said already, and on a phone it took the forms' room. */
	const short = (id: TermId) => m.grammar.terms[id].name.replace(/ (відмінок|рід)$/, '');
</script>

{#snippet table(each: CaseTable)}
	<div class="wrap">
		<table class={['forms', { even: each !== ADJECTIVE_TABLE, nouns: each.columns.length === 3 }]}>
			<caption>{m.cases.table[each.id]}</caption>
			<thead>
				<tr>
					<th scope="col">{m.grammar.caseTable.name}</th>
					{#each each.columns as { term, word }, i (i)}
						<th scope="col">{#if term}{short(term)}{:else if word}<span class="uk" lang="uk"><Stressed text={word} /></span>{/if}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each CASES as id (id)}
					{#if each.rows[id]}
						<tr>
							<th scope="row">{short(id)}</th>
							{#each each.rows[id] as cell, i (i)}
								<td lang="uk">
									{#each cell.split(', ') as form, j (form)}{#if j}{', '}{/if}<span class="form">{#each formParts(form) as part, k (k)}{#if part.ending}<b><Stressed text={part.text} /></b>{:else}<Stressed text={part.text} />{/if}{/each}</span>{/each}
								</td>
							{/each}
						</tr>
					{/if}
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<TextPage title={m.cases.title} metaTitle={m.cases.metaTitle} description={m.cases.description}>
	<p class="meta"><a href={linkTo(POINTS_PATH)}>{m.intro.points}</a></p>
	<p class="lead">{m.cases.lead}</p>
	<p class="print no-print"><button type="button" class="ui-btn" onclick={() => window.print()}>{m.cases.print}</button></p>

	<h2>{m.cases.uses}</h2>
	<div class="wrap">
		<table class="uses">
			<caption class="ui-sr-only">{m.cases.uses}</caption>
			<thead>
				<tr>
					<th scope="col">{m.grammar.caseTable.name}</th>
					<th scope="col">{m.cases.useAndExample}</th>
				</tr>
			</thead>
			<tbody>
				{#each CASES as id (id)}
					<tr>
						<th scope="row">
							<a href={linkTo(casePath(id))}>{short(id)}</a>
							{#if HINTS[id]}<span class="question uk" lang="uk">{HINTS[id]}</span>{/if}
						</th>
						<td>
							<Mixed text={m.cases.use[id]} />
							<span class="example"><span class="uk" lang="uk">{EXAMPLES[id]?.uk}</span> <span class="muted" lang="en">{EXAMPLES[id]?.en}</span></span>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<h2>{m.cases.nouns}</h2>
	{#each NOUN_TABLES as each (each.id)}{@render table(each)}{/each}
	{#each m.cases.nounNotes as note (note)}<p><Mixed text={note} /></p>{/each}

	<h2>{m.cases.adjectives}</h2>
	{@render table(ADJECTIVE_TABLE)}
	<p><Mixed text={m.cases.adjectiveNote} /></p>

	<h2>{m.cases.pronouns}</h2>
	{#each PRONOUN_TABLES as each (each.id)}{@render table(each)}{/each}
	<p><Mixed text={m.cases.pronounNote} /></p>

	<h2>{m.intro.seeAlso}</h2>
	<ul class="see">
		<li><a href={linkTo(introPath('adjectives'))}>{m.cases.toAdjectives}</a></li>
		<li><a href={linkTo(introPath('pronouns'))}>{m.cases.toPronouns}</a></li>
		<li><a href={linkTo('/practice')}>{m.pageTitle.practice}</a></li>
	</ul>
	<p class="foot"><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
</TextPage>

<FeatureList end="prose" />

<style>
	.meta,
	.foot {
		margin-top: -0.25rem;
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.foot {
		margin-top: 1.5rem;
	}

	.print {
		margin-top: 0.75rem;
	}

	.uk {
		font-family: var(--font-reading);
	}

	.wrap {
		margin: 0.75rem 0 1.25rem;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-family: var(--font-text);
	}

	caption {
		padding: 0.5rem 0.75rem;
		font-weight: 700;
		text-align: left;
	}

	th,
	td {
		padding: 0.4rem 0.75rem;
		border-top: 1px solid var(--border);
		text-align: left;
		vertical-align: baseline;
	}

	thead th {
		background: var(--surface-2);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.uses thead th {
		border-top: 0;
	}

	tbody th {
		font-weight: 600;
	}

	.forms tbody th {
		font-size: var(--text-sm);
	}

	.uses tbody th {
		width: 9.5rem;
	}

	.question,
	.example {
		display: block;
		font-weight: 400;
	}

	.question,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.example {
		margin-top: 0.15rem;
	}

	.forms td {
		font-family: var(--font-reading);
		font-size: var(--text-md);
	}

	/* Two tables, one under the other, with their columns in line: each as wide
	   as its own words needed, "Feminine" of the plural stood 49px to the left of
	   the singular's. The first noun has two forms in a cell, so more room. */
	.even {
		table-layout: fixed;
	}

	.even thead th:first-child {
		width: 24%;
		box-sizing: border-box;
	}

	.nouns thead th:nth-child(2) {
		width: 32%;
		box-sizing: border-box;
	}

	/* A form is not cut in two at the end of a line, a pair of them may be */
	.form {
		white-space: nowrap;
	}

	.form b {
		color: var(--accent);
	}

	.see {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.see li {
		padding-block: 0.2rem;
	}

	@media (max-width: 600px) {
		th,
		td {
			padding-inline: 0.45rem;
		}

		.uses tbody th {
			width: 7.5rem;
		}

		/* The adjective's four forms beside the case's name, on a phone of 390px */
		.forms :is(th, td) {
			padding-inline: 0.2rem;
		}

		.even thead th:first-child {
			width: 27%;
		}

		.nouns thead th:nth-child(2) {
			width: 33%;
		}

		.forms th {
			font-size: var(--text-xs);
		}

		.forms td {
			font-size: 0.875rem;
		}

		caption,
		.forms :is(th, td):first-child {
			padding-left: 0.6rem;
		}
	}

	/* On paper a table stays whole, in the smaller size a book gives it: at the
	   screen's size the page took five sheets, the first of them nearly empty */
	@media print {
		th,
		td,
		.forms td {
			padding-block: 0.15rem;
			font-size: 0.85rem;
		}

		.wrap {
			overflow: visible;
			break-inside: avoid;
		}
	}
</style>
