<!-- One question of the stress practice (/stress): a word without its stress
     mark, whose vowels are buttons, and what it means under it.

       Tap the stressed vowel
             р[у]к[и]
              hands
          plural of рука́
       ✓ Right · The stress moves: рука́ → ру́ки            [Next]

     Keys 1 to 9 choose a vowel, counted from the left; R plays the recording
     once answered; Enter goes on. The page makes one of these for each
     question; what is asked and what is right is src/lib/stress/round.ts. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { messagesFor } from '#lib/i18n.ts';
	import { useSettings } from '#lib/settings.ts';
	import { lettersOf, markedAt, moved, type Question } from '#lib/stress/round.ts';

	let { question, given, onanswer, onnext, onplay }: {
		question: Question;
		/** The syllable tapped, from 0; null until then. */
		given: number | null;
		onanswer: (syllable: number) => void;
		onnext: () => void;
		onplay: (url: string) => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let letters = $derived(lettersOf(question.text));
	let vowels = $derived(letters.filter((each) => each.syllable !== null).length);
	let right = $derived(given !== null && question.right.includes(given));

	// A second tap on the answer just given lands on the next word, in the same
	// place: a tap this soon was not meant for it
	const TOO_SOON_MS = 400;
	const shownAt = performance.now();
	function tapped(syllable: number) {
		if (given === null && performance.now() - shownAt >= TOO_SOON_MS) onanswer(syllable);
	}

	const uid = $props.id();
	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	// By the keys' place (KeyboardEvent.code), so they work with a Ukrainian layout
	function onkeydown(event: KeyboardEvent) {
		// Enter held down on Next pressed the first vowel, then Next again, and so
		// answered question after question that nobody had read
		if (event.repeat && event.key === 'Enter' && event.target instanceof Element && event.target.closest('article button')) {
			event.preventDefault();
		}
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search is open over the page, or something is typed
		if (target?.closest('[role="dialog"], [role="menu"], input, textarea, select')) return;
		if (given !== null) {
			if (event.code === 'KeyR' && question.audio) return onplay(question.audio);
			// A focused button or link is pressed by Enter itself
			if ((event.code !== 'Enter' && event.code !== 'NumpadEnter') || target?.closest('button, a')) return;
			event.preventDefault();
			onnext();
			return;
		}
		const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1]);
		if (!n || n > vowels) return;
		event.preventDefault();
		tapped(n - 1);
	}
</script>

<svelte:window {onkeydown} />

