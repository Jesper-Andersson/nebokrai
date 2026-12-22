<!-- One prompt of the alphabet trainer (/alphabet) and its answer. A letter or
     a word is shown; it is answered by pressing one of four choices (keys 1
     to 4) or by typing, and what was right is then said under it, with the
     recording where there is one. The page makes one of these for each
     prompt, so nothing here outlives its prompt. What is asked, and whether an
     answer is right, the page decides (src/lib/alphabet/drill.ts).

     Typing a Ukrainian letter needs a Ukrainian keyboard, which a learner of
     the alphabet seldom has: the on-screen one of the search box stands under
     the field, and reads a Latin keyboard's keys as its own. -->
<script lang="ts">
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import { answerOf, type Options, type Prompt } from '#lib/alphabet/drill.ts';
	import { HAND_LOOKS_LIKE, LOOKS_LIKE, isSign, letterInfo, pair, written } from '#lib/alphabet/letters.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { focusNext } from '#lib/round-layout.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';

	let {
		prompt,
		direction,
		hand,
		choice,
		offered,
		meeting,
		result,
		card,
		sound,
		check,
		onanswer,
		onnext,
		onplay
	}: {
		prompt: Prompt;
		direction: Options['direction'];
		/** Ukrainian is asked as it is written by hand; the answer still shows the printed letter. */
		hand: boolean;
		/** Answered by choosing among `offered`; otherwise by typing. */
		choice: boolean;
		offered: string[];
		/** A new letter, shown with its reading and not asked yet: `onnext` goes on. */
		meeting: boolean;
		/** Null until the prompt has been answered. */
		result: { correct: boolean; given: string } | null;
		/** What the dictionary has for a word, once fetched. */
		card: WordCard | undefined;
		/** The address of the prompt's recording, if it has one. */
		sound: string | undefined;
		/** Whether what has been typed so far is already the answer. */
		check: (typed: string) => boolean;
		onanswer: (given: string) => void;
		onnext: () => void;
		onplay: (url: string) => void;
	} = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));

	let info = $derived(prompt.kind === 'letter' ? letterInfo(prompt.item) : undefined);
	let right = $derived(answerOf(prompt));
	let looks = $derived(info && (hand ? HAND_LOOKS_LIKE : LOOKS_LIKE)[info.letter]);
	let write = $derived(direction === 'write');

	let ask = $derived.by(() => {
		const a = m.alphabet.ask;
		if (meeting) return m.alphabet.newLetter;
		if (prompt.kind === 'word') return choice ? a.wordChoice : a.wordType;
		if (write) return choice ? a.writeChoice : a.writeType;
		if (isSign(prompt.item)) return a.signChoice;
		return choice ? a.letterChoice : a.letterType;
	});

	/** A choice as it is printed: a letter's Latin when read, the letter when written, a word's reading. */
	const label = (option: string) =>
		prompt.kind === 'word' ? option : write ? (hand ? written(option) : pair(option)) : letterInfo(option)?.latin || m.alphabet.sign[option];

	// A second tap on the answer just given lands on the next prompt's choices,
	// in the same place: a tap this soon was not meant for them. So does Enter
	// held down on Next, now that the first choice takes the focus.
	const TOO_SOON_MS = 400;
	const shownAt = performance.now();
	function tapped(option: string) {
		if (performance.now() - shownAt < TOO_SOON_MS) return;
		onanswer(option);
	}

	/** The same guard for a new letter: a second tap on Next must not send it away unseen. */
	function goOn() {
		if (meeting && performance.now() - shownAt < TOO_SOON_MS) return;
		onnext();
	}

	let typed = $state('');
	let field: HTMLInputElement | undefined = $state();

	/**
	 * The answer is taken the moment it is right: no need to press Enter after
	 * "zh". A Ukrainian letter is one key, so there the first letter typed is
	 * the answer, right or wrong.
	 */
	function changed() {
		if (!result && (check(typed) || (write && typed.trim()))) onanswer(typed);
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!result && typed.trim()) onanswer(typed);
	}

	// The on-screen keyboard's keys. A letter is one letter: the last key pressed replaces the one before.
	function insert(text: string) {
		if (result) return;
		typed = text.trim();
		changed();
	}

	const focus = (node: HTMLElement) => node.focus();

	// The button pressed to get here (Start, Next) is gone, and the focus with
	// it: the first choice takes it, inside a group named by the question and
	// what is shown, so a screen reader reads the prompt. Focus that is
	// elsewhere, as on the volume, is left there.
	const uid = $props.id();
	const firstChoice = (node: HTMLElement) => {
		if (!document.activeElement || document.activeElement === document.body) node.focus();
	};

	// 1 to 4 choose, Enter goes on. Keys are known by their place
	// (KeyboardEvent.code), so they work with a Ukrainian layout switched on.
	function onkeydown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target instanceof Element ? event.target : null;
		// Not while the quick search is open over the page
		if (target?.closest('[role="dialog"], [role="menu"]')) return;
		if (result || meeting) {
			const on = event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space';
			// A focused button or link is pressed by these keys itself
			if (!on || target?.closest('button, a, input')) return;
			event.preventDefault();
			goOn();
			return;
		}
		if (!choice || target?.closest('input, textarea, select')) return;
		const option = offered[Number(/^(?:Digit|Numpad)([1-4])$/.exec(event.code)?.[1]) - 1];
		if (option === undefined) return;
		event.preventDefault();
		onanswer(option);
	}
