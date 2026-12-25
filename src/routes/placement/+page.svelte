<!-- The placement test (src/lib/placement.ts, GET and POST /api/placement),
     as the user picked it in Figma on 2026-11-17 ("Card A result B").

     A start screen says how long it takes and that some words are made up.
     Then 80 words one at a time, "I know it" (J) or "Not sure" (F), under a
     thin bar; then the grammar, a sentence at a time as /practice asks it
     (PracticeGap, PracticeMeaning), under the same bar. The words are scored
     by the server as soon as they are done; a result too unreliable to use
     ends the test there and changes nothing.

     Every answer is kept in this browser as it is given (placement-kept.ts).
     Coming back after a reload, Stop or a closed tab, the start screen offers
     to go on, and a score that could not be fetched is asked for again without
     asking the learner anything twice.

     The result is the placement record (review/progress.ts): where new
     common words start, and the lessons placed out. Nothing else is written:
     no card, no review, no day counted. Undo takes the result back, and the
     one before it, if any, is in force again. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PracticeGap from '#lib/PracticeGap.svelte';
	import PracticeMeaning from '#lib/PracticeMeaning.svelte';
	import { Alphabet } from '#lib/alphabet.svelte.ts';
	import { stateOf as letterState } from '#lib/alphabet/drill.ts';
	import { APOSTROPHE, LETTERS } from '#lib/alphabet/letters.ts';
	import { Refused, askJson, posting } from '#lib/ask.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import StageBar from '#lib/learn/StageBar.svelte';
	import { sizeText } from '#lib/learn/path-text.ts';
	import { STAGE_IDS, grammarHolds, learnerInput, pathOf, workingStage } from '#lib/path.ts';
	import { grammarPlace, knowsNoneSoFar, lessonsKnown, nextItemAfter, type GrammarResult, type WordAnswer, type WordScore } from '#lib/placement.ts';
	import { readKept, writeKept, type KeptTest, type TestItem } from '#lib/placement-kept.ts';
	import { POINTS, pointOf } from '#lib/practice/points.ts';
	import type { Gap, Outcome } from '#lib/practice/round.ts';
	import { COMMON_DECKS } from '#lib/review/decks.ts';
	import { addResult, textsRead, undoResult, type PlacementResult } from '#lib/review/progress.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { forgetReached } from '#lib/learn/start.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	const review = useReview();
	const alphabet = new Alphabet(review);
	let m = $derived(messagesFor(settings.lang));
	const user = $derived((page.data.user as { id: string } | null | undefined)?.id ?? null);
	const number = (n: number) => (settings.lang === 'uk' ? String(n) : n.toLocaleString('en'));

	type Stage = 'start' | 'loading' | 'failed' | 'unavailable' | 'words' | 'grammar' | 'scoring' | 'unscored' | 'result' | 'unreliable';
	let stage = $state<Stage>('start');

	/** A test begun earlier and not finished, which the start screen offers to go on with. */
	let kept = $state.raw<KeptTest | null>(null);

	onMount(() => {
		kept = readKept(() => localStorage, user, Date.now());
		void review.load();
		// For the path the result shows
		review.fetchDecks(COMMON_DECKS.map((deck) => deck.id));
		review.fetchFrequency();
		alphabet.load();
	});

	// --- The test ---

	let words = $state.raw<string[]>([]);
	let items = $state.raw<TestItem[]>([]);
	let answers = $state.raw<WordAnswer[]>([]);
	/** Each lesson's items as answered, true when right without help. */
	let results = $state.raw<GrammarResult[]>([]);
	let at = $state(0);
	/** The sentence on show, once answered. */
	let answered = $state.raw<{ outcome: Outcome; given: string } | null>(null);
	/** The words' score, from the server, asked for as soon as the words are done. */
	let score: WordScore | null = null;
	/** The request for it, while it is on its way. */
	let scoring: Promise<WordScore | null> | null = null;
	let result = $state.raw<PlacementResult | null>(null);
	/** A test drawn after the one on show was left must not replace it. */
	let drawn = 0;

	async function begin() {
		if (stage === 'loading') return;
		stage = 'loading';
		const mine = ++drawn;
		try {
			const test = await askJson<{ words: string[]; grammar: { lesson: string; gaps: Gap[] }[] }>('/api/placement');
			if (mine !== drawn) return;
			// Only now: when the new test cannot be had, the old one is still there to go on with
			forget();
			words = test.words;
			items = test.grammar.flatMap(({ lesson, gaps }) => gaps.map((gap) => ({ lesson, gap })));
			answers = [];
			results = [];
			answered = null;
			result = null;
			score = null;
			scoring = null;
			at = 0;
			stage = 'words';
		} catch (error) {
			if (mine === drawn) stage = error instanceof Refused && error.status === 503 ? 'unavailable' : 'failed';
		}
	}

	/** Go on with the kept test where it was left. */
	function resume() {
		if (!kept || stage === 'loading') return;
		drawn += 1;
		({ words, items, answers, results, score } = kept);
		scoring = null;
		answered = null;
		result = null;
		if (answers.length < words.length) {
			at = answers.length;
			stage = 'words';
			return;
		}
		at = kept.next;
		if (at >= items.length) return void finish();
		stage = 'grammar';
		void askScore();
	}

	/** Leaves the test; what was answered is kept, and the start screen offers it. */
	function stop() {
		drawn += 1;
		scoring = null;
		stage = 'start';
	}

	/** What the learner pressed is gone from the page: the heading of what came instead has the focus. */
	const takeFocus = (node: HTMLElement) => node.focus({ preventScroll: true });

	/** Write down the test as it stands, `next` being the item of the grammar to ask next. */
	function keep(next: number) {
		kept = { at: Date.now(), owner: user, words, items, answers, results, next, score };
		writeKept(() => localStorage, kept);
	}

	function forget() {
		kept = null;
		writeKept(() => localStorage, null);
	}

	/** The words' score: had already, on its way, or asked for now. Null when it could not be had. */
	function askScore(): Promise<WordScore | null> {
		if (score) return Promise.resolve(score);
		const mine = drawn;
		scoring ??= askJson<WordScore>('/api/placement', posting({ answers }))
			.then((found) => {
				if (mine !== drawn) return null;
				score = found;
				if (kept) keep(kept.next);
				// An answer too unreliable to use needs no grammar to tell
				if (!found.reliable && stage === 'grammar') unreliable();
				return found;
			})
			.catch(() => null)
			.finally(() => {
				if (mine === drawn) scoring = null;
			});
		return scoring;
	}

	function unreliable() {
		forget();
		stage = 'unreliable';
	}

	function sayWord(yes: boolean) {
		if (stage !== 'words' || at >= words.length) return;
		answers = [...answers, { word: words[at], yes }];
		at += 1;
		keep(0);
		if (at < words.length) return;
		at = 0;
		if (!items.length) return void finish();
		stage = 'grammar';
		// While the grammar is answered. One that fails is asked for again at the end
		void askScore();
	}

	function onkeydown(event: KeyboardEvent) {
		if (stage !== 'words' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
		const key = event.key.toLowerCase();
		// J and F, and the letters at their place on a Ukrainian keyboard (о, а)
		if (key === 'j' || key === 'о') sayWord(true);
		else if (key === 'f' || key === 'а') sayWord(false);
		else return;
		event.preventDefault();
	}

	let item = $derived(items[at]);
	/** "Question 3 of 28", a stopped group's later items left out. */
	let place = $derived(grammarPlace(results, answered !== null, items.slice(at + 1).map((later) => later.lesson)));

	function answerItem(outcome: Outcome, given: string) {
		if (!item || answered) return;
		answered = { outcome, given };
		const right = outcome === 'right';
		const had = results.find((r) => r.lesson === item.lesson);
		results = had
			? results.map((r) => (r === had ? { lesson: r.lesson, right: [...r.right, right] } : r))
			: [...results, { lesson: item.lesson, right: [right] }];
		keep(nextAfter());
	}

	/** On to the next item of a group still being asked. */
	const nextAfter = () => nextItemAfter(items.map(({ lesson }) => lesson), at, results);

	function nextItem() {
		if (!answered) return;
		answered = null;
		const next = nextAfter();
		if (next < items.length) at = next;
		else void finish();
	}

	async function finish() {
		stage = 'scoring';
		const mine = drawn;
		const found = await askScore();
		if (mine !== drawn) return;
		if (!found) {
			stage = 'unscored';
			return;
		}
		if (!found.reliable) return unreliable();
		const now = Date.now();
		result = { at: now, size: found.size, start: found.start, reliable: true, placed: lessonsKnown(results) };
		review.changeProgress('placement', addResult(review.progress.placement, result, now));
		forget();
		stage = 'result';
	}

	/**
	 * Ends the test where it stands, for one who has known none of the words
	 * (knowsNoneSoFar): they start at the beginning, as all eighty would have
	 * said, and the grammar would have been asked of them only to fail. No
	 * score is asked of the server, as none is needed: no word known is a
	 * size of 0 and a start at the first word whatever the made-up words said.
	 */
	function finishNone() {
		drawn += 1;
		const now = Date.now();
		result = { at: now, size: 0, start: 1, reliable: true, placed: [] };
		review.changeProgress('placement', addResult(review.progress.placement, result, now));
		forget();
		stage = 'result';
	}

	function undo() {
		const record = review.progress.placement;
		if (record?.results.length) review.changeProgress('placement', undoResult(record, Date.now()));
		forgetReached();
		void goto(linkTo('/learn'));
	}

	// --- Where the result puts the learner ---

	let offered = $derived(POINTS.filter((point) => data.sentences[point.id]).map((point) => point.id));
	const ALPHABET = LETTERS.filter(({ letter }) => letter !== APOSTROPHE);
	let letters = $derived({
		known: ALPHABET.filter(({ letter }) => letterState(alphabet.progress[letter]) === 'known').length,
		total: ALPHABET.length,
		skipped: alphabet.skipped
	});
	let path = $derived(pathOf(learnerInput({
		cards: review.cards, common: review.common, frequency: review.frequency, letters, start: review.start,
		offered, placed: review.placedLessons, placedAt: review.placedAt,
		texts: data.stories ? textsRead(review.progress.reading) : null, now: Date.now()
	})));
	let working = $derived(workingStage(path));
	let reachedCount = $derived(path.stages.filter((s) => s.reached).length);

	/** Where the kept test was left. */
	let left = $derived.by(() => {
		if (!kept) return '';
		if (kept.answers.length < kept.words.length) return m.placement.leftAtWord(kept.answers.length + 1, kept.words.length);
		if (kept.next >= kept.items.length) return m.placement.leftAtEnd;
		const { number, total } = grammarPlace(kept.results, false, kept.items.slice(kept.next + 1).map(({ lesson }) => lesson));
		return m.placement.leftAtQuestion(number, total);
	});

	/** The thin bar over the words and over the grammar. */
	let progress = $derived(
		stage === 'words' ? at / Math.max(words.length, 1)
		: stage === 'grammar' ? (place.number - 1) / place.total
		: 0);
</script>

<!-- A connection that comes back finishes a test that waits only for its score -->
<svelte:window {onkeydown} ononline={() => stage === 'unscored' && void finish()} />

<PageMeta title="{m.meta.title.placement} · {m.meta.site}" description={m.meta.placement} />

<div class="ui-page page">
	{#if stage === 'start' || stage === 'loading' || stage === 'failed' || stage === 'unavailable'}
		<h1 class="ui-title">{m.placement.title}</h1>
		<p class="lead">{m.placement.lead}</p>
		<p class="muted">{m.placement.note}</p>
		{#if stage === 'failed'}<p role="alert">{m.placement.failed}</p>{/if}
		{#if stage === 'unavailable'}<p role="alert">{m.placement.unavailable}</p>{/if}
		{#if kept}<p class="left">{left}</p>{/if}
		<div class="actions">
			{#if kept}
				<button type="button" class="ui-btn ui-btn-primary" aria-disabled={stage === 'loading'} aria-busy={stage === 'loading'} onclick={resume}>
					{m.placement.resume} <Icon name="arrow-right" size={16} />
				</button>
			{/if}
			{#if stage !== 'unavailable'}
				<button type="button" class={['ui-btn', { 'ui-btn-primary': !kept }]} aria-disabled={stage === 'loading'} aria-busy={stage === 'loading'} onclick={begin}>
					{#if kept}{m.placement.startOver}
					{:else}{stage === 'failed' ? m.placement.retry : m.placement.start} <Icon name="arrow-right" size={16} />{/if}
				</button>
			{/if}
			<a class="link" href={linkTo('/learn')}>{m.placement.notNow}</a>
		</div>
		{#if stage === 'loading'}<p class="muted" role="status">{m.placement.loading}</p>{/if}
	{:else if stage === 'words'}
		<div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={words.length} aria-valuenow={at} aria-label={m.placement.wordCount(at + 1, words.length)}>
			<i style:width="{progress * 100}%"></i>
		</div>
		<p class="muted count">{m.placement.wordCount(at + 1, words.length)}</p>
		<!-- Read out as it changes: until 2026-12 the eighty words went by in
		     silence for a screen reader, and Start left the focus on nothing.
		     The paragraph stays in the page from word to word, so each new word
		     is said; the first answer takes the focus Start had. -->
		<p class="word" lang="uk" aria-live="polite" aria-atomic="true">{words[at]}</p>
		<div class="answers">
			<!-- The good answer on the right, under J, as in the flashcards and the
			     dialogues: on the left, a habit from those marked unknown words as known -->
			<button type="button" class="ui-btn" onclick={() => sayWord(false)}>
				{m.placement.notSure} <kbd class="ui-kbd">F</kbd>
			</button>
			<button type="button" class="ui-btn ui-btn-primary" onclick={() => sayWord(true)} {@attach (node) => node.focus({ preventScroll: true })}>
				{m.placement.know} <kbd class="ui-kbd">J</kbd>
			</button>
		</div>
		{#if knowsNoneSoFar(answers)}
			<button type="button" class="ui-btn none" onclick={finishNone}>{m.placement.knowNone}</button>
		{/if}
		<button type="button" class="link stop" onclick={stop}>{m.placement.stop}</button>
	{:else if stage === 'grammar' && item}
		{@const point = pointOf(item.gap.point)}
		<div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={place.total} aria-valuenow={place.number - 1} aria-label={m.placement.grammarCount(place.number, place.total)}>
			<i style:width="{progress * 100}%"></i>
		</div>
		<p class="muted count">{m.placement.grammarCount(place.number, place.total)}</p>
		{#if at === 0 && !answered}<p class="muted lead-in">{m.placement.grammarLead}</p>{/if}
		{#if point}
			{#key at}
				{#if item.gap.kind === 'where' || item.gap.kind === 'who'}
					<PracticeMeaning gap={item.gap} {point} first={false} result={answered} onanswer={answerItem} onnext={nextItem} />
				{:else}
					<PracticeGap gap={item.gap} {point} choice first={false} result={answered} onanswer={answerItem} onnext={nextItem} />
				{/if}
			{/key}
		{/if}
		<button type="button" class="link stop" onclick={stop}>{m.placement.stop}</button>
	{:else if stage === 'scoring'}
		<p class="muted" role="status">{m.placement.scoring}</p>
	{:else if stage === 'unscored'}
		<h1 class="ui-title" tabindex="-1" {@attach takeFocus}>{m.placement.unscoredTitle}</h1>
		<p class="lead" role="alert">{m.placement.unscored}</p>
		<div class="actions">
			<button type="button" class="ui-btn ui-btn-primary" onclick={finish}>{m.placement.retry}</button>
			<button type="button" class="link" onclick={begin}>{m.placement.startOver}</button>
		</div>
	{:else if stage === 'result' && result}
		<h1 class="ui-sr-only" tabindex="-1" {@attach takeFocus}>{m.pageTitle.placement}</h1>
		<section class="ui-card result" role="status">
			<p class="muted">{sizeText(m, result.size)}</p>
			<p class="stage">{m.path.stage[working.id]}</p>
			<StageBar reached={reachedCount} stages={STAGE_IDS.length} label={m.path.stage[working.id]} />
			{#if grammarHolds(working)}<p class="holds">{m.path.grammarHolds}</p>{/if}
			<ul class="changes">
				<li>{result.start > 1 ? m.placement.startsFrom(number(result.start - 1)) : m.placement.startsAtFirst}</li>
				{#if result.placed.length}<li>{m.placement.lessonsKnown(result.placed.length)}</li>{/if}
			</ul>
		</section>
		<div class="actions">
			<a class="ui-btn ui-btn-primary" href={linkTo('/learn')}>{m.placement.goLearn} <Icon name="arrow-right" size={16} /></a>
			<button type="button" class="link" onclick={undo}>{m.placement.undo}</button>
		</div>
	{:else if stage === 'unreliable'}
		<h1 class="ui-title" tabindex="-1" {@attach takeFocus}>{m.placement.unreliableTitle}</h1>
		<p class="lead">{m.placement.unreliableText}</p>
		<div class="actions">
			<button type="button" class="ui-btn ui-btn-primary" onclick={begin}>{m.placement.retry}</button>
			<a class="link" href={linkTo('/learn')}>{m.placement.fromStart}</a>
		</div>
	{/if}
</div>

{#if !['loading', 'words', 'grammar', 'scoring'].includes(stage)}<FeatureList end="prose" />{/if}

<style>
	.page {
		display: grid;
		align-content: start;
		gap: var(--gap-stack);
		max-width: var(--prose);
		padding-block: 1rem 2rem;
	}

	.page > p {
		margin: 0;
	}

	.ui-title {
		margin: 0;
	}

	h1:focus {
		outline: none;
	}

	.lead {
		font-size: var(--text-lg);
		line-height: 1.5;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-stack);
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		font-size: var(--text-sm);
		text-decoration: underline;
		cursor: pointer;
	}

	.left {
		font-weight: 600;
	}

	.none,
	.stop {
		justify-self: center;
	}

	.stop {
		color: var(--muted);
	}

	/* The thin bar over the words and the grammar */
	.progress {
		display: flex;
		height: 0.4rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		background: var(--border);
	}

	.progress i {
		background: var(--accent);
	}

	.count {
		text-align: center;
	}

	.word {
		padding-block: 2.5rem 2rem;
		color: var(--ink);
		font-family: var(--font-headword);
		font-size: var(--headword-lg);
		font-weight: 800;
		line-height: 1.1;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.answers {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--gap-inline);
	}

	.answers .ui-btn {
		justify-content: center;
	}

	.answers kbd {
		opacity: 0.8;
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		.answers kbd {
			display: none;
		}
	}

	/* The result: the range, the stage, the path's bar, and what changed */
	.result {
		display: grid;
		gap: 0.8rem;
		padding: 1.1rem 1.25rem;
	}

	.result p {
		margin: 0;
	}

	.holds {
		color: var(--ink-2);
	}

	.stage {
		color: var(--ink);
		font-family: var(--font-heading);
		font-size: var(--headword-md);
		line-height: 1.15;
	}

	.changes {
		display: grid;
		gap: var(--gap-tight);
		margin: 0;
		padding: 0;
		font-size: var(--text-sm);
		list-style: none;
	}

	.changes li::before {
		content: '· ';
		color: var(--muted);
	}
</style>