<article class="ui-card card">
	<p class="ask" id="{uid}-ask">{m.stress.ask}</p>

	<div class="about">
		<!-- As large as its letters leave room for: користуватися fits a phone, рука is no larger than a headline -->
		<div class="word" style:--letters={letters.length} role="group" aria-labelledby="{uid}-ask {uid}-plain {uid}-means">
			{#each letters as { letter, syllable }, i (i)}
				{#if syllable === null}
					<span lang="uk">{letter}</span>
				{:else}
					{@const isRight = given !== null && question.right.includes(syllable)}
					<button
						type="button"
						aria-label={m.stress.vowel(letter, syllable + 1, vowels)}
						data-is={isRight ? 'right' : given === syllable ? 'wrong' : undefined}
						disabled={given !== null}
						onclick={() => tapped(syllable)}
						{@attach syllable === 0 && focus}
					><span lang="uk">{letter}{#if isRight}{'\u0301'}{/if}</span></button>
				{/if}
			{/each}
		</div>
		<span class="ui-sr-only" lang="uk" id="{uid}-plain">{letters.map((each) => each.letter).join('')}</span>
		<div class="means" id="{uid}-means">
			<p class="meaning" lang="en">{question.meaning}</p>
			{#if question.form && question.base}
				<p class="muted">{m.stress.formOf[question.form]} <b lang="uk"><Stressed text={question.base} /></b></p>
			{/if}
		</div>
	</div>

	<!-- Its room is kept from the start, so the word does not move under the finger -->
	<div class="after">
		{#if given !== null}
			<!-- Not a live region: Next takes the focus and is described by it -->
			<div class="told" id="{uid}-told">
				<p class="verdict" data-right={right}>
					<Icon name={right ? 'check' : 'x'} size={18} />
					{right ? m.alphabet.correct : m.alphabet.incorrect}
				</p>
				<p class="why">
					{#if question.base}
						{moved(question) ? m.stress.moves : m.stress.stays}
						<b lang="uk"><Stressed text={question.base} /></b>
						<Icon name="arrow-right" size={14} />
						<b lang="uk"><Stressed text={question.text} /></b>
					{:else if question.other}
						<b lang="uk"><Stressed text={question.text} /></b> <span lang="en">{question.meaning}</span>
						·
						<b lang="uk"><Stressed text={question.other.text} /></b> <span lang="en">{question.other.meaning}</span>
					{:else if question.right.length > 1}
						{m.stress.both}
						{#each question.right as syllable, i (syllable)}{#if i}{', '}{/if}<b lang="uk"
							><Stressed text={markedAt(question.text, syllable)} /></b>{/each}
					{:else}
						<b lang="uk"><Stressed text={question.text} /></b>
					{/if}
				</p>
			</div>
			<div class="go">
				{#if question.audio}
					{@const url = question.audio}
					<button type="button" class="ui-icon-btn" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => onplay(url)}>
						<Icon name="speaker" />
					</button>
				{/if}
				<button type="button" class="ui-btn ui-btn-primary next" aria-describedby="{uid}-told" onclick={onnext} {@attach focus}>
					{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
				</button>
			</div>
		{/if}
	</div>
</article>
<p class="keys">{m.stress.keys(vowels)}</p>

<style>
	p {
		margin: 0;
	}

	.card {
		display: grid;
		justify-items: center;
		gap: 1.1rem;
		padding: 1.5rem 1rem;
		text-align: center;
	}

	.ask,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.about {
		container-type: inline-size;
		display: grid;
		justify-items: center;
		align-content: start;
		gap: 0.6rem;
		width: 100%;
		min-height: 9rem;
	}

	.word {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.04em;
		color: var(--ink);
		font-family: var(--font-headword);
		/* A letter with its share of the vowels' boxes is about 0.8em wide */
		font-size: clamp(1.3rem, calc(100cqi / var(--letters) / 0.8), 3rem);
		font-weight: 800;
		line-height: 1;
	}

	/* A vowel: a box to press, never narrower than a finger can find */
	.word button {
		min-width: max(1.6rem, 0.85em);
		min-height: max(2.75rem, 1.6em);
		padding: 0 0.06em;
		border: 1px solid var(--border-field);
		border-radius: var(--radius-sm);
		background: var(--accent-soft);
		color: var(--ink);
		font: inherit;
		cursor: pointer;
	}

	.word button:disabled {
		border-color: transparent;
		background: none;
		opacity: 1;
		cursor: default;
	}

	.word button[data-is='right'] {
		border-color: var(--right);
		background: var(--right-soft);
		color: var(--right);
	}

	.word button[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
	}

	@media (hover: hover) {
		.word button:hover:not(:disabled) {
			border-color: var(--accent);
			color: var(--accent);
		}
	}

	.means {
		display: grid;
		gap: 0.2rem;
	}

	.meaning {
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	.muted b,
	.why b {
		color: var(--ink);
		font-family: var(--font-headword);
		font-weight: 800;
	}

	.after {
		display: grid;
		align-content: start;
		justify-items: center;
		gap: 0.8rem;
		width: 100%;
		min-height: 9rem;
	}

	.told {
		display: grid;
		gap: 0.25rem;
	}

	.verdict {
		color: var(--stress);
		font-weight: 700;
	}

	.verdict[data-right='true'] {
		color: var(--right);
	}

	.verdict :global(svg) {
		vertical-align: -0.2em;
	}

	.why :global(svg) {
		vertical-align: -0.1em;
	}

	.go {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		width: 100%;
	}

	.next {
		justify-content: center;
		min-width: min(70%, 14rem);
		min-height: 2.75rem;
	}

	.keys {
		color: var(--on-page);
		font-size: var(--text-sm);
		text-align: center;
	}

	/* No keys to press where there is only a finger */
	@media (hover: none) {
		.keys,
		kbd {
			display: none;
		}
	}
</style>
