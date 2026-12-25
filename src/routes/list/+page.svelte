<!-- /list#n=…&w=…: a word list someone shared by link (shared-list.ts). The
     list is in the part of the address after #, which never reaches the server:
     the page reads it in the browser and asks for the words' meanings and
     recordings from /api/words/cards.

       Lesson 3
       Someone shared this list with you: 24 words.
       (play)  ка́ва          coffee                 (bookmark)
               káva
       …
       [Practise words 1–10]  [Play all]  [Add all 24 to flashcards]

     The rounds are those of the words by topic (WordTopic.svelte), ten words at
     a time: first what each means, and once all have been gone through, said from
     memory. The days between repeats are the flashcards' business. -->
<script lang="ts">
	import { onMount, tick } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import HearList from '#lib/HearList.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PhraseRound from '#lib/PhraseRound.svelte';
	import PlayAll from '#lib/PlayAll.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import SaidPhrase from '#lib/SaidPhrase.svelte';
	import SaveButton from '#lib/SaveButton.svelte';
	import SayRound from '#lib/SayRound.svelte';
	import { ANSWER_WAIT_MS } from '#lib/ask.ts';
	import { TOPIC_MEANINGS } from '#lib/chosen-meanings.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import { linkTo } from '#lib/link.ts';
	import { Listening } from '#lib/listening.svelte.ts';
	import { answered, roundOf, type Phrase, type Round } from '#lib/phrases.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { MAX_SAVED } from '#lib/saved.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { readSharedList, type SharedList } from '#lib/shared-list.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	/** Undefined until the address has been read, null when it holds no list. */
	let list = $state.raw<SharedList | null>();
	/** Undefined while they are asked for, null when that failed. */
	let cards = $state.raw<WordCard[] | null>();

	let items = $derived((cards ?? []).map(({ word, headword, glosses }): Phrase => ({ word, text: headword, meaning: glosses.join('; ') })));
	let words = $derived(items.map(({ word }) => word));
	let sounds = $derived(Object.fromEntries((cards ?? []).map(({ word, audio_url }) => [word, audio_url])));
	let unknown = $derived(list && cards ? list.words.length - cards.length : 0);
	const listening = new Listening(useRadio(), () => items, () => sounds, useTellSilent());

	onMount(() => {
		read();
		void review.load();
		return listening.start();
	});

	/** Also when another list's link is pasted into the same tab, which loads no page. */
	function read() {
		listening.hush();
		round = null;
		next = 0;
		asked = false;
		list = readSharedList(location.hash);
		void load();
	}

	async function load() {
		const wanted = list;
		cards = undefined;
		if (!wanted) return;
		const found = await fetch('/api/words/cards', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ words: wanted.words, meanings: TOPIC_MEANINGS }),
			signal: AbortSignal.timeout(ANSWER_WAIT_MS)
		}).then(async (res) => (res.ok ? ((await res.json()).words as WordCard[]) : null)).catch(() => null);
		// Another list was opened meanwhile
		if (list === wanted) cards = found;
	}

	// --- The flashcards ---

	let unsaved = $derived(words.filter((word) => !saved.has(word)));
	/** The visitor's own list that holds them all; without one, all the saved words. */
	let practice = $derived.by(() => {
		const own = saved.lists.find((each) => words.every((word) => each.words.includes(word)));
		return `/review?${own ? `list=${own.id}` : 'deck=saved'}&start=today`;
	});
	let adding = $state(false);
	/** The button that added them is gone: the link in its place takes the focus. */
	let added = false;
	const takeOver = (link: HTMLElement) => {
		if (added) link.focus({ preventScroll: true });
		added = false;
	};

	async function add() {
		if (adding || !list) return;
		const { name } = list;
		const before = saved.lists;
		const fresh = unsaved;
		if (saved.items.length + fresh.length > MAX_SAVED) {
			toaster.addToast({ data: { title: m.topics.full } });
			return;
		}
		adding = true;
		added = true;
		const count = await saved.importWords(words, name, TOPIC_MEANINGS);
		adding = false;
		if (count === null) {
			added = false;
			toaster.addToast(saved.expired
				? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } }
				: { data: { title: m.read.addFailed } });
			return;
		}
		// Two teachers can both call a list "Lesson 1": the words then join the
		// one the visitor has, and Undo takes out only what came with this link
		const into = saved.lists.find((each) => words.every((word) => each.words.includes(word))
			&& each.name.toLowerCase() === name.toLowerCase());
		const had = before.find((each) => each.id === into?.id);
		toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.read.added(count, into?.name ?? name),
				undo: () => {
					if (into && had) saved.setInList(into.id, words.filter((word) => !had.words.includes(word)), false);
					void saved.removeWords(fresh).answer;
					if (into && !had) saved.deleteList(into.id);
				}
			}
		});
	}

	// --- The rounds ---

	/** As many as a topic has: a whole lesson in one round is too long to finish. */
	const ROUND = 10;
	/** Where in the list the next round begins. */
	let next = $state(0);
	/** Every word has been asked once on this visit. */
	let asked = $state(false);
	let round = $state.raw<Round | null>(null);
	/** This round is said from memory, and not picked from four. */
	let aloud = $state(false);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		listening.hush();
		// With fewer than four words there are no wrong answers to pick from
		aloud = asked || !unsaved.length || items.length < 4;
		round = roundOf(items.slice(next, next + ROUND), Math.random);
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
	}

	function answer(right: boolean) {
		if (!round) return;
		// Played from the answer, and still sounding: the next one would be asked over it
		if (aloud) listening.hush();
		round = answered(round, right);
		if (round.queue.length) return;
		// The day counts as practised, as after a round of a topic
		review.finishRound(Date.now());
		next += ROUND;
		if (next < items.length) return;
		next = 0;
		asked = true;
	}

	function backToList() {
		listening.hush();
		returned = true;
		round = null;
	}

	const takeBack = (button: HTMLElement) => {
		if (returned) button.focus();
		returned = false;
	};