</script>

<svelte:window {onkeydown} />

<article class="card">
	<p class="ask" id="{uid}-ask">{ask}</p>

	{#if prompt.kind === 'letter' && info && write && !meeting}
		<p class="shown" id="{uid}-shown">
			<span class="plate letter-plate"><span class="glyph latin">{info.latin}</span></span>
			<span class="about">
				{#if info.ipa}<span class="ipa">/{info.ipa}/</span>{/if}
				<span lang="en">{info.hint}</span>
			</span>
		</p>
	{:else}
		<p class="shown" id="{uid}-shown">
			<span class="plate" class:letter-plate={prompt.kind === 'letter'}>
				<span class="glyph" class:hand lang="uk">{prompt.kind === 'word' ? prompt.item : hand ? written(prompt.item) : (info?.upper ?? '') + prompt.item}</span>
			</span>
		</p>
	{/if}

	{#if meeting}
		<!-- Shown as an answer is, with nothing to answer -->
	{:else if choice}
		<div
			class="choices"
			class:wide={prompt.kind === 'word' || (!write && isSign(prompt.item))}
			role="group"
			aria-labelledby="{uid}-ask {uid}-shown"
		>
			{#each offered as option, i (option)}
				<button
					type="button"
					class="ui-btn option"
					data-is={result ? (option === right ? 'right' : option === result.given ? 'wrong' : undefined) : undefined}
					disabled={result !== null}
					onclick={() => tapped(option)}
					{@attach i === 0 && firstChoice}
				>
					<kbd class="ui-kbd">{i + 1}</kbd>
					<span class:hand={hand && write} lang={write ? 'uk' : undefined}>{label(option)}</span>
				</button>
			{/each}
		</div>
	{:else}
		<form class="typing" onsubmit={submit}>
			<input
				bind:this={field}
				bind:value={typed}
				class="ui-field"
				type="text"
				lang={write ? 'uk' : 'en'}
				aria-label={m.alphabet.yourAnswer}
				aria-describedby="{uid}-ask {uid}-shown"
				autocomplete="off"
				autocapitalize="off"
				autocorrect="off"
				spellcheck="false"
				maxlength="40"
				disabled={result !== null}
				data-is={result ? (result.correct ? 'right' : 'wrong') : undefined}
				oninput={changed}
				{@attach focus}
			/>
			<button type="submit" class="ui-btn" disabled={result !== null || !typed.trim()}>{m.alphabet.check}</button>
		</form>
		{#if write && !result}
			<!-- Ґ's key stands apart from the letters, beside the space bar, and one
			     touch of Г is taken as the answer: said whenever the answer is ґ. -->
			{#if prompt.kind === 'letter' && right.toLowerCase() === 'ґ'}
				<p class="muted hold"><Mixed text={m.alphabet.holdForG} /></p>
			{/if}
			<UkrainianKeyboard
				id="alphabet-keyboard"
				input={field}
				oninsert={insert}
				onbackspace={() => (typed = '')}
				onstress={() => {}}
			/>
		{/if}
	{/if}

	{#if result || meeting}
		<!-- Not a live region: Next takes the focus at once, and a screen reader
		     reads this as Next's description, once (aria-describedby) -->
		<div class="feedback ui-dock" data-correct={result?.correct}>
			<!-- After a wrong answer, what was chosen is said in words, then the
			     answer, then what it answers. It said "The answer is А а a": the
			     letter asked about stood between the words and the answer, and
			     what was chosen showed only as a struck-out choice, which a
			     screen reader does not read. -->
			<div class="told">
				{#if result}<p class="verdict" id="{uid}-verdict">
					<Icon name={result.correct ? 'check' : 'x'} size={18} />
					{#if result.correct}{m.alphabet.correct}{:else}{m.alphabet.incorrect}<span class="chose"
							>{' · '}{choice ? m.alphabet.youChose(label(result.given)) : m.alphabet.youTyped(result.given.trim())}</span
						>{/if}
				</p>{/if}
				<p class="answer">
					<!-- The answer without the play button's name, for Next's description -->
					<span class="said" id="{uid}-answer">
						{#if result && !result.correct}<span class="muted">{m.alphabet.answerIs}</span>{/if}
						{#if info && write}
							<span class="letter" lang="uk">{pair(info.letter)}</span>
							<span class="reading">{info.latin || m.alphabet.sign[info.letter]}</span>
						{:else if info}
							<!-- Read: the answer is the reading, and the letter what it reads -->
							<span class="reading">{info.latin || m.alphabet.sign[info.letter]}</span>
							<span class="letter of" lang="uk">{pair(info.letter)}</span>
						{:else}
							<span class="reading">{right}</span>
							<Headword text={card?.headword ?? prompt.item} size="sm" href={wordPath(prompt.item)} />
						{/if}
					</span>
				</p>
				{#if info}
					<p class="muted" id="{uid}-more">
						{#if !result?.correct && looks}{m.alphabet.looksLike(looks)}{' · '}{/if}
						<span lang="uk">{info.name}</span>
						{#if info.ipa}{' · '}<span class="ipa">/{info.ipa}/</span>{/if}
						{' · '}<span lang="en">{info.hint}</span>
					</p>
				{:else if card?.glosses[0]}
					<p class="muted" lang="en" id="{uid}-more">{card.glosses[0]}</p>
				{/if}
			</div>
			{#if sound}
				{@const url = sound}
				<button type="button" class="ui-icon-btn play" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => onplay(url)}>
					<Icon name="speaker" />
				</button>
			{/if}
			<button
				type="button"
				class="ui-btn ui-btn-primary next"
				aria-describedby="{meeting ? `${uid}-ask` : `${uid}-verdict`} {uid}-answer {uid}-more"
				onclick={goOn}
				{@attach focusNext}
			>
				{meeting ? m.alphabet.gotIt : m.alphabet.next} <kbd class="ui-kbd">Enter</kbd>
			</button>
		</div>
	{/if}
</article>

{#if choice && !result && !meeting}
	<p class="muted keys">{m.alphabet.keys}</p>
{/if}

<style>
	/* Straight on the page, not on a card: the coloured plate is what to look at */
	.card {
		display: grid;
		gap: 1.25rem;
		justify-items: center;
		padding-block: 0.5rem;
		animation: come-up 0.24s ease-out both;
	}

	/* Over a photo the words need a surface under them */
	:global(:root[data-bg]) .card {
		padding: 1.25rem;
		border-radius: var(--radius-lg);
		background: var(--panel);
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

	.ask,
	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.shown {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		width: 100%;
		text-align: center;
	}

	/* What is asked, in a known letter's colour: the tile of the chart, taken down
	   from the wall. A letter's is as large as leaves the choices and Next on a
	   phone's screen; a word's is as wide as the word. */
	.plate {
		display: grid;
		place-items: center;
		box-sizing: border-box;
		max-width: 100%;
		min-height: 7rem;
		padding: 1rem 2rem;
		border-radius: 1.5rem;
		background: var(--known);
		color: var(--ink);
	}

	.letter-plate {
		min-width: min(13rem, 100%);
		min-height: 11rem;
	}

	.glyph {
		font-family: var(--font-headword);
		font-size: var(--headword-lg);
		font-weight: 800;
		line-height: 1.15;
		overflow-wrap: anywhere;
	}

	.letter-plate .glyph {
		font-size: 6rem;
		line-height: 1;
	}

	.glyph.hand,
	.option .hand {
		font-family: var(--font-hand);
		font-weight: 400;
	}

	/* A word: the handwritten letters are smaller on their line than the printed ones */
	.plate:not(.letter-plate) .glyph.hand {
		font-size: calc(var(--headword-lg) * 1.5);
	}

	.option .hand {
		font-size: 2.3rem;
		line-height: 1;
	}

	/* Latin shown to be written in Cyrillic: in the text face, so it is not taken for a Ukrainian letter */
	.glyph.latin {
		font-family: var(--font-text);
		font-weight: 700;
	}

	.about {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.15rem 0.6rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.ipa {
		font-family: var(--font-ipa);
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.6rem;
		width: min(100%, 24rem);
	}

	/* Words and the signs' names are long: one to a line on a phone */
	@media (max-width: 30rem) {
		.choices.wide {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.option {
		position: relative;
		justify-content: center;
		min-height: 3.75rem;
		padding: 0.6rem 2rem;
		font-size: var(--text-xl);
		overflow-wrap: anywhere;
	}

	.option kbd {
		position: absolute;
		top: 50%;
		left: 0.6rem;
		transform: translateY(-50%);
	}

	/* Answered: the right choice stays in full, the wrong one pressed is struck out */
	.option:disabled {
		opacity: 1;
		background: var(--surface);
		color: var(--muted);
		cursor: default;
	}

	.option[data-is='right'] {
		border-color: var(--right);
		box-shadow: inset 0 0 0 1px var(--right);
		background: var(--right-soft);
		color: var(--ink);
	}

	.option[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
	}

	/* "Not quite · you chose e": what was chosen, after the verdict */
	.chose {
		color: var(--ink-2);
		font-weight: 400;
	}

	/* The letter a reading answers, after the reading: the lesser of the two */
	.letter.of {
		color: var(--ink-2);
		font-size: var(--text-lg);
	}

	/* The field takes what Check leaves. With the text made large it would
	   shrink to a sliver: there Check goes under it instead. */
	.typing {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		width: min(100%, 24rem);
	}

	.typing input {
		flex: 1 1 8rem;
		min-width: 0;
		font-size: var(--text-lg);
		text-align: center;
	}

	.typing input[data-is='right'] {
		border-color: var(--right);
	}

	.typing input[data-is='wrong'] {
		border-color: var(--stress);
		color: var(--stress);
		text-decoration: line-through;
	}

	/* What was right on the left, its sound on the right, Next under both */
	.feedback {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.9rem 1rem;
		width: min(100%, 24rem);
	}

	.told {
		display: grid;
		gap: 0.3rem;
	}

	/* A sound to hear again, large enough for a thumb */
	.play {
		width: 3.25rem;
		height: 3.25rem;
		border: 0;
		border-radius: 50%;
		background: var(--accent);
		color: var(--accent-ink);
	}

	@media (hover: hover) {
		.play:hover {
			background: var(--link-hover);
			color: var(--accent-ink);
		}
	}

	.verdict {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-weight: 700;
	}

	/* The green made for a right answer, 5.4:1; the flag's gold was 3.9:1 as text */
	.feedback[data-correct='true'] .verdict {
		color: var(--right);
	}

	.feedback[data-correct='false'] .verdict {
		color: var(--stress);
	}

	.said {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.6rem;
	}

	.letter {
		font-family: var(--font-headword);
		font-size: var(--headword-sm);
		font-weight: 800;
	}

	.reading {
		font-size: var(--text-lg);
		font-weight: 700;
	}

	.next {
		grid-column: 1 / -1;
		justify-content: center;
		padding-block: 0.7rem;
		font-size: var(--text-lg);
	}

	/* A phone: a smaller plate, so the letter, the choices and the answer under
	   them are on the screen together at 360 × 640 */
	@media (max-width: 600px) {
		.card {
			gap: 0.9rem;
			padding-block: 0;
		}

		.feedback {
			width: auto;
		}

		.letter-plate {
			min-height: 8.5rem;
		}

		.letter-plate .glyph {
			font-size: 4.75rem;
		}

		.option {
			min-height: 3.25rem;
		}

		:global(:root[data-bg]) .card {
			--card-pad: 1.25rem;
			padding-bottom: 0;
		}
	}

	.keys {
		text-align: center;
	}

	/* No keyboard to press 1 to 4 or Enter on */
	@media (hover: none) {
		.keys,
		kbd {
			display: none;
		}

		.option {
			padding-inline: 0.75rem;
		}
	}
</style>
