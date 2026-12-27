<!-- The eleven ways in to everything there is to learn with (features.ts): on
     /learn under the path, and at the end of every page they lead to, so that
     going from one to another does not mean going back first.

       First phrases >                 Alphabet  12 of 33 >
       Things to say from day one      Learn to read the 33 letters

     On /learn each says what it is, a few picks stand over the list (picks.ts),
     and a box finds a page by what it is for, those behind the hubs too. On a
     phone that must not make /learn longer than the 23 bare names did (the
     owner, 2026-12-23: a draft with a line under every name "turned out longer
     than before"). So there one pick is shown, and the first six ways stand
     two to a row without their line.

     `end` is for the other pages: a block of its own after the page, as wide as
     that page is, with the names alone. Those pages leave it out while a round
     is under way. -->
<script lang="ts">
	import { linkTo, pagePath } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import { finds, isAsked } from '#lib/find.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import Mixed from '#lib/Mixed.svelte';
	import { ALL_WAYS, FEATURES, MARKS, NAMED_ALONE, WAYS, isHub, wayHref, wayTo, type Mark as Sign, type Way } from '#lib/learn/features.ts';
	import Mark from '#lib/learn/Mark.svelte';
	import type { Pick } from '#lib/learn/picks.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		end,
		known
	}: {
		/** Stands after a page: at the reading width, or as wide as the header. */
		end?: 'prose' | 'wide';
		/** What /learn knows of the learner. `stories` is how many /read has: with none, they are not found. */
		known?: { due: number; letters: number; allLetters: number; stories: number; picks: readonly Pick[] };
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let t = $derived(m.learn.features);

	/** What stands after a name on /learn. */
	let notes = $derived<Partial<Record<Way, string>>>(known ? {
		cards: known.due ? t.note.due(known.due) : '',
		alphabet: known.letters ? t.note.letters(known.letters, known.allLetters) : ''
	} : {});

	let query = $state('');
	let asked = $derived(isAsked(query));
	let found = $derived(asked ? ALL_WAYS.filter((id) => {
		if (id === 'stories' && known?.stories === 0) return false;
		// "Reading" finds the poems too: a page is looked for by its hub's name as well
		const hub = isHub(id) ? id : wayTo(id);
		return finds(query, [t.name[id], t.about[id], t.name[hub], isHub(id) ? '' : t.keys[id]]);
	}) : []);

	const setName = (pick: Extract<Pick, { why: 'next' }>): string => (m[pick.id].name as Record<string, string>)[pick.set];
</script>

{#snippet way(id: Way, mark: Sign | undefined, alone: boolean)}
	{@const here = pagePath() === wayHref(id)}
	<li class={{ alone }}>
		{#if mark}<Mark {mark} />{/if}
		<span class="text">
			<a href={linkTo(wayHref(id))} aria-current={here ? 'page' : undefined}>{t.name[id]}</a>
			{#if notes[id]}<span class="note">{notes[id]}</span>{/if}
			{#if known}<span class="about"><Mixed text={t.about[id]} /></span>{/if}
		</span>
		{#if !here}<span class="go"><Icon name="chevron-right" size={16} /></span>{/if}
	</li>
{/snippet}

<!-- data-on-every-page: a new name in this list is no news of the 500 pages it ends (scripts/page-texts.ts).
     On Learn, which has the long list, it is what the page is about. -->
<nav class={['features', end && 'ui-page end', end, { bare: !known }]} aria-labelledby="all-features" data-on-every-page={known ? undefined : ''}>
	<div class="head">
		<h2 id="all-features">{t.title}</h2>
		{#if known}
			<input class="ui-field" type="search" bind:value={query} placeholder={t.find.hint} aria-label={t.find.label} autocomplete="off" />
		{/if}
	</div>
	{#if known}
		<p class="count" role="status">{asked ? (found.length ? t.find.found(found.length) : t.find.none) : ''}</p>
	{/if}

	{#if asked}
		{#if found.length}
			<ul class="ui-card ways">
				{#each found as id (id)}{@render way(id, undefined, false)}{/each}
			</ul>
		{/if}
	{:else}
		{#if known?.picks.length}
			<ul class="picks">
				{#each known.picks as pick (pick.id)}
					<li class="ui-card">
						<Mark mark={MARKS[pick.id]} />
						<span class="text">
							<span class="why">{pick.why === 'next' ? t.pick.next(t.name[pick.id]) : t.pick.untried}</span>
							<a href={linkTo(pick.why === 'next' ? `${FEATURES[pick.id]}/${pick.set}` : FEATURES[pick.id])}>{pick.why === 'next' ? setName(pick) : t.name[pick.id]}</a>
						</span>
						<span class="go"><Icon name="chevron-right" size={16} /></span>
					</li>
				{/each}
			</ul>
		{/if}
		<ul class="ui-card ways">
			{#each WAYS as id, i (id)}{@render way(id, MARKS[id], i < NAMED_ALONE)}{/each}
		</ul>
	{/if}
</nav>

<style>
	.features {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.75rem;
		/* Laid out by its own width: it stands in /learn's column and under pages of two widths */
		container-type: inline-size;
	}

	.end {
		margin-top: var(--gap-section);
	}

	.end.prose {
		max-width: var(--prose);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem 1rem;
	}

	.head .ui-field {
		width: 18rem;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.count {
		margin: 0;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	/* Kept in the page while empty, or a screen reader does not hear it filled; no gap for it */
	.count:empty {
		position: absolute;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ways {
		gap: 0 1.5rem;
		padding: 0.5rem 1.25rem;
	}

	li {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.6rem;
	}

	/* The last of eleven keeps to its column, with an empty place beside it:
	   across the whole row its arrow stood far from its name and out of line
	   with the others, which "looks awkward" (the owner, 2026-12-24). Only a
	   page the filter finds alone has the row, as there is nothing to line up with. */
	.ways li:only-child {
		grid-column: 1 / -1;
	}

	.text {
		flex: 1;
		min-width: 0;
		padding-block: 0.4rem;
		line-height: 1.35;
	}

	/* A name in the text's own colour, a blue arrow at the row's end, and the whole
	   row to press: 23 blue underlined links looked like a page without a design
	   (the owner, 2026-12-23) */
	a {
		color: var(--ink);
		font-weight: 700;
		text-decoration: none;
		overflow-wrap: anywhere;
	}

	a::after {
		position: absolute;
		inset: 0;
		border-radius: var(--radius-md);
		content: '';
	}

	a:focus-visible {
		outline: none;
	}

	a:focus-visible::after {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}

	/* The page this stands on: where the reader is, not somewhere to go */
	a[aria-current='page'] {
		color: var(--ink-2);
	}

	.note {
		margin-left: 0.35rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
		white-space: nowrap;
	}

	.about,
	.why {
		display: block;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.go {
		display: flex;
		flex: none;
		color: var(--accent);
	}

	@media (hover: hover) {
		li:hover a:not([aria-current]) {
			color: var(--accent);
		}
	}

	.picks {
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 0.75rem;
	}

	.picks li {
		padding: 0.25rem 1rem;
	}

	.bare li {
		min-height: 2.9rem;
	}

	/* A phone */
	@container (max-width: 34rem) {
		.head .ui-field {
			width: 100%;
		}

		.picks {
			grid-template-columns: minmax(0, 1fr);
		}

		.picks li + li {
			display: none;
		}

		.picks li {
			padding: 0.1rem 0.9rem;
		}

		.ways {
			gap: 0 0.75rem;
			padding: 0.3rem 0.9rem;
		}

		.ways li {
			gap: 0.5rem;
			min-height: 2.75rem;
		}

		.features:not(.bare) .ways li:not(.alone) {
			grid-column: 1 / -1;
		}

		.features:not(.bare) .alone .about {
			display: none;
		}

		/* A note too long for its half goes under the name, in line with it */
		.alone .note {
			margin-left: 0;
		}

		/* Two to a row, the arrow stays: without it a name and an icon do not read as a link */
		.alone,
		.bare .ways li {
			gap: 0.4rem;
		}
	}
</style>
