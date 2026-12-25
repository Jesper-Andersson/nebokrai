<!-- /review/hard: an extra round of the flashcard words a learner keeps
     forgetting, begun with one press from the flashcards' start screen. Which
     words, and why the round goes as it does, is in review/hard.ts; the card is
     HardRound.svelte. Nothing is written to a card, so none comes back sooner
     or later for it, and the page says so. A finished round counts its day as
     practised. Not among the pages of /learn: it is a part of the flashcards. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { snapshot } from '$app/navigation';
	import HardRoundCard from '#lib/HardRound.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import { ANSWER_WAIT_MS, askJson, posting } from '#lib/ask.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { COMMON_DECKS, commonDecksFor, reviewWords } from '#lib/review/decks.ts';
	import { answered, hardRound, hardWords, type HardRound } from '#lib/review/hard.ts';
	import { cardMeanings } from '#lib/review/first-meanings.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let round = $state.raw<HardRound | null>(null);
	let content = $state.raw(new Map<string, WordCard>());
	/** The words of this visit's rounds, so that another round brings the ones after them. */
	let asked = $state.raw<ReadonlySet<string>>(new Set());
	/** Words the dictionary no longer has: they are passed over. */
	let gone = $state.raw<ReadonlySet<string>>(new Set());
	let failed = $state(false);
	/** The account has been asked for its cards, or there is none: only now can "no such words" be said. */
	let settled = $state(false);

	const fetchDecks = () => review.fetchDecks(COMMON_DECKS.map((deck) => deck.id));
	onMount(() => {
		void review.load().then(() => (settled = true));
		fetchDecks();
	});

	/** The words of every deck are here: without them a common word's card belongs to no deck. */
	let decksHere = $derived(commonDecksFor(review.settings, review.start).every((deck) => review.common.has(deck.id)));
	let ready = $derived(review.ready && saved.ready && decksHere);
	let hard = $derived(
		hardWords(review.cards, reviewWords(review.settings, saved.items.map((item) => item.word), saved.lists, review.common), Date.now())
			.filter((word) => !gone.has(word)));
	/** How many another round would have. */
	let next = $derived(hardRound(hard, asked).total);

	// A deck that does not come fails without a word (review.svelte.ts): past
	// the time an answer may take, the page says so instead of loading for ever
	$effect(() => {
		if (ready || failed) return;
		const timer = setTimeout(() => (failed = true), ANSWER_WAIT_MS + 1000);
		return () => clearTimeout(timer);
	});

	// The round begins by itself: the press was on the page before
	$effect(() => {
		if (ready && hard.length && !round && !failed) untrack(begin);
	});

	let asking = false;
	async function begin() {
		if (asking) return;
		asking = true;
		const words = hardRound(hard, asked).queue;
		try {
			const { words: found } = await askJson<{ words: WordCard[] }>(
				'/api/words/cards', posting({ words, recall: true, meanings: cardMeanings(words, saved), places: saved.placesOf([...words]) }));
			// Come back to with Back, the round left was put back meanwhile
			if (round?.queue.length) return;
			const has = new Set(found.map((card) => card.word));
			content = new Map([...content, ...found.map((card) => [card.word, card] as const)]);
			gone = new Set([...gone, ...words.filter((word) => !has.has(word))]);
			const start = hardRound(words.filter((word) => has.has(word)));
			if (start.total) {
				round = start;
				asked = new Set([...asked, ...words]);
			}
		} catch {
			failed = true;
		} finally {
			asking = false;
		}
	}

	function retry() {
		failed = false;
		if (!decksHere) fetchDecks();
		// Another round was asked for, over the end of the last
		if (round) void begin();
	}

	/** The round on show was asked for at the end of another. */
	let goOn = $state(false);

	function answer(got: boolean) {
		if (!round) return;
		round = answered(round, got);
		if (!round.queue.length) review.finishRound(Date.now());
	}

	// The card leads to the word's page: Back finds the round where it was left
	snapshot<{ round: HardRound | null; cards: WordCard[]; asked: string[] }>({
		id: 'hard-round',
		capture: () => ({ round, cards: [...content.values()], asked: [...asked] }),
		restore: (was) => {
			if (!was.round) return;
			content = new Map(was.cards.map((card) => [card.word, card]));
			asked = new Set(was.asked);
			round = was.round;
		}
	});

	let info = $derived(round?.queue.length ? content.get(round.queue[0]) : undefined);
