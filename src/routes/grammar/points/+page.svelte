<!-- /grammar/points: every grammar point, for someone who reads them as a
     reference and not along the path, as the user picked it in Figma on
     2026-11-18 ("A", after AllSet's list of A1 grammar points): a table to
     a group, each point by its name, its pattern in a line and an example.

       Grammar points
       Jump to: Verbs · Verbs and their cases · Prepositions · …
       Verbs
       ┌ Point ─────────────── Pattern ──────────── Example ────┐
       │ The present tense     stem + -ю, -єш / -иш  я читаю    │
       └────────────────────────────────────────────────────────┘

     The groups are TOPICS in practice/intros.ts. A pattern is English, as
     the points' pages are; on a phone it goes under the point's name. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import { linkTo } from '#lib/link.ts';
	import CaseList from '#lib/CaseList.svelte';
	import { CASES_PATH } from '#lib/grammar.ts';
	import Mixed from '#lib/Mixed.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import TextPage from '#lib/TextPage.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { LEVELS, LEVEL_SOURCE, TOPICS, introOf, introPath, introTitle, parts, prepositionIndex, type Intro, type Level } from '#lib/practice/intros.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const lessonTitle = (id: string) => {
		const intro = introOf(id);
		return intro && introTitle(intro, settings.lang);
	};
	let m = $derived(messagesFor(settings.lang));

	const topics = TOPICS.map((topic) => ({
		id: topic.id,
		points: topic.points.map(introOf).filter((intro): intro is Intro => intro !== undefined)
	}));

	/** The level shown, or every level; a group with no point at it is left out. */
	let only = $state<Level | null>(null);
	let shown = $derived(
		topics
			.map((topic) => ({ ...topic, points: topic.points.filter((point) => !only || point.level === only) }))
			.filter((topic) => topic.points.length));

	/** The prepositions, each leading to the point that teaches it, or a choice of two (user's pick, 2026-11-18). */
	const words = prepositionIndex();
</script>