</script>

<svelte:window onhashchange={read} />

<PageMeta title="{list?.name ?? m.pageTitle.list} · {m.meta.site}" description={m.meta.sharedList} />

{#snippet listen(phrase: Phrase, label: string)}
	<HearButton {listening} {phrase} {label} />
{/snippet}

{#snippet flashcards(primary: boolean)}
	{#if unsaved.length}
		<button type="button" class={['ui-btn', { 'ui-btn-primary': primary }]} aria-disabled={adding} onclick={add}>
			<Icon name="bookmark" size={16} /> {m.topics.add(unsaved.length, words.length)}
		</button>
	{:else}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href={linkTo(practice)} {@attach takeOver}>
			{m.topics.cards} <Icon name="arrow-right" size={16} />
		</a>
	{/if}
{/snippet}

{#snippet roundName()}
	{items.length <= ROUND ? m.topics.practise(items.length) : m.sharedList.practise(next + 1, Math.min(next + ROUND, items.length))}
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<h1 class="ui-title">{list?.name ?? m.pageTitle.list}</h1>
		{#if list && !round}
			<p class="lead no-print">{m.sharedList.lead(cards ? items.length : list.words.length)}</p>
			<p class="lead no-print">{m.sharedList.how}</p>
		{/if}
	</header>

	{#if list === null}
		<p>{m.sharedList.none}</p>
		<p>{m.sharedList.own}</p>
		<div class="buttons">
			<a class="ui-btn" href={linkTo('/saved')}>{m.sharedList.savedWords}</a>
			<a class="ui-btn" href={linkTo('/topics')}>{m.sharedList.topics}</a>
		</div>
	{:else if cards === null}
		<p role="alert">{m.sharedList.failed}</p>
		<div class="buttons"><button type="button" class="ui-btn" onclick={load}>{m.sharedList.retry}</button></div>
	{:else if !list || !cards}
		<p role="status">{m.sharedList.loading}</p>
	{:else if !round}
		{#if list.lost}<p class="notice">{m.sharedList.lost(list.lost)}</p>{/if}
		{#if unknown}<p class="notice">{m.sharedList.unknown(unknown)}</p>{/if}
		{#if items.length}
			<HearList {items} {listening} href={(item) => wordPath(item.word)}>
				{#snippet action(item)}<SaveButton word={item.word} headword={item.text} meaning={TOPIC_MEANINGS[item.word]} columns />{/snippet}
			</HearList>

			<div class="buttons">
				<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>{@render roundName()}</button>
				<PlayAll {listening} play={m.phrases.playAll} stop={m.phrases.stopAll} />
				{@render flashcards(false)}
			</div>
			{#if listening.voiced}<p class="small no-print">{listening.mute ? m.topics.noVoice : m.topics.voice}</p>{/if}
		{/if}
	{:else if !over && aloud}
		{@const item = round.queue[0]}
		{#snippet own(label: string)}<SaidPhrase {listening} phrase={item} {label} />{/snippet}
		<SayRound {round} meaning={item.meaning} show={m.topics.show} line={own} onanswer={answer} onstop={backToList} />
	{:else if !over}
		<PhraseRound {items} {round} {listen} onanswer={answer} onstop={backToList} />
	{:else}
		<RoundEnd {round} {listening} describedby="list-keep">
			<p id="list-keep">{unsaved.length ? m.topics.keep : m.topics.keeping}</p>
			<div class="buttons">
				{@render flashcards(true)}
				<button type="button" class="ui-btn" onclick={practise}>
					{#if items.length > ROUND}{@render roundName()}{:else}{m.topics.say}{/if}
				</button>
				<button type="button" class="ui-btn" onclick={backToList}>{m.phrases.back}</button>
			</div>
		</RoundEnd>
	{/if}
</div>

<style>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-block: var(--page-top) 2rem;
	}

	p {
		margin: 0;
	}

	/* A name is up to 40 characters of the sender's, and may be one long word */
	h1 {
		overflow-wrap: anywhere;
	}

	.lead {
		margin-top: 0.3rem;
	}

	.lead,
	.small {
		color: var(--on-page);
	}

	.small {
		font-size: var(--text-sm);
	}

	.notice {
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-md);
		background: var(--surface);
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	/* A link counts its padding beside its height where a button does not: 60px beside 44 */
	.buttons .ui-btn {
		box-sizing: border-box;
		min-height: 2.75rem;
	}

	a.ui-btn {
		text-decoration: none;
	}
</style>
