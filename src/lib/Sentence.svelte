<!-- A Ukrainian sentence. The word a page is about stands out, in whichever
     form the sentence has it; every other word opens a small card that says
     what it is (GlossWord.svelte):

       У молодості треба багато **читати**.

     молодості opens "мо́лодість, noun · genitive singular · youth". Each word
     is given its neighbours, two on each side, when only a space stands
     between them, so a phrase that is an entry of its own (будь ласка, мати на
     увазі) is found as one.

     What is given here (a sentence, or a paragraph of a modern text) is one
     stop for the Tab key, and the arrow keys left and right
     go from word to word in it. With a stop at every word, a text at
     /modern-texts had 498 of them between its title and what follows it. It is
     how W3C asks for a group of controls to work
     (https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface). A text is
     not such a group in name, so nobody expects it: the first word reached
     with Tab shows ← → over itself, until an arrow has been used. A screen
     reader reads the words and presses them as before, with its own keys. -->
<script module lang="ts">
	/** An arrow key has been used in a sentence: the sign for it is no longer needed. */
	let arrowsKnown = false;
</script>

<script lang="ts">
	import { plain } from '#lib/search/normalize.ts';
	import { PHRASE_SIDE } from '#lib/search/phrase-at.ts';
	import { held, tokens, wordTo } from '#lib/sentence.ts';
	import GlossWord from './GlossWord.svelte';

	let {
		text,
		own = new Set(),
		unknown,
		quiet = false,
		within,
		line,
		note
	}: {
		text: string;
		/** The word of the page and its forms, as `plain()` writes them. Empty where no word is the page's own. */
		own?: Set<string>;
		/**
		 * For a story (/read/<story>): one flag per word of the sentence, in
		 * order, true for a word the reader has not learnt yet, which is
		 * underlined. Left out, no word is.
		 */
		unknown?: boolean[];
		/** The text is the reader's own and may be private: see GlossWord. */
		quiet?: boolean;
		/** The poem or story the sentence is from: see GlossWord. */
		within?: string;
		/** Which line of it this is: see GlossWord. */
		line?: string;
		/** For a poem, a modern text or a story: the note written on a word, where it has one. See GlossWord. */
		note?: (word: string) => { text: string; entry?: string; meaning?: string } | undefined;
	} = $props();

	// Tatoeba has sentences with a space before the last mark ("дочкою ."), and
	// on a narrow card the full stop then stood alone on a line of its own
	let parts = $derived(tokens(text.replace(/[^\S\n]+(?=[.,!?…;:](?:\s|$))/g, '')));
	/** The place of each word among the sentence's words, for `unknown`. */
	let wordAt = $derived.by(() => {
		let n = 0;
		return parts.map((token) => (token.word ? n++ : -1));
	});

	/** The one or two words before token `i` (step −2) or after it (step 2), as far as spaces alone stand between. */
	function neighbours(i: number, step: -2 | 2): string | undefined {
		const found: string[] = [];
		for (let at = i; found.length < PHRASE_SIDE; at += step) {
			const between = parts[at + step / 2];
			const word = parts[at + step];
			if (!between || !word?.word || !/^\s+$/.test(between.text)) break;
			found.push(word.text);
		}
		return (step < 0 ? found.reverse() : found).join(' ') || undefined;
	}

	/** The token that Tab stops at: the word last in focus, or else the first that can be pressed. */
	let last = $state(-1);
	let stop = $derived.by(() => {
		const opens = (token: { text: string; word: boolean } | undefined) => token?.word && !own.has(plain(token.text));
		return opens(parts[last]) ? last : parts.findIndex(opens);
	});

	let root: HTMLElement | undefined = $state();
	const buttons = () => [...(root?.querySelectorAll<HTMLElement>('.ui-gloss-word') ?? [])];
	/** The places of the words that can be pressed, in the order of their buttons. */
	const places = () => parts.flatMap((token, i) => (token.word && !own.has(plain(token.text)) ? [i] : []));

	function onfocusin(event: FocusEvent) {
		const all = buttons();
		const at = all.indexOf(event.target as HTMLElement);
		if (at === -1) return;
		last = places()[at];
		if (!arrowsKnown && all.length > 1 && all[at].matches(':focus-visible')) all[at].dataset.arrows = '';
	}

	const onfocusout = (event: FocusEvent) => delete (event.target as HTMLElement).dataset.arrows;

	function onkeydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		const all = buttons();
		const at = all.indexOf(event.target as HTMLElement);
		if (at === -1) return;
		const to = wordTo(event.key, at, all.length);
		if (to === undefined) return;
		// Or the page would scroll sideways, or a flashcard take the arrow for its answer
		event.preventDefault();
		event.stopPropagation();
		arrowsKnown = true;
		all[to].focus();
	}

	/** Whether a full stop comes right after token `i`, as in 5 тис. */
	const stopAfter = (i: number) => parts[i + 1]?.text.startsWith('.') ?? false;
</script>

{#snippet word(text: string, i: number)}{#if own.has(plain(text))}<b>{text}</b>{:else}<GlossWord {text} before={neighbours(i, -2)} after={neighbours(i, 2)} stop={stopAfter(i)} marked={unknown?.[wordAt[i]] ?? false} {quiet} {within} {line} note={note?.(text)} tabindex={i === stop ? 0 : -1} />{/if}{/snippet}

<!-- The keys are for the words in it, which are buttons -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<span lang="uk" bind:this={root} {onfocusin} {onfocusout} {onkeydown}
	>{#each held(parts) as token (token.at)}{#if !token.word}{token.text}{:else if token.open || token.close}<span class="held"
				>{token.open}{@render word(token.text, token.at)}{token.close}</span
			>{:else}{@render word(token.text, token.at)}{/if}{/each}</span
>

<style>
	span {
		font-family: var(--font-reading);
	}

	/* A word and the full stop after it turn the line together (held in sentence.ts) */
	.held {
		white-space: nowrap;
	}

	b {
		font-weight: 700;
	}
</style>
