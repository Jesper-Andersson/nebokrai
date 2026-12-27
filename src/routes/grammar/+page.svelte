<!-- The grammar words the dictionary uses, each in a sentence or two. The
     notes are the ones Term.svelte shows when a word is pressed (i18n.ts,
     `grammar.terms`), so the two cannot come to disagree, and each note's
     "more" link lands on its word here: the address is /grammar#feminine. A
     case's leads to a page of its own (cases/[case]).

     It is a reference to look one word up in, not a text to read through, so
     it is cut into sheets: the first lists the eight groups as contents, and each
     group then has a sheet of its own, with the word on the left and what it
     means on the right, as a glossary is set. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Mixed from '#lib/Mixed.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { CASES, CASES_PATH, EXAMPLES, GROUPS, HINTS, casePath, type CaseId, type Group } from '#lib/grammar.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { POINTS_PATH, PRESENT_TENSE, introPath, lessonName, lessonsWithCase } from '#lib/practice/intros.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	const groups = Object.keys(GROUPS) as Group[];

	/**
	 * The grammar points a word of the glossary leads on to: each case to its
	 * page and the lessons that ask for it, conjugation to the present tense, an adjective to its lesson, a preposition
	 * and a numeral to their groups of points. Shown under the word's note.
	 */
	let pointsFor = $derived((id: string): { href: string; text: string }[] => {
		if ((CASES as string[]).includes(id)) {
			return [
				{ href: casePath(id as CaseId), text: m.intro.caseTitle(m.grammar.terms[id as CaseId].name) },
				...lessonsWithCase(id).map((lesson) => ({ href: introPath(lesson), text: lessonName(lesson, settings.lang) }))
			];
		}
		if (id === 'conjugation') return [{ href: introPath(PRESENT_TENSE), text: m.grammar.presentExplained }];
		if (id === 'preposition') return [{ href: `${POINTS_PATH}#prepositions`, text: m.intro.topics.prepositions }];
		if (id === 'adjective') return [{ href: introPath('adjectives'), text: lessonName('adjectives', settings.lang) }];
		if (id === 'numeral') return [{ href: introPath('numbers'), text: lessonName('numbers', settings.lang) }];
		return [];
	});


	// "noun, verb, adjective…": what a line of the contents says is in its group
	let preview = $derived((group: Group) =>
		GROUPS[group].map((id) => m.grammar.terms[id].name.toLocaleLowerCase(settings.lang)).join(', '));
</script>

<PageMeta title="{m.meta.title.grammar} · {m.meta.site}" description={m.meta.grammar} />

