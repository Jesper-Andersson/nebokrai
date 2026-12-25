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

     The player holds under the header while the story scrolls. It plays the
     human recordings page by page (one file per page, data/fetch_story_audio.py),
     never the browser's voice; a story nobody reads (the tales of
     data/folk-tales/ and Nebokrai's own of data/neighbours/) has none and shows no player. The English title and the English of each page show only with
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
	import { useRadio } from '#lib/radio.svelte.ts';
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
	import { hasCard, isOwn, isReadAloud, knownShare, learningShare, siteOf, sourceOf } from '#lib/texts.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';
	import type { PageData } from '../routes/read/[slug]/$types';

	let { text, next, series, notes, meanings }: Pick<PageData, 'text' | 'next' | 'series' | 'notes' | 'meanings'> = $props();

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	const toaster = useToasts();
	const radio = useRadio();
	let m = $derived(messagesFor(settings.lang));

	/** The underlines begin once the reader has this many word cards. */
	const MARK_FROM = 20;
	const SPEEDS = [1, 0.75];

	// Page 1 is the title page, whose one sentence is the title above.
	let pages = $derived(text.contents.filter((p) => p.page > 1));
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
	let audio: HTMLAudioElement | null = null;
	let hasAudio = $state(false);
	/** The page being played, or the one the player will start from. */
	let current = $state(0);
	let playing = $state(false);
	let progress = $state(0);
	let speed = $state(1);
	let header = $state(0);

	/** The text of each page waits until the page has been heard. */
	let listenFirst = $state(false);
	/** The pages whose text shows, by their place, since that was turned on. */
	let opened = $state.raw<ReadonlySet<number>>(new Set());
	const isHidden = (index: number) => hasAudio && listenFirst && !opened.has(index);
	const open = (index: number) => (opened = new Set([...opened, index]));

	/** Asked for before it was heard. The button goes, so the text it showed takes the focus. */
	async function showText(event: MouseEvent, index: number) {
		const text = (event.currentTarget as HTMLElement).closest('.text');
		open(index);
		await tick();
		text?.querySelector<HTMLElement>('.uk')?.focus({ preventScroll: true });
	}

	function load(index: number) {
		if (!audio) return;
		current = index;
		audio.src = pages[index].audio;
		audio.playbackRate = speed;
	}

	async function play(index = current) {
		if (!audio) return;
		if (index !== current || !audio.src) load(index);
		// Stopped, not turned down as under a single word: a story lasts for minutes
		if (radio.on) radio.stop();
		try {
			await audio.play();
		} catch (error) {
			playing = false;
			// AbortError: another page was pressed, or a pause, before this one had begun
			if ((error as Error).name === 'AbortError') return;
			// With the address gone, the next press asks for the recording again
			audio?.removeAttribute('src');
			toaster.addToast({ data: { title: m.read.noSound } });
		}
	}

	function toggle() {
		if (playing) audio?.pause();
		else void play();
	}

	function playPage(index: number) {
		if (playing && index === current) audio?.pause();
		else void play(index);
	}

	function nextSpeed() {
		speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
		if (audio) audio.playbackRate = speed;
	}

	onMount(() => {
		live = true;
		// The account may know the story as read on another device
		void review.load();
		const bar = document.querySelector('header');
		const measure = () => (header = bar?.getBoundingClientRect().height ?? 0);
		measure();
		const watch = new ResizeObserver(measure);
		if (bar) watch.observe(bar);

		// The recordings may not be on the site yet: ask for the first page's
		// before showing the player at all. A story nobody reads has '' for an
		// address, which would ask for this page itself and be answered.
		let gone = false;
		if (pages.length && pages[0].audio) {
			void fetch(pages[0].audio, { method: 'HEAD' })
				.then((r) => {
					if (gone || !r.ok) return;
					audio = new Audio();
					audio.preload = 'none';
					audio.addEventListener('play', () => (playing = true));
					audio.addEventListener('pause', () => (playing = false));
					audio.addEventListener('timeupdate', () => {
						const done = audio && audio.duration ? audio.currentTime / audio.duration : 0;
						progress = (current + done) / pages.length;
					});
					audio.addEventListener('ended', () => {
						open(current);
						if (current + 1 < pages.length) void play(current + 1);
						else {
							// Its recording too, or Play would give the last page again as page 1
							load(0);
							progress = 0;
						}
					});
					hasAudio = true;
				})
				.catch(() => {});
		}
		return () => {
			gone = true;
			watch.disconnect();
			audio?.pause();
		};
	});

	/** For each word of a sentence, in order: underline it? */
	function marks(lemmas: string[][]): boolean[] | undefined {
		if (!marking) return undefined;
		return lemmas.map((l) => l.length > 0 && !hasCard(l, review.cards));
	}
</script>

