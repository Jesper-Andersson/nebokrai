<!-- Sentences close to a whole sentence that was searched for (sentences.ts):

       Де туале́т?
       Where is the toilet?

     Every Ukrainian word opens its small card, as in the word page's examples.
     A phrase or a line of a dialogue links to the page that teaches it, an
     example to its number on Tatoeba, whose licence asks for the credit. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import type { FoundSentence } from '#lib/search/sentences.ts';
	import { useSettings } from '#lib/settings.ts';
	import Sentence from './Sentence.svelte';

	let { sentences, taught = false }: { sentences: FoundSentence[]; taught?: boolean } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
</script>

<h2>{taught ? m.home.taught : m.home.sentences}</h2>
<ul>
	{#each sentences as s (s.uk)}
		<li>
			<p class="uk"><Sentence text={s.uk} /></p>
			<p lang="en">{s.en}</p>
			{#if s.href}
				<a href={linkTo(s.href)}>{s.href.startsWith('/dialogues') ? m.pageTitle.dialogues : m.pageTitle.phrases}</a>
			{:else if s.tatoeba_id}
				<a href="https://tatoeba.org/sentences/show/{s.tatoeba_id}">
					Tatoeba #{s.tatoeba_id}{#if s.adapted}, {m.word.adapted}{/if}
				</a>
			{/if}
		</li>
	{/each}
</ul>

<style>
	h2 {
		margin: 0;
		padding: 0.6rem 1rem 0.3rem;
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 700;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		padding: 0.5rem 1rem 0.6rem;
	}

	p {
		margin: 0;
		color: var(--ink-2);
	}

	.uk {
		color: var(--ink);
		font-size: var(--text-lg);
	}

	a {
		display: inline-block;
		min-height: 1.5rem;
		color: var(--muted);
		font-size: var(--text-sm);
		text-decoration: underline;
		text-decoration-color: var(--border-strong);
		text-underline-offset: 3px;
	}
</style>
