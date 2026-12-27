<!-- "Pick up where you left off", between the search box and the word of the day
     on the search page: the next thing to do today, and a way to the rest.

       Next letters            7 of 33 letters started     Start →
       All of today            2 more things to do         See all →

     For someone who has been here before: the first of today's list that is not
     done, the same as /learn has, in its words and its order (learn/today.ts).
     Until 2026-12-24 the whole list stood under the word of the day, with its
     first line at 591 of a phone's 664 pixels, under a hard word (the owner's
     pick, "C": only the next thing, so that the word is still on the first
     screen). With one thing left or none, the second line is the saved words.
     With the list done, one line says so. The list comes in a file of its own,
     which a newcomer never fetches: the lessons' names are in it.

     Only the browser knows what was begun, so the two lines arrive after the
     page. Room is kept for them, or the word of the day would jump down: a
     script in app.html marks the page before it is drawn (data-begun).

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
	import { page } from '$app/state';
	import { ALPHABET_LETTERS } from '#lib/alphabet/letters.ts';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { FOLLOW_KEY, isNewcomer } from '#lib/learn/start.ts';
	import type { taskText } from '#lib/learn/today-text.ts';
	import type { LearnDay } from '#lib/learn/today.svelte.ts';
	import { readKept } from '#lib/placement-kept.ts';
	import { groupPath } from '#lib/phrases.ts';
	import { isPointKey } from '#lib/practice/points.ts';
	import { withStartDeck } from '#lib/review/decks.ts';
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
	/** A placement test begun here and not finished: said on its line below. */
	let placementLeft = $state(false);
	onMount(() => {
		now = Date.now();
		placementLeft = readKept(() => localStorage, page.data.user?.id ?? null, now) !== null;
	});

	let keys = $derived([...review.cards.keys()]);
	let savedCount = $derived(saved.ready ? saved.items.length : 0);
	/** Nothing done yet and nothing saved. Before the browser's own copy is read, as the server has it. */
	let newcomer = $derived(now ? isNewcomer({
		words: keys.some((key) => !isPointKey(key)),
		rules: keys.some(isPointKey),
		placed: (review.progress.placement?.results.length ?? 0) > 0,
		saved: savedCount > 0,
		phrases: Object.keys(review.progress.phrases?.sets ?? {}).length > 0,
		reviewDays: review.days,
		practisedDays: review.practisedDays
	}) : first);

	// --- Today's list, for one who has begun ---

	let day = $state.raw<LearnDay | null>(null);
	let textOf = $state.raw<typeof taskText | null>(null);
	let asked = false;
	/** The list's file could not be fetched. */
	let missing = $state(false);
	$effect(() => {
		if (!now || newcomer || asked) return;
		asked = true;
		void Promise.all([import('#lib/learn/today.svelte.ts'), import('#lib/learn/today-text.ts')]).then(([today, text]) => {
			const made = new today.LearnDay(review, saved);
			made.load(page.data.user?.id ?? null);
			day = made;
			textOf = text.taskText;
		}).catch(() => {
			// No connection: a line to /learn, which may be kept here
			missing = true;
		});
	});
	// Kept to the hour: a page left open, or come back to with the Back button,
	// said the next morning that everything was done for today
	$effect(() => {
		const made = day;
		if (!made) return;
		const tick = () => (made.now = Date.now());
		const timer = setInterval(tick, 60_000);
		window.addEventListener('pageshow', tick);
		return () => {
			clearInterval(timer);
			window.removeEventListener('pageshow', tick);
		};
	});
	let left = $derived(day?.tasks.filter((task) => !task.done) ?? []);
	/** Not before the list has something to say: it waits for the cards to be counted. */
	let shown = $derived(!newcomer && (missing || !!day?.tasks.length));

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
	async function toWords(event: MouseEvent, href = '/review?start') {
		event.preventDefault();
		await review.load();
		if (day) day.startWords();
		else {
			const decks = withStartDeck(review.settings, review.start);
			if (decks) review.change(decks);
		}
		await goto(linkTo(href));
	}

	/**
	 * The first words, and the letters still to learn after them. Until
	 * 2026-12-22 this also noted that the learner reads Cyrillic, which nothing
	 * on the line says, and the alphabet was gone from a beginner's plan.
	 */
	function firstWords(event: MouseEvent) {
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
			{@render line('/alphabet', m.home.start.letters, m.home.start.lettersText(ALPHABET_LETTERS.length), m.home.start.lettersGo, follow)}
			{@render line('/review?start', m.home.start.words, m.home.start.wordsText, m.home.start.wordsGo, firstWords)}
			{@render line('/placement', m.home.start.placement,
				placementLeft ? m.learn.today.placementKept : m.home.start.placementText, placementLeft ? m.placement.resume : m.home.start.placementGo, follow)}
		</ul>
	</section>
{/snippet}

{#if first && newcomer && !quiet}{@render waysIn()}{/if}
{#if quiet}
	<!-- Only the word of the day -->
{:else if shown}
	<section class="ui-page next" aria-labelledby="pick-up">
		<h2 class="ui-label" id="pick-up">{m.home.pickUp}</h2>
		<ul>
			{#if day && textOf && left[0]}
				{@const task = left[0]}
				{@const text = textOf(m, task, day.about)}
				{@render line(text.href, text.name, text.about, text.go,
					task.kind === 'words' && !task.due ? (event) => toWords(event, text.href) : undefined)}
			{:else}
				{@render line('/learn', m.learn.today.title, missing ? '' : m.learn.today.allDone, m.learn.today.see)}
			{/if}
			{#if left.length > 1}
				{@render line('/learn', m.home.allToday, m.home.moreToday(left.length - 1), m.home.allTodayGo)}
			{:else if savedCount}
				{@render line('/saved', m.pageTitle.saved, m.home.savedCount(savedCount), m.home.savedGo)}
			{/if}
		</ul>
	</section>
{:else if !newcomer}
	<!-- As tall as the lines to come. `now`: from here on the browser has read what it holds, and it is known that they come -->
	<div class={['ui-page next room', { sure: now }]} aria-hidden="true">
		<p class="ui-label">&nbsp;</p>
		<ul>
			{#each [0, 1] as i (i)}<li><span class="row"><b>&nbsp;</b><span class="waits">&nbsp;</span><span class="go">&nbsp;</span></span></li>{/each}
		</ul>
	</div>
{/if}
{@render daily()}
{#if newcomer && !first && !quiet}{@render waysIn()}{/if}

<style>
	/* As wide as the search box and the word of the day above it */
	section,
	.room {
		max-width: var(--search);
		margin-top: 1.5rem;
	}

	/* Between the box and the word of the day, near the box */
	.next {
		margin-block: 0.5rem 1rem;
	}

	/* Nobody is told of the room, and it is not there for one who has begun nothing here */
	.room {
		visibility: hidden;
	}

	.room p {
		margin: 0;
	}

	:global(:root:not([data-begun])) .room:not(.sure) {
		display: none;
	}

	/* No rule after the heading here: a rule in this list stands between two
	   entries and nowhere else. With the heading's and the first entry's, one
	   entry alone had two lines over it and nothing to part (user, 2026-11-16). */
	h2::after,
	.room p::after {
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

	a,
	.row {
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
		a,
		.row {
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
