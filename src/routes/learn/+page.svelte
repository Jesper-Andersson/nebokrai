<!-- /learn, as the user picked it in Figma on 2026-11-18 ("B" for a
     newcomer, "B4a merged" for the dashboard).

     A newcomer, who has reviewed nothing, practised no phrases or letters and
     taken no placement test, is
     asked where they start from: three answers, each a whole row that leads
     where that learner should begin. The first two begin with the first
     phrases (/phrases, the owner's pick, 2026-12-21), to be heard and said
     before anything is asked, and go on from there to the letters or the first
     words; the third is the placement test.

     The dashboard: a narrow rail for what is about the learner (the week
     and the last fortnight's reviews), and a wide column for what to do.
     Under the path stands the list of every page there is to learn
     with (FeatureList.svelte; the owner's pick, 2026-12-22), then Vocabulary with
     the cards due, and Grammar points with the lesson to practise next. The
     first nine points were listed there too, two screens of a phone, and what
     came after them was 3.5 screens down; they are a link away.
     The levelled path is there for a learner who asks for it, by choosing a
     first step or "Follow the path", and for one at the first two stages who
     has not hidden it (a choice kept in this browser): some learn in their
     own order.

     Between the two, while the letters are being learnt, stands today's short
     list (TodayCard.svelte; user's pick "1B", 2026-12-17): one round of the
     letters used to open the whole dashboard, with nothing in it yet. "Show
     everything on this page" opens it all the same, and is remembered.

     Nothing new is stored but those choices: words and rules are flashcards
     (review.svelte.ts), the letters are the alphabet drill's boxes
     (alphabet.svelte.ts), and all of it is in the browser, so the server
     renders the frame and the figures arrive when the page has loaded. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import KeptNote from '#lib/KeptNote.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { metAmong, stateOf as letterState } from '#lib/alphabet/drill.ts';
	import { ALPHABET_LETTERS as ALPHABET } from '#lib/alphabet/letters.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import ActivityCard from '#lib/learn/ActivityCard.svelte';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import GoalCard from '#lib/learn/GoalCard.svelte';
	import GrammarPoints from '#lib/learn/GrammarPoints.svelte';
	import PathCard from '#lib/learn/PathCard.svelte';
	import TodayCard from '#lib/learn/TodayCard.svelte';
	import VocabularyCard from '#lib/learn/VocabularyCard.svelte';
	import { FOLLOW_KEY, isNewcomer, parseChoice, showsPath, showsToday, type PathChoice } from '#lib/learn/start.ts';
	import { atStart, learnerInput, pathOf, workingStage } from '#lib/path.ts';
	import { POINTS, cardKey, isPointKey } from '#lib/practice/points.ts';
	import { plan } from '#lib/review/cards.ts';
	import { dayKey } from '#lib/review/days.ts';
	import { WORTH_KEEPING, mayForget, thisBrowser } from '#lib/review/forget.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { COMMON_DECKS, newWords, reviewWords, withStartDeck } from '#lib/review/decks.ts';
	import { dialoguePath, dialogueReturns, type DialogueProgress } from '#lib/dialogues.ts';
	import { numberPath, numberReturns, type NumberProgress } from '#lib/numbers/sets.ts';
	import { dueGroups, groupPath, nextGroup, type Progress } from '#lib/phrases.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { textsRead } from '#lib/review/progress.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	const alphabet = new Alphabet(review);
	let m = $derived(messagesFor(settings.lang));

	let now = $state(Date.now());

	/** This browser may delete the cards of someone who stays away a week (review/forget.ts). */
	let atRisk = $state(false);
	onMount(() => {
		atRisk = mayForget(thisBrowser());
	});
	let warn = $derived(atRisk && Math.max(review.cards.size, saved.items.length) >= WORTH_KEEPING);

	/** Whether the learner asked for the levelled path, or to hide it: kept in this browser alone. */
	let pathChoice = $state<PathChoice>(null);
	/** The whole dashboard was asked for while today's list would do. */
	const EVERYTHING_KEY = 'learn-everything';
	let everything = $state(false);
	/** The groups of first phrases practised already, and those to practise again today. */
	let phrases = $derived<Progress>(review.progress.phrases?.sets ?? {});
	let phrasesDue = $derived(dueGroups(phrases, dayNumber(now)));
	/** The next group of them, for one who has begun, and whether a round was finished today. */
	let phrasesNext = $derived(nextGroup(phrases));
	let phrasesToday = $derived(Object.values(phrases).some(({ day }) => day === dayNumber(now)));
	/** The same for the everyday dialogues. */
	let dialogues = $derived<DialogueProgress>(review.progress.dialogues?.sets ?? {});
	let dialoguesDue = $derived(dialogueReturns.due(dialogues, dayNumber(now)));
	/** And for the numbers, dates, time and prices. */
	let numbersDue = $derived(numberReturns.due((review.progress.numbers?.sets ?? {}) as NumberProgress, dayNumber(now)));

	onMount(() => {
		void review.load();
		// All three, switched on or not: the words known count them all
		review.fetchDecks(COMMON_DECKS.map((deck) => deck.id));
		alphabet.load();
		try {
			pathChoice = parseChoice(localStorage.getItem(FOLLOW_KEY));
			everything = localStorage.getItem(EVERYTHING_KEY) === '1';
		} catch {
			// Storage blocked: the path stays away, and can be shown for this visit
		}
		const tick = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(tick);
	});

	// Hiding is kept as 'off', not as nothing: a learner at the first stages is
	// shown the path unasked, and must not have it come back after hiding it
	function follow(on: boolean) {
		pathChoice = on ? 'on' : 'off';
		try {
			localStorage.setItem(FOLLOW_KEY, pathChoice);
		} catch {
			// Kept for this visit only
		}
	}

	function showEverything(on: boolean) {
		everything = on;
		try {
			if (on) localStorage.setItem(EVERYTHING_KEY, '1');
			else localStorage.removeItem(EVERYTHING_KEY);
		} catch {
			// For this visit only
		}
	}

	// Until then every figure would be a nought that is not true
	let ready = $derived(review.ready && saved.ready && alphabet.ready);

	// --- Flashcards: the words ---

	let savedWords = $derived(saved.items.map((item) => item.word));
	/** As /review counts them, and the header: reviews from every deck not paused, new words from the ones ticked. */
	let cardsToday = $derived(plan(
		review.cards, reviewWords(review.settings, savedWords, saved.lists, review.common), review.settings.new_per_day, now,
		newWords(review.settings, savedWords, saved.lists, review.common, review.start)));
	let wordsBegun = $derived([...review.cards.keys()].some((key) => !isPointKey(key)));

	// --- Grammar: the rules ---

	// A rule with no sentences is never asked (/practice leaves it out too)
	let offered = $derived(POINTS.filter((point) => data.sentences[point.id]).map((point) => point.id));
	let rulesBegun = $derived(offered.map(cardKey).some((key) => review.cards.has(key)));

	// --- The letters ---

	let letters = $derived.by(() => {
		const counts = { new: 0, learning: 0, known: 0 };
		for (const { letter } of ALPHABET) counts[letterState(alphabet.progress[letter])] += 1;
		return counts;
	});

	// A newcomer has reviewed nothing: no card, no rule, no day, no placement
	// test. The test counts (2026-11-18): the third answer below leads to it,
	// and a learner it has placed has somewhere to start. The letters did not
	// count, being where a newcomer starts; a finished round of them does since
	// 2026-12-17 (owner's decision D4), or "I'm new" led back to this question.
	let placed = $derived((review.progress.placement?.results.length ?? 0) > 0);
	let started = $derived(!isNewcomer({
		words: wordsBegun, rules: rulesBegun, placed, phrases: Object.keys(phrases).length > 0, reviewDays: review.days, practisedDays: review.practisedDays
	}));

	// --- The path ---

	/** The stories read; null where /read has none, which leaves them out of the path. */
	let texts = $derived(data.stories ? textsRead(review.progress.reading) : null);
	let pathLetters = $derived({ known: letters.known, total: ALPHABET.length, skipped: alphabet.skipped });
	let decksHere = $derived(COMMON_DECKS.every((deck) => review.common.has(deck.id)));
	// At the letters or the first words the path leads, unless the learner hid it.
	// Past the letters it waits for the decks: without them every word looks unknown.
	let path = $derived(ready
		? pathOf(learnerInput({
			cards: review.cards, common: review.common, frequency: review.frequency, letters: pathLetters,
			start: review.start, offered, placed: review.placedLessons, texts, now
		}))
		: null);
	let early = $derived(path !== null && atStart(path) && (path.current === null || decksHere));
	let following = $derived(showsPath(pathChoice, early));

	// --- Today's short list, while the letters are being learnt ---

	let wordCards = $derived([...review.cards.values()].filter((card) => !isPointKey(card.word)));
	// A test that placed the learner at the very start, as one who knew none of
	// its words, moved nothing: they keep today's short list, not a page of
	// noughts (2026-12-21)
	let placedAhead = $derived(placed && (review.start > 1 || review.placedLessons.size > 0));
	const todayFor = (all: boolean) => started && path !== null && showsToday({
		stage: workingStage(path).id, words: wordCards.length, rules: rulesBegun, placed: placedAhead, choice: pathChoice, everything: all
	});
	let calm = $derived(todayFor(everything));
	/** The whole page stands where the list could: a way back to it. */
	let couldBeCalm = $derived(!calm && todayFor(false));
	let met = $derived(metAmong(alphabet.progress, ALPHABET.map(({ letter }) => letter)));

	/**
	 * Before following a link to /review?start: switch on the deck the first
	 * words are in, the 500 commonest or where the placement test put the
	 * learner, so that there the first card comes up with no deck to find and
	 * no second button.
	 */
	function firstWords() {
		const decks = withStartDeck(review.settings, review.start);
		if (decks) review.change(decks);
	}

	/** What the list of features says after their names: nothing the learner did is counted until it is read. */
	let known = $derived({
		due: ready ? cardsToday.learning.length + cardsToday.due.length : 0,
		letters: ready ? letters.known : 0,
		allLetters: ALPHABET.length,
		stories: data.stories
	});

	/** The first phrases not practised yet, and once all have been, `then`. */
	const phrasesFirst = (then: string) => {
		const group = nextGroup(phrases);
		return group ? groupPath(group) : then;
	};

	/** The second answer: the letters are read already, so the first words come after the phrases. */
	function readsCyrillic() {
		alphabet.skip();
		follow(true);
		firstWords();
	}
</script>

<PageMeta title="{m.pageTitle.learn} · {m.meta.site}" description={m.meta.learn} />

<!-- First phrases, dialogues or numbers practised on an earlier day, to be practised again today -->
{#snippet again(href: string, mark: 'speaker' | 'message', title: string, which: string[])}
	<a class="choice again" href={linkTo(href)}>
		<span class="mark" aria-hidden="true"><Icon name={mark} size={22} /></span>
		<span class="choice-text">
			<b>{title}</b>
			<span>{which.join(' · ')}</span>
		</span>
		<Icon name="arrow-right" size={22} />
	</a>
{/snippet}
{#snippet practiseAgain()}
	{#if phrasesDue.length}
		{@render again(groupPath(phrasesDue[0]), 'speaker', m.phrases.remind, phrasesDue.map((id) => m.phrases.group[id]))}
	{/if}
	{#if dialoguesDue.length}
		{@render again(dialoguePath(dialoguesDue[0]), 'message', m.dialogues.remind, dialoguesDue.map((id) => m.dialogues.name[id]))}
	{/if}
	{#if numbersDue.length}
		{@render again(numberPath(numbersDue[0]), 'speaker', m.numbers.remind, numbersDue.map((id) => m.numbers.name[id]))}
	{/if}
{/snippet}

<!-- One answer to "where are you starting from?": the whole row is the link -->
{#snippet choice(href: string, name: string, text: string, mark: 'letters' | 'cards' | 'list', onclick?: () => void)}
	<li>
		<a class="choice" href={linkTo(href)} {onclick}>
			<span class="mark" aria-hidden="true">
				{#if mark === 'letters'}<span class="letters" lang="uk">АБВ</span>{:else}<Icon name={mark} size={22} />{/if}
			</span>
			<span class="choice-text">
				<b>{name}</b>
				<span>{text}</span>
			</span>
			<Icon name="arrow-right" size={22} />
		</a>
	</li>
{/snippet}

<div class={['ui-page page', { waiting: !ready, newcomer: !started || calm }]}>
	{#if !started}
		<div class="main start">
			{@render practiseAgain()}
			<div>
				<h1 class="title">{m.learn.start.title}</h1>
				<p class="lead">{m.learn.start.lead}</p>
			</div>
			<ul class="choices">
				<!-- Each answer turns the path on before the link is followed: the learner said where they start -->
				{@render choice(
					phrasesFirst('/alphabet'), m.learn.start.fresh.name, m.learn.start.fresh.text(ALPHABET.length), 'letters', () => follow(true))}
				{@render choice(phrasesFirst('/review?start'), m.learn.start.reads.name, m.learn.start.reads.text, 'cards', readsCyrillic)}
				{@render choice('/placement', m.learn.start.knows.name, m.learn.start.knows.text, 'list', () => follow(true))}
			</ul>
			<FeatureList {known} />
			<div class="kept"><KeptNote newcomer {warn} /></div>
		</div>
	{:else if calm}
		<div class="main calm">
			<h1 class="ui-sr-only">{m.pageTitle.learn}</h1>
			<GoalCard {now} {ready} />
			{@render practiseAgain()}
			<PathCard {now} {ready} {offered} {texts} letters={pathLetters} title={m.learn.today.title}>
				<TodayCard
					{met} known={letters.known} total={ALPHABET.length}
					lettersToday={review.letterDays.includes(dayKey(now))}
					due={cardsToday.learning.length + cardsToday.due.length}
					wordsToday={wordCards.filter((card) => dayNumber(card.added_at) === dayNumber(now)).length}
					begun={wordsBegun}
					phrases={phrasesNext} {phrasesToday}
					onlearnnew={firstWords}
				/>
			</PathCard>
			<FeatureList {known} />
			<p class="ways">
				<button type="button" class="quiet" onclick={() => showEverything(true)}>{m.learn.today.everything}</button>
				<button type="button" class="quiet" onclick={() => alphabet.skip()}>{m.learn.start.reads.name}</button>
			</p>
			<div class="kept"><KeptNote {warn} /></div>
		</div>
	{:else}
		<!-- No heading on show: the lit tab says where this is. Kept for those
		     who move about by headings. -->
		<h1 class="ui-sr-only">{m.pageTitle.learn}</h1>
		<aside class="rail">
			<!-- Where all this is kept, for someone who has no account to keep it
			     in: first in the rail, and first on a phone (user, 2026-11-16) -->
			<div class="kept"><KeptNote {warn} /></div>
			<div class="goal-slot"><GoalCard {now} {ready} /></div>
			<div class="activity-slot"><ActivityCard {now} {ready} /></div>
		</aside>

		<div class="main">
			{@render practiseAgain()}
			{#if following}
				<div class="path-slot">
					<PathCard {now} {ready} {offered} {texts} letters={pathLetters}
						onskipletters={() => alphabet.skip()} onhide={() => follow(false)} />
					{#if couldBeCalm}
						<button type="button" class="quiet back" onclick={() => showEverything(false)}>{m.learn.today.onlyToday}</button>
					{/if}
				</div>
			{:else}
				<p class="plan path-slot">
					{m.learn.plan.ask}
					<button type="button" class="link" onclick={() => follow(true)}>{m.learn.plan.follow}</button>:
					{m.learn.plan.about}
				</p>
			{/if}
			<!-- The rest of the first phrases, for one who began them and is still at the first words -->
			{#if early && phrasesNext && Object.keys(phrases).length && !phrasesDue.length}
				{@render again(groupPath(phrasesNext), 'speaker', m.home.start.phrases, [m.phrases.next(m.phrases.group[phrasesNext])])}
			{/if}
			<div class="features-slot"><FeatureList {known} /></div>
			<div class="vocab-slot"><VocabularyCard {now} {ready} today={cardsToday} onlearnnew={firstWords} /></div>
			<div class="grammar-slot"><GrammarPoints {offered} {now} {ready} /></div>
		</div>
	{/if}
</div>

<style>
	/* As wide as the header: the rail, and the column of what to do */
	.page {
		display: grid;
		grid-template-columns: 16rem minmax(0, 1fr);
		align-items: start;
		gap: 1.5rem 2.25rem;
		max-width: var(--frame-width);
		padding-block: 1rem 2rem;
	}

	/* A newcomer's page is one column, at a width for reading */
	.newcomer {
		grid-template-columns: minmax(0, 48rem);
		justify-content: center;
	}

	.main,
	.rail {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 1.75rem;
	}

	.rail {
		gap: 1rem;
	}

	/* Which of the two faces to show, the newcomer's question or the
	   dashboard, is known only when the browser's progress has been read:
	   until then neither is shown, so that a learner of months does not see
	   the question flash by. Shown after two seconds whatever happens, for a
	   browser where the script never runs. */
	.waiting > :not(h1) {
		opacity: 0;
		animation: appear 0s 2s forwards;
	}

	@keyframes appear {
		to {
			opacity: 1;
		}
	}

	/* Today's list: the whole page, and past the letters, for those who want either */
	.ways {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.5rem 1.5rem;
		margin: 0;
	}

	.quiet {
		padding: 0.1rem 0;
		border: 0;
		background: none;
		color: var(--on-page);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	.back {
		margin-top: 0.6rem;
	}

	@media (hover: hover) {
		.quiet:hover {
			color: var(--ink);
		}
	}

	/* --- A newcomer: where are you starting from? --- */

	.start {
		gap: 1.5rem;
	}

	/* Logged in, there is no note, and its place takes no room */
	.kept:empty {
		display: none;
	}

	/* The newcomer's note goes to the foot, under a rule */
	.start .kept {
		padding-top: 1rem;
		border-top: 1px solid var(--border);
	}

	.title {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: var(--title);
		font-weight: 700;
		line-height: 1.2;
	}

	.lead {
		max-width: 38rem;
		margin: 0.5rem 0 0;
		color: var(--on-page);
		font-size: var(--text-lg);
		line-height: 1.5;
	}

	.choices {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A whole row to press: what the answer leads to, and an arrow */
	.choice {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		min-height: 4.5rem;
		padding: 1rem 1.25rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--surface);
		color: var(--ink);
		text-decoration: none;
		transition: border-color var(--duration);
	}

	/* The first answer is the commonest: drawn out a little */
	.choices li:first-child .choice {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}

	@media (hover: hover) {
		.choice:hover {
			border-color: var(--accent);
		}

		.choice:hover b {
			color: var(--accent);
		}
	}

	.choice:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.choice > :global(svg:last-child) {
		color: var(--muted);
	}

	.choice-text {
		display: grid;
		gap: 0.15rem;
	}

	.choice-text b {
		font-size: var(--text-lg);
		line-height: 1.3;
	}

	.choice-text span {
		color: var(--ink-2);
		line-height: 1.45;
	}

	/* The icon by itself. It stood in a tinted square until 2026-12-22, which
	   made more of the icon than of the words beside it. */
	.mark {
		display: grid;
		place-items: center;
		width: 2rem;
		color: var(--ink-2);
	}

	.letters {
		font-family: var(--font-headword);
		font-size: var(--text-sm);
		font-weight: 800;
	}

	.plan {
		margin: 0;
		color: var(--on-page);
		line-height: 1.5;
	}

	/* "Follow the path": a button, as it changes the page and goes nowhere */
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	/* Too narrow for the rail beside the column: it goes under it, its two
	   cards side by side while there is room for that */
	@media (max-width: 980px) {
		.page {
			grid-template-columns: minmax(0, 1fr);
		}

		.rail {
			grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
			order: 1;
		}
	}

	/* A phone: everything one under another */
	@media (max-width: 640px) {
		.page {
			gap: 1.25rem;
			padding-top: 0.9rem;
		}

		/* The two boxes dissolve, so that their cards are ordered as one
		   column: the note first, then what to do, the week and the
		   activity */
		.rail,
		.main:not(.start) {
			display: contents;
		}

		.kept {
			order: -3;
		}

		.again,
		.path-slot,
		.features-slot,
		.vocab-slot,
		.grammar-slot {
			order: -2;
		}

		.goal-slot {
			order: -1;
		}

		.activity-slot {
			order: 1;
		}

		.start .again,
		.calm .again,
		.start .kept,
		.calm .kept {
			order: 0;
		}

		.choice {
			gap: 0.75rem;
			padding: 0.85rem 0.9rem;
		}

		.lead {
			font-size: var(--text-md);
		}
	}
</style>
