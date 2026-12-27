<!-- /poems/<poem>: one poem (poems.ts), a line of it to a line of the page:

       ← Poems
       Садо́к вишне́вий ко́ло ха́ти
       Taras Shevchenko (1814–1861) · 1847 · 15 lines
       What it is about, in a sentence or two.
       Press any word for its meaning.                          English ○
       Садо́к вишне́вий ко́ло ха́ти,
         A cherry orchard by the house,
       …
       Words in this poem      хрущі   cockchafers, large brown beetles …
       About this text: the book it was taken from, and what was changed.

     The English is off to begin with, as in a story, and stands under each
     line once it is asked for: it follows the line word for word as far as
     English allows, and does not rhyme. The words that the dictionary lacks, or
     gives in another sense than the poem's, are explained under the poem.

     A poem still in copyright (`isLicensed`) has no English and no stress marks,
     because its licence allows no changes: a line says so in place of the
     switch, and the foot of the page names the licence.

     Nobody reads the poems aloud, and the page says so by having no button: a
     browser's voice puts its own stress on a word, which breaks a verse. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import Stressed from '#lib/Stressed.svelte';
	import { POEM_MEANINGS } from '#lib/chosen-meanings.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { AUTHORS, POEMS, isLicensed, lineCount, nextPoem, noteFor, poemPath, sourceUrl, wordsToList, type PoemNote } from '#lib/poems.ts';
	import { MAX_LISTS, MAX_SAVED } from '#lib/saved.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';

	let { data } = $props();

	const settings = useSettings();
	const saved = useSaved();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));
	let poem = $derived(POEMS[data.id]);
	let author = $derived(AUTHORS[poem.author]);
	let title = $derived(poem.title.replaceAll('\u0301', ''));
	let following = $derived(nextPoem(data.id));

	/** What a word means here, for its card, where the dictionary lacks it or would say something else. */
	const note = (word: string) => {
		const found = noteFor(poem, word);
		return found && { text: found[settings.lang], entry: found.entry, meaning: found.entry && POEM_MEANINGS[found.entry] };
	};

	/** A name keeps its capital in the list: Вкраїну. */
	const written = ({ word, entry }: PoemNote) =>
		entry && entry[0] !== entry[0].toLowerCase() ? word[0].toUpperCase() + word.slice(1) : word;

	// Stays on from one poem to the next
	let english = $state(false);

	// --- Saving the poem's words ---

	/** With no room for another list, a word can only be saved: then that is what counts. */
	let hasRoom = $derived(saved.lists.length < MAX_LISTS || saved.lists.some((list) => list.name === title));
	let unlisted = $derived(wordsToList(poem, (word) => saved.listsOf(word).length > 0 || (!hasRoom && saved.has(word))));
	/** The list that holds them all, whatever it is called now, or else the poem's own; without either, all the saved words. */
	let practice = $derived.by(() => {
		const list = saved.lists.find((each) => poem.words.every((word) => each.words.includes(word)))
			?? saved.lists.find((each) => each.name === title);
		return `/review?${list ? `list=${list.id}` : 'deck=saved'}&start=today`;
	});
	let adding = $state(false);
	/** The button that saved them is gone: the link in its place takes the focus. */
	let added = false;
	const takeOver = (link: HTMLElement) => {
		if (added) link.focus({ preventScroll: true });
		added = false;
	};

	async function save() {
		if (adding) return;
		const name = title;
		const words = unlisted;
		const fresh = words.filter((word) => !saved.has(word));
		if (saved.items.length + fresh.length > MAX_SAVED) {
			toaster.addToast({ data: { title: m.topics.full } });
			return;
		}
		const before = new Set(saved.lists.map((list) => list.id));
		adding = true;
		added = true;
		const count = await saved.importWords(words, name, POEM_MEANINGS);
		adding = false;
		if (count === null) {
			added = false;
			toaster.addToast(saved.expired
				? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } }
				: { data: { title: m.read.addFailed } });
			return;
		}
		const list = saved.lists.find((each) => each.name === name);
		toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.read.added(words.length, name),
				undo: () => {
					// Words that were saved before stay saved, in no list again
					if (list && before.has(list.id)) saved.setInList(list.id, words, false);
					else if (list) saved.deleteList(list.id);
					if (fresh.length) void saved.removeWords(fresh).answer;
				}
			}
		});
	}
</script>

