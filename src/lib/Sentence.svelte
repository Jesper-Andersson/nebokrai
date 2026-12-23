<!-- A Ukrainian sentence. The word a page is about stands out, in whichever
     form the sentence has it; every other word opens a small card that says
     what it is (GlossWord.svelte):

       У молодості треба багато **читати**.

     молодості opens "мо́лодість, noun · genitive singular · youth". Each word
     is given its neighbours, two on each side, when only a space stands
     between them, so a phrase that is an entry of its own (будь ласка, мати на
     увазі) is found as one. -->
<script lang="ts">
	import { plain } from '#lib/search/normalize.ts';
	import { PHRASE_SIDE } from '#lib/search/phrase-at.ts';
	import { held, tokens } from '#lib/sentence.ts';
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
		/** For a poem (/poems/<poem>): the note written on a word, where it has one. See GlossWord. */
		note?: (word: string) => { text: string; entry?: string } | undefined;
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

	/** Whether a full stop comes right after token `i`, as in 5 тис. */
	const stopAfter = (i: number) => parts[i + 1]?.text.startsWith('.') ?? false;
</script>

{#snippet word(text: string, i: number)}{#if own.has(plain(text))}<b>{text}</b>{:else}<GlossWord {text} before={neighbours(i, -2)} after={neighbours(i, 2)} stop={stopAfter(i)} marked={unknown?.[wordAt[i]] ?? false} {quiet} {within} {line} note={note?.(text)} />{/if}{/snippet}

<span lang="uk"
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
