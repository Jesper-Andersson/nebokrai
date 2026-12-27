<!-- /read/<story>: one story as continuous prose (Figma, "Stories reader",
     Reader 1 v2 with the comments of 2026-11-18):

       ← Stories
       [cover]  Ду́же висо́кий чолові́к
                Level 2 · 11 pages · 74 words · you know 81%
       Cornelius Gulere, read by Oksana Duchak · Storybooks Canada, CC BY 3.0
       [▶ Page 3 of 11 · Read by Oksana Duchak ─ 1×  |  Listen first ○  English ○]
       Underlined words are ones you have not learnt yet. Tap any word for its meaning.
       ▶ Його моти́ка була́ закоротка.
       ▶ Две́рі його до́му були́ занизькі.
       …
       [Add the 9 new words to “Дуже високий чоловік”]
       [Mark as read]
       [Next story: Вогонь]
       About this story: the full credits.

     The player (PlayerBar.svelte) holds under the header while the story
     scrolls. It plays one file per page: a person's recording
     (data/fetch_story_audio.py), or for ten tales of data/folk-tales/, which
     nobody has recorded, the computer voice's (data/read_aloud.py), and then the
     line under it says so. Never the browser's voice; a story with no file (the
     later tales and Nebokrai's own of data/neighbours/) shows no player. The
     English title and the English of each page show only with
     English switched on. A word is underlined when the reader has 20 cards or
     more and none of the entries it may be is on a flashcard (hasCard): before that,
     every word would be.

     With "Listen first" on, a page's text is hidden until its recording has
     played to the end, or the reader asks for it. It is off to begin with: in
     a study of 69 students, those who only listened to stories followed harder
     and faster ones in the end than those who only read
     (https://eld.bl.uk/catalog/100094507418_0x000001), but which should come
     first, the sound or the text, is not settled: with films shown twice,
     having the captions the first time taught the sound of new words better
     (https://core.ac.uk/download/84321197.pdf).

     A story counts on the learning path once the reader says it is read, with
     the button at its end (the owner's pick, 2026-12-21). Not by scrolling:
     the shortest stories end on the first screen. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { onMount, tick } from 'svelte';
	import { coverMaker } from '#lib/cover-makers.ts';
	import { coverAtOnce } from '#lib/covers.ts';
	import { percent } from '#lib/coverage.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import Icon from '#lib/Icon.svelte';
	import Mixed from '#lib/Mixed.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PartButton from '#lib/PartButton.svelte';
	import { PartPlayer } from '#lib/part-player.svelte.ts';
	import PlayerBar from '#lib/PlayerBar.svelte';
	import { useReview } from '#lib/review.svelte.ts';
	import { isRead, withText } from '#lib/review/progress.ts';
	import { placeOf } from '#lib/met.ts';
	import { tokens } from '#lib/sentence.ts';
	import { MAX_SAVED } from '#lib/saved.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import Sentence from '#lib/Sentence.svelte';
	import { plain } from '#lib/search/normalize.ts';
	import { useSettings } from '#lib/settings.ts';
	import Stressed from '#lib/Stressed.svelte';
	import Switch from '#lib/Switch.svelte';
	import { hasCard, isOwn, isReadAloud, knownShare, learningShare, siteOf, sourceOf } from '#lib/texts.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';
	import type { PageData } from '../routes/read/[slug]/$types';

	let { text, next, series, notes, meanings }: Pick<PageData, 'text' | 'next' | 'series' | 'notes' | 'meanings'> = $props();

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	/** The underlines begin once the reader has this many word cards. */
	const MARK_FROM = 20;

	// Page 1 is the title page, whose one sentence is the title above.
	let pages = $derived(text.contents.filter((p) => p.page > 1));
	/** By a person or by the computer voice (read-aloud.ts) */
	let spoken = $derived(pages.some((page) => page.audio));
	let title = $derived(text.title.replaceAll('́', ''));
	let cover = $derived(coverAtOnce(text.slug));
	let symbol = $derived(coverMaker(text.slug));
	// The book's illustrator is not named: none of the book's pictures is shown here
	let shownCredits = $derived(text.credits.filter((c) => c.role !== 'Illustrated by'));
	let readBy = $derived(text.credits.filter((c) => c.role === 'Read by').map((c) => c.name).join(', '));
	/** "written by Cornelius Gulere", in the page's language; a role the colophon names otherwise stays as it is. */
	const credit = (c: { role: string; name: string }) => `${m.read.role[c.role] ?? c.role.toLowerCase()} ${c.name}`;
	const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
	let licence = $derived(text.licence === 'Public domain' ? m.read.publicDomain : text.licence);
	let own = $derived(isOwn(text));
	let source = $derived(sourceOf(text));
	let credits = $derived(capital(shownCredits.map(credit).join(', ')));

	let english = $state(false);

	// What the reader knows comes from the cards in this browser, so the
	// server page has none of it: it is worked out once the page is live.
	let live = $state(false);
	const now = Date.now();
	let wordCards = $derived(live ? [...review.cards.keys()].filter((key) => !key.startsWith('grammar:')).length : 0);
	let marking = $derived(wordCards >= MARK_FROM);
	let share = $derived(wordCards ? percent(knownShare(text.vocab, review.cards, now)) : null);
	let learning = $derived(wordCards ? percent(learningShare(text.vocab, review.cards, now)) : 0);

	/** What a word means here, for its card, where the dictionary lacks it or would say something else (story-notes.ts). */
	const note = (word: string) => {
		const key = plain(word);
		const found = Object.hasOwn(notes, key) ? notes[key] : undefined;
		return found && { text: found[settings.lang], entry: found.entry, meaning: found.entry && (meanings?.[key] ?? meanings?.[found.entry]) };
	};

	/** The words to offer at the end: the commonest entry of each word with no card, not yet saved. */
	let newWords = $derived.by(() => {
		if (!live) return [];
		const out = new Set<string>();
		for (const [lemmas] of text.vocab) if (!hasCard(lemmas, review.cards) && !saved.has(lemmas[0])) out.add(lemmas[0]);
		return [...out];
	});
	let adding = $state(false);

	/** The first sentence of the story that each word stands in, for its flashcard (met.ts). */
	function placesIn(words: readonly string[]): Record<string, string> {
		const wanted = new Set(words);
		const out: Record<string, string> = {};
		for (const page of pages) {
			for (const { n, uk, lemmas } of page.sentences) {
				const spelt = tokens(uk).filter((token) => token.word);
				for (const [i, [word]] of lemmas.entries()) {
					if (word && spelt[i] && wanted.has(word)) out[word] ??= placeOf(`story/${text.slug}/${page.page}.${n}`, spelt[i].text);
				}
			}
		}
		return out;
	}

	let read = $derived(isRead(review.progress.reading, text.slug));

	/** Say that the story is read, or take that back. One without a level counts as the easiest. */
	function toggleRead() {
		const now = Date.now();
		const reading = withText(review.progress.reading, text.slug, text.level ?? 1, !read, now);
		// Read: the day counts as practised, and goes to the account with the mark. Taken back, the day stays
		const finished = !read;
		review.changeProgress('reading', reading, !finished);
		if (finished) review.finishRound(now);
	}

	/** The list the story's words went into, to practise them from; none before that. */
	let list = $derived(saved.lists.find((each) => each.name === title));
	/** The button that saved them is gone: the link in its place takes the focus. */
	let taken = false;
	const takeOver = (link: HTMLElement) => {
		if (taken) link.focus({ preventScroll: true });
		taken = false;
	};

	async function addWords() {
		if (adding) return;
		const name = title;
		const words = newWords;
		if (saved.items.length + words.length > MAX_SAVED) {
			toaster.addToast({ data: { title: m.topics.full } });
			return;
		}
		const before = new Set(saved.lists.map((each) => each.id));
		adding = true;
		taken = true;
		const added = await saved.importWords(words, name, meanings, placesIn(words));
		adding = false;
		if (added === null) {
			taken = false;
			toaster.addToast(saved.expired
				? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } }
				: { data: { title: m.read.addFailed } });
			return;
		}
		const made = saved.lists.find((each) => !before.has(each.id) && each.name === name);
		toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.read.added(added, name),
				undo: () => {
					// None of them was saved before
					void saved.removeWords(words).answer;
					if (made) saved.deleteList(made.id);
				}
			}
		});
	}

	// ---------------------------------------------------------------- the player
	const player = new PartPlayer(() => pages.map((page) => page.audio), (index) => open(index));

	/** The text of each page waits until the page has been heard. */
	let listenFirst = $state(false);
	/** The pages whose text shows, by their place, since that was turned on. */
	let opened = $state.raw<ReadonlySet<number>>(new Set());
	const isHidden = (index: number) => player.ready && listenFirst && !opened.has(index);
	const open = (index: number) => (opened = new Set([...opened, index]));

	/** Asked for before it was heard. The button goes, so the text it showed takes the focus. */
	async function showText(event: MouseEvent, index: number) {
		const text = (event.currentTarget as HTMLElement).closest('.text');
		open(index);
		await tick();
		text?.querySelector<HTMLElement>('.uk')?.focus({ preventScroll: true });
	}

	onMount(() => {
		live = true;
		// The account may know the story as read on another device
		void review.load();
	});

	/** For each word of a sentence, in order: underline it? */
	function marks(lemmas: string[][]): boolean[] | undefined {
		if (!marking) return undefined;
		return lemmas.map((l) => l.length > 0 && !hasCard(l, review.cards));
	}