{#if poem.titleEn}
	<PageMeta title="{m.meta.poemTitle(title, author[settings.lang])} · {m.meta.site}" description={m.meta.poem(title, author[settings.lang], poem.titleEn)} />
{:else}
	<PageMeta title="{m.meta.poemOnlyTitle(title, author[settings.lang])} · {m.meta.site}" description={m.meta.poemOnly(title, author[settings.lang])} />
{/if}

<article class="ui-page page">
	<p class="back"><a href={linkTo('/poems')}><Icon name="arrow-left" size={14} /> {m.pageTitle.poems}</a></p>

	<header>
		<h1 class="ui-title" lang="uk"><Stressed text={poem.title} /></h1>
		<p class="facts">{author[settings.lang]} ({author.life}) · {poem.year} · {m.poems.lines(lineCount(poem))}</p>
		<p class="about">{m.poems.about[data.id]}</p>
	</header>

	<div class="bar">
		<p class="key">{m.read.keyNew}</p>
		{#if isLicensed(poem)}
			<p class="key">{m.poems.noEnglish}</p>
		{:else}
			<label class="switch">
				<input type="checkbox" bind:checked={english} />
				<span class="knob" aria-hidden="true"></span>
				{m.read.english}
			</label>
		{/if}
	</div>

	<div class="poem">
		{#if english && poem.titleEn}<p class="en title-en" lang="en">{poem.titleEn}</p>{/if}
		{#each poem.stanzas as stanza, s (s)}
			<div class="stanza">
				{#each stanza as line, i (i)}
					<p class="uk"><Sentence text={line.text} within={data.id} line="poem/{data.id}/{poem.stanzas.slice(0, s).flat().length + i}" {note} /></p>
					{#if english && line.meaning}<p class="en" lang="en">{line.meaning}</p>{/if}
				{/each}
			</div>
		{/each}
	</div>

	{#if poem.notes.length}
		<section class="notes">
			<h2>{m.poems.notes}</h2>
			<p class="key">{m.poems.notesLead}</p>
			<dl>
				{#each poem.notes as note (note.word)}
					<div>
						<dt lang="uk">{written(note)}</dt>
						<dd><Mixed text={note[settings.lang]} /></dd>
					</div>
				{/each}
			</dl>
		</section>
	{/if}

	<!-- What is saved is known only in the browser -->
	{#if saved.ready}
		<section class="save">
			{#if unlisted.length}
				<button type="button" class="ui-btn" aria-disabled={adding} onclick={save}>
					<Icon name="bookmark" size={16} /> {m.poems.save(unlisted.length)}
				</button>
				<p class="key"><Mixed text={m.poems.saveNote(title)} /></p>
			{:else}
				<p class="key">{m.poems.allListed}</p>
				<a class="ui-btn" href={linkTo(practice)} {@attach takeOver}>
					{m.topics.cards} <Icon name="arrow-right" size={16} />
				</a>
			{/if}
		</section>
	{/if}

	{#if following}
		<p class="next">
			<a class="ui-btn" href={linkTo(poemPath(following))}>
				<span>{m.poems.next} <span lang="uk">{POEMS[following].title.replaceAll('\u0301', '')}</span></span>
				<Icon name="arrow-right" size={16} />
			</a>
		</p>
	{/if}

	<footer class="colophon">
		<h2>{m.poems.colophon}</h2>
		{#if 'portal' in poem.source}
			<p>
				{m.poems.portal} <a href={poem.source.url} rel="noopener" lang="uk">«{poem.source.portal}»</a>{m.poems.portalLicence}
				<a href={poem.source.licence.url} rel="license noopener">{poem.source.licence.name}</a>.
				<span lang="uk">«{poem.source.credit}».</span>
			</p>
			<p>{m.poems.unchanged(author.died)}</p>
			<p><a href={poem.source.museum} rel="noopener">{m.poems.museum}</a></p>
		{:else}
			<p>
				{m.poems.from} <a href={sourceUrl(poem.source)} rel="noopener" lang="uk">{poem.source.book}</a>{m.poems.fromSite}
				{m.poems.publicDomain(author.died)}
			</p>
			<p>{m.poems.changes}</p>
		{/if}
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

	.save {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--gap-inline);
		margin-top: var(--gap-block);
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

	.stanza + .stanza,
	.title-en + .stanza {
		margin-top: var(--gap-block);
	}

	/* A line that does not fit on a phone goes on set in, as in a book of verse */
	.uk {
		margin: 0;
		padding-left: 1.5rem;
		text-indent: -1.5rem;
		font-family: var(--font-reading);
		font-size: var(--text-xl);
		line-height: 1.55;
	}

	/* The indent is handed down to the words, which are boxes of their own */
	.uk :global(button) {
		text-indent: 0;
	}

	/* І at the beginning of a line stood set in, in the middle of its 24px */
	.uk :global(> span > .short:first-child) {
		margin-inline: 0 -0.5em;
		text-align: start;
	}

	.en {
		margin: 0 0 var(--gap-inline);
		font-size: var(--text-sm);
		color: var(--on-page);
	}

	.title-en {
		margin: 0;
		font-size: var(--text-base);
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
		.uk {
			font-size: var(--text-lg);
		}

		dl div {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
