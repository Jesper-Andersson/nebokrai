<!-- Everything there is to learn with, in five short rows (features.ts): on
     /learn under the path, and at the end of every page it leads to, so that
     going from one to another does not mean going back first.

       Words             Flashcards 24 due     Common words
       Speaking          First phrases 48      Dialogues 6

     On /learn the names carry what is known of each. `end` is for the other
     pages: a block of its own after the page, as wide as that page is, with
     the names alone. Those pages leave it out while a round is under way. -->
<script lang="ts">
	import { linkTo, pagePath } from '#lib/link.ts';
	import { page } from '$app/state';
	import Icon from '#lib/Icon.svelte';
	import { DIALOGUE_IDS } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { FEATURES, type Feature } from '#lib/learn/features.ts';
	import { TEXT_IDS } from '#lib/modern-texts.ts';
	import { POEM_IDS } from '#lib/poems.ts';
	import { PHRASE_COUNT } from '#lib/phrases.ts';
	import { LESSONS } from '#lib/practice/lessons.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		end,
		known
	}: {
		/** Stands after a page: at the reading width, or as wide as the header. */
		end?: 'prose' | 'wide';
		/** What /learn knows of the learner. `stories` is how many /read has: with none, its link is left out. */
		known?: { due: number; letters: number; allLetters: number; stories: number };
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** What stands after a name on /learn. */
	let notes = $derived.by((): Partial<Record<Feature, string>> => {
		if (!known) return {};
		const { note } = m.learn.features;
		return {
			cards: known.due ? note.due(known.due) : '',
			phrases: String(PHRASE_COUNT),
			dialogues: String(DIALOGUE_IDS.length),
			alphabet: known.letters ? note.letters(known.letters, known.allLetters) : String(known.allLetters),
			practice: note.lessons(LESSONS.length),
			stories: String(known.stories),
			modern: String(TEXT_IDS.length),
			poems: String(POEM_IDS.length)
		};
	});
	const shown = (id: Feature) => id !== 'stories' || known?.stories !== 0;
</script>

<nav class={['features', end && 'ui-page end', end]} aria-labelledby="all-features">
	<h2 id="all-features">{m.learn.features.title}</h2>
	<ul class="ui-card">
		{#each FEATURES as group (group.id)}
			<li>
				<span class="group" id="features-{group.id}">
					<span class="mark" aria-hidden="true">
						{#if group.mark}<Icon name={group.mark} size={18} />{:else}<span class="letters" lang="uk">АБВ</span>{/if}
					</span>
					{m.learn.features.group[group.id]}
				</span>
				<ul aria-labelledby="features-{group.id}">
					{#each group.links.filter((link) => shown(link.id)) as link (link.id)}
						<li>
							<a href={linkTo(link.href)} aria-current={pagePath() === link.href ? 'page' : undefined}>{m.learn.features.name[link.id]}{#if pagePath() !== link.href}<span class="go"><Icon name="chevron-right" size={14} /></span>{/if}</a>
							{#if notes[link.id]}<span class="note">{notes[link.id]}</span>{/if}
						</li>
					{/each}
				</ul>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.features {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.6rem;
		/* Laid out by its own width: it stands in /learn's column and under pages of two widths */
		container-type: inline-size;
	}

	.end {
		margin-top: var(--gap-section);
	}

	.end.prose {
		max-width: var(--prose);
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.ui-card {
		padding: 0.25rem 1.25rem;
	}

	.ui-card > li {
		display: grid;
		grid-template-columns: 11rem minmax(0, 1fr);
		align-items: center;
	}

	.ui-card > li + li {
		border-top: 1px solid var(--border);
	}

	.group {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
		color: var(--ink-2);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 1.75rem;
	}

	.letters {
		font-family: var(--font-headword);
		font-size: 0.65rem;
		font-weight: 800;
		letter-spacing: 0.02em;
	}

	li ul {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 1rem;
	}

	li li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		align-content: center;
		gap: 0 var(--gap-inline);
		min-height: 2.9rem;
	}

	a {
		padding-block: 0.3rem;
		color: var(--ink);
		font-weight: 700;
		text-decoration: none;
		overflow-wrap: anywhere;
	}

	/* The arrow says that a name opens something: 23 blue underlined links looked
	   like a page without a design (the owner, 2026-12-23) */
	.go {
		display: inline-flex;
		margin-left: 0.15rem;
		color: var(--muted);
		vertical-align: -0.1em;
	}

	/* The page this stands on: where the reader is, not somewhere to go */
	a[aria-current='page'] {
		color: var(--ink-2);
	}

	@media (hover: hover) {
		a:not([aria-current]):hover,
		a:hover .go {
			color: var(--accent);
		}
	}

	.note {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	/* A phone: the group's name over its two links */
	@container (max-width: 34rem) {
		.ui-card {
			padding: 0.2rem 0.9rem;
		}

		.ui-card > li {
			grid-template-columns: minmax(0, 1fr);
			padding: 0.45rem 0 0.1rem;
		}

		.group {
			font-size: var(--text-xs);
		}

		.mark {
			justify-content: start;
			width: auto;
		}

		li li {
			min-height: 2.4rem;
		}
	}
</style>