<div class="ui-page guide">
	<header id="sections" class="ui-card sheet">
		<h1 class="ui-title">{m.pageTitle.grammar}</h1>

		<nav aria-label={m.grammar.sections}>
			{#each groups as group, i (group)}
				<a href="#{group}">
					<span class="n" aria-hidden="true">{i + 1}</span>
					<b>{m.grammar.groups[group]}</b>
					<span class="words">{preview(group)}</span>
					<span class="count">{m.grammar.count(GROUPS[group].length)}</span>
				</a>
			{/each}
		</nav>

		<!-- The grammar points, each a page of its own, listed on a page of their own -->
		<p class="practise"><a href={linkTo(POINTS_PATH)}>{m.intro.points}</a></p>
		<!-- From reading a rule to using it: the exercises are a page away -->
		<p class="practise"><a href={linkTo('/practice')}>{m.grammar.practise}</a></p>
	</header>

	{#each groups as group, i (group)}
		<section id={group} class="ui-card sheet">
			<header>
				<span class="n" aria-hidden="true">{i + 1}</span>
				<h2>{m.grammar.groups[group]}</h2>
				<a class="back" href="#sections">{m.grammar.toSections}</a>
			</header>
			{#if m.grammar.intros[group]}<p class="about">{m.grammar.intros[group]}</p>{/if}

			<!-- The seven at a glance, before each is told in full -->
			{#if group === 'cases'}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th scope="col">{m.grammar.caseTable.name}</th>
								<th scope="col">{m.grammar.caseTable.question}</th>
								<th scope="col">{m.grammar.caseTable.example}</th>
							</tr>
						</thead>
						<tbody>
							{#each CASES as id (id)}
								<tr>
									<th scope="row"><a href={linkTo(casePath(id))}>{m.grammar.terms[id].name}</a></th>
									<td lang="uk">{HINTS[id] ?? '—'}</td>
									<td>
										<b lang="uk">{EXAMPLES[id]?.uk}</b>
										<span class="muted" lang="en">{EXAMPLES[id]?.en}</span>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="practise"><a href={linkTo(CASES_PATH)}>{m.intro.caseTables}</a></p>
			{/if}

			<dl>
				{#each GROUPS[group] as id (id)}
					{@const term = m.grammar.terms[id]}
					{@const example = EXAMPLES[id]}
					<div {id}>
						<dt>
							{term.name}
							{#if HINTS[id]}<span class="ui-badge" lang="uk">{HINTS[id]}</span>{/if}
						</dt>
						<dd>
							<p><Mixed text={term.text} /></p>
							{#if example}
								<p class="example"><b lang="uk">{example.uk}</b><span class="muted" lang="en">{example.en}</span></p>
							{/if}
							{#if pointsFor(id).length}
								<p class="used">
									{m.intro.usedIn}
									{#each pointsFor(id) as link, i (link.href)}{#if i}{' · '}{/if}<a href={linkTo(link.href)}>{link.text}</a>{/each}
								</p>
							{/if}
						</dd>
					</div>
				{/each}
			</dl>
		</section>
	{/each}
</div>

<FeatureList end="wide" />

<style>
	.guide {
		display: grid;
		/* minmax(0, …): a sheet is as wide as the column, not as its widest line */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		margin-block: 1.5rem 2rem;
	}

	.sheet {
		padding: 1.5rem 1.75rem;
		line-height: 1.55;
	}

	p {
		margin: 0;
	}

	.muted,
	.about {
		color: var(--muted);
	}

	/* A group's number: in the contents and at the head of its sheet, so the eye
	   can find "5" again after following the link */
	.n {
		font-family: var(--font-heading);
		font-weight: 700;
		line-height: 1;
	}

	/* The eight groups as a table of contents, set as a book sets one: the
	   number, the name, how many words, and under the name what they are. Two
	   columns, read down the first and then the second (1 to 4, 5 to 8); one on
	   a phone. A line under each, as the lists of words have. */
	nav {
		display: grid;
		grid-template-rows: repeat(4, auto);
		grid-auto-flow: column;
		grid-auto-columns: minmax(0, 1fr);
		column-gap: 2rem;
		margin-top: 1.25rem;
		border-top: 1px solid var(--border);
	}

	nav a {
		display: grid;
		grid-template-columns: 1.4rem minmax(0, 1fr) auto;
		grid-template-areas:
			'n name count'
			'. words words';
		align-items: baseline;
		gap: 0.1rem 0.5rem;
		padding: 0.6rem 0 0.65rem;
		border-bottom: 1px solid var(--border);
	}

	nav .n {
		grid-area: n;
		color: var(--muted);
		font-size: 1.25rem;
	}

	nav b {
		grid-area: name;
		line-height: 1.25;
	}

	/* What is inside, on one line and cut off at its end */
	.words {
		grid-area: words;
		overflow: hidden;
		color: var(--muted);
		font-size: var(--text-sm);
		line-height: 1.35;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.count {
		grid-area: count;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.practise {
		margin-top: 0.9rem;
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* Set as a link, where the contents above are set as names */
	.practise a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	@media (hover: hover) {
		nav a:hover b {
			color: var(--accent);
		}
	}

	/* The head of a group's sheet: its number in a ring, its name, the way back */
	section header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.7rem;
	}

	section .n {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		border: 1px solid var(--border-strong);
		border-radius: 50%;
		font-size: 1rem;
	}

	h2 {
		/* A long name breaks between its number and the way back, which stays in line
		   with the other sections'; with text set large the way back goes under them */
		flex: 1 1 8rem;
		max-width: calc(100% - 2.6rem);
		margin: 0;
		font-family: var(--font-heading);
		font-size: 1.45rem;
		font-weight: 700;
		line-height: 1.2;
	}

	.back {
		margin-left: auto;
		padding-block: 0.15rem;
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		white-space: nowrap;
	}

	.back:hover {
		color: var(--ink);
	}

	.about {
		margin-top: 0.5rem;
	}

	/* The words of a group: the word on the left, what it means on the right,
	   ruled apart like the lines of a glossary */
	dl {
		margin: 1rem 0 0;
	}

	dl div {
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		gap: 0.3rem 1.5rem;
		margin-inline: -0.75rem;
		padding: 0.8rem 0.75rem;
		border-top: 1px solid var(--border);
	}

	/* The word a link led to */
	dl div:target {
		background: var(--accent-soft);
		box-shadow: inset 3px 0 0 var(--accent);
	}

	dt {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		align-content: start;
		gap: 0.3rem 0.5rem;
		font-weight: 700;
	}

	/* Lowercase Ukrainian: a badge's bold capitals would shout it */
	dt .ui-badge {
		font-weight: 600;
	}

	dd {
		margin: 0;
	}

	/* The Ukrainian and what it means, set off from the explanation */
	/* The grammar points a word leads on to, under its note */
	.used {
		margin-top: 0.4rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.used a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.example {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.75rem;
		margin-top: 0.5rem;
		padding: 0.4rem 0.7rem;
		border-radius: var(--radius-md);
		background: var(--surface-2);
	}

	.table-wrap {
		max-width: 100%;
		margin-top: 1rem;
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.45rem 0.9rem;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}

	tbody tr:last-child > * {
		border-bottom: 0;
	}

	thead th {
		background: var(--surface-2);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* A case's name leads to its page. It is set as the name it is, in
	   the text's own colour: seven blue underlined links down one column made
	   the table look like a list of links. The gold line of the footer's links
	   shows under the one the pointer is on. */
	tbody th {
		font-weight: 700;
		white-space: nowrap;
	}

	tbody a {
		border-radius: var(--radius-sm);
	}

	@media (hover: hover) {
		tbody a:hover {
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-decoration-color: var(--gold);
			text-underline-offset: 4px;
		}
	}

	/* на кому? на чому? stays on one line */
	td[lang] {
		white-space: nowrap;
	}

	td .muted {
		display: block;
	}

	/* A wide screen: the contents stand at the side and stay there, so any of
	   the eight groups is one press away from anywhere in a page ten screens
	   long. The sheets beside them are narrower for it, and a line of
	   explanation is about 80 letters, where across the whole 72rem it ran to
	   130. Only the names fit the rail; what is in a group and how many are
	   left to the wider list. */
	@media (min-width: 64rem) {
		.guide {
			grid-template-columns: 17rem minmax(0, 1fr);
			align-items: start;
		}

		/* Beside all eight sheets, one row each */
		.guide > header {
			position: sticky;
			top: 4.75rem;
			grid-row: 1 / span 8;
			padding: 1.1rem 1.1rem 0.5rem;
		}

		.guide > section {
			grid-column: 2;
		}

		/* The size of a group's own heading: the title is one of nine things in
		   the rail here, not the head of the page */
		.guide > header h1 {
			font-size: 1.45rem;
			line-height: 1.2;
		}

		nav {
			grid-template-rows: none;
			grid-auto-flow: row;
			margin-top: 0.75rem;
		}

		nav a {
			grid-template-areas: 'n name';
			grid-template-columns: 1.4rem minmax(0, 1fr);
			padding-block: 0.5rem;
		}

		nav a:last-child {
			border-bottom: 0;
		}

		.words,
		.count,
		.back {
			display: none;
		}
	}

	/* Phones: the contents in one column, and the meaning under its word */
	@media (max-width: 600px) {
		.guide {
			margin-top: 1rem;
		}

		.sheet {
			padding: 1.1rem 1.1rem 1.2rem;
		}

		nav {
			grid-template-rows: none;
			grid-auto-flow: row;
		}

		dl div {
			grid-template-columns: minmax(0, 1fr);
			margin-inline: -0.6rem;
			padding-inline: 0.6rem;
		}

		/* The table keeps the case and its question: three columns left the
		   examples a word wide, and each case has its example just below */
		tr > :last-child {
			display: none;
		}
	}
</style>
