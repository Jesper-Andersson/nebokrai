<!-- "Words to start with", under the word of the day on the search page: the
     first of the words a beginner meets first (decks.ts FIRST_TO_SAY), each
     with its stress, parts of speech and meanings, the one said to someone
     first (browse.ts sayingWords), and the way on to the thousand commonest
     (user, 2026-12-21).

       Words to start with                         The 1,000 commonest →
       приві́т  interjection, noun  hello; greeting   до́бре  …  OK, all right; well
       дя́кую   interjection        thank you         …
       …

     For every visitor, newcomer or not, and as /common-words writes its rows:
     the meanings are not hidden here, this being a list to learn from. With
     its Latin letters, as the word of the day above has them: a newcomer who
     does not know the alphabet could not read one of the eight (2026-12-25). Ruled
     lines on the page, like "Pick up where you left off" above it. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import { latin } from '#lib/latin.ts';
	import { commonPath, COMMON_WORDS, type CommonWord } from '#lib/browse.ts';
	import { messagesFor, posLabel } from '#lib/i18n.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';

	let { words }: { words: CommonWord[] } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** The words in each of the two columns a wide screen shows. */
	let rows = $derived(Math.ceil(words.length / 2));

	// "pronoun, conjunction", as /common-words writes it
	const parts = (pos: string[]) => pos.map((p) => posLabel(m, p).toLocaleLowerCase(settings.lang)).join(', ');
</script>

<section class="ui-page" aria-labelledby="first-words">
	<div class="head">
		<h2 class="ui-label" id="first-words">{m.home.firstWords}</h2>
		<a class="go" href={linkTo(commonPath())}>{m.home.firstWordsAll(COMMON_WORDS)} <Icon name="arrow-right" size={16} /></a>
	</div>
	<!-- Down the first column, then the second, as /common-words reads -->
	<ul style:--rows={rows}>
		{#each words as entry, i (entry.word)}
			<li class={{ top: i % rows === 0 }}>
				<span class="word">
					<Headword text={entry.headword} size="sm" href={wordPath(entry.word)} />
					{#if settings.roman === 'on'}<span class="roman">{latin(entry.headword)}</span>{/if}
					<i>{parts(entry.pos)}</i>
				</span>
				<span class="gloss" lang="en">{entry.gloss}</span>
			</li>
		{/each}
	</ul>
</section>

<style>
	/* As wide as the search box and the word of the day above it */
	section {
		max-width: var(--search);
		margin-top: 1.5rem;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 0.75rem;
	}

	/* No hairline after the heading, as in PickUp.svelte: the rules here stand between words */
	.head h2 {
		flex: 1;
	}

	.head h2::after {
		content: none;
	}

	.go {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding-block: 0.25rem;
		font-size: var(--text-sm);
		color: var(--accent);
		font-weight: 600;
	}

	@media (hover: hover) {
		.go:hover {
			color: var(--link-hover);
		}
	}

	ul {
		margin: 0.15rem 0 0;
		padding: 0;
		list-style: none;
	}

	/* A rule between two words and nowhere else, as in PickUp.svelte */
	li + li {
		border-top: 1px solid var(--border);
	}

	li {
		display: grid;
		grid-template-columns: minmax(0, 11rem) minmax(0, 1fr);
		align-items: baseline;
		gap: 0 0.75rem;
		padding: 0.55rem 0;
	}

	/* The word and what part of speech it is, the second under the first when it will not fit */
	.word {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.5rem;
	}

	i {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.roman {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.gloss {
		overflow: hidden;
		color: var(--ink-2);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Two columns where there is room: down one, then the other */
	@media (min-width: 601px) {
		ul {
			display: grid;
			grid-auto-flow: column;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-rows: repeat(var(--rows), auto);
			column-gap: 2rem;
		}

		/* The top of the second column has no word above it */
		li.top {
			border-top: none;
		}
	}
</style>