</script>

<PageMeta title="{m.meta.storyTitle(title, text.title_en, spoken)} · {m.meta.site}" description={m.meta.readStory(title, text.title_en, text.level, spoken)} />

<article class="ui-page page">
	<p class="back"><a href={linkTo('/read')}><Icon name="arrow-left" size={14} /> {m.read.back}</a></p>

	<header class="head">
		{#if cover}
			<img class="cover" src={cover} alt="" width="132" height="132" />
		{:else}
			<span class="cover blank" aria-hidden="true"></span>
		{/if}
		<div>
			<h1 class="ui-title" lang="uk"><Stressed text={text.title} /></h1>
			{#if english}<p class="english-title" lang="en">{text.title_en}</p>{/if}
			<p class="facts">
				{[
					text.level ? m.read.level(text.level) : null,
					m.read.pages(pages.length),
					m.read.words(text.tokens),
					share !== null ? m.read.known(share) : null,
					learning ? m.read.learning(learning) : null
				]
					.filter(Boolean)
					.join(' · ')}
			</p>
			<!-- Is it one of a series? The credit under it names the site, which does not say -->
			<p class="facts from">
				{#if series}{m.read.series}{' '}{/if}<a href={linkTo(`/read?from=${source}`)}><Mixed text={m.read.source[source]} /></a>{' · '}{series ? m.read.nth(series.n, series.total) : m.read.alone}
			</p>
			{#if series && series.n > 1}
				<p class="facts from no-print">{m.read.first} <a href={linkTo(`/read/${series.first.slug}`)} lang="uk">{series.first.title.replaceAll('\u0301', '')}</a></p>
			{/if}
		</div>
	</header>
	<p class="credit">
		{credits}{#if !own}{' '}· <a href={text.url} rel="noopener">{siteOf(text.url)}</a>{/if},
		<a href={text.licence_url} rel="license noopener">{licence}</a>
	</p>

	<PlayerBar {player} where={m.read.pageOf(player.current + 1, pages.length)} by={readBy && m.read.readBy(readBy)}>
		{#if player.ready}
			<!-- Turned on again, it hides every page again -->
			<Switch bind:checked={listenFirst} label={m.read.listenFirst} onchange={() => (opened = new Set())} />
		{/if}
		<Switch bind:checked={english} label={m.read.english} />
	</PlayerBar>
	<p class="key no-print">{listenFirst ? m.read.keyListen : marking ? m.read.key : m.read.keyNew}{#if player.ready && !readBy}{' '}{m.read.voice}{/if}</p>

	<div class="pages">
		{#each pages as page, i (page.page)}
			<section class="story-page" class:playing={player.isPlaying(i)}>
				<PartButton {player} index={i} play={m.read.playPage(i + 1)} stop={m.read.stopPage(i + 1)} />
				<div class="text" class:hidden={isHidden(i)}>
					{#if isHidden(i)}
						<button type="button" class="ui-btn show" aria-label={m.read.showPage(i + 1)} onclick={(event) => showText(event, i)}>
							{m.read.showText}
						</button>
					{/if}
					<!-- A speaker begins on a new line, as in a Ukrainian book: run together,
					     "А ти хто? — Жабка. — Іди!" does not say who speaks -->
					<p class="uk" tabindex="-1">
						{#each page.sentences as sentence, n (sentence.n)}{#if n}{#if sentence.uk.startsWith('\n')}<br />{:else}{' '}{/if}{/if}<Sentence
								text={sentence.uk.trimStart()}
								unknown={marks(sentence.lemmas)}
								within={text.slug}
								{note}
								line="story/{text.slug}/{page.page}.{sentence.n}"
							/>{/each}
					</p>
					{#if english}<p class="en" lang="en">{page.en}</p>{/if}
				</div>
			</section>
		{/each}
	</div>

	<!-- What to do next, side by side where there is room: three buttons each on
	     a line of its own were a long way down on a laptop -->
	<div class="end">
		{#if live}
			{#if newWords.length}
				<button type="button" class="ui-btn" onclick={addWords} aria-disabled={adding}>
					<span><Mixed text={m.read.addWords(newWords.length, title)} /></span>
				</button>
			{:else if list}
				<a class="ui-btn" href={linkTo(`/review?list=${list.id}&start=today`)} {@attach takeOver}>
					{m.topics.cards} <Icon name="arrow-right" size={16} />
				</a>
			{:else}
				<span class="muted">{m.read.allSaved}</span>
			{/if}
			<!-- One button either way, so the focus stays on it when it is pressed -->
			<span class="mark">
				<button type="button" class={['ui-btn', { 'ui-btn-primary': !read }]} onclick={toggleRead}>
					{read ? m.read.unmark : m.read.mark}
				</button>
				<span class="done" role="status">
					{#if read}<Icon name="check" size={16} /> {m.read.marked}{/if}
				</span>
			</span>
		{/if}
		{#if next}
			<a class="ui-btn" href={linkTo(`/read/${next.slug}`)}>
				<span>{series ? m.read.nextInSeries : m.read.next} <span lang="uk">{next.title.replaceAll('\u0301', '')}</span></span>
				<Icon name="arrow-right" size={16} />
			</a>
		{/if}
	</div>

	<footer class="colophon">
		<h2>{m.read.colophon}</h2>
		<ul>
			{#each shownCredits as c (c.role + c.name)}
				<li>{capital(credit(c))}</li>
			{/each}
		</ul>
		{#if text.origin}
			<p>
				{m.read.origin(text.origin.title)} <a href={text.origin.url} rel="noopener">{text.origin.site}</a>.
			</p>
		{/if}
		<p>
			{#if own}
				{m.read.own} <a href={text.licence_url} rel="license noopener">{licence}</a>.
			{:else}
				{m.read.from}: <a href={text.url} rel="noopener">{siteOf(text.url)}</a>,
				<a href={text.licence_url} rel="license noopener">{licence}</a>. {isReadAloud(text) ? m.read.changes : spoken ? m.read.changesSpokenTale : m.read.changesTale}
			{/if}
		</p>
		{#if symbol}
			<p>
				{m.read.cover(symbol.maker)} <a href={symbol.url} rel="noopener">{symbol.site}</a>
				(<a href={symbol.licenceUrl} rel="license noopener">{symbol.licence}</a>). {m.read.coverChanges}
			</p>
		{/if}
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

	.head {
		display: flex;
		gap: var(--gap-stack);
		align-items: center;
	}

	.head .ui-title {
		margin: 0;
	}

	.cover {
		flex: none;
		width: 132px;
		height: 132px;
		object-fit: cover;
		border-radius: var(--radius-md);
		border: 1px solid var(--border);
	}

	.blank {
		display: block;
		background: var(--surface-2);
	}

	.english-title {
		margin: 0;
		color: var(--muted);
	}

	.facts {
		margin: var(--gap-tight) 0 0;
		font-size: var(--text-sm);
		color: var(--ink-2);
	}

	.from a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.credit {
		margin: var(--gap-inline) 0 var(--gap-block);
		font-size: var(--text-xs);
		color: var(--muted);
	}

	.muted {
		color: var(--muted);
	}

	.key {
		margin: 0 0 var(--gap-stack);
		font-size: var(--text-xs);
		color: var(--muted);
	}

	.story-page {
		display: flex;
		gap: var(--gap-inline);
		align-items: baseline;
		margin-left: -2.5rem;
		padding: var(--gap-tight) 0;
		border-radius: var(--radius-sm);
	}

	.text {
		flex: 1;
		min-width: 0;
		padding-left: 0.5rem;
	}

	.story-page:not(:has(:global(.part-play))) .text {
		padding-left: 2.5rem;
	}

	.story-page.playing .text {
		background: var(--accent-soft);
		box-shadow: 0 0 0 0.35rem var(--accent-soft);
		border-radius: var(--radius-sm);
	}

	/* Not heard yet: the text keeps its room, so nothing moves when it comes,
	   and cannot be read, pressed or reached with Tab */
	.text.hidden {
		position: relative;
		display: grid;
		align-items: center;
		min-height: 2.75rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}

	.text.hidden :is(.uk, .en) {
		visibility: hidden;
	}

	.show {
		position: absolute;
		left: 0.5rem;
	}

	/* Focused by the page, not by the reader's Tab */
	.uk:focus {
		outline: none;
	}

	.uk {
		margin: 0;
		font-family: var(--font-reading);
		font-size: var(--text-xl);
		line-height: 1.55;
	}

	.en {
		margin: var(--gap-tight) 0 0;
		font-size: var(--text-sm);
		color: var(--muted);
	}

	.end {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-stack);
		margin: var(--gap-block) 0;
	}

	.end a {
		text-decoration: none;
	}

	.mark {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
	}

	.done:not(:empty) {
		margin-left: var(--gap-inline);
	}

	.done {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-tight);
		color: var(--right);
		font-size: var(--text-sm);
	}

	.colophon {
		margin-top: var(--gap-section);
		padding-top: var(--gap-stack);
		border-top: 1px solid var(--border);
		font-size: var(--text-sm);
		color: var(--ink-2);
	}

	.colophon h2 {
		margin: 0 0 var(--gap-inline);
		font-family: var(--font-heading);
		font-size: var(--text-lg);
	}

	.colophon ul {
		margin: 0 0 var(--gap-inline);
		padding: 0;
		list-style: none;
	}

	.colophon p {
		margin: var(--gap-tight) 0;
	}

	@media (max-width: 760px) {
		.story-page {
			margin-left: 0;
		}

		.story-page:not(:has(:global(.part-play))) .text {
			padding-left: 0;
		}

		.cover {
			width: 88px;
			height: 88px;
		}

		.uk {
			font-size: var(--text-lg);
		}

	}

	/* On paper there is no button to hang the text beside, and the space kept
	   for it cut off the first letters of every line */
	@media print {
		.story-page {
			margin-left: 0;
		}

		/* With "Listen first" on, a story came out as sheets of empty boxes */
		.text.hidden {
			display: block;
			min-height: 0;
			background: none;
		}

		.text.hidden :is(.uk, .en) {
			visibility: visible;
		}
	}
</style>
