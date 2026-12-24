<!-- /modern-texts/<text>: one text of today (modern-texts.ts), as prose:

       ← Modern texts
       Куди́ пої́хати на ти́ждень
       Letter · 214 words
       What it is about, in a sentence.
       Press any word for its meaning.                          English ○
       Ти мені́ писа́ла що́до ва́шої з Андрі́єм відпу́стки, …
         You wrote to me about your holiday with Andrii …
       Words in this text      завал   a pile-up of work …
       About this text: the corpus it is from, its licence, what was changed.

     The English is off to begin with, as in a story and a poem, and stands
     under each paragraph once it is asked for. A word with a note shows the
     note on its card, because the dictionary lacks the word or gives another
     meaning first; its idioms are explained on their most telling word. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { MODERN_MEANINGS } from '#lib/chosen-meanings.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { CORPUS_URL, LICENCE_URL, TEXTS, nextText, noteFor, textPath, wordCount } from '#lib/modern-texts.ts';
	import { useSettings } from '#lib/settings.ts';

	let { data } = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let text = $derived(TEXTS[data.id]);
	let title = $derived(text.title.replaceAll('\u0301', ''));
	let following = $derived(nextText(data.id));

	const note = (word: string) => {
		const found = noteFor(text, word);
		return found && { text: found[settings.lang], entry: found.entry, meaning: found.entry && MODERN_MEANINGS[found.entry] };
	};

	// Stays on from one text to the next
	let english = $state(false);
</script>

<PageMeta title="{m.meta.modernTextTitle(title, text.titleEn)} · {m.meta.site}" description={m.meta.modernText(title, text.titleEn, wordCount(text))} />

<article class="ui-page page">
	<p class="back"><a href={linkTo('/modern-texts')}><Icon name="arrow-left" size={14} /> {m.pageTitle['modern-texts']}</a></p>

	<header>
		<h1 class="ui-title" lang="uk"><Stressed text={text.title} /></h1>
		<p class="facts">{m.modernTexts.kind[text.kind]} · {m.read.words(wordCount(text))}</p>
		<p class="about">{m.modernTexts.about[data.id]}</p>
	</header>

	<div class="bar">
		<p class="key">{m.read.keyNew}</p>
		<label class="switch">
			<input type="checkbox" bind:checked={english} />
			<span class="knob" aria-hidden="true"></span>
			{m.read.english}
		</label>
	</div>

	{#if english}<p class="en title-en" lang="en">{text.titleEn}</p>{/if}
	{#each text.paragraphs as paragraph, i (i)}
		<div class="paragraph">
			<p class="uk"><Sentence text={paragraph.text} within={data.id} line="text/{data.id}/{i}" {note} /></p>
			{#if english}<p class="en" lang="en">{paragraph.meaning}</p>{/if}
		</div>
	{/each}

	<section class="notes">
		<h2>{m.modernTexts.notes}</h2>
		<p class="key">{m.modernTexts.notesLead}</p>
		<dl>
			{#each text.notes as each (each.word)}
				<div>
					<dt lang="uk">{each.word}</dt>
					<dd><Mixed text={each[settings.lang]} /></dd>
				</div>
			{/each}
		</dl>
	</section>

	{#if following}
		<p class="next">
			<a class="ui-btn" href={linkTo(textPath(following))}>
				<span>{m.modernTexts.next} <span lang="uk">{TEXTS[following].title.replaceAll('\u0301', '')}</span></span>
				<Icon name="arrow-right" size={16} />
			</a>
		</p>
	{/if}

	<footer class="colophon">
		<h2>{m.modernTexts.colophon}</h2>
		<p>
			{m.modernTexts.from} <a href={CORPUS_URL} rel="noopener">UA-GEC</a>
			{m.modernTexts.fromCorpus} {text.document}{m.modernTexts.fromEnd}
			<a href={LICENCE_URL} rel="license noopener">CC BY 4.0</a>.
		</p>
		<p>{m.modernTexts.changes}</p>
		<p><a href={linkTo('/report')}>{m.dialogues.report}</a></p>
	</footer>
</article>

<FeatureList end="prose" />

<style>
	.page {
		max-width: var(--prose);
		padding-top: var(--page-top);
	}

	.back {
		margin: 0 0 var(--gap-stack);
		font-size: var(--text-sm);
	}

	.back a {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
	}

	.ui-title {
		margin: 0;
	}

	.facts {
		margin: var(--gap-tight) 0 0;
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	.about {
		margin: var(--gap-stack) 0 0;
		color: var(--on-page);
	}

	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--gap-inline) var(--gap-stack);
		margin: var(--gap-stack) 0;
		padding-block: var(--gap-inline);
		border-block: 1px solid var(--border);
	}

	.key {
		margin: 0;
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	.switch {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		min-height: 1.75rem;
		font-size: var(--text-sm);
		color: var(--on-page);
		cursor: pointer;
	}

	.switch input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.knob {
		position: relative;
		width: 30px;
		height: 18px;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		background: var(--surface-2);
		transition: background var(--duration);
	}

	.knob::after {
		content: '';
		position: absolute;
		top: 2px;
		left: 2px;
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--muted);
		transition: left var(--duration);
	}

	.switch input:checked + .knob {
		border-color: var(--accent);
		background: var(--accent);
	}

	.switch input:checked + .knob::after {
		left: 14px;
		background: var(--bg);
	}

	.switch input:focus-visible + .knob {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.paragraph + .paragraph,
	.title-en + .paragraph {
		margin-top: var(--gap-stack);
	}

	.uk {
		margin: 0;
		font-family: var(--font-reading);
		font-size: var(--text-lg);
		line-height: 1.65;
	}

	.en {
		margin: var(--gap-tight) 0 0;
		color: var(--on-page);
	}

	.title-en {
		margin: 0;
		font-size: var(--text-lg);
	}

	.notes {
		margin-top: var(--gap-section);
	}

	/* Off the first row's rule, which looked like a line under it */
	.notes > h2 + .key {
		margin-bottom: var(--gap-inline);
	}

	h2 {
		margin: 0 0 var(--gap-inline);
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	dl {
		margin: 0;
	}

	dl div {
		display: grid;
		grid-template-columns: 9rem minmax(0, 1fr);
		gap: 0 var(--gap-stack);
		padding: var(--gap-inline) 0;
		border-top: 1px solid var(--border);
	}

	dt {
		font-family: var(--font-reading);
		font-weight: 700;
	}

	dd {
		margin: 0;
	}

	.next {
		margin: var(--gap-section) 0 0;
	}

	.next a {
		text-decoration: none;
	}

	.colophon {
		margin-top: var(--gap-section);
		padding-top: var(--gap-stack);
		border-top: 1px solid var(--border);
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	.colophon p {
		margin: var(--gap-tight) 0;
	}

	.colophon a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	@media (max-width: 760px) {
		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
