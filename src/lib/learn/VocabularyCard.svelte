<!-- The words on /learn, as one card (user's pick in Figma, "B4a merged",
     2026-11-18): on top the cards due today, with the first few words and
     the button that reviews them; under them how many words are known out
     of every deck's words, how much of everyday Ukrainian the known words
     cover (src/lib/coverage.ts), and the way to new words. After a placement
     test the test's estimate stands there instead, until the flashcards know
     more: "You probably know 1,000–2,000 words" was followed here by "None of
     the 2,000 words known yet" (2026-12-22). The decks are
     chosen on /review ("Choose decks"); the card no longer lists them. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { coverage, percent } from '#lib/coverage.ts';
	import Icon from '#lib/Icon.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { stateOf } from '#lib/practice/round.ts';
	import { sizeText } from '#lib/learn/path-text.ts';
	import { NEW_HOLD, type Plan } from '#lib/review/cards.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { isPointKey } from '#lib/practice/points.ts';
	import { ALL_COMMON_DECKS, SAVED_DECK, commonDecksFor, listDeck, wordsOfDeck } from '#lib/review/decks.ts';
	import { placementInForce } from '#lib/review/progress.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import Tip from '#lib/Tip.svelte';

	let {
		now,
		ready,
		today,
		fresh,
		onlearnnew
	}: {
		now: number;
		ready: boolean;
		/** Today's reviews, as /review and the header count them (plan in review/cards.ts). */
		today: Plan;
		/** New words there are left to meet today. */
		fresh: number;
		/** Before /review?start: makes sure there is a deck new words come from. */
		onlearnnew: () => void;
	} = $props();

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	/** The words due, in the order /review asks them: those on a learning step come back within minutes. */
	let dueCards = $derived([...today.learning, ...today.due]);
	const SHOWN_WORDS = 3;
	let dueLine = $derived(m.learn.vocab.dueWords(
		dueCards.slice(0, SHOWN_WORDS).map((card) => card.word).join(', '), Math.max(0, dueCards.length - SHOWN_WORDS)));

	let savedWords = $derived(saved.items.map((item) => item.word));
	const wordsOf = (deck: string) => wordsOfDeck(deck, savedWords, saved.lists, review.common);

	// Every word of every deck, once, switched on or not. A deck of common
	// words not yet fetched is counted by its size until it comes.
	let counts = $derived.by(() => {
		const common = commonDecksFor(review.settings, review.start);
		const decks = [SAVED_DECK, ...saved.lists.map((list) => listDeck(list.id)), ...common.map((deck) => deck.id as string)];
		const pool = new Set(decks.flatMap(wordsOf));
		let total = pool.size;
		for (const deck of common) if (!review.common.has(deck.id)) total += deck.to - deck.from + 1;
		let known = 0;
		let learning = 0;
		for (const word of pool) {
			const state = stateOf(review.cards.get(word), now);
			if (state === 'known') known += 1;
			else if (state !== 'new') learning += 1;
		}
		// The common words before the placement's start: had, though they have no cards (path.ts)
		const skipped = ALL_COMMON_DECKS.flatMap((deck) => wordsOf(deck.id)).slice(0, review.start - 1);
		const placed = skipped.filter((word) => !review.cards.has(word)).length;
		return { known, learning, placed, total };
	});

	let metToday = $derived(
		[...review.cards.values()].some((card) => !isPointKey(card.word) && dayNumber(card.added_at) === dayNumber(now)));

	/** The placement test's estimate of the words known, while the cards do not say more. */
	let estimate = $derived.by(() => {
		const result = placementInForce(review.progress.placement);
		return result?.reliable && result.size > counts.known ? result.size : 0;
	});

	// The table for the coverage figure is fetched only once there is a word
	// card to weigh; grammar cards weigh nothing.
	let hasWordCard = $derived([...review.cards.keys()].some((key) => !key.startsWith('grammar:')));
	$effect(() => {
		if (ready && hasWordCard) review.fetchFrequency();
	});
	let covered = $derived(ready && review.frequency ? coverage(review.frequency, review.cards, now) : null);
	let coveredKnown = $derived(covered ? percent(covered.known) : 0);
	// What the words being learnt add once they are known too
	let coveredGain = $derived(covered ? percent(covered.known + covered.learning) - coveredKnown : 0);
	// The line split before its last word, which stays on one line with the
	// help icon, so on a phone the icon never wraps alone («… ~12% | української ?»)
	let coverageLine = $derived.by(() => {
		const text = m.learn.coverage(coveredKnown) + (coveredGain > 0 ? ` · ${m.learn.coverageLearning(coveredGain)}` : '');
		const cut = text.lastIndexOf(' ') + 1;
		return { head: text.slice(0, cut), tail: text.slice(cut) };
	});

	// A thousand is written 1,000 in English and 1000 in Ukrainian
	const number = (n: number) => (settings.lang === 'uk' ? String(n) : n.toLocaleString('en'));
	const share = (n: number) => (counts.total ? Math.max(n ? 1.5 : 0, (n / counts.total) * 100) : 0);
