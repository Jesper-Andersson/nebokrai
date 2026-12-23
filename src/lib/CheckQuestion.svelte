<!-- One question of a stage's check (/check/<stage>) that is answered by
     pressing one of two to four answers: a gap in a sentence, a word's meaning,
     a line that is heard, or a question on a text. Putting a sentence together
     is BuildQuestion.svelte.

     Right or wrong is said at once, with the right answer. Keys 1 to 4 answer,
     and Enter goes on, as in the grammar practice (PracticeVerb.svelte). -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import type { Question } from '#lib/check/check.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { asInGap } from '#lib/practice/round.ts';
	import { useSettings } from '#lib/settings.ts';

	let { question, silent = false, onhear, onanswer, onnext, onskip }: {
		question: Exclude<Question, { part: 'building' }>;
		/** The line cannot be played: the question can be left out. */
		silent?: boolean;
		onhear: () => void;
		onanswer: (right: boolean) => void;
		onnext: () => void;
		onskip: () => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	/** The answers as they are shown, each with the language it is in. */
	let options = $derived(question.part === 'reading'
		? question.options.map((each) => ({ text: each[settings.lang], lang: settings.lang, right: each.right }))
		: question.options.map((each) => ({
				text: question.part === 'grammar' ? asInGap(question.gap, each.text) : each.text, lang: each.lang, right: each.right
			})));

	let given = $state<number | null>(null);
	let right = $derived(given !== null && options[given].right);
	const uid = $props.id();
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	function choose(i: number) {
		if (given !== null || !options[i] || silent) return;
		given = i;
		onanswer(options[i].right);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || given !== null) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('[role="dialog"], [role="menu"], input')) return;
		const key = /^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1];
		if (!key) return;
		event.preventDefault();
		choose(Number(key) - 1);
	}
</script>

<svelte:window {onkeydown} />

<article class="ui-card card" aria-labelledby="{uid}-ask {uid}-what">
	{#if question.part === 'reading'}
		<p class="text" lang="uk"><Stressed text={question.text} /></p>
	{/if}
	<p class="ask" id="{uid}-ask">{m.check.ask[question.part]}</p>

	<div class="what" id="{uid}-what">
		{#if question.part === 'grammar'}
			{@const { gap } = question}
			<p class="sentence" lang="uk">
				{gap.uk.slice(0, gap.start)}{#if given === null}<span class="gap empty" role="img" aria-label={m.practice.verb.gapOne}></span>{:else}<span class="gap"
						><Stressed text={asInGap(gap, gap.answer)} /></span
					>{/if}{gap.uk.slice(gap.start + gap.length)}
			</p>
			<p class="english" lang="en">{gap.en}</p>
		{:else if question.part === 'words'}
			<p class="sentence" lang="uk"><Stressed text={question.headword} /></p>
		{:else if question.part === 'listening'}
			<button type="button" class="ui-btn hear" onclick={onhear}><Icon name="speaker" size={22} /> {m.check.play}</button>
			{#if given !== null}<p class="sentence" lang="uk"><Stressed text={question.line.text} /></p>{/if}
		{:else}
			<p class="question">{question.ask[settings.lang]}</p>
		{/if}
	</div>

	{#if silent && given === null}
		<div class="told" role="status">
			<p>{m.check.noSound}</p>
			<button type="button" class="ui-btn" onclick={onskip} {@attach focus}>{m.check.skip}</button>
		</div>
	{:else}
		<div class="options">
			{#each options as option, i (option.text)}
				<button
					type="button"
					class="ui-btn option"
					data-is={given === null ? undefined : option.right ? 'right' : i === given ? 'wrong' : undefined}
					disabled={given !== null}
					onclick={() => choose(i)}
					{@attach i === 0 && focus}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span lang={option.lang} class={{ uk: question.part === 'grammar' }}><Stressed text={option.text} /></span>
					{#if given !== null && (option.right || i === given)}<Icon name={option.right ? 'check' : 'x'} size={18} />{/if}
				</button>
			{/each}
		</div>
	{/if}

	{#if given !== null}
		<!-- Not a live region: Next takes the focus and is described by it -->
		<p class="verdict" data-right={right} id="{uid}-told">
			{right ? m.alphabet.correct : m.alphabet.incorrect}<span class="ui-sr-only">. {m.check.answerIs} {options.find((each) => each.right)?.text}</span>
		</p>
		<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="{uid}-told" onclick={onnext} {@attach focus}>
			{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
		</button>
	{/if}
</article>

<style>
	p {
		margin: 0;
	}

	.card {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		justify-items: center;
		gap: 0.9rem;
		padding: 1.25rem 1rem;
		text-align: center;
	}

	.text {
		width: 100%;
		padding-bottom: 0.9rem;
		border-bottom: 1px solid var(--border);
		font-size: var(--text-lg);
		line-height: 1.6;
		text-align: start;
	}

	.ask,
	.english {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.what {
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

	.question {
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.gap {
		padding: 0 0.1em;
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		box-shadow: inset 0 -2px 0 var(--flag-line);
	}

	.empty {
		display: inline-block;
		width: 4.5em;
		height: 1.25em;
		vertical-align: text-bottom;
	}

	.hear {
		min-height: 2.75rem;
	}

	.hear :global(svg) {
		color: var(--play);
	}

	.options {
		display: grid;
		gap: 0.6rem;
		width: min(100%, 28rem);
	}

	.option {
		justify-content: flex-start;
		gap: 0.6rem;
		min-height: 2.9rem;
		padding: 0.5rem 0.9rem;
		text-align: start;
		white-space: normal;
	}

	.option span {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.uk {
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 700;
	}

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

	.verdict {
		color: var(--stress);
		font-weight: 700;
	}

	.verdict[data-right='true'] {
		color: var(--right);
	}

	.told {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
	}

	.next {
		justify-content: center;
		min-width: min(70%, 14rem);
		min-height: 2.75rem;
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
