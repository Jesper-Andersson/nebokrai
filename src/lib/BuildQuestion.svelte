<!-- One sentence of "Build a sentence" (/build), also asked in the checks of
     the path's stages (/check):

       I live in a city.
       [ я  живу́  в  ______ ]            the answer, a word pressed goes back
       [місто] [мі́сті]                    what is left
                           [Check]

     A first miss says which kind it was, the words or their order, and the
     sentence can be changed; a second shows it. An order that is Ukrainian but
     not the usual one is right, and the usual one is shown beside it
     (build/order.ts says which), and so are other words that say the same. In a check there is one try.

     With `typed`, the sentence is written in a field with no words given.

     A word stays where it is on the page when it has been used, dimmed, so that
     the others do not jump under the finger. Backspace takes the last one back.
     What has been put together is read out as it grows. -->
<script lang="ts">
	import Icon from '#lib/Icon.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { isRight, judge, shown, strangers, tilesOf, typedWords, wordsOf, type Verdict } from '#lib/build/order.ts';
	import type { BuildSentence } from '#lib/build/sentences.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import { lacksUkrainian, speak } from '#lib/speak.ts';
	import { changeAtCaret, erased, typedOver } from '#lib/type-at-caret.ts';

	let { sentence, typed = false, tries = 2, onanswer, onnext }: {
		sentence: BuildSentence;
		typed?: boolean;
		/** How many times it may be tried before it is shown. */
		tries?: number;
		/** Once, when the sentence is settled: right at the first try or not. */
		onanswer: (right: boolean) => void;
		onnext: () => void;
	} = $props();

	const settings = useSettings();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	// A question is made anew for each sentence, so its words are mixed once
	// svelte-ignore state_referenced_locally
	const tiles = tilesOf(sentence, Math.random);
	/** The tiles pressed, in order, by their place among the tiles. */
	let picked = $state<number[]>([]);
	let text = $state('');
	let given = $derived(typed ? typedWords(text) : picked.map((i) => tiles[i]));

	let misses = $state(0);
	/** What was wrong with the last try, until something is changed. */
	let hint = $state<Verdict | null>(null);
	let result = $state.raw<{ verdict: Verdict; given: string[] } | null>(null);
	let right = $derived(result !== null && isRight(result.verdict));
	let odd = $derived(result && !right ? strangers(sentence, result.given) : []);

	const uid = $props.id();
	let field: HTMLInputElement | undefined = $state();
	let answer: HTMLElement | undefined = $state();
	let bank: HTMLElement | undefined = $state();

	/** A touch screen: its own keyboard may have no Ukrainian, and opening it unasked hides the page. */
	const touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
	let keyboard = $state(true);
	const insert = (letter: string) =>
		changeAtCaret(field, text, (now, start, end) => typedOver(now, start, end, letter), (now) => write(now));
	const backspace = () => changeAtCaret(field, text, erased, (now) => write(now));
	function write(now: string) {
		text = now;
		hint = null;
	}

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	function press(i: number) {
		if (picked.includes(i)) return;
		picked.push(i);
		hint = null;
	}

	function takeBack(at: number) {
		const [i] = picked.splice(at, 1);
		hint = null;
		// The button pressed is gone: its word in the bank takes the focus
		bank?.querySelectorAll('button')[i]?.focus({ preventScroll: true });
	}

	function settle(verdict: Verdict) {
		result = { verdict, given: [...given] };
		onanswer(isRight(verdict) && misses === 0);
	}

	function check(event?: SubmitEvent) {
		event?.preventDefault();
		// Pressed again with nothing changed, the last try would be spent unawares
		if (result || hint || !given.length) return;
		const verdict = judge(sentence, given);
		if (isRight(verdict)) return settle(verdict);
		misses += 1;
		if (misses >= tries) settle(verdict);
		else hint = verdict;
	}

	/** Shown without another try: a miss, whatever stands there. */
	function giveUp() {
		misses += 1;
		settle('words');
	}

	function onkeydown(event: KeyboardEvent) {
		if (typed || result || event.key !== 'Backspace' || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('input, textarea, [role="dialog"], [role="menu"]') || !picked.length) return;
		event.preventDefault();
		const last = target?.closest('.answer button') === answer?.querySelector('li:last-child button');
		// The button in focus is the one that goes: its word in the bank takes the focus
		if (last) return takeBack(picked.length - 1);
		picked.pop();
		hint = null;
	}

	let stopVoice = () => {};
	function hear() {
		stopVoice();
		stopVoice = speak(shown(sentence).replaceAll('\u0301', ''), radio.duck());
	}
	$effect(() => () => stopVoice());
</script>

<svelte:window {onkeydown} />

