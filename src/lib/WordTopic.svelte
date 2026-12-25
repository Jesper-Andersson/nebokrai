<!-- The words of one topic (/topics/cafe, word-topics.ts): the list to hear and
     read, practice when asked for, and one button that puts all ten among the
     flashcards, in a list named after the topic.

       Words by topic · 1 of 12
       At the café
       (play)  ка́ва          coffee                 (bookmark)
               káva
       …
       [Practise these 10]  [Play all]  [Add 10 to flashcards]

     The first round asks what each word means (PhraseRound.svelte); the next
     ones on the same visit, and any once the words are saved, have the learner
     say it from the English (SayRound.svelte), as the first phrases do. The days
     between repeats are the flashcards' business. -->
<script lang="ts">
	import { linkTo } from '#lib/link.ts';
	import { onMount, tick } from 'svelte';
	import HearButton from '#lib/HearButton.svelte';
	import HearList from '#lib/HearList.svelte';
	import Icon from '#lib/Icon.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PhraseRound from '#lib/PhraseRound.svelte';
	import PlayAll from '#lib/PlayAll.svelte';
	import RoundEnd from '#lib/RoundEnd.svelte';
	import SaidPhrase from '#lib/SaidPhrase.svelte';
	import { TOPIC_MEANINGS } from '#lib/chosen-meanings.ts';
	import SaveButton from '#lib/SaveButton.svelte';
	import SayRound from '#lib/SayRound.svelte';
	import { dialoguePath } from '#lib/dialogues.ts';
	import { messagesFor } from '#lib/i18n.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { Listening } from '#lib/listening.svelte.ts';
	import { answered, roundOf, type Phrase, type Round } from '#lib/phrases.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { MAX_SAVED } from '#lib/saved.ts';
	import { dayNumber } from '#lib/review/fsrs.ts';
	import { withSets } from '#lib/review/progress.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { KEEP_PHRASES } from '#lib/offline.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';
	import { TOPIC_DIALOGUE, WORD_TOPICS, WORD_TOPIC_IDS, topicAfter, topicPath, topicReturns, type WordTopicId } from '#lib/word-topics.ts';

	let { id, sounds }: {
		id: WordTopicId;
		/** By word: its recording, null for none. */
		sounds: Record<string, string | null>;
	} = $props();

	const settings = useSettings();
	const review = useReview();
	const saved = useSaved();
	/** Without a connection nothing here can be saved or looked up. */
	const { offline } = review;
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	let items = $derived(WORD_TOPICS[id]);
	let words = $derived(items.map(({ word }) => word));
	let name = $derived(m.topics.name[id]);
	let dialogue = $derived(TOPIC_DIALOGUE[id]);
	const listening = new Listening(useRadio(), () => items, () => sounds, useTellSilent());

	onMount(() => {
		if (!offline) void askToKeep(KEEP_PHRASES).catch(() => {});
		// The account may know topics practised on another device
		void review.load();
		return listening.start();
	});

	// --- The flashcards ---

	let unsaved = $derived(words.filter((word) => !saved.has(word)));
	/** The list that holds them all, whatever it is called now; without one, all the saved words. */
	let practice = $derived.by(() => {
		const list = saved.lists.find((each) => words.every((word) => each.words.includes(word)));
		return `/review?${list ? `list=${list.id}` : 'deck=saved'}&start=today`;
	});
	let adding = $state(false);
	/** The button that added them is gone: the link in its place takes the focus. */
	let added = false;
	const takeOver = (link: HTMLElement) => {
		if (added) link.focus({ preventScroll: true });
		added = false;
	};

	async function add() {
		if (adding) return;
		const title = name;
		const before = new Set(saved.lists.map((list) => list.id));
		const fresh = unsaved;
		if (saved.items.length + fresh.length > MAX_SAVED) {
			toaster.addToast({ data: { title: m.topics.full } });
			return;
		}
		adding = true;
		added = true;
		const count = await saved.importWords(words, title, TOPIC_MEANINGS);
		adding = false;
		if (count === null) {
			added = false;
			toaster.addToast(saved.expired
				? { closeDelay: UNDO_DELAY, data: { title: m.toast.loginAgain, login: true } }
				: { data: { title: m.read.addFailed } });
			return;
		}
		const made = saved.lists.find((list) => !before.has(list.id) && list.name === title);
		toaster.addToast({
			closeDelay: UNDO_DELAY,
			data: {
				title: m.read.added(count, title),
				undo: () => {
					void saved.removeWords(fresh).answer;
					if (made) saved.deleteList(made.id);
				}
			}
		});
	}

	// --- The round ---

	let round = $state.raw<Round | null>(null);
	/** A round was finished on this visit: the meanings were just gone through. */
	let asked = $state(false);
	/** This round is said from memory, and not picked from four. */
	let aloud = $state(false);
	let over = $derived(round !== null && round.queue.length === 0);
	/** Back from a round, the button that began it takes the focus again. */
	let returned = false;

	async function practise() {
		listening.hush();
		aloud = asked || !unsaved.length;
		round = roundOf(items, Math.random);
		// As in PhraseGroup.svelte: the button stands under a list longer than the round
		await tick();
		scrollTo({ top: 0, behavior: 'instant' });
	}

	function answer(right: boolean) {
		if (!round) return;
		// Played from the answer, and still sounding: the next one would be asked over it
		if (aloud) listening.hush();
		round = answered(round, right);
		if (round.queue.length) return;
		asked = true;
		// Kept for the tick on /topics, and the day counts as practised
		const now = Date.now();
		const sets = review.progress.topics?.sets ?? {};
		const after = topicReturns.practised(sets, id, dayNumber(now));
		if (after !== sets) review.changeProgress('topics', withSets(review.progress.topics, after, now), false);
		review.finishRound(now);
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

<PageMeta title="{m.meta.topicTitle(name)} · {m.meta.site}" description={m.meta.topic(name, words.slice(0, 4).join(', '))} />

{#snippet listen(phrase: Phrase, label: string)}
	<HearButton {listening} {phrase} {label} />
{/snippet}

{#snippet flashcards(primary: boolean)}
	{#if offline}
		<!-- Not offered: a save would be lost when the account's list comes back -->
	{:else if unsaved.length}
		<button type="button" class={['ui-btn', { 'ui-btn-primary': primary }]} aria-disabled={adding} onclick={add}>
			<Icon name="bookmark" size={16} /> {m.topics.add(unsaved.length, words.length)}
		</button>
	{:else}
		<a class={['ui-btn', { 'ui-btn-primary': primary }]} href={linkTo(practice)} {@attach takeOver}>
			{m.topics.cards} <Icon name="arrow-right" size={16} />
		</a>
	{/if}
{/snippet}

<div class="ui-page page">
	<!-- Read out but not shown in a round, which begins at its first question -->
	<header class={{ 'ui-sr-only': round && !over }}>
		<p class="place"><a href={linkTo('/topics')}>{m.pageTitle.topics}</a> · {m.topics.place(WORD_TOPIC_IDS.indexOf(id) + 1, WORD_TOPIC_IDS.length)}</p>
		<h1 class="ui-title">{name}</h1>
		{#if !round}<p class="lead no-print">{m.topics.listLead}</p>{/if}
	</header>

	{#if !round}
		{#snippet bookmark(item: Phrase)}<SaveButton word={item.word} headword={item.text} meaning={TOPIC_MEANINGS[item.word]} columns />{/snippet}
		<HearList {items} {listening} href={(item) => (offline ? undefined : wordPath(item.word))} action={offline ? undefined : bookmark} />

		<div class="buttons">
			<button type="button" class="ui-btn ui-btn-primary" onclick={practise} {@attach takeBack}>{m.topics.practise(items.length)}</button>
			<PlayAll {listening} play={m.phrases.playAll} stop={m.phrases.stopAll} />
			{@render flashcards(false)}
		</div>
		{#if listening.voiced}
			{@const say = offline ? m.offlinePhrases : m.topics}
			<p class="place no-print">{listening.mute ? say.noVoice : say.voice}</p>
		{/if}

		<div class="buttons onward">
			{#if dialogue}
				<a class="ui-btn" href={linkTo(dialoguePath(dialogue))}>{m.topics.dialogue(m.dialogues.name[dialogue])} <Icon name="arrow-right" size={16} /></a>
			{/if}
			<a class="ui-btn" href={linkTo(topicPath(topicAfter(id)))}>{m.phrases.next(m.topics.name[topicAfter(id)])} <Icon name="arrow-right" size={16} /></a>
		</div>
	{:else if !over && aloud}
		{@const item = round.queue[0]}
		{#snippet own(label: string)}<SaidPhrase {listening} phrase={item} {label} />{/snippet}
		<SayRound {round} meaning={item.meaning} show={m.topics.show} line={own} onanswer={answer} onstop={backToList} />
	{:else if !over}
		<PhraseRound {items} {round} {listen} onanswer={answer} onstop={backToList} />
	{:else}
		<RoundEnd {round} {listening} describedby="topic-keep">
			<p id="topic-keep">{#if !unsaved.length}{m.topics.keeping}{:else if !offline}{m.topics.keep}{/if}</p>
			<div class="buttons">
				{@render flashcards(true)}
				<button type="button" class="ui-btn" onclick={practise}>{m.topics.say}</button>
				<button type="button" class="ui-btn" onclick={backToList}>{m.phrases.back}</button>
			</div>
			<p><a href={linkTo(topicPath(topicAfter(id)))}>{m.phrases.next(m.topics.name[topicAfter(id)])}</a></p>
		</RoundEnd>
	{/if}
</div>

{#if !offline && (!round || over)}<FeatureList end="prose" />{/if}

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

	.place {
		color: var(--on-page);
		font-size: var(--text-sm);
	}

	.lead {
		margin-top: 0.3rem;
		color: var(--on-page);
	}

	p a {
		display: inline-block;
		min-height: 1.5rem;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 0.2em;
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