</script>

<PageMeta title="{m.pageTitle['review/hard']} · {m.meta.site}" description={m.meta.hard} />

<div class="ui-page page" class:round={!!info}>
	<h1 class="ui-title">{m.pageTitle['review/hard']}</h1>

	{#if failed}
		<section class="ui-card end" role="status">
			<p>{m.review.loadFailed}</p>
			<button type="button" class="ui-btn ui-btn-primary" onclick={retry}>{m.review.retry}</button>
		</section>
	{:else if round && info}
		<!-- Under the title and not beside it: the Ukrainian one leaves Stop no room there, even on a laptop -->
		<div class="bar">
			<span class="ui-badge">{m.review.ofTotal(round.total - round.queue.length, round.total)}</span>
			<p class="note">{m.review.hard.note}</p>
			<a class="ui-btn" href={linkTo('/review')}>{m.review.end}</a>
		</div>
		<HardRoundCard {round} {info} {goOn} onanswer={answer} />
	{:else if round}
		<!-- The card that had the focus is gone: the heading takes it, and the score is read with it -->
		<section class="ui-card end">
			<h2 tabindex="-1" aria-describedby="hard-score hard-later" {@attach (heading) => heading.focus()}>{m.alphabet.done}</h2>
			<p id="hard-score">{m.review.hard.score(round.total - round.missed.length, round.total)}</p>
			{#if round.missed.length}
				<ul aria-label={m.alphabet.missed}>
					{#each round.missed as word (word)}
						{@const card = content.get(word)}
						<li>
							<Headword text={card?.headword ?? word} size="sm" href={wordPath(word)} />
							<span class="meaning" lang="en">{card?.glosses[0]}</span>
						</li>
					{/each}
				</ul>
				<p>{m.review.hard.tip}</p>
			{/if}
			<p class="muted" id="hard-later">{m.review.hard.later}</p>
			<div class="buttons">
				{#if next}<button type="button" class="ui-btn" onclick={() => { goOn = true; void begin(); }}>{m.review.hard.more(next)}</button>{/if}
				<a class="ui-btn ui-btn-primary" href={linkTo('/review')}>{m.review.backToDecks} <Icon name="arrow-right" size={16} /></a>
			</div>
		</section>
	{:else if ready && settled && !hard.length}
		<section class="ui-card end none">
			<p>{m.review.hard.none}</p>
			<a class="ui-btn ui-btn-primary" href={linkTo('/review')}>{m.review.backToDecks}</a>
		</section>
	{:else}
		<section class="ui-card end" role="status"><p class="muted">{m.review.loading}</p></section>
	{/if}
</div>

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
	}

	p,
	h2,
	ul {
		margin: 0;
	}

	/* On the page and not on a card: full ink over a background photo */
	.note {
		flex: 1 1 9rem;
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.end {
		display: grid;
		justify-items: center;
		gap: 1rem;
		padding: 1.25rem;
		text-align: center;
	}

	.end p {
		max-width: 32rem;
		text-wrap: pretty;
	}

	h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	h2:focus {
		outline: none;
	}

	ul {
		display: grid;
		gap: 0.25rem;
		padding: 0;
		list-style: none;
		text-align: start;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.6rem;
	}

	.meaning {
		overflow-wrap: anywhere;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
	}

	/* As on /review: a round on a phone is to fit the screen */
	@media (max-width: 600px) {
		:global(body:has(.page.round) footer) {
			display: none;
		}
	}
</style>
