<!-- A sentence of the grammar practice (/practice) that asks which verb fits
     (practice/choice.ts), answered by one of two to four picks:

       Which verb fits?
       Щодня він _____ газету.
       He read a newspaper every day.
       [1 чита́в]   [2 прочита́в]

     Once answered, the verb stands in the sentence, the words that decide
     are marked (Щодня), why is said in a line, and each pick shows its
     dictionary form. The English is there from the start, unlike in
     PracticeMeaning: it says what is meant, and which Ukrainian verb says
     that is the question. The clue is marked only afterwards, as finding it
     is what is practised; so is the rule's card, which "?" opens.

     The longer sentences are asked with it too (point.words): "Which one fits?",
     for який, якби, a participle or a whole clause.

     A verb is always chosen, also by a learner who types the other answers.
     Keys 1 to 4, Enter goes on. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/Icon.svelte';
	import PracticeTip from '#lib/PracticeTip.svelte';
	import RuleCard from '#lib/RuleCard.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import type { Point } from '#lib/practice/points.ts';
	import { asInGap, type Gap, type Outcome } from '#lib/practice/round.ts';
	import { tipFor } from '#lib/practice/tips.ts';
	import { bringIntoView } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		gap,
		point,
		first = false,
		result,
		onanswer,
		onnext
	}: {
		gap: Gap;
		point: Point;
		/** The rule is met here for the first time: its tip stands over the sentence. */
		first?: boolean;
		/** Null until the sentence has been answered; `given` is the verb picked. */
		result: { outcome: Outcome; given: string } | null;
		onanswer: (outcome: Outcome, given: string) => void;
		onnext: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** A rule met for the first time is met with its short tip (tips.ts), and its card stays shut. */
	let tip = $derived(first ? tipFor(point.id, gap.word) : undefined);
	let why = $derived(m.practice.verb.why[gap.why ?? ''] ?? '');

	/** Whether the answers are of different words: читати and прочитати, but not яка and яку. */
	let glossed = $derived(new Set(gap.words).size > 1);

	/** The sentence in pieces round its gap and its clues. */
	let pieces = $derived.by(() => {
		const marks = (gap.clues ?? []).map(([start, length]) => ({ start, length, clue: true }));
		marks.push({ start: gap.start, length: gap.length, clue: false });
		marks.sort((a, b) => a.start - b.start);
		const out: { text: string; mark?: 'clue' | 'gap' }[] = [];
		let at = 0;
		for (const mark of marks) {
			out.push({ text: gap.uk.slice(at, mark.start) });
			at = mark.start + mark.length;
			out.push({ text: gap.uk.slice(mark.start, at), mark: mark.clue ? 'clue' : 'gap' });
		}
		out.push({ text: gap.uk.slice(at) });
		return out.filter((piece) => piece.text);
	});

	function choose(pick: string) {
		if (result) return;
		onanswer(pick === gap.answer ? 'right' : 'missed', pick);
	}

	// Focus must not scroll: on a phone the page would jump to Next
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	const uid = $props.id();
	/** The question that had the focus is gone: the first answer takes it, in a group named by the question. */
	let answers: HTMLElement | undefined = $state();
	const refocus = () => {
		if (result || !answers) return false;
		answers.querySelector('button')?.focus({ preventScroll: true });
		return true;
	};

	// On a phone the card reaches down to the foot of the screen, as the
	// fill-in card's does (PracticeGap.svelte), so the answers sit under the thumb
	let card: HTMLElement | undefined = $state();
	let fill = $state(0);

	onMount(() => {
		const narrow = matchMedia('(max-width: 600px)');
		const measure = () => {
			if (!card || !narrow.matches) return void (fill = 0);
			const top = card.getBoundingClientRect().top + scrollY;
			fill = Math.max(0, innerHeight - top - 12);
		};
		measure();
		addEventListener('resize', measure);
		return () => removeEventListener('resize', measure);
	});

	// 1 to 4 answer, Enter goes on, by the keys' place (KeyboardEvent.code)
	function onkeydown(event: KeyboardEvent) {
		// Enter held down on Next would press the first answer of the next
		// sentence, then Next again, through a round that nobody has read
		if (event.repeat && event.key === 'Enter' && event.target instanceof Element && event.target.closest('.card button')) {
			event.preventDefault();
		}
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('[role="dialog"], [role="menu"]')) return;
		if (result) {
			const on = event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space';
			const pressable = target?.closest('button, a, input');
			const word = pressable?.classList.contains('ui-gloss-word') && event.code !== 'Space';
			if (!on || (pressable && !word)) return;
			event.preventDefault();
			onnext();
			return;
		}
		const pick = gap.choices[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (pick === undefined) return;
		event.preventDefault();
		choose(pick);
	}

	// A miss is explained at once: under a new rule's tip the verdict and the
	// rule stood behind the bar at the foot, and a phone showed only a red and a
	// green button (at 390 × 664 the verdict began at 493px and the bar at 485)
	let told: HTMLElement | undefined = $state();
	$effect(() => {
		if (result?.outcome === 'missed') void tick().then(() => bringIntoView(told));
	});
</script>

<svelte:window {onkeydown} />

{#snippet next(shown: boolean)}
	<button type="button" class="ui-btn ui-btn-primary next" aria-describedby={shown ? `${uid}-told` : undefined} onclick={onnext} {@attach shown && focus}>
		{m.practice.next}
		<Icon name="arrow-right" size={18} />
		<kbd class="ui-kbd">Enter</kbd>
	</button>
{/snippet}

<div
	class="ui-card card"
	role="group"
	aria-labelledby="{uid}-ask {uid}-sentence {uid}-english"
	aria-describedby={tip ? `${uid}-tip` : undefined}
	bind:this={card}
	style:min-height={fill ? `${fill}px` : undefined}
>
	<!-- The rule's card would answer for the learner: it is there only
	     afterwards, or over the first sentence of a rule that has no tip -->
	{#if result || (first && !tip)}<RuleCard {point} {gap} first={first && !tip} onpeek={() => {}} {refocus} />{/if}
	{#if tip}<PracticeTip {...tip} id="{uid}-tip" />{/if}
	<div class="mid">
		<p class="ask" id="{uid}-ask">{point.words ? m.practice.verb.askOne : m.practice.verb.ask}</p>

		<div class="shown">
			<p class="sentence" lang="uk" id="{uid}-sentence">
				{#each pieces as piece, i (i)}{#if piece.mark === 'gap'}{#if result}<span class="gap"
								><Stressed text={asInGap(gap, gap.answer)} /></span
							>{:else}<span class="gap empty" role="img" aria-label={point.words ? m.practice.verb.gapOne : m.practice.verb.gap}></span>{/if}{:else if result}<span
							class:clue={piece.mark === 'clue'}><Sentence text={piece.text} /></span
						>{:else}{piece.text}{/if}{/each}
			</p>
			<!-- Never blurred, as an example's English is (Translation.svelte): it is
			     part of the question, and in some sentences only it rules a verb out -->
			<p class="english" lang="en" id="{uid}-english">{gap.en}</p>
		</div>

		<!-- The verdict and why, in room kept from the start -->
		<div class="after" class:told={result !== null} bind:this={told}>
			<!-- Not a live region: Next takes the focus and is described by it -->
			<div class="slot" data-outcome={result?.outcome}>
				{#if result}
					<div class="said" id="{uid}-told">
						<p class="verdict">
							<Icon name={result.outcome === 'missed' ? 'x' : 'check'} size={18} />
							{result.outcome === 'missed' ? m.practice.incorrect : m.practice.correct}
						</p>
						<p class="why">{why}</p>
					</div>
				{/if}
				<div class="ghost" aria-hidden="true" inert>
					<div class="said">
						<p class="verdict"><Icon name="check" size={18} />{m.practice.correct}</p>
						<p class="why">{why}</p>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="dock" data-practice-dock>
		<div class="go">
			{#if result}{@render next(true)}{:else}<div class="ghost" aria-hidden="true" inert>{@render next(false)}</div>{/if}
		</div>
		<div class="choices" bind:this={answers}>
			{#each gap.choices as pick, i (pick)}
				<button
					type="button"
					class="ui-btn option"
					data-is={result ? (pick === gap.answer ? 'right' : pick === result.given ? 'wrong' : undefined) : undefined}
					disabled={result !== null}
					onclick={() => choose(pick)}
					{@attach i === 0 && !result && focus}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span class="label" lang="uk">
						<span class="question"><Stressed text={asInGap(gap, pick)} /></span>
						<!-- The dictionary form, once answered: its room is kept. Not where all the answers share it: який four times over says nothing -->
						{#if glossed}<span class="gloss" class:spent={!result}><Stressed text={gap.words?.[i] ?? ''} /></span>{/if}
					</span>
				</button>
			{/each}
		</div>
	</div>
</div>

<p class="under">
	<span class="keys" class:spent={result}>{m.practice.verb.keys(gap.choices.length)}</span>
</p>

<style>
	.card {
		/* The rule's "?" sits in its top corner once answered (RuleCard.svelte) */
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		padding: 1.5rem 1.25rem;
		animation: come-up 0.24s ease-out both;
	}

	@keyframes come-up {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card {
			animation: none;
		}
	}

	p {
		margin: 0;
	}

	.mid {
		display: grid;
		flex: 1;
		align-content: center;
		justify-items: center;
		gap: 0.9rem;
		text-align: center;
	}

	.ask {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shown {
		display: grid;
		justify-items: center;
		gap: 0.45rem;
	}

	.sentence {
		font-family: var(--font-headword);
		font-size: var(--headword-md);
		font-weight: 600;
		line-height: 1.5;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	/* The gap, and the verb once it stands there, on the soft flag ground of the fill-in card's */
	.gap {
		padding: 0 0.1em;
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		box-shadow: inset 0 -2px 0 var(--flag-line);
	}

	/* What decided, marked once answered: a line under it as well as weight, so it is not told by colour alone */
	.clue {
		border-bottom: 2px solid var(--accent);
		font-weight: 800;
	}

	.empty {
		display: inline-block;
		width: 5.5em;
		height: 1.25em;
		vertical-align: text-bottom;
	}

	.english {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.ghost {
		display: contents;
		visibility: hidden;
	}

	.spent {
		visibility: hidden;
	}

	/* The verdict and the rule on a grey ground; the padding is there from the
	   start, so the ground comes in without moving anything */
	.after {
		display: grid;
		justify-items: center;
		box-sizing: border-box;
		width: min(100%, 28rem);
		padding: 0.6rem 1rem;
		border-radius: var(--radius-md);
	}

	.after.told {
		background: var(--surface-2);
	}

	.slot {
		display: grid;
		place-items: start center;
	}

	.slot > :global(*),
	.slot > .ghost > :global(*) {
		grid-area: 1 / 1;
	}

	.said {
		display: grid;
		justify-items: center;
		gap: 0.3rem;
	}

	.why {
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.verdict {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--right);
		font-weight: 700;
	}

	.slot[data-outcome='missed'] .verdict {
		color: var(--stress);
	}

	.dock {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
	}

	.go {
		display: grid;
		width: min(100%, 26rem);
	}

	.next {
		flex: 1;
		justify-content: center;
		gap: 0.4rem;
		min-height: 2.9rem;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
		width: min(100%, 26rem);
	}

	.option {
		position: relative;
		justify-content: center;
		min-height: 3.25rem;
		/* Room for the longest answer on one line, пофарбованому (146px): with 2rem on the right too its last letter fell to a line of its own */
		padding: 0.5rem 1.1rem 0.5rem 2rem;
		overflow-wrap: anywhere;
	}

	.option kbd {
		position: absolute;
		top: 50%;
		left: 0.6rem;
		transform: translateY(-50%);
	}

	.label {
		display: grid;
		justify-items: center;
		line-height: 1.2;
	}

	.question {
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 700;
	}

	.gloss {
		color: var(--muted);
		font-size: var(--text-xs);
	}

	/* Until then the answer stands in the middle of its button, down by half the
	   line kept under it: it stood 9px too high, as if a line were missing */
	.question:has(+ .gloss.spent) {
		transform: translateY(calc(var(--text-xs) * 0.6));
	}

	/* Answered: the right answer stays in full, the wrong one pressed is struck out */
	.option:disabled {
		opacity: 1;
		color: var(--muted);
		cursor: default;
	}

	.option[data-is='right'] {
		border-color: var(--right);
		background: var(--right-soft);
		color: var(--right);
	}

	.option[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
	}

	.option[data-is='wrong'] .question {
		text-decoration: line-through;
	}

	.option[data-is] .gloss {
		color: inherit;
	}

	.under {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 1rem;
		color: var(--on-page);
		font-size: var(--text-sm);
		text-align: center;
	}

	/* A phone: the bar runs the screen's full width at the foot of the card, as the fill-in card's does */
	@media (max-width: 600px) {
		.card {
			padding: 1rem 1rem 0;
		}

		.sentence {
			min-height: calc(2 * 1.5em);
		}

		.dock {
			position: sticky;
			bottom: 0;
			margin-inline: calc(-1rem - 1px - 0.75rem);
			padding: 0.6rem 0.75rem calc(0.6rem + env(safe-area-inset-bottom));
			border-top: 1px solid var(--border);
			background: var(--surface);
		}
	}

	@media (hover: none) {
		.keys,
		kbd {
			display: none;
		}

		.option {
			padding-inline: 0.35rem;
		}
	}
</style>