<TextPage title={m.intro.points} metaTitle={m.meta.title.points} description={m.meta.grammarPoints}>
	<p class="lead">{m.intro.pointsAbout}</p>
	<!-- The names and patterns below are English in either language; the
	     Ukrainian page says so before a reader meets them, as each point's own page does -->
	{#if m.intro.englishOnly}<p class="about">{m.intro.englishOnly}</p>{/if}
	<p class="jump">
		{m.intro.jumpTo}
		<a href="#cases">{m.intro.sevenCases}</a>
		{#each shown as topic (topic.id)}<a href="#{topic.id}">{m.intro.topics[topic.id]}</a>{/each}
	</p>
	<!-- By word: learners come with у or до, not with a case's name -->
	<div class="words">
		<span class="label">{m.intro.byWord}</span>
		{#each words as entry (entry.word)}
			{#if entry.lessons.length === 1}
				<a class="word" href={linkTo(introPath(entry.lessons[0]))} lang="uk" title={lessonTitle(entry.lessons[0])}>{entry.word}</a>
			{:else}
				<details class="word-choice">
					<summary class="word" lang="uk">{entry.word}</summary>
					<span class="menu">
						{#each entry.lessons as lesson (lesson)}<a href={linkTo(introPath(lesson))}><Mixed text={lessonTitle(lesson) ?? ''} /></a>{/each}
					</span>
				</details>
			{/if}
		{/each}
	</div>
	<div class="chips" role="group" aria-label={m.intro.showLevel}>
		<button type="button" class="chip" aria-pressed={only === null} onclick={() => (only = null)}>{m.intro.allLevels}</button>
		{#each LEVELS as level (level)}
			<button type="button" class="chip" aria-pressed={only === level} onclick={() => (only = level)}>
				{level} <span class="name">{m.intro.levels[level]}</span>
			</button>
		{/each}
		<a class="from" href={LEVEL_SOURCE.url} target="_blank" rel="noopener">{m.intro.levelFrom}</a>
	</div>

	<!-- The cases before the lessons: a lesson teaches one use of a case, its page all of them -->
	<h2 id="cases">{m.intro.sevenCases}</h2>
	<p class="about">{m.intro.sevenCasesAbout}</p>
	<CaseList />
	<p class="about"><a href={linkTo(CASES_PATH)}>{m.intro.caseTables}</a></p>

	{#each shown as topic (topic.id)}
		<h2 id={topic.id}>{m.intro.topics[topic.id]}</h2>
		{#if m.intro.topicAbout[topic.id]}<p class="about"><Mixed text={m.intro.topicAbout[topic.id] ?? ''} /></p>{/if}
		<div class="wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">{m.intro.point}</th>
						<th scope="col" class="lv">{m.intro.level}</th>
						<th scope="col" class="pattern">{m.intro.pattern}</th>
						<th scope="col">{m.intro.example}</th>
					</tr>
				</thead>
				<tbody>
					{#each topic.points as point (point.id)}
						<tr>
							<th scope="row">
								<a href={linkTo(introPath(point.id))}><Mixed text={introTitle(point, settings.lang)} /><span class="go"><Icon name="chevron-right" size={14} /></span></a>
								<span class="under" lang="en"><Mixed text={point.pattern} lang="en" /></span>
							</th>
							<td><span class="ui-level" data-level={point.level} title={m.intro.levels[point.level]}>{point.level}</span></td>
							<td class="pattern" lang="en"><Mixed text={point.pattern} lang="en" /></td>
							<td class="example">{#each parts(point.example) as part, i (i)}{#if part.mark}<b lang="uk">{part.text}</b>{:else if part.uk}<span lang="uk">{part.text}</span>{:else}{part.text}{/if}{/each}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/each}
</TextPage>

<FeatureList end="prose" />

<style>
	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.9rem;
		color: var(--muted);
		font-family: var(--font-text);
		font-size: var(--text-sm);
	}

	.about {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The table on a frame of its own, as picked: it is the page's content,
	   not a table among text */
	.wrap {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
	}

	/* Fixed columns, so the five tables line up under each other */
	table {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
		font-family: var(--font-text);
	}

	thead th:first-child {
		width: 31%;
	}

	thead th.lv {
		width: 3.25rem;
	}

	thead th.pattern {
		width: 27%;
	}

	/* The words, as small chips in the reading face, before the level chips */
	.words {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		margin-top: 0.75rem;
		font-family: var(--font-text);
	}

	.words .label {
		margin-right: 0.2rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.word {
		padding: 0.05rem 0.65rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--accent);
		font-family: var(--font-reading);
		text-decoration: none;
		cursor: pointer;
	}

	.word-choice {
		position: relative;
	}

	.word-choice summary {
		list-style: none;
	}

	.word-choice summary::-webkit-details-marker {
		display: none;
	}

	.word-choice[open] summary {
		border-color: var(--accent);
	}

	/* A word taught in two points: its two pages, under it */
	.menu {
		position: absolute;
		z-index: 5;
		top: calc(100% + 0.3rem);
		left: 0;
		display: grid;
		gap: 0.2rem;
		width: max-content;
		max-width: 18rem;
		padding: 0.5rem 0.7rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-md);
		background: var(--surface);
		box-shadow: var(--shadow-pop);
		font-size: var(--text-sm);
	}

	/* On a phone the word can stand at the right edge, and its list went out over
	   it: there the list begins where the row of words does */
	@media (max-width: 600px) {
		.words {
			position: relative;
		}

		.word-choice {
			position: static;
		}

		.menu {
			top: auto;
			box-sizing: border-box;
			max-width: 100%;
			margin-top: 0.3rem;
		}
	}

	.menu a {
		min-height: 24px;
		color: var(--accent);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.75rem;
		font-family: var(--font-text);
	}

	.chip {
		padding: 0.15rem 0.7rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface);
		color: var(--ink-2);
		font: inherit;
		font-size: var(--text-sm);
		font-weight: 600;
		cursor: pointer;
	}

	.chip .name {
		color: var(--muted);
		font-weight: 400;
	}

	.chip[aria-pressed='true'] {
		border-color: var(--ink);
		background: var(--ink);
		color: var(--bg);
	}

	.chip[aria-pressed='true'] .name {
		color: inherit;
	}

	.chips .from {
		margin-left: auto;
		padding-block: 0.15rem;
		color: var(--muted);
		font-size: var(--text-xs);
	}

	thead th {
		padding: 0.5rem 0.75rem;
		background: var(--surface-2);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: left;
	}

	tbody th,
	td {
		padding: 0.55rem 0.75rem;
		border-top: 1px solid var(--border);
		text-align: left;
		vertical-align: baseline;
	}

	tbody th {
		font-weight: 600;
	}

	tbody th a {
		display: block;
		padding-right: 1rem;
		color: var(--ink);
		text-decoration: none;
	}

	/* What says that it opens something, now that it is neither blue nor underlined.
	   It takes no width, and its room is the link's padding: where a name filled
	   its line, the arrow stood alone on the next (eight of 45 on a laptop) */
	.go {
		display: inline-flex;
		width: 0;
		margin-inline: 0.15rem -0.15rem;
		color: var(--accent);
		vertical-align: -0.1em;
	}

	@media (hover: hover) {
		tbody th a:hover {
			color: var(--accent);
		}
	}

	td.pattern {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.example {
		font-family: var(--font-reading);
	}

	.example b {
		color: var(--accent);
	}

	/* The pattern under the name, shown only where its column is not */
	.under {
		display: none;
	}

	@media (max-width: 600px) {
		.pattern {
			display: none;
		}

		.under {
			display: block;
			margin-top: 0.15rem;
			color: var(--muted);
			font-size: var(--text-sm);
			font-weight: 400;
		}

		/* Widths that count the padding in, and less of it: with 55% and the
		   padding on top, the name and the level took 296 of a phone's 356px
		   and left the example 60px, cut off mid-word («я чита…») under a
		   heading that read "Exam" */
		th,
		td {
			box-sizing: border-box;
			padding-inline: 0.5rem;
		}

		thead th:first-child {
			width: 45%;
		}

		thead th.lv {
			/* «Рівень» in one piece: at 4.1rem its last letter stood on a line of its own */
			width: 4.5rem;
		}

		.example {
			overflow-wrap: anywhere;
		}

		.chip .name {
			display: none;
		}
	}

	/* Large text on a phone: the example had 39px, a letter or two a line. It goes
	   under the lesson and its level, and the headings above the columns go */
	@media (max-width: 21rem) {
		.wrap {
			position: relative;
		}

		thead {
			position: absolute;
			clip-path: inset(50%);
		}

		tbody tr {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			border-top: 1px solid var(--border);
		}

		tbody :is(th, td) {
			border-top: 0;
		}

		tbody th {
			flex: 1;
			min-width: 0;
			overflow-wrap: anywhere;
		}

		.example {
			flex-basis: 100%;
			padding: 0 0.75rem 0.55rem;
		}
	}
</style>
