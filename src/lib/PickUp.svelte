<!-- "Pick up where you left off", under the word of the day on the search
     page: a line each for the flashcards, the grammar rules and the saved
     words, with what is waiting there and the way in.

       Flashcards        12 cards to review     Review →
       Grammar           3 rules to practise    Practise →
       Saved words       34 words               Open →

     and above them, on a day when first phrases practised earlier are to be
     practised again (phrases.ts), a line for those.

     For someone who has been here before: a line is shown once its part has
     been begun. One who has begun but has no card yet, having practised only
     letters or phrases or taken only the placement test, gets their next step
     in the same lines (learn/start.ts nextSteps).

     A newcomer, as /learn counts one (isNewcomer), gets the ways in (user,
     2026-12-21): the first phrases, which ask nothing, then the three that
     /learn leads to:

       Learn Ukrainian here, free
       Start wherever suits you. No account needed.
       First phrases     Hello, thank you and more           Listen →
       The alphabet      The 33 letters and how they sound   Start →
       First words       The 500 commonest, as flashcards    Learn →
       Placement test    Know some already? Find your level  Take it →

     On a first visit they stand over the word of the day, which is why it is
     drawn in here: on a phone only the first of the four was on the first
     screen, under a hard word with its English hidden, and nothing said that
     the site teaches (2026-12-22). They are then in the page the server sends,
     so nothing moves when the script arrives. On a later visit the server
     cannot tell who has begun, and they stay under the word as before.

     Each does what /learn's answer of the same kind does before it goes.

     Nothing is asked of the server for it. The counts are the ones the header
     and /learn show, from what this browser holds (review.svelte.ts,
     saved.svelte.ts), so they arrive when the page has loaded. Ruled lines on
     the page, with no frame: the word of the day above is the page's one card. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { knownAmong, metAmong } from '#lib/alphabet/drill.ts';
	import { ALPHABET_LETTERS } from '#lib/alphabet/letters.ts';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { FOLLOW_KEY, isNewcomer, nextSteps, readsLetters } from '#lib/learn/start.ts';
	import { dueGroups, groupPath, nextGroup, type Progress } from '#lib/phrases.ts';
	import { dueRules } from '#lib/practice/due.ts';
	import { POINTS, isPointKey } from '#lib/practice/points.ts';
	import { plan } from '#lib/review/cards.ts';
	import { COMMON_DECKS, reviewWords, withStartDeck } from '#lib/review/decks.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		first,
		quiet,
		daily
	}: {
		/** This visit is this browser's first, as far as the server can tell. */
		first: boolean;
		/** Nothing but the word of the day: the on-screen keyboard is open, to type with. */
		quiet: boolean;
		/** The word of the day. */
		daily: Snippet;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	let m = $derived(messagesFor(settings.lang));

	// Set in the browser only: the server knows of no card, and a time of its
	// own would not match the browser's
	let now = $state(0);
	onMount(() => {
		now = Date.now();
	});
	let phrases = $derived<Progress>(review.progress.phrases?.sets ?? {});

	let phrasesDue = $derived(now ? dueGroups(phrases, dayNumber(now)) : []);

	let keys = $derived([...review.cards.keys()]);
	let wordsBegun = $derived(keys.some((key) => !isPointKey(key)));
	let rules = $derived(keys.filter(isPointKey));

	/** As the header counts them: on a learning step or due, in every deck not paused. New words wait and are not counted. */
	let cardsDue = $derived.by(() => {
		if (!now || !wordsBegun || !saved.ready) return 0;
		const words = reviewWords(review.settings, saved.items.map((item) => item.word), saved.lists, review.common);
		const today = plan(review.cards, words, 0, now);
		return today.learning.length + today.due.length;
	});
	let rulesDue = $derived(dueRules(POINTS.map(({ id }) => id), review.cards, now).length);
	let savedCount = $derived(saved.ready ? saved.items.length : 0);

	let begun = $derived(wordsBegun || rules.length > 0 || savedCount > 0);
	let phrasesBegun = $derived(Object.keys(phrases).length > 0);
	/** Nothing done yet, whatever is saved. Before the browser's own copy is read, as the server has it. */
	let fresh = $derived(now ? isNewcomer({
		words: wordsBegun,
		rules: rules.length > 0,
		placed: (review.progress.placement?.results.length ?? 0) > 0,
		phrases: phrasesBegun,
		reviewDays: review.days,
		practisedDays: review.practisedDays
	}) : first);
	let newcomer = $derived(fresh && !begun);

	// --- The next step of one who has begun and has no card yet ---

	const LETTERS = ALPHABET_LETTERS.map(({ letter }) => letter);
	let letters = $derived(review.progress.alphabet?.letters ?? {});
	let known = $derived(knownAmong(letters, LETTERS));
	let met = $derived(metAmong(letters, LETTERS));
	let phrasesNext = $derived(nextGroup(phrases));
	let steps = $derived(now ? nextSteps({
		started: !fresh,
		cards: keys.length > 0,
		phrases: phrasesBegun && phrasesNext !== null && !phrasesDue.length,
		reads: readsLetters({ known, total: LETTERS.length, skipped: review.progress.alphabet?.skipped ?? false }, review.start),
		words: review.start <= COMMON_DECKS[COMMON_DECKS.length - 1].to
	}) : []);
	// A thousand is written 1,000 in English and 1000 in Ukrainian
	const number = (n: number) => (settings.lang === 'uk' ? String(n) : n.toLocaleString('en'));

	let shown = $derived(now > 0 && !newcomer && (begun || phrasesDue.length > 0 || steps.length > 0));

	/** As /learn's follow(true): the levelled path is wanted, so /learn leads with it from now on. */
	function follow() {
		try {
			localStorage.setItem(FOLLOW_KEY, 'on');
		} catch {
			// Storage blocked: /learn asks again
		}
	}

	/**
	 * To the first cards, with the deck they are in switched on first. The
	 * reviews are loaded here and not before, so the dictionary page costs the
	 * account nothing until someone asks for flashcards.
	 */
	async function toWords(event: MouseEvent) {
		event.preventDefault();
		await review.load();
		const decks = withStartDeck(review.settings, review.start);
		if (decks) review.change(decks);
		await goto(linkTo('/review?start'));
	}

	/** As /learn's readsCyrillic: the letters are known, so straight to the words. */
	function firstWords(event: MouseEvent) {
		const alphabet = new Alphabet(review);
		alphabet.load();
		alphabet.skip();
		follow();
		return toWords(event);
	}
</script>

<!-- One line: the name, what waits there, and the way in. The whole of it is
     the link. Only "Review →" was one until 2026-11-16, a small thing to hit at
     the far end of a wide line. -->
{#snippet line(href: string, name: string, waits: string, go: string, onclick?: (event: MouseEvent) => void)}
	<li>
		<a href={linkTo(href)} {onclick}>
			<b>{name}</b>
			<span class="waits">{waits}</span>
			<span class="go">{go} <Icon name="arrow-right" size={16} /></span>
		</a>
	</li>
{/snippet}

{#snippet waysIn()}
	<section class="ui-page" aria-labelledby="start-here">
		<h2 class="ui-label" id="start-here">{m.home.newHere}</h2>
		<p class="lead">{m.home.newHereLead}</p>
		<ul>
			{@render line(groupPath('hello'), m.home.start.phrases, m.home.start.phrasesText, m.home.start.phrasesGo, follow)}
			{@render line('/alphabet', m.home.start.letters, m.home.start.lettersText(LETTERS.length), m.home.start.lettersGo, follow)}
			{@render line('/review?start', m.home.start.words, m.home.start.wordsText, m.home.start.wordsGo, firstWords)}
			{@render line('/placement', m.home.start.placement, m.home.start.placementText, m.home.start.placementGo, follow)}
		</ul>
	</section>
{/snippet}

{#if first && newcomer && !quiet}{@render waysIn()}{/if}
{@render daily()}
{#if quiet}
	<!-- Only the word of the day -->
{:else if shown}
	<section class="ui-page" aria-labelledby="pick-up">
		<h2 class="ui-label" id="pick-up">{m.home.pickUp}</h2>
		<ul>
			{#if phrasesDue.length}
				{@render line(groupPath(phrasesDue[0]), m.home.start.phrases, m.phrases.groupsDue(phrasesDue.length), m.learn.action.rulesGo)}
			{/if}
			{#each steps as step (step)}
				{#if step === 'phrases' && phrasesNext}
					{@render line(groupPath(phrasesNext), m.home.start.phrases, m.phrases.next(m.phrases.group[phrasesNext]), m.home.start.phrasesGo)}
				{:else if step === 'letters'}
					{@render line(met ? '/alphabet?next' : '/alphabet', m.home.start.letters,
						met < LETTERS.length ? m.learn.today.met(met, LETTERS.length) : m.learn.today.known(known, LETTERS.length),
						m.home.start.lettersGo)}
				{:else if step === 'words'}
					{@render line('/review?start', m.home.start.words,
						review.start > 1 ? m.path.startingFrom(number(review.start)) : m.home.start.wordsText, m.home.start.wordsGo, toWords)}
				{:else if step === 'grammar'}
					{@render line('/practice', m.learn.kind.grammar, m.home.start.grammarText, m.learn.action.rulesGo)}
				{/if}
			{/each}
			{#if wordsBegun}
				{@render line('/review', m.learn.kind.cards, cardsDue ? m.learn.action.cardsDue(cardsDue) : m.learn.action.cardsNone, m.learn.action.cardsGo)}
			{/if}
			{#if rules.length}
				{@render line(rulesDue ? '/practice?start' : '/practice', m.learn.kind.grammar,
					rulesDue ? m.learn.action.rulesDue(rulesDue) : m.learn.action.rulesNone, m.learn.action.rulesGo)}
			{/if}
			{#if savedCount}
				{@render line('/saved', m.pageTitle.saved, m.home.savedCount(savedCount), m.home.savedGo)}
			{/if}
		</ul>
	</section>
{:else if newcomer && !first}
	{@render waysIn()}
{/if}

<style>
	/* As wide as the search box and the word of the day above it */
	section {
		max-width: var(--search);
		margin-top: 1.5rem;
	}

	/* No rule after the heading here: a rule in this list stands between two
	   entries and nowhere else. With the heading's and the first entry's, one
	   entry alone had two lines over it and nothing to part (user, 2026-11-16). */
	h2::after {
		content: none;
	}

	.lead {
		margin: 0.1rem 0 0;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	ul {
		margin: 0.15rem 0 0;
		padding: 0;
		list-style: none;
	}

	li + li {
		border-top: 1px solid var(--border);
	}

	a {
		display: flex;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
		padding: 0.7rem 0;
		color: inherit;
		text-decoration: none;
	}

	/* The three names in one column, so what waits lines up under them */
	b {
		min-width: 11rem;
	}

	.waits {
		flex: 1;
		color: var(--ink-2);
	}

	.go {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
		white-space: nowrap;
	}

	@media (hover: hover) {
		a:hover .go {
			color: var(--link-hover);
		}

		a:hover b {
			color: var(--accent);
		}
	}

	/* On a phone: the name and the way in on one line, what waits under them */
	@media (max-width: 600px) {
		a {
			flex-wrap: wrap;
		}

		b {
			flex: 1;
			min-width: 0;
		}

		.waits {
			order: 1;
			flex-basis: 100%;
			font-size: var(--text-sm);
		}
	}
</style>