<PageMeta title="{m.meta.storyTitle(title, text.title_en, isReadAloud(text))} · {m.meta.site}" description={m.meta.readStory(title, text.title_en, text.level, isReadAloud(text))} />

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

	<div class="player no-print" class:bare={!hasAudio} style:top="{header}px">
		{#if hasAudio}
			<button type="button" class="round" onclick={toggle} aria-label={playing ? m.read.pause : m.read.play} title={playing ? m.read.pause : m.read.play}>
				<Icon name={playing ? 'stop' : 'play'} size={18} filled />
			</button>
			<span class="where">
				<b>{m.read.pageOf(current + 1, pages.length)}</b>
				{#if readBy}<span class="muted by">{m.read.readBy(readBy)}</span>{/if}
			</span>
			<span class="track" aria-hidden="true"><span style:width="{progress * 100}%"></span></span>
			<button type="button" class="speed" onclick={nextSpeed} title={m.read.speed} aria-label={m.read.speed}>{speed}×</button>
			<span class="divider" aria-hidden="true"></span>
		{/if}
		<div class="switches">
			{#if hasAudio}
				<label class="switch">
					<!-- Turned on again, it hides every page again -->
					<input type="checkbox" bind:checked={listenFirst} onchange={() => (opened = new Set())} />
					<span class="knob" aria-hidden="true"></span>
					{m.read.listenFirst}
				</label>
			{/if}
			<label class="switch">
				<input type="checkbox" bind:checked={english} />
				<span class="knob" aria-hidden="true"></span>
				{m.read.english}
			</label>
		</div>
	</div>
	<p class="key no-print">{listenFirst ? m.read.keyListen : marking ? m.read.key : m.read.keyNew}</p>

	<div class="pages">
		{#each pages as page, i (page.page)}
			<section class="story-page" class:playing={hasAudio && playing && current === i}>
				{#if hasAudio}
					<button
						type="button"
						class="ui-icon-btn page-play"
						onclick={() => playPage(i)}
						aria-label={playing && current === i ? m.read.stopPage(i + 1) : m.read.playPage(i + 1)}
						title={playing && current === i ? m.read.stopPage(i + 1) : m.read.playPage(i + 1)}
					>
						<Icon name={playing && current === i ? 'stop' : 'play'} size={14} filled />
					</button>
				{/if}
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
				<a href={text.licence_url} rel="license noopener">{licence}</a>. {isReadAloud(text) ? m.read.changes : m.read.changesTale}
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

	.player {
		position: sticky;
		z-index: 10;
		display: flex;
		align-items: center;
		gap: var(--gap-stack);
		padding: var(--gap-inline) var(--gap-stack);
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--panel);
		margin-bottom: var(--gap-inline);
	}

	/* No recordings on the site yet: the English switch alone, no bar */
	.player.bare {
		position: static;
		padding: 0;
		border: 0;
		background: none;
	}

	.round {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
		border: 0;
		border-radius: var(--radius-pill);
		background: var(--accent);
		color: var(--bg);
		cursor: pointer;
	}

	.where {
		display: flex;
		flex-direction: column;
		font-size: var(--text-sm);
	}

	.muted {
		color: var(--muted);
	}

	.track {
		flex: 1;
		min-width: 3rem;
		height: 4px;
		border-radius: var(--radius-pill);
		background: var(--surface-2);
		overflow: hidden;
	}

	.track span {
		display: block;
		height: 100%;
		background: var(--accent);
	}

	.speed {
		border: 0;
		background: none;
		color: var(--muted);
		font: inherit;
		font-size: var(--text-sm);
		cursor: pointer;
	}

	.divider {
		width: 1px;
		align-self: stretch;
		background: var(--border);
	}

	/* Together, so that on a phone both go to a row of their own */
	.switches {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline) var(--gap-stack);
		margin-left: auto;
	}

	.switch {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		font-size: var(--text-sm);
		color: var(--ink-2);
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

	.page-play {
		flex: none;
		width: 2rem;
		color: var(--muted);
	}

	.text {
		flex: 1;
		min-width: 0;
		padding-left: 0.5rem;
	}

	.story-page:not(:has(.page-play)) .text {
		padding-left: 2.5rem;
	}

	.story-page.playing .text {
		background: var(--accent-soft);
		box-shadow: 0 0 0 0.35rem var(--accent-soft);
		border-radius: var(--radius-sm);
	}

	.story-page.playing .page-play {
		color: var(--accent);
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

		.story-page:not(:has(.page-play)) .text {
			padding-left: 0;
		}

		.cover {
			width: 88px;
			height: 88px;
		}

		.uk {
			font-size: var(--text-lg);
		}

		.player {
			flex-wrap: wrap;
			gap: var(--gap-inline);
		}

		/* One row of buttons, the track under it; who reads is in the credits */
		.track {
			flex-basis: 100%;
			order: 9;
		}

		.by {
			display: none;
		}

		.divider {
			display: none;
		}
	}

	/* On paper there is no button to hang the text beside, and the space kept
	   for it cut off the first letters of every line */
	@media print {
		.story-page {
			margin-left: 0;
		}
	}
</style>
