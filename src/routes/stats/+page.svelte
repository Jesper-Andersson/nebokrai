<!-- How many people use the site, for its owner only (+page.server.ts says
     who). The layout is "D", signed off in Figma on 2026-11-14 (file
     "Nebokrai design – Stats"): the day chart with its switch from C, and from
     C2 the "where people go" bar, the found / nothing bar and the side column
     (a 13-week calendar, the signed-in share, accounts as narrowing bars and
     the words not found). The top pages and searches are plain tables.

     The second row of two (where people come from, where they are), the
     "guessed" part of the searches bar and the new accounts a week are "A"
     of the page "Usage breakdowns" in "Nebokrai design – Word page", picked
     on 2026-11-15. Every table shows its first rows and opens to the rest
     with the row the word page keeps its later meanings behind.

     Everything comes from src/lib/server/stats.ts and accountStats() in
     users.ts; nothing here is stored in the browser. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, type Snippet } from 'svelte';
	import { RadioGroup } from 'bits-ui';
	import { invalidate } from '$app/navigation';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { DayRow, Ranked } from '#lib/server/stats.ts';
	import { useSettings } from '#lib/settings.ts';
	import { DIRECT, ENGAGED_TWIN, OTHER, SECTION_NAMES, readablePath, shownCount, surgeSpans } from '#lib/stats-sections.ts';

	let { data } = $props();

	// The counts are asked for again every minute while the page is in view,
	// and at once when its tab comes back after a minute or more away. Only
	// the data is loaded again: the chart's switch and the scroll stay put.
	const REFRESH_MS = 60_000;
	onMount(() => {
		let last = Date.now();
		const refresh = () => {
			last = Date.now();
			void invalidate('stats:counts');
		};
		const timer = setInterval(() => {
			if (document.visibilityState === 'visible') refresh();
		}, REFRESH_MS);
		const onVisible = () => {
			if (document.visibilityState === 'visible' && Date.now() - last >= REFRESH_MS) refresh();
		};
		document.addEventListener('visibilitychange', onVisible);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', onVisible);
		};
	});

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let s = $derived(m.stats);

	const number = $derived(new Intl.NumberFormat(settings.lang));
	const shortDate = $derived(new Intl.DateTimeFormat(settings.lang, { day: 'numeric', month: 'short', timeZone: 'UTC' }));
	const dateOf = (day: string) => shortDate.format(new Date(`${day}T12:00:00Z`));
	const percent = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

	type Measure = 'visitors' | 'views' | 'searches';
	let measure = $state<Measure>('visitors');
	const MEASURES: Measure[] = ['visitors', 'views', 'searches'];

	let report = $derived(data.report);
	let days = $derived(report?.days ?? []);
	// What a day counts as on this page, in every figure: only engaged visits
	// (stats.ts, hit.ts) once they were counted, every visit before that, and
	// nothing on a bot surge day (shownCount). The plain count is in each
	// bar's tooltip.
	const shown = shownCount;
	const dayTitle = (day: DayRow) => {
		const all = number.format(day[measure]);
		if (day.surge) return s.surgeDay(dateOf(day.day), all);
		if (day[ENGAGED_TWIN[measure]] === null) return `${dateOf(day.day)}: ${all}`;
		return s.dayShown(dateOf(day.day), number.format(shown(day, measure)), all);
	};
	let counted = $derived(days.filter((d) => !d.surge));
	let surges = $derived(surgeSpans(days));
	let engagedFrom = $derived(days.find((d) => d.engaged_visitors !== null)?.day);
	let highest = $derived(Math.max(1, ...days.map((d) => shown(d, measure))));
	let views = $derived(counted.reduce((sum, d) => sum + shown(d, 'views'), 0));
	let visitorDays = $derived(counted.reduce((sum, d) => sum + shown(d, 'visitors'), 0));
	let signedIn = $derived(counted.reduce((sum, d) => sum + shown(d, 'signed_in_visitors'), 0));
	let searches = $derived(counted.reduce((sum, d) => sum + shown(d, 'searches'), 0));
	let empty = $derived(counted.reduce((sum, d) => sum + shown(d, 'empty_searches'), 0));
	// Searches that found no word but offered a guess: neither found nor nothing
	let guessed = $derived(counted.reduce((sum, d) => sum + shown(d, 'guessed_searches'), 0));
	let found = $derived(Math.max(0, searches - empty - guessed));

	// Rows a table shows before the rest wait behind "N more"
	const FIRST_ROWS = 8;
	const MISSING_SHOWN = 20;

	let devices = $derived(
		(['phone', 'desktop'] as const).map((key) => ({
			key,
			count: report?.breakdowns.device.find((row) => row.key === key)?.count ?? 0
		}))
	);
	let deviceTotal = $derived(devices.reduce((sum, d) => sum + d.count, 0));

	// "UA" as the reader's language names it; a code it does not know stays a code
	const regions = $derived(new Intl.DisplayNames(settings.lang, { type: 'region', fallback: 'code' }));
	const countryName = (code: string) => {
		if (code === OTHER) return s.sections.other;
		try {
			return regions.of(code) ?? code;
		} catch {
			return code;
		}
	};
	const siteName = (key: string) => (key === DIRECT ? s.direct : key === OTHER ? s.sections.other : key);

	let signUps = $derived(data.accounts?.signUps ?? []);
	let mostSignUps = $derived(Math.max(1, ...signUps));
	let best = $derived(
		counted.reduce<DayRow | null>((top, d) => (!top || shown(d, 'visitors') > shown(top, 'visitors') ? d : top), null)
	);

	let sectionTotal = $derived(report ? SECTION_NAMES.reduce((sum, name) => sum + report.sections[name], 0) : 0);

	// The calendar: one column a week, Monday at the top. Its shade is a
	// fifth of the busiest day per step, and none for a day without visitors.
	let busiest = $derived(Math.max(1, ...(report?.calendar ?? []).map((d) => d.visitors)));
	const level = (visitors: number) => (visitors ? Math.ceil((4 * visitors) / busiest) : 0);

	// Accounts as narrowing bars, down to those active lately: any learning
	// counts, not only flashcards, and the owner's own accounts do not
	// (learnerActivity in users.ts; picked by the owner on 2026-12-17).
	let funnel = $derived(
		data.accounts && data.learners
			? [
					...(['users', 'withSavedWords'] as const).map((key) => ({ key, count: data.accounts![key] })),
					...(['month', 'week', 'day'] as const).map((key) => ({ key, count: data.learners![key] }))
				]
			: []
	);