<article class="ui-card card" aria-labelledby="{uid}-ask {uid}-means">
	<p class="ask" id="{uid}-ask">{typed ? m.build.askTyped : m.build.ask}</p>
	<p class="meaning" id="{uid}-means">
		<span lang="en">{sentence.en}</span>
		{#if sentence.man}<small>{m.build.man[sentence.man]}</small>{/if}
	</p>

	{#if !result}
		{#if typed}
			<form onsubmit={check}>
				<input
					bind:this={field}
					value={text}
					oninput={(event) => write(event.currentTarget.value)}
					class="ui-field"
					type="text"
					lang="uk"
					aria-label={m.build.field}
					aria-describedby="{uid}-means {uid}-count"
					autocomplete="off"
					autocapitalize="off"
					autocorrect="off"
					spellcheck="false"
					maxlength="120"
					inputmode={keyboard ? 'none' : undefined}
					{@attach (!touch || keyboard) && focus}
				/>
				<button type="submit" class="ui-btn ui-btn-primary" disabled={!given.length}>{m.build.check}</button>
			</form>
			<p class="small" id="{uid}-count">{m.build.count(wordsOf(sentence).length)}</p>
		{:else}
			<ol class="answer" aria-label={m.build.answer} bind:this={answer}>
				{#each picked as i, at (i)}
					<li><button type="button" class="ui-btn tile" onclick={() => takeBack(at)}><span><span lang="uk"><Stressed text={tiles[i]} /></span><span class="ui-sr-only">, {m.build.takeBack}</span></span></button></li>
				{/each}
			</ol>
			<p class="ui-sr-only" role="status" lang="uk">{given.join(' ')}</p>
			<div class="bank" role="group" aria-label={m.build.words} bind:this={bank}>
				<!-- A span round each word: the button spaces its parts, and a stressed vowel is one -->
				{#each tiles as tile, i (i)}
					<!-- aria-disabled and not disabled: a button that is disabled loses the focus -->
					<button
						type="button"
						class={['ui-btn tile', { used: picked.includes(i) }]}
						aria-disabled={picked.includes(i)}
						onclick={() => press(i)}
						{@attach i === 0 && !touch && focus}
					><span lang="uk"><Stressed text={tile} /></span></button>
				{/each}
			</div>
		{/if}

		<p class="hint" role="status">{#if hint === 'order'}{m.build.wrongOrder}{:else if hint}{m.build.wrongWords}{/if}</p>

		<div class="tools">
			{#if typed}
				<button type="button" class="ui-btn" aria-expanded={keyboard} aria-controls="build-keyboard" title={m.keyboard.toggle}
					onclick={() => { keyboard = !keyboard; field?.focus({ preventScroll: true }); }}>
					<Icon name="keyboard" size={20} />
					{m.practice.keyboard}
				</button>
			{/if}
			<button type="button" class="ui-btn" onclick={giveUp}>{m.build.giveUp}</button>
			{#if !typed}<button type="button" class="ui-btn ui-btn-primary go" disabled={!given.length} onclick={() => check()}>{m.build.check}</button>{/if}
		</div>
		{#if typed && keyboard}
			<div class="board"><UkrainianKeyboard id="build-keyboard" input={field} oninsert={insert} onbackspace={backspace} onstress={() => {}} /></div>
		{/if}
	{:else}
		<!-- Not a live region: Next takes the focus and is described by it -->
		<div class="told" id="{uid}-told">
			<p class="verdict" data-right={right}>
				<Icon name={right ? 'check' : 'x'} size={18} />
				{right ? m.alphabet.correct : m.alphabet.incorrect}
			</p>
			{#if result.verdict === 'also'}<p class="small">{m.build.also}</p>{:else if result.verdict === 'way'}<p class="small">{m.build.way}</p>{/if}
			<p class="sentence" lang="uk"><Stressed text={shown(sentence)} /></p>
			{#if result.verdict !== 'usual' && result.given.length}
				<p class="small">
					{m.build.yours}
					<span lang="uk">{#each result.given as word, i (i)}{#if i}{' '}{/if}{#if odd[i]}<s>{word}</s>{:else}{word}{/if}{/each}</span>
				</p>
			{/if}
			{#if result.verdict === 'order'}<p class="small">{m.build.together}</p>{/if}
		</div>
		<div class="tools">
			{#if !lacksUkrainian()}
				<button type="button" class="ui-btn" onclick={hear}><Icon name="speaker" size={20} /> {m.build.hear}</button>
			{/if}
			<button type="button" class="ui-btn ui-btn-primary go" aria-describedby="{uid}-told" onclick={onnext} {@attach focus}>
				{m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
			</button>
		</div>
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

	.ask,
	.small {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.meaning {
		display: grid;
		color: var(--ink);
		font-size: var(--text-lg);
		overflow-wrap: anywhere;
	}

	.meaning small {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* The sentence as it grows, on a line of its own that keeps its room */
	.answer,
	.bank {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		margin: 0;
	}

	.answer {
		align-items: center;
		box-sizing: border-box;
		min-height: 4rem;
		padding: 0.6rem;
		border-bottom: 2px solid var(--flag-line);
		border-radius: var(--radius-sm) var(--radius-sm) 0 0;
		background: var(--flag-soft);
		list-style: none;
	}

	.tile {
		min-height: 2.75rem;
		padding: 0.35rem 0.85rem;
		font-family: var(--font-headword);
		font-size: var(--text-lg);
		font-weight: 700;
	}

	/* Used: its place is kept, so the others stay where they are */
	.used {
		opacity: 0.3;
		cursor: default;
	}

	form {
		display: flex;
		/* With the text set large the button goes under the box, which was left three letters wide */
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
	}

	form input {
		flex: 1 1 9rem;
		min-width: 0;
		min-height: 2.75rem;
		font-size: var(--text-lg);
	}

	.hint {
		max-width: 34rem;
		color: var(--stress);
		font-size: var(--text-sm);
		font-weight: 600;
	}

	.hint:empty {
		display: none;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
	}

	.tools .ui-btn {
		min-height: 2.75rem;
	}

	.go {
		justify-content: center;
		min-width: 9rem;
	}

	.board {
		width: 100%;
	}

	.told {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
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

	.sentence {
		font-family: var(--font-headword);
		font-size: var(--headword-md);
		font-weight: 700;
		line-height: 1.4;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	/* No keys to press where there is only a finger, and the word on a narrow page takes the row */
	@media (hover: none) {
		kbd {
			display: none;
		}
	}
</style>
