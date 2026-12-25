<!-- An English text with Ukrainian words in it, each marked as Ukrainian:

       <Mixed text="Where something is: у and на" />

     Without the mark a screen reader reads у and на with an English voice,
     which spells them out, says something else or leaves them out. Most such
     texts are whole strings in i18n.ts or intros.ts, so the words are found by
     their alphabet (runs.ts) and need no marks of their own there.

     `lang` is the language the text is written in: the interface's, unless it
     is said. A Ukrainian text is left as it is. An address, a title or an
     aria-label cannot be marked in parts, so they are not. Nor are the word
     histories: рѫка is Old East Slavic, and marking it Ukrainian would be wrong.

     An ending such as -ій stays in one piece: a line could break after its
     hyphen, leaving the hyphen at the end of one line and ій at the start of the next. -->
<script lang="ts">
	import { endings, runs } from '#lib/runs.ts';
	import { useSettings, type Lang } from '#lib/settings.ts';

	let { text, lang }: { text: string; lang?: Lang } = $props();

	const settings = useSettings();
	let pieces = $derived((lang ?? settings.lang) === 'uk' ? null : runs(text));
</script>

{#snippet ukrainian(text: string)}{#each endings(text) as part, i (i)}{#if i % 2}<span class="whole">{part}</span>{:else}{part}{/if}{/each}{/snippet}

{#if pieces}{#each pieces as piece, i (i)}{#if piece.uk}<span lang="uk">{@render ukrainian(piece.text)}</span>{:else}{piece.text}{/if}{/each}{:else}{@render ukrainian(text)}{/if}

<style>
	.whole {
		white-space: nowrap;
	}
</style>