</script>

<PageMeta title="{m.pageTitle.stats} · {m.meta.site}" description={m.meta.stats} />

{#snippet pageCell(row: Ranked)}
	{#if row.key.startsWith('/')}<a href={linkTo(row.key)}>{readablePath(row.key)}</a>
	{:else}{row.key}{/if}
{/snippet}
{#snippet searchCell(row: Ranked)}
	<a href={linkTo(`/?q=${encodeURIComponent(row.key)}`)} lang="uk">{row.key}</a>
{/snippet}
{#snippet siteCell(row: Ranked)}{siteName(row.key)}{/snippet}
{#snippet errorCell(row: Ranked)}<span class="error">{row.key.replace(OTHER, s.sections.other)}</span>{/snippet}
{#snippet countryCell(row: Ranked)}{countryName(row.key)}{/snippet}

{#snippet bodyRows(rows: Ranked[], cell: Snippet<[Ranked]>)}
	<tbody>
		{#each rows as row (row.key)}
			<tr>
				<td>{@render cell(row)}</td>
				<td class="n">{number.format(row.count)}</td>
			</tr>
		{/each}
	</tbody>
{/snippet}

<!-- A table of the largest first: FIRST_ROWS of them, the rest behind a row that opens -->
{#snippet ranked(rows: Ranked[], what: string, counted: string, cell: Snippet<[Ranked]>)}
	{#if rows.length}
		<table>
			<thead><tr><th>{what}</th><th class="n">{counted}</th></tr></thead>
			{@render bodyRows(rows.slice(0, FIRST_ROWS), cell)}
		</table>
		{#if rows.length > FIRST_ROWS}
			<details class="more">
				<summary>
					{s.moreRows(rows.length - FIRST_ROWS)}
					<span class="chevron"><Icon name="chevron-right" size={16} /></span>
				</summary>
				<table class="rest-rows" aria-label={what}>
					{@render bodyRows(rows.slice(FIRST_ROWS), cell)}
				</table>
			</details>
		{/if}
	{:else}
		<p class="note">{s.none}</p>
	{/if}
{/snippet}

<div class="ui-page page">
	<h1 class="ui-title">{m.pageTitle.stats}</h1>
	<!-- The other page that is the owner's alone: corrections readers have suggested -->
	<p class="owner-pages"><a class="ui-btn" href={linkTo('/suggestions')}>{m.suggestReview.link(data.waiting)}</a></p>

	{#if !report}
		<p class="note">{s.off}</p>
	{:else}
		<div class="columns">
			<div class="main">
				<div class="controls">
					<RadioGroup.Root
						class="ui-segmented"
						orientation="horizontal"
						aria-label={s.measure}
						value={measure}
						onValueChange={(value) => (measure = value as Measure)}
					>
						{#each MEASURES as name (name)}
							<RadioGroup.Item class="ui-segment" value={name}>{s[name]}</RadioGroup.Item>
						{/each}
					</RadioGroup.Root>
					<nav class="ranges" aria-label={s.days(data.days)}>
						{#each data.ranges as range (range)}
							<a href="?days={range}" aria-current={range === data.days ? 'page' : undefined}>{s.days(range)}</a>
						{/each}
					</nav>
				</div>

				<div class="chart" role="img" aria-label={s.chart(s[measure], data.days)}>
					{#each days as day (day.day)}
						<div class="column" title={dayTitle(day)}>
							<div class="bar" style:height="{(100 * shown(day, measure)) / highest}%"></div>
						</div>
					{/each}
				</div>
				{#if days.length}
					<div class="axis" aria-hidden="true">
						<span>{dateOf(days[0].day)}</span>
						<span>{dateOf(days[Math.floor(days.length / 2)].day)}</span>
						<span>{dateOf(days[days.length - 1].day)}</span>
					</div>
				{/if}
				{#if best && shown(best, 'visitors')}
					<p class="summary">
						{s.summary(
							data.days,
							number.format(views),
							number.format(report.visitorsADay),
							dateOf(best.day),
							number.format(shown(best, 'visitors'))
						)}
					</p>
				{/if}
				{#if engagedFrom && engagedFrom > days[0].day}
					<p class="summary">{s.peopleSince(dateOf(engagedFrom))}</p>
				{/if}
				{#if surges.length}
					<p class="summary">{s.surgeNote(
							surges.map(({ from, to }) => (from === to ? dateOf(from) : s.surgeSpan(dateOf(from), dateOf(to))))
						)}</p>
				{/if}

				<div class="pair">
					<section aria-labelledby="stats-where">
						<h2 id="stats-where">{s.whereGo}</h2>
						<div class="split" aria-hidden="true">
							{#each SECTION_NAMES as name (name)}
								{#if report.sections[name]}
									<div class="part {name}" style:flex-grow={report.sections[name]}></div>
								{/if}
							{/each}
						</div>
						<ul class="key">
							{#each SECTION_NAMES as name (name)}
								<li>
									<span class="swatch {name}" aria-hidden="true"></span>
									{s.sections[name]} {percent(report.sections[name], sectionTotal)}%
								</li>
							{/each}
						</ul>
						{@render ranked(report.pages, s.page, s.views, pageCell)}
					</section>

					<section aria-labelledby="stats-searches">
						<h2 id="stats-searches">{s.searches}</h2>
						<div class="split" aria-hidden="true">
							{#if found}<div class="part found" style:flex-grow={found}></div>{/if}
							{#if guessed}<div class="part guessed" style:flex-grow={guessed}></div>{/if}
							{#if empty}<div class="part nothing" style:flex-grow={empty}></div>{/if}
						</div>
						<ul class="key">
							<li><span class="swatch found" aria-hidden="true"></span>{s.found} {percent(found, searches)}%</li>
							<li><span class="swatch guessed" aria-hidden="true"></span>{s.guessed} {percent(guessed, searches)}%</li>
							<li><span class="swatch nothing" aria-hidden="true"></span>{s.nothing} {percent(empty, searches)}%</li>
						</ul>
						{@render ranked(report.searches, s.search, s.times, searchCell)}
					</section>
				</div>

				<div class="pair">
					<section aria-labelledby="stats-from">
						<h2 id="stats-from">{s.comeFrom}</h2>
						{@render ranked(report.breakdowns.referrer, s.site, s.visitors, siteCell)}
					</section>

					<section aria-labelledby="stats-are">
						<h2 id="stats-are">{s.whereAre}</h2>
						{#if deviceTotal}
							<div class="split" aria-hidden="true">
								{#each devices as device (device.key)}
									{#if device.count}<div class="part {device.key}" style:flex-grow={device.count}></div>{/if}
								{/each}
							</div>
							<div class="ends">
								{#each devices as device (device.key)}
									<span>{s[device.key]} {percent(device.count, deviceTotal)}%</span>
								{/each}
							</div>
						{/if}
						{@render ranked(report.breakdowns.country, s.country, s.visitors, countryCell)}
					</section>
				</div>

				<section class="errors" aria-labelledby="stats-errors">
					<h2 id="stats-errors">{s.errors}</h2>
					<p class="note">{s.errorsNote}</p>
					{@render ranked(report.errors, s.error, s.times, errorCell)}
				</section>
			</div>

			<aside>
				<section aria-labelledby="stats-weeks">
					<h2 id="stats-weeks">{s.weeks(13)}</h2>
					<div class="calendar">
						{#each report.calendar as day (day.day)}
							<span
								class="cell level-{level(day.visitors)}"
								title={day.surge
									? s.surgeCell(dateOf(day.day))
									: s.dayVisitors(dateOf(day.day), number.format(day.visitors))}
							></span>
						{/each}
					</div>
					<div class="scale" aria-hidden="true">
						<span>{s.fewer}</span>
						{#each [0, 1, 2, 3, 4] as l (l)}<span class="cell level-{l}"></span>{/each}
						<span>{s.more}</span>
					</div>
				</section>

				<section aria-labelledby="stats-accounts">
					<h2 id="stats-accounts">{s.accounts}</h2>
					<p class="share"><b>{percent(signedIn, visitorDays)}%</b> {s.signedIn}</p>
					<div class="split thin" aria-hidden="true">
						{#if signedIn}<div class="part signed" style:flex-grow={signedIn}></div>{/if}
						<div class="part rest" style:flex-grow={Math.max(1, visitorDays - signedIn)}></div>
					</div>
					{#if data.accounts}
						<ul class="funnel">
							{#each funnel as step (step.key)}
								<li>
									<span>{s.funnel[step.key]}</span>
									<b>{number.format(step.count)}</b>
									<span class="track" aria-hidden="true">
										<span class="fill" style:width="{percent(step.count, data.accounts.users)}%"></span>
									</span>
								</li>
							{/each}
						</ul>
						<h3>{s.newAccounts(signUps.length)}</h3>
						<div class="weeks" role="img" aria-label="{s.newAccounts(signUps.length)}: {signUps.join(', ')}">
							{#each signUps as count, week (week)}
								<span title={number.format(count)} style:height="{(100 * count) / mostSignUps}%"></span>
							{/each}
						</div>
					{:else}
						<p class="note">{s.noAccounts}</p>
					{/if}
				</section>

				<section aria-labelledby="stats-missing">
					<h2 id="stats-missing">{s.notFound}</h2>
					<p class="note">{s.notFoundNote}</p>
					{#if report.missing.length}
						<ul class="chips">
							{#each report.missing.slice(0, MISSING_SHOWN) as row (row.key)}
								<li>
									<a class="ui-chip" href={linkTo(`/?q=${encodeURIComponent(row.key)}`)} lang="uk">
										{row.key}&nbsp;<span class="count">{number.format(row.count)}</span>
									</a>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="note">{s.none}</p>
					{/if}
				</section>
			</aside>
		</div>
	{/if}
</div>

<style>
	.owner-pages {
		margin: 0.75rem 0 0;
	}

	.page {
		max-width: var(--frame-width);
		padding-block: var(--gap-block) var(--gap-section);
	}

	h2 {
		margin: 0 0 var(--gap-stack);
		font-family: var(--font-heading);
		font-size: var(--text-xl);
	}

	.note {
		margin: 0 0 var(--gap-stack);
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 19rem;
		gap: var(--gap-section);
		margin-top: var(--gap-block);
	}

	aside {
		display: flex;
		flex-direction: column;
		gap: var(--gap-block);
		padding-left: var(--gap-block);
		border-left: 1px solid var(--border);
	}

	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-stack) var(--gap-stack);
		margin-bottom: var(--gap-stack);
	}

	.ranges {
		display: flex;
		gap: var(--gap-stack);
		font-size: var(--text-sm);
	}

	.ranges a {
		color: var(--muted);
		text-decoration: none;
	}

	.ranges a[aria-current='page'] {
		color: var(--ink);
		font-weight: 700;
	}

	/* The day chart */
	.chart {
		display: flex;
		align-items: flex-end;
		gap: 3px;
		height: 12.5rem;
	}

	.column {
		display: flex;
		flex: 1;
		align-items: flex-end;
		height: 100%;
	}

	.bar {
		width: 100%;
		/* a day without visits still shows where it stands */
		min-height: 2px;
		border-radius: calc(var(--radius-sm) / 2) calc(var(--radius-sm) / 2) 0 0;
		background: var(--accent);
	}

	.axis,
	.ends {
		display: flex;
		justify-content: space-between;
		margin-top: var(--gap-inline);
		color: var(--muted);
		font-size: var(--text-xs);
	}

	.ends {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.summary {
		margin: var(--gap-stack) 0 0;
		color: var(--ink-2);
	}

	.pair {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--gap-block);
		margin-top: var(--gap-section);
	}

	.errors {
		margin-top: var(--gap-section);
	}

	/* A file name with its line has no space to break at */
	.error {
		overflow-wrap: anywhere;
	}

	/* A bar split into parts: where people go, found or not, signed in or not */
	.split {
		display: flex;
		gap: 2px;
		height: 14px;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
	}

	.split.thin {
		height: 10px;
	}

	.part {
		flex-basis: 0;
	}

	.words,
	.found,
	.phone {
		background: var(--accent);
	}
	.search,
	.guessed {
		background: color-mix(in srgb, var(--accent) 55%, var(--surface));
	}
	.learn,
	.nothing,
	.signed,
	.desktop {
		background: var(--gold);
	}
	.saved {
		background: var(--pill-3-line);
	}
	.other {
		background: var(--pill-4-line);
	}
	.rest {
		background: var(--surface-2);
	}

	.key {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-tight) var(--gap-stack);
		margin: var(--gap-stack) 0 0;
		padding: 0;
		color: var(--ink-2);
		font-size: var(--text-sm);
		list-style: none;
	}

	.swatch {
		display: inline-block;
		width: 9px;
		height: 9px;
		margin-right: var(--gap-tight);
		border-radius: calc(var(--radius-sm) / 3);
	}

	table {
		width: 100%;
		margin-top: var(--gap-block);
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}

	th {
		padding: var(--gap-tight) 0;
		border-bottom: 1px solid var(--border);
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
		text-align: left;
	}

	td {
		padding: var(--gap-inline) 0;
		border-bottom: 1px solid var(--surface-2);
		overflow-wrap: anywhere;
	}

	.n {
		padding-left: var(--gap-stack);
		text-align: right;
	}

	td a {
		color: inherit;
		text-decoration: none;
	}

	/* The rest of a table, behind the row the word page keeps its later meanings behind */
	.more {
		margin-top: var(--gap-stack);
	}

	.more > summary {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
		list-style: none;
		cursor: pointer;
	}

	.more > summary::-webkit-details-marker {
		display: none;
	}

	.chevron {
		display: inline-flex;
		transform: rotate(90deg);
		transition: transform var(--duration);
	}

	.more[open] > summary .chevron {
		transform: rotate(-90deg);
	}

	.rest-rows {
		margin-top: var(--gap-inline);
		border-top: 1px solid var(--surface-2);
	}

	h3 {
		margin: var(--gap-block) 0 0;
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	/* New accounts, a bar a week */
	.weeks {
		display: flex;
		align-items: flex-end;
		gap: 3px;
		height: 3rem;
		margin-top: var(--gap-stack);
	}

	.weeks span {
		flex: 1;
		min-height: 2px;
		border-radius: calc(var(--radius-sm) / 2) calc(var(--radius-sm) / 2) 0 0;
		background: var(--accent);
	}

	@media (hover: hover) {
		td a:hover {
			color: var(--link-hover);
			text-decoration: underline;
		}
	}

	/* The 13-week calendar */
	.calendar {
		display: grid;
		grid-template-rows: repeat(7, 14px);
		grid-auto-flow: column;
		grid-auto-columns: 14px;
		gap: 3px;
	}

	.cell {
		display: block;
		width: 14px;
		height: 14px;
		border-radius: calc(var(--radius-sm) / 2);
	}

	.level-0 {
		background: var(--surface-2);
	}
	.level-1 {
		background: color-mix(in srgb, var(--accent) 20%, var(--surface-2));
	}
	.level-2 {
		background: color-mix(in srgb, var(--accent) 40%, var(--surface-2));
	}
	.level-3 {
		background: color-mix(in srgb, var(--accent) 70%, var(--surface-2));
	}
	.level-4 {
		background: var(--accent);
	}

	.scale {
		display: flex;
		align-items: center;
		gap: var(--gap-tight);
		margin-top: var(--gap-inline);
		color: var(--muted);
		font-size: var(--text-xs);
	}

	.scale .cell {
		width: 11px;
		height: 11px;
	}

	.share {
		margin: 0 0 var(--gap-inline);
		color: var(--ink-2);
	}

	.share b {
		color: var(--ink);
		font-size: var(--text-xl);
	}

	.funnel {
		margin: var(--gap-block) 0 0;
		padding: 0;
		list-style: none;
	}

	.funnel li {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--gap-tight) var(--gap-inline);
		margin-bottom: var(--gap-stack);
	}

	.track {
		grid-column: 1 / -1;
		height: 10px;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
	}

	.fill {
		display: block;
		height: 100%;
		border-radius: var(--radius-pill);
		background: var(--accent);
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.count {
		color: var(--muted);
	}

	@media (max-width: 860px) {
		.columns {
			grid-template-columns: minmax(0, 1fr);
		}

		aside {
			padding-left: 0;
			padding-top: var(--gap-block);
			border-left: 0;
			border-top: 1px solid var(--border);
		}
	}

	@media (max-width: 600px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}

		.chart {
			gap: 1px;
			height: 9rem;
		}
	}
</style>
