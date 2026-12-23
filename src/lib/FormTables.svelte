<!-- The declension or conjugation tables of one entry. A verb has four
     (present, future, past, imperative): they share one place on the page and
     Melt Tabs chooses which is shown, so each table can be wide enough to read
     on a phone. A single table is shown as it is.

     The names of the rows and columns can be pressed for a note (Term.svelte),
     and each has Ukrainian beside it that says the same thing: a case has the
     question it answers (Genitive: кого? чого?), a gender its pronoun, and a
     verb form the pronoun it goes with (я чита́ю).

     A switch above the tables chooses between the table and "Test yourself",
     which covers the forms, to recall them from the names of their rows: say
     the form, press its place, and it is shown; pressed again, it is covered
     again. Nothing is marked right or wrong and nothing is kept:
     the learner is the judge. The dictionary form's own cell stays in sight
     (coverable in forms.ts).

     The third choice, "Type them", asks the forms of the table on show one at
     a time and marks them (FormDrill.svelte). It is offered where there are a
     few forms to ask, and fetched only when it is chosen: most who open a
     word never do, and this is the site's most visited page. -->
<script lang="ts">
	import { tick } from 'svelte';
	import { RadioGroup } from 'bits-ui';
	import { Tabs } from 'melt/builders';
	import { cellKey, coverable, type CellItem, type FormTable } from '#lib/forms.ts';
	import { HINTS, termOfLabel } from '#lib/grammar.ts';
	import { formLabel, messagesFor, tagLabel } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import type { SuggestPlace } from '#lib/suggest.ts';
	import { stressMoved } from './stress.ts';
	import Stressed from './Stressed.svelte';
	import SuggestEdit from './SuggestEdit.svelte';
	import Term from './Term.svelte';

	// `headword` is what each form's stress is compared with; leave it out and
	// no form is marked as moving the stress.
	// `suggest` names the entry while the word page's pencil is pressed: each
	// form can then be pressed to suggest a correction (SuggestEdit.svelte).
	// `word` is the dictionary form where `headword` was left out of the
	// comparing: a pronoun's typed round has to say which word it asks.
	let { tables, headword = '', word = headword, suggest = null }: {
		tables: FormTable[];
		headword?: string;
		word?: string;
		suggest?: Pick<SuggestPlace, 'word' | 'pos' | 'headword'> | null;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	// One instance per entry: the word page makes a new one for each entry.
	// svelte-ignore state_referenced_locally
	const tabs = new Tabs<string>({ value: tables[0].title });
	let tabbed = $derived(tables.length > 1);

	const GENDERS = ['Masculine', 'Feminine', 'Neuter'];

	// A verb with a present tense is imperfective, and its future is said two
	// ways: in one word, which is what Wiktionary's table holds (роби́тиму),
	// and in two (бу́ду роби́ти), which is the one heard more and the one a
	// learner coming from another Slavic language looks for. Without a line
	// about it the Future tab read as the whole of the future.
	let twoWordFuture = $derived(Boolean(headword) && tables.some((table) => table.title === 'Present'));

	// --- Covering the forms ---

	type Mode = 'table' | 'test' | 'type';
	let mode = $state<Mode>('table');
	let covered = $derived(mode === 'test');
	/** The covered cells pressed open, by their keys. Replaced, never changed in place. */
	let shown = $state.raw<ReadonlySet<string>>(new Set());
	let cover = $derived(coverable(tables, headword));

	function setMode(next: Mode) {
		mode = next;
		shown = new Set();
		// Fetched the first time it is chosen, and again after a failure
		if (next === 'type' && (!drill || drillFailed)) {
			drillFailed = false;
			drill = import('./FormDrill.svelte');
			drill.catch(() => (drillFailed = true));
		}
	}

	function flip(key: string) {
		const next = new Set(shown);
		if (!next.delete(key)) next.add(key);
		shown = next;
	}

	// --- Typing the forms ---

	/** Fewer forms than this make no round. */
	const FEWEST = 4;
	let typable = $derived(coverable(tables, word).cells.length >= FEWEST);
	let drill = $state.raw<Promise<typeof import('./FormDrill.svelte')>>();
	let drillFailed = false;
	let modes: HTMLElement | null = $state(null);

	/** From the end of a round back to the table: the button pressed is gone, so the switch takes the focus. */
	function toTable() {
		setMode('table');
		void tick().then(() => modes?.querySelector<HTMLElement>('[data-state="checked"]')?.focus());
	}
</script>

<!-- A row's or column's name, and under it the Ukrainian hint when asked for -->
<!-- A numeral's table brings the questions of its cases (скількох?): a noun's are not asked of it -->
{#snippet name(label: string, hinted: boolean, asks?: Record<string, string>)}
	{@const term = termOfLabel(label)}
	{@const hint = asks ? asks[label] : term && HINTS[term]}
	{#if term}<Term id={term}>{formLabel(m, label)}</Term>{:else}{formLabel(m, label)}{/if}
	<!-- A no-break space keeps "на" with its question, so a narrow column breaks between the two -->
	{#if hinted && term && hint}<span class="hint" lang="uk">{hint.replaceAll('на ', 'на ')}</span>{/if}
{/snippet}

<!-- The forms of one cell: one to a line, each with the note that tells it from the others -->
{#snippet forms(cell: CellItem[], pressable: boolean)}
	{#each cell as item, i}
		<!-- {' '}: Svelte drops a space at the start of a block, and the note ran into the form -->
		{#if i}<br />{/if}<SuggestEdit
			place={pressable && suggest ? { ...suggest, target: 'form', form_tags: item.tags } : null}
			label={m.suggest.part.form(item.tags.join(', '))}
			current={item.form}
		><Stressed text={item.form} moved={stressMoved(headword, item.form)} /></SuggestEdit>{#if item.note}{' '}<small lang={settings.lang}
				>{tagLabel(m, settings.lang, item.note)}</small
			>{/if}
	{:else}<span class="none">—</span>{/each}
{/snippet}

{#if cover.cells.length}
	<div class="tools">
		<RadioGroup.Root
			class="ui-segmented mode"
			orientation="horizontal"
			aria-label={m.word.mode}
			value={mode}
			onValueChange={(value) => setMode(value as Mode)}
			bind:ref={modes}
		>
			<RadioGroup.Item class="ui-segment" value="table">{m.word.table}</RadioGroup.Item>
			<RadioGroup.Item class="ui-segment" value="test">{m.word.cover}</RadioGroup.Item>
			{#if typable}<RadioGroup.Item class="ui-segment" value="type">{m.word.type}</RadioGroup.Item>{/if}
		</RadioGroup.Root>
		{#if covered}
			<span class="how">{m.word.coverHow}</span>
			<span class="count" role="status">{m.word.coverCount(shown.size, cover.cells.length)}</span>
			{#if shown.size}
				<button type="button" class="again" onclick={() => (shown = new Set())}>{m.word.coverAgain}</button>
			{/if}
		{/if}
	</div>
{/if}

{#if tabbed}
	<div {...tabs.triggerList} class="tabs">
		{#each tables as table (table.title)}
			<button {...tabs.getTrigger(table.title)} type="button">{formLabel(m, table.title)}</button>
		{/each}
	</div>
{/if}

{#each tables as table (table.title)}
	<!-- The pronouns of an adjective's columns (він, воно, вона, вони). A noun's
	     Singular and Plural get none: "вони" over one column alone explains nothing. -->
	{@const gendered = table.columns.some((col) => GENDERS.includes(col))}
	<div {...tabbed ? tabs.getContent(table.title) : {}} class:table-wrap={mode !== 'type'}>
	{#if mode === 'type'}
		<!-- The table on show and no other: its tab chooses the tense, and choosing another starts a round of that -->
		{#if drill && (!tabbed || tabs.value === table.title)}
			{#await drill then { default: FormDrill }}
				<!-- Two words found only in VESUM share a page's place: a new word is a new round -->
				{#key tables}<FormDrill {table} {tables} headword={word} {toTable} />{/key}
			{:catch}
				<p class="also" role="alert">{m.word.typeFailed}</p>
			{/await}
		{/if}
	{:else}
		<table class:gendered>
			<!-- Read out, not shown, when the tab above already names the table -->
			<caption class:ui-sr-only={tabbed}>
				{#if tabbed}{formLabel(m, table.title)}{:else}{@render name(table.title, false)}{/if}
			</caption>
			{#if table.columns.some(Boolean)}
				<thead>
					<tr>
						<td></td>
						{#each table.columns as col}<th scope="col">{@render name(col, gendered)}</th>{/each}
					</tr>
				</thead>
			{/if}
			<tbody>
				{#each table.rows as row (row.label)}
					<!-- On a phone an adjective's case gets a line of its own above its four
					     forms, so that the forms have the whole width. Only drawn: the row's
					     own header below still names the row to a screen reader. -->
					{#if gendered}
						<tr class="case" aria-hidden="true">
							<th colspan={table.columns.length}>{@render name(row.label, true, table.asks)}</th>
						</tr>
					{/if}
					<tr>
						<!-- A verb's rows have their pronouns in the cells -->
						<th scope="row">{@render name(row.label, !row.leads, table.asks)}</th>
						{#each row.cells as cell, c}
							{@const key = cellKey(table.title, row.label, c)}
							<td lang="uk">
								{#if cell.length && row.leads?.[c]}<span class="lead">{row.leads[c]}</span>{' '}{/if}
								{#if covered && cell.length && key !== cover.given}
									<!-- Stays a button once open, so that the keyboard keeps its place and it can be covered again -->
									<button
										type="button"
										class="cover"
										class:open={shown.has(key)}
										aria-expanded={shown.has(key)}
										aria-label={shown.has(key)
											? undefined
											: `${m.word.coverShow}: ${[row.label, table.columns[c]].filter(Boolean).map((label) => formLabel(m, label)).join(', ')}`}
										onclick={() => flip(key)}
									>
										{#if shown.has(key)}{@render forms(cell, false)}{/if}
									</button>
								{:else}
									{@render forms(cell, true)}
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
		{#if table.title === 'Future' && twoWordFuture}
			<p class="also">
				{m.word.twoWordFuture}
				<span lang="uk">бу́ду, бу́деш, бу́де, бу́демо, бу́дете, бу́дуть</span>{m.word.twoWordFutureThen}
				<b lang="uk">бу́ду <Stressed text={headword} /></b>.
			</p>
		{/if}
	{/if}
	</div>
{/each}

<style>
	/* Under the Future table: the other way to say it */
	.also {
		margin: 0.6rem 0 0;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	/* The switch that covers the forms, and beside it what to do and how far one has come */
	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem 0.75rem;
		margin-bottom: 0.6rem;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* Choices as wide as their words, not the whole column */
	.tools :global(.mode) {
		display: inline-flex;
	}

	.tools :global(.mode .ui-segment) {
		flex: none;
		padding-inline: 0.8rem;
	}

	/* Three choices in Ukrainian were 3px too wide for a 390px phone, and the last fell to a second line */
	@media (max-width: 600px) {
		.tools :global(.mode .ui-segment) {
			padding-inline: 0.5rem;
		}
	}

	.count {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.again {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
	}

	/* A covered form: a place to press, the same size whatever word is under
	   it, so that its length gives nothing away */
	.cover {
		display: inline-block;
		min-width: 6rem;
		min-height: 1.7rem;
		margin: -0.15rem 0;
		padding: 0.15rem 0.4rem;
		border: 1px dashed var(--border-strong);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		color: inherit;
		font: inherit;
		text-align: left;
		vertical-align: top;
		cursor: pointer;
	}

	/* Alone in its cell, it is drawn out to the left by its padding, so that a
	   form shown starts where the table prints it. After a verb's pronoun
	   (я, ми) it keeps its distance. */
	.cover:first-child {
		margin-left: -0.4rem;
	}

	/* Open: the form as the table prints it, still a button to cover it again */
	.cover.open {
		border-color: transparent;
		background: none;
	}

	@media (hover: hover) {
		.cover:hover {
			border-color: var(--accent);
		}
	}

	@media (pointer: coarse) {
		.cover {
			min-height: 2.1rem;
		}
	}

	.tabs {
		display: flex;
		gap: 0.25rem;
		margin-bottom: 0.6rem;
		overflow-x: auto;
		border-bottom: 1px solid var(--border);
		scrollbar-width: none;
	}

	.tabs button {
		position: relative;
		padding: 0.5rem 0.75rem;
		border: 0;
		background: none;
		color: var(--muted);
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
	}

	.tabs button[data-active] {
		color: var(--ink);
	}

	.tabs button[data-active]::after {
		content: '';
		position: absolute;
		inset: auto 0.75rem 0;
		height: 2px;
		border-radius: 2px;
		background: var(--gold);
	}

	.tabs button:focus-visible {
		outline-offset: -2px;
		border-radius: var(--radius-md);
	}

	@media (pointer: coarse) {
		.tabs button {
			padding-block: 0.75rem;
		}
	}

	/* A table as a book prints one: a rule under its name and hairlines between
	   the rows, with no frame and no filled header. The entry around it is
	   already a card. */
	/* A container, so that an adjective's table can change its layout by the
	   room it has, which beside the meanings is less than the screen suggests */
	.table-wrap {
		max-width: 100%;
		overflow-x: auto;
		container-type: inline-size;
	}

	/* The `hidden` attribute of a tab that is not chosen must win over the rule above */
	.table-wrap[hidden] {
		display: none;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 1rem;
	}

	/* Under tabs the name is only read out, and the tabs' own rule stands here */
	caption {
		padding: 0 0 0.4rem;
		border-bottom: 1px solid var(--border-strong);
		font-weight: 700;
		text-align: left;
	}

	th,
	td {
		padding: 0.45rem 0.9rem;
		border-bottom: 1px solid var(--border);
		text-align: left;
		vertical-align: top;
	}

	/* The first column starts at the entry's left edge, under Meanings and Forms */
	tr > :first-child {
		padding-left: 0;
	}

	tbody tr:last-child > * {
		border-bottom: 0;
	}

	th {
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		white-space: nowrap;
	}

	/* The row labels keep to their own width, so the forms start close to them */
	tbody th {
		width: 1%;
		padding-right: 2rem;
	}

	/* The forms are words, set like the headword above them */
	td {
		font-family: var(--font-headword);
		font-weight: 600;
	}

	td small,
	.lead {
		color: var(--muted);
		font-weight: 400;
	}

	/* Under the name it explains, and lighter: кого? чого? */
	.hint {
		display: block;
		font-size: var(--text-xs);
		font-weight: 400;
	}

	.none {
		color: var(--muted);
		font-weight: 400;
	}

	/* A phone: the noun table was 380px in a 320px card, and the plural ran
	   out of sight ("небокраї" showed as "небо", 2026-11-15). Narrower gaps,
	   the case question may break ("на кому? / на чому?") and the type is a
	   step smaller, so both columns fit without scrolling, on a 412px phone
	   even with its text set to 120%. */
	@media (max-width: 600px) {
		table {
			font-size: var(--text-sm);
		}

		th {
			font-size: var(--text-xs);
		}

		th,
		td {
			padding: 0.35rem 0.4rem;
		}

		tr > :last-child {
			padding-right: 0;
		}

		tbody th {
			padding-right: 0.75rem;
		}

		.hint {
			white-space: normal;
		}
	}

	/* An adjective's four columns (він, воно, вона, вони) did not fit beside
	   the case names: 87px over on a 412px phone with text at 120%, and 90px
	   over in the forms column beside the meanings, which is never wider than
	   411px. Where the box is narrower than the table needs, the case moves to
	   a line above its forms, "Genitive кого? чого?", and a hairline parts the
	   genders. Measured in rem, so a larger text size switches it sooner. */
	@container (max-width: 40rem) {
		.gendered thead > tr > :first-child,
		.gendered tbody > tr:not(.case) > th {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}

		.gendered .case {
			display: table-row;
		}

		.gendered .case > th {
			width: auto;
			padding: 0.5rem 0 0;
			border-bottom: 0;
			white-space: normal;
		}

		.gendered .case .hint {
			display: inline;
			margin-left: 0.4rem;
		}

		.gendered td {
			padding: 0.15rem 0.4rem 0.4rem;
		}

		.gendered thead th {
			padding-inline: 0.4rem;
		}

		.gendered tr > :last-child {
			padding-right: 0;
		}

		.gendered td:first-of-type,
		.gendered thead th:first-of-type {
			padding-left: 0;
		}

		/* Four covered forms of 6rem did not fit either: each fills its column,
		   which hides as much, since the columns are as wide as their names */
		.gendered .cover {
			width: 100%;
			min-width: 0;
		}

		.gendered td:first-of-type > .cover:first-child {
			margin-left: 0;
		}

		.gendered td + td,
		.gendered thead th + th {
			border-left: 1px solid var(--border);
		}
	}

	/* Where there is room the case keeps its place at the start of the row */
	.case {
		display: none;
	}
</style>
