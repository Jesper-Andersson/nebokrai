<!-- A round of grammar practice: ten sentences (PracticeGap.svelte) over the
     rules round.ts picks, then another sentence for each one missed, then the
     score. The round begins as soon as
     this is shown: it plans its rules, asks /api/practice for the sentences,
     and after each answer gives the rule's card to the flashcards
     (review.svelte.ts), where a round is one review of each of its rules.

     The page that shows it decides what the round is over: every rule on
     offer, one rule or one lesson's (`only`), or the rules held least well
     (`weak`). Homework (`homework`, practice/homework.ts) is a round of `only`
     whose sentences are the same for everyone, and it ends with each answer
     given and a text of them to send to the teacher. -->
<script lang="ts">
	import { pressedByBack } from '#lib/back.ts';
	import { linkTo } from '#lib/link.ts';
	import { onMount, tick } from 'svelte';
	import Headword from '#lib/Headword.svelte';
	import HomeworkResult from '#lib/HomeworkResult.svelte';
	import Icon from '#lib/Icon.svelte';
	import NextToday from '#lib/learn/NextToday.svelte';
	import PracticeGap from '#lib/PracticeGap.svelte';
	import PracticeMeaning from '#lib/PracticeMeaning.svelte';
	import PracticeVerb from '#lib/PracticeVerb.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import Term from '#lib/Term.svelte';
	import { HINTS } from '#lib/grammar.ts';
	import { askJson } from '#lib/ask.ts';
	import { sendFinished } from '#lib/hit.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { cardKey, pointOf, ruleOf, type Point } from '#lib/practice/points.ts';
	import {
		askLong, askWhere, byChoosing, comesBack, gradePoint, planRound, planWeak, replacement, split, type Answer, type Gap,
		type Outcome
	} from '#lib/practice/round.ts';
	import { lineOf, seeded, type Homework } from '#lib/practice/homework.ts';
	import { introPath, lessonName, lessonOfPoint } from '#lib/practice/intros.ts';
	import { introduces } from '#lib/practice/rules.ts';
	import { askEasy } from '#lib/practice/tips.ts';
	import { WHERE_MARK, whereAnswer } from '#lib/practice/where.ts';
	import type { ReviewCard } from '#lib/review/fsrs.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		offered,
		only,
		weak = false,
		homework,
		answers,
		over = $bindable(false),
		onstop
	}: {
		/** Ids of the rules that have sentences, in the order they are best met. */
		offered: readonly string[];
		/** The rules the round is of, chosen by the learner: one rule, or a lesson's. */
		only?: readonly string[];
		/** A round of the rules held least well. */
		weak?: boolean;
		/** The set of sentences everyone with the same link gets. */
		homework?: Homework;
		/** Answered by choosing among four forms, by typing, or by what suits each rule. */
		answers: Answer;
		/** Told to the page: the sentences are answered, and the score is shown. */
		over?: boolean;
		/** The round was stopped, or left when it was over. */
		onstop: () => void;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	let m = $derived(messagesFor(settings.lang));

	let stage = $state<'loading' | 'failed' | 'round' | 'summary'>('loading');
	$effect(() => {
		over = stage === 'summary';
	});
	/** The sentences planned, and after them those asked in place of the ones missed. */
	let gaps = $state.raw<Gap[]>([]);
	/** How many were planned: only these are graded and scored. */
	let planned = $state(0);
	let outcomes = $state.raw<Outcome[]>([]);
	/** What was chosen or typed, a sentence to a place, for the end of a homework. */
	let said = $state.raw<string[]>([]);
	let result = $state.raw<{ outcome: Outcome; given: string } | null>(null);
	/** Each rule's card as the round found it: a round is one review, worked out from here. */
	let before = $state.raw(new Map<string, ReviewCard | undefined>());
	/** Sentences asked for before the last "Another round" must not be shown when they arrive. */
	let asked = 0;

	let at = $derived(outcomes.length - (result ? 1 : 0));
	let gap = $derived(gaps[at]);
	/** The first sentence of a rule that had no card when the round began: its rule's card opens over it. */
	let first = $derived(introduces(gaps.map((g) => g.point), at, (point) => before.get(point) !== undefined));

	async function start() {
		const plan = weak
			? planWeak(offered, review.cards, Date.now(), Math.random)
			: planRound(offered, review.cards, Date.now(), homework ? seeded(homework.set) : Math.random, only);
		if (!plan.length) return onstop();
		stage = 'loading';
		const mine = ++asked;
		try {
			// Some sentences of у, на and під rules already met are asked as де? or куди?
			// those of a rule met now with a tip are easy ones, and half of those of a rule known are longer.
			// A homework is the same for a whole class, whatever each has practised, so it has none of these
			const names = homework
				? askEasy(plan, () => false)
				: askEasy(askLong(askWhere(plan, review.cards, Math.random), review.cards, Date.now(), Math.random), (point) => review.cards.has(cardKey(point)));
			const set = homework ? `&set=${homework.set}` : '';
			const { gaps: found } = await askJson<{ gaps: Gap[] }>(`/api/practice?points=${names.join(',')}${set}`);
			if (mine !== asked) return;
			if (!found.length) throw new Error('empty');
			gaps = found;
			planned = found.length;
			outcomes = [];
			said = [];
			result = null;
			before = new Map(found.map((g) => [g.point, review.cards.get(cardKey(g.point))]));
			stage = 'round';
			await tick();
			place('instant');
		} catch {
			if (mine === asked) stage = 'failed';
		}
	}

	onMount(() => {
		void start();
		// While a round runs, a phone's header slims down (Header.svelte)
		document.documentElement.dataset.practising = '';
		return () => {
			// Sentences that arrive after the round was left are dropped
			asked += 1;
			delete document.documentElement.dataset.practising;
		};
	});

	function answer(outcome: Outcome, given: string) {
		if (!gap || result) return;
		const missed = gap;
		const point = gap.point;
		outcomes = [...outcomes, outcome];
		said = [...said, given];
		result = { outcome, given };
		// Every planned sentence of this rule answered so far says how the rule's one review went
		const sofar = outcomes.slice(0, planned).filter((_, i) => gaps[i].point === point);
		review.record(gradePoint(point, before.get(point), sofar, Date.now()));
		if (comesBack(outcome, gaps.length, planned)) {
			// Its place is taken by the sentence missed, and by another once one
			// arrives: the round neither waits for it nor fails without a connection
			gaps = [...gaps, missed];
			void swap(gaps.length - 1, missed);
		}
	}

	/** Draw another sentence of the rule for the one at `index`, while it has not been shown. */
	async function swap(index: number, missed: Gap) {
		const mine = asked;
		const name = missed.kind === 'where' ? missed.point + WHERE_MARK : missed.point;
		// Several, as some may have been shown already or ask for another ending
		const [asking] = askEasy([name], () => before.get(missed.point) !== undefined);
		try {
			const res = await fetch(`/api/practice?points=${Array(6).fill(asking).join(',')}`);
			if (!res.ok) return;
			const found: Gap[] = (await res.json()).gaps;
			if (mine !== asked || at >= index) return;
			gaps = gaps.with(index, replacement(missed, found, gaps));
		} catch {
			// No connection: the sentence missed is asked again
		}
	}

	/** How far the round has come: the next sentence is brought back to it if it was scrolled past. */
	let bar: HTMLElement | undefined = $state();

	async function goOn() {
		if (stage !== 'round' || !result) return;
		result = null;
		if (outcomes.length >= gaps.length) {
			stage = 'summary';
			sendFinished('practice');
		}
		await tick();
		place(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
	}

	/**
	 * Bring the sentence into sight. On a phone Next may sit below the
	 * sentence's first screen: the next sentence must not start above it, under
	 * the sticky header. And where the gap is typed into it must stand clear of
	 * the on-screen keyboard: under a new rule's tip, at 375 × 548, the
	 * keyboard hid it whole, and what was typed could not be seen (2026-12-22).
	 */
	function place(behavior: ScrollBehavior) {
		if (!bar) return;
		const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
		let off = Math.min(0, bar.getBoundingClientRect().top - header - 8);
		const field = document.querySelector('[data-practice-field]');
		const dock = document.querySelector<HTMLElement>('[data-practice-dock]');
		if (field && dock) {
			const covered = getComputedStyle(dock).position === 'sticky' ? dock.offsetHeight : 0;
			const foot = innerHeight - covered;
			off = Math.max(off, field.getBoundingClientRect().bottom + 20 - foot);
			// The word to put in and a hint too, as far as the gap stays in sight above them
			const room = field.getBoundingClientRect().top - header - 8;
			for (const each of document.querySelectorAll('[data-practice-show]')) {
				off = Math.max(off, Math.min(room, each.getBoundingClientRect().bottom + 8 - foot));
			}
		}
		if (off) window.scrollBy({ top: off, behavior });
	}

	let right = $derived(outcomes.slice(0, planned).filter((outcome) => outcome !== 'missed').length);
	/** The sentences missed, under their rules. */
	let missed = $derived.by(() => {
		const by = new Map<Point, Gap[]>();
		gaps.slice(0, planned).forEach((g, i) => {
			const point = pointOf(g.point);
			if (outcomes[i] === 'missed' && point) by.set(point, [...(by.get(point) ?? []), g]);
		});
		return [...by];
	});
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	/** The pages of the lessons that had a miss, once each: the moment an explanation is most wanted. */
	let toRead = $derived([...new Set(missed.map(([point]) => lessonOfPoint(point.id)).filter((id) => id !== undefined))]);
</script>

{#if stage === 'loading' || stage === 'failed'}
	<section class="ui-card wait">
		{#if stage === 'failed'}
			<p role="alert">{m.practice.failed}</p>
			<div class="answers">
				<button type="button" class="ui-btn" onclick={onstop}>{m.practice.back}</button>
				<button type="button" class="ui-btn ui-btn-primary" onclick={start} {@attach focus}>{m.practice.retry}</button>
			</div>
		{:else}
			<p class="muted" role="status">{m.practice.loading}</p>
		{/if}
	</section>
{:else if stage === 'round' && gap}
	{@const point = pointOf(gap.point)}
	<div class="bar" bind:this={bar}>
		<span class="ui-badge"
			>{at < planned ? m.practice.count(at + 1, planned) : m.practice.onceMore(at - planned + 1, gaps.length - planned)}</span
		>
		<button type="button" class="ui-btn" onclick={onstop} {@attach pressedByBack}>{m.practice.stop}</button>
	</div>
	{#if point}
		{#key at}
			{#if gap.kind === 'where' || gap.kind === 'who'}
				<PracticeMeaning {gap} {point} {first} {result} onanswer={answer} onnext={goOn} />
			{:else if gap.kind === 'verb'}
				<PracticeVerb {gap} {point} {first} {result} onanswer={answer} onnext={goOn} />
			{:else}
				<PracticeGap {gap} {point} choice={byChoosing(answers, before.get(gap.point))} {first} {result} onanswer={answer} onnext={goOn} onresize={() => place('instant')} />
			{/if}
		{/key}
	{/if}
{:else}
	<!-- The Next that had the focus is gone: the heading takes it, and the score is read with it -->
	<section class="ui-card end">
		<h2 tabindex="-1" aria-describedby="practice-score" {@attach (heading) => heading.focus()}>{m.practice.done}</h2>
		<p id="practice-score">{m.practice.score(right, planned)}</p>
		{#if homework}
			<HomeworkResult
				{homework}
				lines={gaps.slice(0, planned).map((g, i) => lineOf(g, outcomes[i], said[i]))}
				score={m.practice.score(right, planned)}
			/>
		{:else if missed.length}
			<h3 class="ui-label">{m.practice.missed}</h3>
			<ul class="missed">
				{#each missed as [point, sentences] (point.id)}
					<li>
						<p class="takes">
							{#if point.endings}
								<!-- A verb's endings: -ати / -яти → -ю, -єш, -є… -->
								<b lang="uk">{point.cue}</b> <Icon name="arrow-right" size={14} /> <span lang="uk">{point.endings}</span>
							{:else if point.verbs}
								<!-- A choice of verb: the verbs, читати · прочитати -->
								<b lang="uk">{point.verbs}</b>
							{:else if point.ask}
								<!-- A verb's pattern: дякувати + кому?, and its case -->
								<b lang="uk">{ruleOf(point)}</b> {#if point.case}<Term id={point.case} />{/if}
							{:else}
								<b lang="uk">{point.cue}</b> + {#if point.case}<Term id={point.case} />{/if}
								{#if point.number}{m.practice.ofNumber[point.number]}{/if}
							{/if}
							{#if point.case && HINTS[point.case] && !point.ask}<span class="question" lang="uk">{HINTS[point.case]}</span>{/if}
						</p>
						{#each sentences as g (g.tatoeba_id + ':' + g.start + ':' + g.uk)}
							{#if g.kind === 'who' && g.roles}
								<!-- Who does what to whom: the one who does it, and the one done to as the sentence has it -->
								<p class="pair">
									<span class="phrase" lang="uk"><Stressed text={g.roles.doer.headword} /></span>
									<Icon name="arrow-right" size={16} />
									<span class="phrase" lang="uk"><Stressed text={g.answer} /></span>
								</p>
							{:else if g.kind === 'verb'}
								<!-- Which verb fits: the words that decide, and the verb they ask for -->
								<p class="pair">
									<span class="phrase" lang="uk"
										>{(g.clues ?? []).map(([start, length]) => g.uk.slice(start, start + length).toLocaleLowerCase('uk')).join(' … ')}</span
									>
									<Icon name="arrow-right" size={16} />
									<Headword text={g.answer} size="sm" href={wordPath(g.word)} />
								</p>
							{:else if g.kind === 'where'}
								<!-- Asked as де? or куди?: the phrase, and the question it answers -->
								<p class="pair">
									<span class="phrase" lang="uk"
										>{split(g).before.trim().split(/\s+/).at(-1)?.toLowerCase()} <Stressed text={g.answer} /></span
									>
									<Icon name="arrow-right" size={16} />
									<b lang="uk">{whereAnswer(g.point) === 'where' ? 'де?' : 'куди?'}</b>
								</p>
							{:else}
								<p class="pair">
									<Headword text={g.headword} size="sm" href={wordPath(g.word)} />
									<Icon name="arrow-right" size={16} />
									<Headword text={g.answer} size="sm" />
								</p>
							{/if}
						{/each}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="muted">{m.practice.allRight}</p>
		{/if}
		{#if toRead.length}
			<p class="read">
				{m.intro.readMissed}
				{#each toRead as id, i (id)}{#if i}{' · '}{/if}<a href={linkTo(introPath(id))}>{lessonName(id, settings.lang)}</a>{/each}
			</p>
		{/if}
		<div class="answers">
			<button type="button" class="ui-btn" onclick={onstop}>{m.practice.back}</button>
			<button type="button" class="ui-btn ui-btn-primary" onclick={start}>{homework ? m.practice.homework.redo : m.practice.again}</button>
		</div>
		{#if !homework}<NextToday />{/if}
	</section>
{/if}

<style>
	p,
	h2,
	h3,
	ul {
		margin: 0;
	}

	ul {
		padding: 0;
		list-style: none;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* How far the round has come, and the way out of it */
	.bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.wait,
	.end {
		display: grid;
		gap: 1rem;
		padding: 1.25rem;
		justify-items: center;
		text-align: center;
	}

	/* Focused by the page, not by the reader's Tab: no ring around a title */
	.end h2:focus {
		outline: none;
	}

	.end h2 {
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.end .ui-label {
		width: 100%;
	}

	.read {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.read a {
		/* 24px high, enough for a thumb */
		display: inline-block;
		padding-block: 0.2rem;
		color: var(--accent);
	}

	.missed {
		display: grid;
		gap: 0.9rem;
	}

	.missed li {
		display: grid;
		justify-items: center;
		gap: 0.25rem;
	}

	.takes {
		font-size: var(--text-sm);
		font-weight: 700;
	}

	.takes b {
		font-family: var(--font-headword);
		font-weight: 800;
	}

	.question {
		margin-left: 0.5rem;
		color: var(--ink-2);
		font-family: var(--font-text);
		font-size: var(--text-sm);
		font-weight: 400;
	}

	.pair {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 0.5rem;
		color: var(--muted);
	}

	.phrase,
	.pair b {
		color: var(--ink);
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
	}

	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.6rem;
	}
</style>