</script>

<section class="part" aria-labelledby="learn-vocabulary">
	<div class="head">
		<h2 id="learn-vocabulary">{m.learn.vocabulary}</h2>
		<a class="more" href={linkTo('/review#decks')}>{m.learn.vocab.chooseDecks}</a>
	</div>
	<div class="ui-card card">
		<div class="due">
			<span class="mark" aria-hidden="true"><Icon name="cards" size={24} /></span>
			<div class="due-text">
				<p class="due-count">
					{#if !ready}–{:else if dueCards.length}{m.learn.action.cardsDue(dueCards.length)}{:else}{m.learn.action.cardsNone}{/if}
				</p>
				{#if ready && dueCards.length}<p class="muted">{dueLine}</p>{/if}
			</div>
			{#if ready && dueCards.length}
				<a class="ui-btn" href={linkTo('/review')}>{m.learn.vocab.reviewNow} <Icon name="arrow-right" size={16} /></a>
			{/if}
		</div>
		<div class="known">
			<div class="sum">
				{#if ready && estimate}
					<p class="estimate">{sizeText(m, estimate)}</p>
					<p class="muted">
						{m.learn.byTest} · {m.learn.knownByCards(counts.known)}{#if counts.learning}{' · '}{m.learn.learning(counts.learning)}{/if}
					</p>
				{:else}
				<p>
					<!-- No large 0 for one who has learnt none yet: "0 of 2,000 words
					     known · 0 learning" greeted a first day with two noughts -->
					{#if ready && counts.known === 0}
						<span class="muted">{m.learn.noWordsKnown(number(counts.total))}{#if counts.learning}{' · '}{m.learn.learning(counts.learning)}{/if}</span>
					{:else}
						<span class="figure">{ready ? counts.known : '–'}</span>
						{#if ready}
							<span class="muted">{m.learn.wordsKnown(number(counts.total))} · {m.learn.learning(counts.learning)}</span>
						{/if}
					{/if}
				</p>
				{/if}
				<span class="bar" aria-hidden="true">
					{#if ready}
						<i class="placed-part" style:width="{share(counts.placed)}%"></i>
						<i class="known-part" style:width="{share(counts.known)}%"></i>
						<i class="learning-part" style:width="{share(counts.learning)}%"></i>
					{/if}
				</span>
				<!-- Not under the test's estimate: it weighs the cards alone, and said ~0% beside "1,000–2,000 words" -->
				{#if covered?.knownWords && !estimate}
					<p class="muted">
						{coverageLine.head}<span class="tail">{coverageLine.tail}<Tip label={m.learn.coverageNote}>
								{#snippet trigger(props)}
									<button type="button" class="ui-icon-btn" aria-label={m.learn.coverageNote} {...props}><Icon name="help" size={16} /></button>
								{/snippet}
							</Tip></span>
					</p>
				{/if}
				{#if ready && review.start > 1}
					<!-- The placement test moved where the common words start -->
					<p class="muted">
						<span title={m.path.startingNote}>{m.path.startingFrom(number(review.start))}</span> ·
						<a href={linkTo('/placement')}>{m.path.retakeTest}</a>
					</p>
				{/if}
			</div>
			<div class="actions">
				<!-- Not over a long pile of cards, where /review holds them back too, nor once
				     the day's are met: the button then led to a page with nothing on it -->
				{#if ready && fresh && dueCards.length > NEW_HOLD}
					<p class="muted">{m.review.held(fresh, NEW_HOLD)}</p>
				{:else if ready && fresh}
					<a class="ui-btn" href={linkTo('/review?start')} onclick={onlearnnew}>
						{m.learn.vocab.learnNew(fresh)} <Icon name="arrow-right" size={16} />
					</a>
				{:else if ready && metToday}
					<p class="muted">{m.learn.vocab.newDone}</p>
				{/if}
				<a class="browse" href={linkTo('/common-words')}>{m.learn.vocab.browse}</a>
			</div>
		</div>
	</div>
</section>

<style>
	.part {
		display: grid;
		gap: 0.6rem;
	}

	/* Wraps only when the text is made large (200% in the browser's settings) */
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0 1rem;
	}

	h2 {
		margin: 0;
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.more,
	.browse {
		color: var(--accent);
		font-size: var(--text-sm);
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	/* "Browse common words" has a line of its own, and wraps only when the
	   text is made large: «Переглянути найуживаніші слова» fits a 320px phone */
	.more {
		white-space: nowrap;
	}

	.card {
		display: grid;
		padding: 0;
	}

	/* The cards due: the one thing to do now, on top */
	.due {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem;
		padding: 1rem 1.25rem;
		border-bottom: 1px solid var(--border);
	}

	/* The icon by itself. It stood in a tinted square until 2026-12-22, which
	   made more of the icon than of the words beside it. */
	.mark {
		display: grid;
		place-items: center;
		width: 2rem;
		color: var(--ink-2);
	}

	/* «повторення» is broken only when the text is made large and it is wider than the line */
	.due-text p {
		margin: 0;
		overflow-wrap: break-word;
	}

	.due-count {
		font-family: var(--font-heading);
		font-size: 1.3rem;
		font-weight: 700;
		line-height: 1.25;
	}

	/* The words known, and the way to new ones beside them */
	.known {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 1rem 2rem;
		padding: 1rem 1.25rem 1.1rem;
	}

	.sum {
		display: grid;
		gap: 0.5rem;
	}

	.sum p {
		margin: 0;
	}

	/* The last word and the help icon, kept on one line */
	.tail {
		white-space: nowrap;
	}

	.tail .ui-icon-btn {
		margin-block: -0.75rem;
		vertical-align: middle;
	}

	.figure {
		font-family: var(--font-headword);
		font-size: 1.5rem;
		font-weight: 800;
		font-variant-numeric: tabular-nums;
		line-height: 1;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.muted a {
		color: var(--accent);
	}

	.bar {
		display: flex;
		height: 0.45rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
	}

	.estimate {
		font-weight: 600;
	}

	/* Known by the test, not by a card: lighter than the cards' own */
	.placed-part {
		background: color-mix(in srgb, var(--accent) 70%, var(--surface));
	}

	.known-part {
		background: var(--accent);
	}

	.learning-part {
		background: color-mix(in srgb, var(--accent) 45%, var(--surface));
	}

	.actions {
		display: grid;
		justify-items: start;
		gap: 0.6rem;
	}

	@media (max-width: 640px) {
		.due {
			grid-template-columns: auto minmax(0, 1fr);
			padding: 0.9rem 1rem;
		}

		.due .ui-btn {
			grid-column: 1 / -1;
			justify-content: center;
		}

		.known {
			grid-template-columns: minmax(0, 1fr);
			padding: 0.9rem 1rem 1rem;
		}
	}
</style>
