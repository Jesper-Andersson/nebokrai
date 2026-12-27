<!-- The search page: the search box with its on-screen keyboard, and the
     answers of /api/search as cards. While the box is empty, the word of the
     day stands where the answers will. The keyboard's open and closed state
     is a Melt Collapsible. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { rememberSearch } from '#lib/last-search.ts';
	import { Collapsible } from 'melt/builders';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import FoundSentences from '#lib/FoundSentences.svelte';
	import WordCard from '#lib/WordCard.svelte';
	import PickUp from '#lib/PickUp.svelte';
	import FirstWords from '#lib/FirstWords.svelte';
	import WordOfDay from '#lib/WordOfDay.svelte';
	import AlikeNote from '#lib/AlikeNote.svelte';
	import HomeNote from '#lib/HomeNote.svelte';
	import NameNote from '#lib/NameNote.svelte';
	import AddWord from '#lib/AddWord.svelte';
	import { canAddEnglish, canAddWord } from '#lib/suggest.ts';
	import UkrainianKeyboard from '#lib/UkrainianKeyboard.svelte';
	import type { AlikeNote as Alike } from '#lib/alike/notes.ts';
	import type { HomeNote as Home } from '#lib/home/notes.ts';
	import { nameFollows } from '#lib/name/follows.ts';
	import type { NameNote as Name } from '#lib/name/note.ts';
	import { Refused, SLOW_MS, askJson } from '#lib/ask.ts';
	import { searchReporter } from '#lib/hit.ts';
	import { alikeLeads } from '#lib/alike/leads.ts';
	import { alikeSaid, homeSaid, messagesFor, nameSaid } from '#lib/i18n.ts';
	import { answerFor, answerPath, termOf } from '#lib/in-ukrainian/list.ts';
	import { isCyrillic } from '#lib/search/normalize.ts';
	import { MAX_QUERY_LENGTH, cutQuery } from '#lib/limits.ts';
	import type { LookupResult } from '#lib/search/suggest.ts';
	import { useSettings } from '#lib/settings.ts';
	import { TITLE_WORD } from '#lib/title-paths.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const settings = useSettings();
	let m = $derived(messagesFor(settings.lang));
	let word = $derived(TITLE_WORD[settings.lang]);

	// The page can be opened with the search already made (/?q=kava): the
	// server then sends the query and its answer along (+page.server.ts).
	// svelte-ignore state_referenced_locally
	let query = $state(data.query);
	// The answer for the latest query; null while the box is empty.
	// svelte-ignore state_referenced_locally
	let found = $state.raw<LookupResult | null>(data.found);
	// svelte-ignore state_referenced_locally
	let failed = $state(data.failed);
	/** Failed for want of a connection, as far as the browser knows. */
	let offline = $state(false);
	/** No answer came at all: the line may be there and bring nothing, and the search is not to blame. */
	let unanswered = $state(false);
	let failure = $derived(offline ? m.home.offline : unanswered ? m.home.unanswered : m.home.failed);
	/** No answer after SLOW_MS: say that it is being looked for, in place of the last search's cards. */
	let slow = $state(false);
	/** Counts the times the same search was asked again. */
	let attempt = $state(0);
	let lastAttempt = 0;

	/**
	 * A link has been pressed and its page is on the way. Writing the address then
	 * took the place of that visit: a letter typed and a link pressed at once
	 * stayed on the search.
	 */
	let leaving = false;

	// The address follows the search box, so what is on the page can be sent
	// to someone, and Back from a word's page returns to the same results.
	// The address is replaced, not added to: Back must leave the search, not
	// step through it letter by letter. Shallow: nothing is loaded for it.
	function showInAddress(q: string) {
		if (leaving) return;
		// Untracked: the effect that calls this is about the search, not the address it writes
		const address = untrack(() => linkTo(q ? `/?q=${encodeURIComponent(q)}` : '/'));
		if (location.pathname + location.search === address) return;
		void goto(address, { shallow: true, replace: true }).catch(() => {});
	}

	// Arriving here by Back or Forward, or by a link to the empty search page
	// while a search is showing: the box takes what the address says. The page
	// stays in place for such a visit, so the lines above do not run again.
	afterNavigate((navigation) => {
		// The page just loaded has its search from its address already. What else the
		// box holds was typed before the scripts came: on a slow phone that takes
		// 6 to 16 seconds, and the search was then wiped (2026-12-22)
		if (navigation.type === 'enter') return;
		// Not for showInAddress itself, whose address may already be a letter behind the box
		if (navigation.type === 'goto' && navigation.shallow) return;
		const asked = cutQuery(new URL(location.href).searchParams.get('q') ?? '');
		if (asked.trim() !== query.trim()) query = asked;
	});

	// Ask the server as the user types, waiting for a short pause, and drop
	// answers to queries that have since changed.
	$effect(() => {
		const q = query.trim();
		// Asked again by hand, it says so at once
		slow = attempt !== lastAttempt;
		lastAttempt = attempt;
		if (!q) {
			slow = false;
			found = null;
			failed = false;
			showInAddress('');
			return;
		}
		// Already answered: by the server when the page was opened with this
		// query, or a moment ago, before a letter was typed and taken back.
		if (untrack(() => found)?.query.trim() === q) {
			failed = false;
			slow = false;
			showInAddress(q);
			return;
		}
		const controller = new AbortController();
		const waiting = setTimeout(() => (slow = true), SLOW_MS);
		const timer = setTimeout(async () => {
			showInAddress(q);
			try {
				found = await askJson<LookupResult>(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
				failed = false;
			} catch (error) {
				if (!controller.signal.aborted) {
					failed = true;
					offline = !navigator.onLine;
					unanswered = !(error instanceof Refused);
				}
			} finally {
				if (!controller.signal.aborted) {
					clearTimeout(waiting);
					slow = false;
				}
			}
		}, 150);
		return () => {
			clearTimeout(waiting);
			clearTimeout(timer);
			controller.abort();
		};
	});

	function again() {
		attempt += 1;
		// The button goes with the message; the box is where the search is
		input?.focus({ preventScroll: true });
	}

	// Count a search once its answer has been looked at, not per letter typed
	// (src/lib/hit.ts). Leaving for a result counts it at once.
	const searches = searchReporter();
	$effect(() => searches.shown(found));
	beforeNavigate((navigation) => {
		if (navigation.type === 'goto' && navigation.shallow) return;
		searches.leaving();
		// A word's page offers the way back to these results
		// (from the box: on Back and Forward the address is the next page's already)
		rememberSearch(query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '');
		if (navigation.willUnload) return;
		leaving = true;
		const settled = () => (leaving = false);
		navigation.complete.then(settled, settled);
	});

	const key = (entry: { id: number | null; word: string; pos: string }) =>
		`${entry.id ?? entry.word}-${entry.pos}`;

	// Whether the search is a spelling the dictionary knows: the word itself
	// (вода), one of its forms (води, found under вода) or a form named on a
	// head line. Then nothing is missing to ask for at the end of the list. A
	// word only VESUM knows is a `form` match too, and its card has its own button.
	const KNOWN = new Set(['word', 'form', 'head']);
	const hasWord = (answer: LookupResult) => answer.results.some((entry) => KNOWN.has(entry.match));
	// Whether the cards answer an English search: words whose meaning is what was
	// typed. Not a Ukrainian word in Latin letters (voda), though some meaning
	// may mention it too.
	const LATIN = new Set(['latin', 'latin_form']);
	const isEnglish = (answer: LookupResult) =>
		canAddEnglish(answer.query) &&
		!answer.results.some((entry) => LATIN.has(entry.match)) &&
		answer.results.some((entry) => entry.match === 'english' || entry.match === 'english_mention');

	// The words of a search of several words that found nothing, to look up
	// one at a time. The dictionary has words and set phrases, not sentences:
	// «доброго дня» or a line pasted from a text found nothing at all, though
	// each word of it is here, and the reader had to type them again one by
	// one. Up to eight, as more is a paragraph and not a phrase.
	const apart = (q: string) => {
		const parts = [...new Set(q.split(/[^\p{L}\p{M}’'ʼ-]+/u).filter((part) => /\p{L}/u.test(part)))];
		return parts.length > 1 && parts.length <= 8 ? parts : [];
	};

	// What the search found, as a screen reader is told it
	const heard = (answer: LookupResult) => {
		const cards = answer.results.length + answer.suggestions.length + (answer.corrected?.results.length ?? 0);
		return [
			answer.corrected?.results.length && m.home.showingFor(answer.query.trim(), answer.corrected.query),
			cards ? m.home.count(cards) : !answer.sentences && !answer.alike && !answer.home && !answer.named && m.home.noMatches(answer.query),
			answer.alike && alikeSaid(m, answer.alike),
			answer.home && homeSaid(m, answer.home),
			answer.named && nameSaid(m, answer.named),
			...(answer.sentences ? [answer.taught ? m.home.taught : m.home.sentences, ...answer.sentences.map((s) => s.en)] : [])
		].filter(Boolean).join(' ');
	};

	let answer = $derived(found ? answerFor(found.query) : undefined);

	// One query each way of searching: Ukrainian, Latin letters, English.
	const examples = ['небокрай', 'kava', 'horizon', 'дякую'];

	// The on-screen Ukrainian keyboard. Whether it is open is remembered in this
	// browser only; the page works the same if storage is unavailable.
	const KEYBOARD_KEY = 'nebokrai-keyboard-open';
	let keyboardOpen = $state(false);
	let input: HTMLInputElement | undefined = $state();

	onMount(() => {
		try {
			keyboardOpen = localStorage.getItem(KEYBOARD_KEY) === '1';
		} catch {}
	});

	const keyboard = new Collapsible({
		open: () => keyboardOpen,
		onOpenChange: (open) => {
			keyboardOpen = open;
			try {
				localStorage.setItem(KEYBOARD_KEY, open ? '1' : '0');
			} catch {}
			input?.focus();
		}
	});

	function fill(text: string) {
		query = text;
		input?.focus();
	}

	// On a phone the results appear behind its keyboard. The keyboard's Search
	// key puts it away; with a mouse, Enter leaves the caret where it is.
	function onInputKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && matchMedia('(pointer: coarse)').matches) input?.blur();
		// Down from the box to the first word found. By Tab it is three stops
		// away (Clear, the keyboard's button, then the word), and each card
		// after it four more.
		if (event.key === 'ArrowDown' && !event.altKey && !event.ctrlKey && !event.metaKey && words()[0]) {
			event.preventDefault();
			words()[0].focus();
		}
	}

	// The words of the cards, one link each: what the arrow keys step through
	let list: HTMLElement | undefined = $state();
	const words = () => [...(list?.querySelectorAll<HTMLElement>('li a.headword') ?? [])];

	function onListKeydown(event: KeyboardEvent) {
		if ((event.key !== 'ArrowDown' && event.key !== 'ArrowUp') || event.altKey || event.ctrlKey || event.metaKey) return;
		const all = words();
		const at = all.indexOf(event.target as HTMLElement);
		// Only from a card's word: an arrow inside a card's menu or field is its own
		if (at < 0) return;
		event.preventDefault();
		if (event.key === 'ArrowDown') all[at + 1]?.focus();
		else if (at) all[at - 1].focus();
		else input?.focus();
	}

	// Replace the selection (or insert at the caret) and put the caret after it.
	async function edit(replace: (before: string, selected: string, after: string) => [string, string]) {
		if (!input) return;
		const start = input.selectionStart ?? query.length;
		const end = input.selectionEnd ?? query.length;
		const [before, after] = replace(query.slice(0, start), query.slice(start, end), query.slice(end));
		// The on-screen keyboard stops where the box's own maxlength stops typing.
		if (before.length + after.length > MAX_QUERY_LENGTH) return;
		query = before + after;
		await tick();
		input.focus();
		input.setSelectionRange(before.length, before.length);
	}

	const insert = (text: string) => edit((before, _, after) => [before + text, after]);
	const backspace = () =>
		edit((before, selected, after) => [selected ? before : [...before].slice(0, -1).join(''), after]);

	// The stress mark (U+0301) goes right after a vowel. Pressing it again
	// removes it. Search ignores stress, so results don't change.
	const STRESS = '́';
	const VOWEL = /[аеєиіїоуюя]$/i;
	const stress = () =>
		edit((before, selected, after) => {
			const text = before + selected;
			if (text.endsWith(STRESS)) return [text.slice(0, -1), after];
			return [VOWEL.test(text) ? text + STRESS : text, after];
		});
</script>

<!-- The word typed is Russian or Polish, and looks like a Ukrainian one (alike/notes.ts) -->
{#snippet alike(note: Alike)}
	<li class="alike"><AlikeNote {note} /></li>
{/snippet}

<!-- The word is one from home: regional, an older spelling, from Russian or English (home/notes.ts) -->
{#snippet fromHome(note: Home)}
	<li class="alike"><HomeNote {note} /></li>
{/snippet}

<!-- The word is a first name (name/note.ts) -->
{#snippet named(note: Name)}
	<li class="alike"><NameNote {note} /></li>
{/snippet}

<PageMeta title={query.trim() ? m.meta.searchTitle(query.trim()) : m.meta.homeTitle} description={m.meta.home} />

<svelte:window ononline={() => failed && query.trim() && (attempt += 1)} />

<div class="hero">
	<!-- One phrase on two lines: the languages in print, and the last word in
	     the hand of the logo. The word is a drawing (title-paths.ts), so the
	     heading also carries it as text for a screen reader or a search engine. -->
	<h1>
		<span class="pair">{m.home.titlePair}</span>
		<span class="ui-sr-only">{word.name}</span>
		<svg class="word" viewBox={word.box} style:--ems={word.ems} aria-hidden="true"><path d={word.d} /></svg>
	</h1>

	<!-- A form, so that Enter searches before the scripts have come: the server
	     answers /?q= too. With them the search is made while typing. -->
	<form class="searchbox" role="search" action={linkTo('/')} onsubmit={(event) => event.preventDefault()}>
		<div class="field">
			<Icon name="search" size={20} />
			<!-- With the on-screen keyboard open, keep the phone's own keyboard closed -->
			<input
				bind:this={input}
				bind:value={query}
				name="q"
				placeholder={m.home.placeholder}
				aria-label={m.home.placeholder}
				maxlength={MAX_QUERY_LENGTH}
				inputmode={keyboardOpen ? 'none' : undefined}
				enterkeyhint="search"
				autocapitalize="off"
				autocomplete="off"
				autocorrect="off"
				spellcheck="false"
				onkeydown={onInputKeydown}
			/>
			{#if query}
				<button type="button" class="ui-icon-btn" aria-label={m.home.clear} title={m.home.clear} onclick={() => fill('')}>
					<Icon name="x" />
				</button>
			{:else}
				<!-- Searches to try, in the box itself while it is empty: they are
				     what the empty line is for, and a row of their own under the box
				     pushed the word of the day down the page -->
				<span class="examples">
					<span>{m.home.tryLabel}</span>
					{#each examples as example (example)}
						<button type="button" class="ui-chip" lang={isCyrillic(example) ? 'uk' : undefined} onclick={() => fill(example)}>{example}</button>
					{/each}
				</span>
			{/if}
			<button
				{...keyboard.trigger}
				type="button"
				class="ui-icon-btn"
				aria-label={m.keyboard.toggle}
				title={m.keyboard.toggle}
			>
				<Icon name="keyboard" size={22} />
			</button>
		</div>
		<div {...keyboard.content}>
			{#if keyboard.open}
				<UkrainianKeyboard id="uk-keyboard"{input} oninsert={insert} onbackspace={backspace} onstress={stress} />
			{/if}
		</div>
	</form>
</div>

<!-- What the search found, said to a screen reader: the cards arrive under
     the box without a word otherwise. Always in the page, so that a change
     in it is read. -->
<p class="ui-sr-only" role="status">
	{#if slow}{m.home.searching}{:else if failed}{failure}{:else if query.trim() && found && found.query.trim() === query.trim()}{heard(found)}{/if}
</p>

{#if !query.trim()}
	<!-- A first visit: no cookie of an update seen (settings.ts `seen`), as the
	     server sent it, so it holds for the whole visit; and nobody signed in -->
	<PickUp first={!data.settings.seen && !data.user} quiet={keyboard.open}>
		{#snippet daily()}
			{#if data.wordOfDay}
				<div class="daily" class:with-keyboard={keyboard.open}><WordOfDay entry={data.wordOfDay} /></div>
			{/if}
		{/snippet}
	</PickUp>
	<!-- Not while the on-screen keyboard is open: it is there to type with -->
	{#if !keyboard.open && data.firstWords.length}<FirstWords words={data.firstWords} />{/if}
{:else if slow}
	<p class="note">{m.home.searching}</p>
{:else if failed}
	<div class="note again">
		<p>{failure}</p>
		<button type="button" class="ui-btn" onclick={again}>{m.home.retry}</button>
	</div>
{:else if found}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<ul class="ui-page results" bind:this={list} onkeydown={onListKeydown}>
		{#if found.alike && alikeLeads(found)}{@render alike(found.alike)}{/if}
		{#if found.home && !found.results.length}{@render fromHome(found.home)}{/if}
		<!-- A first name leads where nothing is that name: Emma, before ема́ль -->
		{#if found.named && !nameFollows(found)}{@render named(found.named)}{/if}
		<!-- "friend" is друг or подруга: the page that says when to use which -->
		{#if answer}
			<li class="note which"><a href={linkTo(answerPath(answer))}>{m.answers.which(termOf(answer))}</a></li>
		{/if}
		{#if found.corrected}
			{@const { query: meant, others, results } = found.corrected}
			<!-- Misspelled English: "freind" shows what "friend" finds, and says so.
			     Where Ukrainian words start with what was typed, the English one is
			     only offered. -->
			<li class="divider meant">
				{#if results.length}
					<span>{m.home.showingFor(found.query.trim(), meant)}</span>
					{#if others.length}<span>{m.home.orEnglish}</span>{/if}
				{:else}
					<span>{m.home.meantEnglish}</span>
				{/if}
				{#each results.length ? others : [meant, ...others] as word (word)}
					<button type="button" class="ui-chip" lang="en" onclick={() => fill(word)}>{word}</button>
				{/each}
			</li>
			{#each results as entry (key(entry))}
				<li><WordCard {entry} /></li>
			{/each}
		{/if}
		<!-- "at school" is «у шко́лі», before the words whose meaning only mentions a school -->
		{#if found.sentences && found.taught}
			<li><FoundSentences sentences={found.sentences} taught /></li>
			{#if found.results.length}<li class="divider">{m.home.alsoFound}</li>{/if}
		{/if}
		{#each found.results as entry, i (key(entry))}
			<li><WordCard {entry} /></li>
			<!-- After the first card: whoever means the Ukrainian word has it at the top still -->
			{#if i === 0 && found.alike && !alikeLeads(found)}{@render alike(found.alike)}{/if}
			{#if i === 0 && found.home}{@render fromHome(found.home)}{/if}
			{#if i === 0 && found.named && nameFollows(found)}{@render named(found.named)}{/if}
		{/each}
		{#if found.sentences && !found.taught}
			<li><FoundSentences sentences={found.sentences} /></li>
		{/if}
		{#if found.suggestions.length}
			<li class="divider">{found.results.length || found.corrected ? m.home.orDidYouMean : m.home.didYouMean}</li>
			{#each found.suggestions as entry (key(entry))}
				<li><WordCard {entry} /></li>
			{/each}
		{/if}
		{#if found.results.length || found.suggestions.length || found.corrected || found.alike || found.home || found.named}
			<!-- At the end of the list: a reader who has scrolled past every card
			     without finding the word can still ask for it (the cards may only
			     start with what was typed, or be guesses). Not when the search is a
			     spelling the dictionary knows. After an English search (dog) the
			     reader can give the Ukrainian word they were looking for. -->
			{#if canAddWord(found.query) && !hasWord(found) && !found.alike && !found.home && !found.named}
				<li class="note add">
					{m.addWord.notMeant}
					<AddWord word={found.query} label={m.addWord.add(found.query.trim())} />
				</li>
			{:else if isEnglish(found)}
				<li class="note add">
					{m.addWord.notMeant}
					<AddWord english={found.query} label={m.addWord.addEnglish(found.query.trim())} />
				</li>
			{/if}
		{:else}
			<li class="note">
				{#if !found.sentences}{m.home.noMatches(found.query)}{/if}
				{#if apart(found.query).length}
					<span class="apart">
						<span>{m.home.wordByWord}</span>
						{#each apart(found.query) as part (part)}
							<button type="button" class="ui-chip" onclick={() => fill(part)}>{part}</button>
						{/each}
					</span>
				{/if}
				{#if isCyrillic(found.query) && apart(found.query).length}
					<span class="add"><a href={linkTo('/read/your-text')}>{m.home.readText}</a></span>
				{/if}
				{#if canAddWord(found.query)}
					<!-- A word in Ukrainian letters: ask for it here. English words ask
					     for the Ukrainian one; anything else (a sentence, digits) keeps
					     the report form. -->
					<span class="add"><AddWord word={found.query} label={m.addWord.add(found.query.trim())} /></span>
				{:else if canAddEnglish(found.query)}
					<span class="add">
						<AddWord english={found.query} label={m.addWord.addEnglish(found.query.trim())} />
					</span>
				{:else}
					<a href={linkTo(`/report?kind=missing&q=${encodeURIComponent(found.query)}`)}>{m.home.reportMissing}</a>
				{/if}
			</li>
		{/if}
	</ul>
{/if}

<style>
	/* The title and the box sit high and stay put: typing must not move the
	   box under the caret. Nothing is painted behind them. Little room above
	   and below, so that the page fits a desktop window without scrolling;
	   what follows (the word of the day, the answers) starts 1rem under the
	   box. */
	.hero {
		padding: clamp(0.75rem, 2vh, 1.25rem) 1rem 1rem;
		text-align: center;
	}

	/* Over a photo (app.css) the frame lays the page colour over the top of
	   the photo, which carries the title; the title's own shadow only has to
	   firm its edges. */
	:global(:root[data-bg]) .pair {
		color: var(--ink);
		text-shadow: 0 1px 0.35em color-mix(in srgb, var(--bg) 65%, transparent);
	}

	:global(:root[data-bg]) .word {
		filter: drop-shadow(0 1px 0.3rem color-mix(in srgb, var(--bg) 65%, transparent));
	}

	h1 {
		display: grid;
		justify-items: center;
		margin: 0 0 0.5rem;
	}

	.pair {
		color: var(--ink-2);
		font-size: clamp(1.05rem, 2.6vw, 1.3rem);
		font-weight: 600;
		line-height: 1.3;
	}

	/* --hand is the size of the handwriting, as a font size would be; the
	   word's own box is --ems of it tall (Словник, with nothing under the line,
	   less than Dictionary). The outline in the letter's own colour thickens
	   it, as it does the logo. */
	.word {
		--hand: clamp(2.9rem, 9vw, 4.1rem);
		display: block;
		width: auto;
		max-width: 100%;
		height: calc(var(--hand) * var(--ems));
		fill: var(--ink);
		stroke: var(--ink);
		stroke-width: 0.9;
		stroke-linejoin: round;
	}

	/* The search box; with the keyboard open it grows downward to hold it.
	   As wide as the results under it (.results), so the two share their edges. */
	.searchbox {
		box-sizing: border-box;
		max-width: var(--search);
		margin: 0 auto;
		overflow: hidden;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-lg);
		background: var(--panel);
		box-shadow: var(--shadow);
		text-align: left;
	}

	.searchbox:has(input:focus-visible) {
		border-color: var(--accent);
		box-shadow:
			0 0 0 3px var(--accent-soft),
			var(--shadow);
	}

	.field {
		display: flex;
		align-items: center;
		gap: 0.15rem;
		padding: 0 0.45rem 0 1rem;
		color: var(--muted);
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 0.95rem 0.6rem;
		border: 0;
		outline: none;
		background: none;
		color: var(--ink);
		font-size: var(--text-lg);
	}

	input::placeholder {
		color: var(--muted);
	}

	/* The searches to try, at the end of the empty line, before the keyboard's
	   button. They go when a letter is typed, and the box stays as it was. */
	.examples {
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.35rem;
		margin-right: 0.4rem;
		font-size: var(--text-sm);
	}

	.examples span {
		margin-right: 0.15rem;
	}

	.results {
		display: grid;
		/* Not wider than the page: «руки», whose forms stand on one line, made
		   every card 570px wide on a 390px phone and cut its meanings short */
		grid-template-columns: minmax(0, 1fr);
		max-width: var(--search);
		margin-block: 0.5rem 0;
		list-style: none;
	}

	/* The results are one list on one surface, a hairline between words, as a
	   dictionary's page is, rather than a card each: a card's own frame and
	   gap cost each word a few lines. Phones had it first (2026-11-14), wider
	   windows since 2026-12-22. The frame is WordCard's, taken off here only. */
	.results:has(:global(article)) {
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--panel);
		box-shadow: var(--shadow);
	}

	.results :global(.ui-card) {
		border: 0;
		border-radius: 0;
		background: none;
		box-shadow: none;
	}

	/* "Not what you wanted?" ends the sheet, with room around it */
	.results:has(:global(article)) .note {
		margin: 0;
		padding-block: 1rem;
	}

	/* With no edge of its own to darken, the row under the pointer is tinted */
	@media (hover: hover) {
		.results :global(.ui-card:not(.plain):hover) {
			background: color-mix(in srgb, var(--surface-2) 45%, transparent);
		}
	}

	.results > li + li {
		border-top: 1px solid var(--border);
	}

	/* The sheet's edges are the search box's, and its rules run from one to the
	   other. On a phone it reaches the window's edges instead. */
	@media (min-width: 600.02px) {
		.results:has(:global(article)) {
			box-sizing: border-box;
			width: calc(100% - 2rem);
			padding-inline: 0;
		}
	}

	.divider {
		padding: 0.6rem 1rem 0.3rem;
		color: var(--muted);
		font-size: var(--text-sm);
		font-weight: 700;
	}

	.alike {
		padding: 0.7rem 1rem;
		background: color-mix(in srgb, var(--surface-2) 45%, transparent);
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	/* The words misspelled English is taken for, on the line that says so */
	.meant {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem var(--gap-inline);
	}

	.note {
		margin: 1.5rem 0 0;
		padding: 0 1rem;
		color: var(--on-page);
		text-align: center;
	}

	/* The words of a phrase that found nothing, each to look up by itself */
	.apart {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--gap-inline);
		margin-top: 0.75rem;
	}

	/* "Add «…»" on a line of its own under what was said */
	span.add {
		display: block;
		margin-top: 0.75rem;
	}

	li.note.add {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
	}

	.note.again {
		display: grid;
		justify-items: center;
		gap: 0.8rem;
	}

	.note.again p {
		margin: 0;
	}

	.note a {
		margin-left: 0.4rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	/* On a desktop the empty search page fits the window: nothing on it is
	   worth scrolling for, and a scrollbar that moves the page an inch says
	   something is hidden. It does as it stands in a window 940px tall or
	   more with the keyboard open (730px with it closed). In a lower window
	   the title is set smaller and the space over the footer is let go; lower
	   still, the open keyboard takes the place of the word of the day, which
	   typing a letter would put away in any case. WordOfDay.svelte drops its
	   example sentence in the lowest windows. Phones scroll as phones do. */
	@media (min-width: 701px) and (max-height: 960px) {
		.word {
			--hand: 3.3rem;
		}

		:global(main:has(> .hero)) {
			padding-bottom: 1rem;
		}
	}

	@media (min-width: 701px) and (max-height: 890px) {
		.daily.with-keyboard {
			display: none;
		}
	}

	/* A box too narrow for the line and the four searches side by side (the
	   Ukrainian "Спробуйте" is the longer label): they take a line of their
	   own inside the box, under the one typed in */
	@media (max-width: 700px) {
		.field {
			flex-wrap: wrap;
		}

		.examples {
			order: 1;
			flex: 0 0 100%;
			flex-wrap: wrap;
			margin: 0;
			padding-bottom: 0.7rem;
		}
	}

	/* Phones: the title is one short line, the hand at the height of the
	   print beside it, and the box a little lower, so the first results are
	   on screen with the box (user, 2026-11-14). A desktop keeps the full
	   title. */
	@media (max-width: 600px) {
		.hero {
			padding: 0.5rem 0.75rem 0.3rem;
		}

		h1 {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 0.5rem;
			margin-bottom: 0.4rem;
		}

		.pair {
			font-size: var(--text-sm);
		}

		.word {
			--hand: 1.7rem;
		}

		/* The four searches on one line under the box, closer together, rather
		   than the last alone on a second (user, 2026-11-14) */
		.examples {
			gap: 0.3rem;
		}

		.ui-chip {
			padding-inline: 0.5rem;
		}

		input {
			padding-block: 0.6rem;
		}

		.divider {
			padding-inline: 0.8rem;
		}
	}
</style>
