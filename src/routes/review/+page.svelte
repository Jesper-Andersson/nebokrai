<!-- Flashcards. The words come from the saved list and from decks of common
     words; when each is shown is worked out in the browser by FSRS-6
     (src/lib/review/fsrs.ts) and kept by review.svelte.ts, in this browser and,
     signed in, in the account. A card shows the word; the answer is the same
     content as the Anki export, from /api/words/cards. Two answers only:
     "Again" and "Good". The card lies on a pile: answered, it leaves to the
     left for "Again" and to the right for "Good", and the next one comes up.
     A finger can send it there by swiping; the keys are Anki's. Under the
     decks, a calendar of the reviews done each day, with the streak.
     A round is 20 answers, then a stop where the visitor goes on or leaves:
     a long pile is cleared in short sittings. While more than 50 cards are
     due, new words wait, unless they are asked for (review/cards.ts).
     A bar over the card fills by one with each answer, a tick shows for
     "Good", and the round ends with how many words were remembered and the
     ones missed. A new word is shown with its meaning before it is asked
     (all the user's picks, 2026-12-17: 1B, 2C, 3A, 4A).
     A tick on a deck says where new words come from; every word started
     comes back for review whichever decks are ticked, unless its deck is
     paused (decks.ts). One list of saved words (saved.ts) can be chosen in
     place of all of them; and /review?list=<id>, where the Saved page's
     Practise button leads from a list, practises that list alone for the
     visit without changing the decks.
     A word that has held for a week is answered by typing instead (RecallCard.svelte):
     its meaning is shown, the Ukrainian word typed, then its form in the
     card's sentence; the answer it suggests comes first. The visitor can
     switch typing off under the decks.
     Where the dictionary has a recording, a new word is heard as it appears,
     and every other time a word known for three weeks is asked by its sound
     alone (review/sound.ts). The sound is switched off under the decks or by
     the loudspeaker over the card; "Can't listen now" does it for the round. -->
<script lang="ts">
	import { ANKI_DECKS } from '#lib/anki-decks.ts';
	import { linkTo } from '#lib/link.ts';
	import FeatureList from '#lib/learn/FeatureList.svelte';
	import { LearnDay } from '#lib/learn/today.svelte.ts';
	import { taskText } from '#lib/learn/today-text.ts';
	import { nextTask } from '#lib/learn/today.ts';
	import { DropdownMenu, RadioGroup, Switch } from 'bits-ui';
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import GlossWord from '#lib/GlossWord.svelte';
	import Grammar from '#lib/Grammar.svelte';
	import Headword from '#lib/Headword.svelte';
	import Icon from '#lib/Icon.svelte';
	import KeptNote from '#lib/KeptNote.svelte';
	import { COMMON_PER_PAGE, COMMON_WORDS, commonPath } from '#lib/browse.ts';
	import MeaningPicker from '#lib/MeaningPicker.svelte';
	import PageMeta from '#lib/PageMeta.svelte';
	import PaceEstimate from '#lib/PaceEstimate.svelte';
	import RecallCard from '#lib/RecallCard.svelte';
	import MetIn from '#lib/MetIn.svelte';
	import Sentence from '#lib/Sentence.svelte';
	import ReviewHeatmap from '#lib/ReviewHeatmap.svelte';
	import ReviewHelp from '#lib/ReviewHelp.svelte';
	import ReviewKeys from '#lib/ReviewKeys.svelte';
	import { sendFinished } from '#lib/hit.ts';
	import ForgetNote from '#lib/review/ForgetNote.svelte';
	import OfflineNote from '#lib/OfflineNote.svelte';
	import ReminderForm from '#lib/review/ReminderForm.svelte';
	import { WORTH_KEEPING, mayForget, thisBrowser } from '#lib/review/forget.ts';
	import { askToKeep } from '#lib/keep-page.ts';
	import { standsFor } from '#lib/offline.ts';
	import { KEEP_PAGE, OFFLINE_REVIEW } from '#lib/review/offline.ts';
	import { keepCards, keptCards, wordsAhead } from '#lib/review/kept.ts';
	import { headwordLatin } from '#lib/latin.ts';
	import { askJson, posting } from '#lib/ask.ts';
	import { messagesFor, posLabel } from '#lib/i18n.ts';
	import { useRadio } from '#lib/radio.svelte.ts';
	import { stateOf } from '#lib/practice/round.ts';
	import { ROUND_KEY, roundPlace, type RoundPlace } from '#lib/review/resume.ts';
	import { ASK_AFTER, KIN_APART, NEW_HOLD, ROUND, answersLeft, newer, nextUp, plan, roundResult, span } from '#lib/review/cards.ts';
	import { keyOfDay, type DayCounts } from '#lib/review/days.ts';
	import { daysPerWeek, pace } from '#lib/review/pace.ts';
	import {
		ALL_COMMON_DECKS, COMMON_DECKS, DECK_IDS, PAST_DECKS, commonDecksFor, MAX_GOAL_DAYS, MAX_PLAN_LENGTH, NEW_PER_DAY, SAVED_DECK, cleanPlan, listDeck, listOfDeck,
		newWords, reviewEstimate, reviewWords, standingDecks, wordsOfDeck
	} from '#lib/review/decks.ts';
	import {
		AGAIN, GOOD, NEW, REVIEW, answer, dayNumber, newCard, type Grade, type ReviewCard
	} from '#lib/review/fsrs.ts';
	import {
		DEFAULT_KEYS, actionFor, bindable, isDefault, keyLabel, parseBindings, rebind, type Action
	} from '#lib/review/keys.ts';
	import { HARD_OFFER, hardWords } from '#lib/review/hard.ts';
	import { cardMeaning, cardMeanings } from '#lib/review/first-meanings.ts';
	import { suggested, typable, type Recalled } from '#lib/review/recall.ts';
	import { inTurn } from '#lib/review/turns.ts';
	import { askedByEar, wordPlayer } from '#lib/review/sound.ts';
	import { dueByDay, spread } from '#lib/review/spread.ts';
	import { useReview } from '#lib/review.svelte.ts';
	import { SUMMARY_MAX } from '#lib/saved.ts';
	import { isPointKey } from '#lib/practice/points.ts';
	import { fetchWordCards } from '#lib/word-cards.ts';
	import { useSaved } from '#lib/saved.svelte.ts';
	import { plain } from '#lib/search/normalize.ts';
	import { wordPath } from '#lib/search/slug.ts';
	import type { WordCard } from '#lib/search/word.ts';
	import { pressOnce } from '#lib/round-layout.ts';
	import { useSettings } from '#lib/settings.ts';
	import { useTellSilent } from '#lib/tell-silent.ts';
	import { UNDO_DELAY, useToasts } from '#lib/toasts.ts';
	import { WhenReady } from '#lib/when-ready.svelte.ts';

	const settings = useSettings();
	const saved = useSaved();
	const review = useReview();
	const radio = useRadio();
	const toaster = useToasts();
	let m = $derived(messagesFor(settings.lang));

	/** What each word's card shows. */
	let content = $state.raw(new Map<string, WordCard>());
	/** Words the dictionary no longer has: they are passed over. */
	let gone = $state.raw(new Set<string>());
	let failed = $state(false);
	/** The words asked for, each with the meaning it was asked with: one changed is asked for again. */
	const asked = new Set<string>();
	const askKey = (word: string) => `${word}\n${cardMeaning(word, saved) ?? ''}`;

	// Moved on by every answer, and by the clock while the page is open, so a
	// card on a learning step turns up when its minutes have passed.
	let now = $state(Date.now());

	let started = $state(false);
	let current = $state.raw<ReviewCard | null>(null);
	let flipped = $state(false);
	/** The answers of this round, in order: Undo takes back the last. */
	let given = $state.raw<{ word: string; good: boolean }[]>([]);
	let reviewed = $derived(given.length);
	let result = $derived(roundResult(given));
	/** This round stops after ROUND answers. With fewer cards than that to begin with, it runs until they are done. */
	let capped = $state(false);
	/** The round has had its answers, and there are cards left for another. */
	let roundOver = $state(false);
	/** New words were asked for, though there are cards enough due to keep them back. */
	let newAnyway = $state(false);
	/** The last answer, for Undo: the word, and its card as it was before. */
	let last = $state.raw<{ word: string; before: ReviewCard | null } | null>(null);
	/** The side the answered card is leaving by, while it leaves. */
	let leaving = $state<'left' | 'right' | null>(null);
	/** Counts the cards shown, so that each new one comes up afresh. */
	let shown = $state(0);
	/** The words of the cards shown last: a card's kin is kept away from them (nextUp). No state: nothing is drawn from it. */
	let recent: string[] = [];
	/**
	 * New words shown with their meaning and not yet asked, and the card (by
	 * `shown`) to ask each on. Nothing is stored for them: a word is a card
	 * once it is answered, so one left here is shown again another time.
	 */
	let met = $state.raw(new Map<string, number>());
	/** The card on show is a new word being met, not asked. */
	let meeting = $derived(current?.state === NEW && !met.has(current.word));
	/** Counts the answers "Good", each of which shows a tick; 0 shows none. */
	let ticks = $state(0);
	const LEAVE_MS = 260;
	/** The most pieces the day's bar is cut into (dayPieces). */
	const DAY_PIECES = 12;

	// A screen reader is not told that a card has turned or another has come:
	// the button pressed goes, and the focus with it. So the answers' row keeps
	// the focus when it had it (the next primary button takes it), and the
	// page's live region says what changed on the card (`said`, below). Keys
	// pressed with nothing focused leave the focus where it was.
	/** The focus was on one of the answers when the card was turned or answered. */
	let refocus = false;
	const noteFocus = () => {
		refocus = document.activeElement instanceof Element && !!document.activeElement.closest('.answers');
	};
	/** Focuses a primary button that has just come in place of the one that had the focus. */
	const takeFocus = (node: HTMLElement) => {
		if (!refocus) return;
		refocus = false;
		node.focus({ preventScroll: true });
	};

	function turn() {
		noteFocus();
		flipped = true;
	}

	// Typing the answer: on for a word that has held for a week (typable,
	// review/recall.ts), where the card has what typing needs. Whether it is
	// on at all is kept in this browser only, like the keys.
	const TYPING_KEY = 'review-typing';
	let typingOn = $state(true);
	/** How the typed card went, once it has; the step it is on meanwhile. */
	let recalled = $state.raw<Recalled | null>(null);
	let recallStep = $state<'word' | 'form' | 'done'>('word');

	onMount(() => {
		try {
			typingOn = localStorage.getItem(TYPING_KEY) !== '0';
		} catch {
			// storage blocked: typing stays on
		}
	});

	function setTyping(on: boolean) {
		typingOn = on;
		try {
			if (on) localStorage.removeItem(TYPING_KEY);
			else localStorage.setItem(TYPING_KEY, '0');
		} catch {
			// storage blocked: the choice lasts until the page is closed
		}
	}

	// The sound: whether words play by themselves and are asked by ear. Kept
	// in this browser only, as a phone on a bus and a laptop at home differ.
	const SOUND_KEY = 'review-sound';
	let soundKept = $state(true);
	/** "Can't listen now": quiet until the round is stopped, whatever is kept. */
	let hushed = $state(false);
	let soundOn = $derived(soundKept && !hushed);
	/**
	 * The card on show may be asked by ear. Settled as it comes up: sound
	 * switched on over a word already seen must not hide it again, and
	 * switched off after the answer must not ask for it a second time, typed.
	 */
	let hearing = $state(false);
	/** The radio may be playing: it is turned down while a word sounds. */
	const player = wordPlayer(() => radio.duck());

	onMount(() => {
		try {
			soundKept = localStorage.getItem(SOUND_KEY) !== '0';
		} catch {
			// storage blocked: the sound stays on
		}
		return () => player.stop();
	});

	/** Quiet from now on: a card asked by ear and not yet answered shows its word instead. */
	function quiet() {
		player.stop();
		if (!flipped) hearing = false;
	}

	function setSound(on: boolean) {
		soundKept = on;
		hushed = false;
		if (!on) quiet();
		try {
			if (on) localStorage.removeItem(SOUND_KEY);
			else localStorage.setItem(SOUND_KEY, '0');
		} catch {
			// storage blocked: the choice lasts until the page is closed
		}
	}

	function hush() {
		noteFocus();
		hushed = true;
		quiet();
	}

	/** The account's cards and choices are here too, or there is no account. */
	let loaded = $state(false);
	/**
	 * A round may begin: they are here, or long enough was waited for. Begun
	 * before them, on a phone just after the laptop, it asked for the words
	 * learnt there as new, and the answers set their cards back (2026-12-25).
	 */
	let settled = $state(false);
	const SETTLE_MS = 3000;
	onMount(() => {
		void review.load().finally(() => (loaded = settled = true));
		const waited = setTimeout(() => (settled ||= review.hasCopy), SETTLE_MS);
		// All of them, switched on or not: the list of decks says how far each has got.
		review.fetchDecks(COMMON_DECKS.map((deck) => deck.id));
		const tick = setInterval(() => (now = Date.now()), 20_000);
		return () => {
			clearInterval(tick);
			clearTimeout(waited);
		};
	});

	let savedWords = $derived(saved.items.map((item) => item.word));
	const wordsOf = (deck: string): string[] => wordsOfDeck(deck, savedWords, saved.lists, review.common);

	// Saved words first, newest first: they are the ones the visitor asked for.
	// Every choice of deck there is: the saved words, each list of them, the common words.
	/** The decks of common words this learner is offered: those past 2,000 once they are near. */
	let commonDecks = $derived(commonDecksFor(review.settings, review.start));
	/** Whether the words of all of them have come. */
	let commonHere = $derived(commonDecks.every((deck) => review.common.has(deck.id)));
	let decks = $derived([
		SAVED_DECK, ...saved.lists.map((list) => listDeck(list.id)), ...commonDecks.map((deck) => deck.id as string)
	]);
	const deckName = (deck: string) =>
		saved.lists.find((list) => list.id === listOfDeck(deck))?.name ?? m.review.deck[deck] ?? deck;
	/** The saved words new ones come from: "saved" for all, a list's deck for that list, null when not ticked. */
	let savedScope = $derived(
		standingDecks(review.settings.decks, saved.lists).find((deck) => deck === SAVED_DECK || (listOfDeck(deck) !== null && decks.includes(deck)))
			?? null);
	const isTicked = (deck: string) => (deck === SAVED_DECK ? savedScope !== null : review.settings.decks.includes(deck));
	const isPaused = (deck: string) => review.settings.paused.includes(deck);
	/** How far a deck has got, as /learn's bar counts it: known, learning (shaky ones too), and the rest. */
	function progressOf(words: string[]) {
		const pool = new Set(words);
		let known = 0;
		let learning = 0;
		for (const word of pool) {
			const state = stateOf(review.cards.get(word), now);
			if (state === 'known') known += 1;
			else if (state !== 'new') learning += 1;
		}
		return { known, learning, left: pool.size - known - learning, total: pool.size };
	}
	/** A share of a bar in per cent; a single word still shows as a sliver. */
	const share = (n: number, total: number) => (total ? Math.max(n ? 1.5 : 0, (n / total) * 100) : 0);

	/** Where a deck's words can be read: the Saved page, or the page of /common-words it starts on. */
	function wordsHref(deck: string): string | null {
		if (deck === SAVED_DECK) return '/saved';
		const common = ALL_COMMON_DECKS.find((d) => d.id === deck);
		return common && common.to <= COMMON_WORDS ? commonPath(Math.floor((common.from - 1) / COMMON_PER_PAGE) + 1) : null;
	}

	// The one deck this visit is for, if it is one there is: /review?list=<id>
	// for one of the visitor's lists, /review?deck=<id> for any deck (the chips
	// on /learn: saved, common-500, list:<id>). Switched on or not.
	let only = $derived.by(() => {
		const params = page.url.searchParams;
		const list = params.get('list');
		const deck = list ? listDeck(list) : params.get('deck');
		return deck && decks.includes(deck) ? deck : null;
	});

	/** On /review/offline: what the kept cards show. Only their words are practised there, and nothing is ready before they are read. */
	let kept = $state.raw<Map<string, WordCard> | null>(null);
	const here = (word: string) => !gone.has(word) && (!review.offline || !!kept?.has(word));
	onMount(() => {
		if (review.offline) void keptCards().then((cards) => (kept = cards));
	});

	// Reviews from every deck not paused, new words from the decks ticked;
	// one deck practised alone gives both.
	let words = $derived(
		(only ? wordsOf(only) : reviewWords(review.settings, savedWords, saved.lists, review.common)).filter(here));
	/**
	 * One deck's new words in the order they are met from all of them: the ones to
	 * say first, and from where the placement test starts. The deck as it stands
	 * when the test is past the whole of it, and it was opened all the same.
	 */
	const newOf = (deck: string): string[] => {
		const from = newWords({ decks: [deck], paused: [] }, savedWords, saved.lists, review.common, review.start);
		return from.length ? from : wordsOf(deck);
	};
	let newFrom = $derived(
		(only ? newOf(only) : newWords(review.settings, savedWords, saved.lists, review.common, review.start)).filter(here));
	// /review?start=5, from today's list on /learn: a first sitting of five new
	// words, whatever the day's number is. Without it the number stands again.
	let few = $derived(Number(page.url.searchParams.get('start')) || Infinity);
	/** Without a connection, and none of these decks' words are kept: the page said that the cards "still work" over a round of none. */
	let nothingKept = $derived(review.offline && kept !== null && !words.length && !newFrom.length);
	let today = $derived(
		plan(review.cards, words, Math.min(review.settings.new_per_day, few), now, newFrom, !newAnyway, review.related));
	let estimate = $derived(reviewEstimate(review.settings.new_per_day));

	// Your pace: how often the visitor has practised lately, and where the
	// number of new words a day takes them through the common words. Only once
	// all the decks of them are here: with one missing the order is wrong. The
	// words before the placement test's start count as begun: a learner started
	// at 2,001 was shown the months it would take them to reach 500.
	let practice = $derived(daysPerWeek(review.days, dayNumber(now), review.settings.goal_days));
	let paceNow = $derived.by(() => {
		if (!commonHere) return null;
		const common = commonDecks.flatMap((deck) => review.common.get(deck.id) ?? []);
		const had = new Set(common.slice(0, review.start - 1));
		const queue = newWords(review.settings, savedWords, saved.lists, review.common, review.start);
		return pace(queue, common, (word) => had.has(word) || review.cards.has(word), review.settings.new_per_day, practice.perWeek, now);
	});
	/** On a phone, whether the goal, plan and typing are unfolded */
	let habitOpen = $state(false);
	// /review#weekly-goal, where /learn's cog and "Set a weekly goal" lead:
	// the goal is inside the fold, so the fold opens and the goal is shown
	onMount(() => {
		if (location.hash !== '#weekly-goal') return;
		habitOpen = true;
		requestAnimationFrame(() => document.getElementById('weekly-goal')?.scrollIntoView({ block: 'center' }));
	});
	let left = $derived(today.learning.length + today.due.length + today.fresh.length);
	/** The cards still to come in this round, for the pile under the one on show. */
	let inRound = $derived(capped ? Math.min(left, ROUND - reviewed) : left);
	/** What the bar over the card counts to: a short round grows when a card has to come back in it. */
	let roundSize = $derived(capped ? ROUND : reviewed + answersLeft(today));
	/**
	 * The round Start leads to: how many cards, and the minutes at ten seconds an answer (as reviewEstimate has it).
	 * Its own minutes: until 2026-12-22 "Next: 20 cards" stood over "about 25 minutes", which were for all 150.
	 */
	let nextRound = $derived(Math.min(left, ROUND));
	let nextMinutes = $derived(Math.max(1, Math.round((left >= ROUND ? ROUND : answersLeft(today)) / 6)));
	/** Words forgotten again and again, for an extra round (/review/hard). Not offline, where it does not open, nor over one deck alone: it is from them all. */
	let hard = $derived(review.offline || only || !commonHere ? 0 : hardWords(review.cards, words, now).length);
	// On a device new to the account they are waited for, however slow the line:
	// every word would be a new one here, and answered as that it lost the
	// schedule it had in the account
	let waiting = $derived(review.ready && !review.hasCopy);
	/** The account did not answer. Tried again when the connection is back, or by hand. */
	let notFetched = $derived(waiting && loaded);
	async function fetchAgain() {
		loaded = false;
		await review.sync();
		loaded = true;
	}
	/** Nothing of the account's is here, and nothing has been saved since: it is all there still. */
	let away = $derived(review.away && !saved.items.length);
	let ready = $derived(review.ready && !waiting && saved.ready && (!review.offline || kept !== null));
	/** The cards of these decks answered today, here or on another device once synced: what is done of the day. */
	let doneToday = $derived.by(() => {
		const day = dayNumber(now);
		let n = 0;
		for (const word of new Set(words)) {
			const card = review.cards.get(word);
			if (card && card.last_review > 0 && dayNumber(card.last_review) === day) n += 1;
		}
		return n;
	});
	/**
	 * The day in pieces of a round each, how full each is, from 0 to 1: the
	 * rounds read as a count, and the one under way fills as it goes. Past
	 * DAY_PIECES rounds a piece stands for more than one, or a long day's
	 * pieces would be too thin to see on a phone.
	 */
	let dayPieces = $derived.by(() => {
		const total = doneToday + left;
		if (!total) return [];
		const n = Math.min(DAY_PIECES, Math.ceil(total / ROUND));
		const size = total / n;
		return Array.from({ length: n }, (_, i) => Math.min(1, Math.max(0, (doneToday - i * size) / size)));
	});
	let info = $derived.by(() => {
		const found = current && content.get(current.word);
		return found ? inTurn(found, current) : undefined;
	});
	// An entry can give the same meaning for several senses (вони: "they" three
	// times over): on a card it is said once.
	let glosses = $derived([...new Set(info?.glosses)]);
	/** How many words fall due on each day: an answered card goes to a quiet one (review/spread.ts). */
	let load = $derived(dueByDay(review.cards.values()));
	const answered = (card: ReviewCard, grade: Grade, at: number) => spread(card, answer(card, grade, at), at, load);
	/** When the card would come back after each answer, as it will be stored */
	let ahead = $derived(current ? { again: answered(current, AGAIN, now).due, good: answered(current, GOOD, now).due } : null);
	let canUndo = $derived(last !== null && review.canUndo(last.word));
	/** The card's word is heard, and shown only with the answer. */
	let byEar = $derived(hearing && !!info?.audio_url && askedByEar(current));
	let typing = $derived(typingOn && !byEar && typable(current) && !!info?.recall);
	/** The words loaded for today, to offer beside a word that is to be picked out from four. */
	let others = $derived([...content.values()]);
	/** The answer offered first: what the typing suggests, or Good as ever. */
	let suggestion = $derived(typing && recalled ? suggested(recalled) : 'good');

	// /review?start, where /learn's "first words" lead: the deck was switched
	// on there, and the first card comes up without a second button to find.
	// Once only: stopping the round must not start it again. The button there
	// says "Learn 5 new words", so they come however many cards are due.
	// ?start=today, from "Practise" on a list, a topic, a poem or a story, is the
	// Start button here: what is due first, and new words only as the day allows.
	const asStart = page.url.searchParams.get('start') === 'today';
	let begin = page.url.searchParams.has('start');

	// A round left for another page, "Open in the dictionary" above all, is
	// gone on with on coming back (review/resume.ts). It waits for the cards
	// and the decks: until the card that was on show is among today's, or every
	// deck has come and it is not.
	let pending = $state.raw<RoundPlace | null>(null);
	let who: string | null = null;
	onMount(() => {
		review.peek();
		// Not the page's user: the copy kept for offline has none, and a round goes on there
		who = review.owner;
		try {
			pending = roundPlace(sessionStorage.getItem(ROUND_KEY), Date.now(), page.url.search, who);
			if (!pending) sessionStorage.removeItem(ROUND_KEY);
		} catch {
			// storage blocked: the round starts anew, as it always did
		}
		// The round was begun by that address once; it is not begun a second time over itself
		if (pending) begin = false;
	});
	/** The card of a word that is among today's, as it stands now. */
	function cardToday(word: string | null): ReviewCard | null {
		if (!word) return null;
		return today.learning.find((card) => card.word === word) ?? today.due.find((card) => card.word === word)
			?? (today.fresh.includes(word) ? newCard(word, now) : null);
	}
	$effect(() => {
		if (!pending || started || !ready || !settled) return;
		const place = pending;
		const decksHere = commonHere;
		if (!untrack(() => { newAnyway = place.newAnyway; return cardToday(place.word); }) && !(decksHere && left)) {
			// Nothing of it is left once the decks are all here: the start screen stays
			if (decksHere) pending = null;
			return;
		}
		pending = null;
		untrack(() => resume(place));
	});
	$effect(() => {
		if (!started) return;
		// Between rounds and at the day's end there is no place to keep
		const place: RoundPlace | null = current && {
			at: Date.now(), who, search: page.url.search, given, capped, newAnyway, shown, met: [...met], recent,
			word: current.word, flipped, hushed
		};
		try {
			if (place) sessionStorage.setItem(ROUND_KEY, JSON.stringify(place));
			else sessionStorage.removeItem(ROUND_KEY);
		} catch {
			// storage blocked or full: the round is not kept
		}
	});
	// Every link to ?start switches on a deck as it is pressed. Opened in a new
	// tab, or pressed before the scripts have come (6 to 16 seconds on a slow
	// phone), it did not, and "First words" led a beginner to a page of settings
	// with nothing to start (2026-12-24). Only for one who has no card yet, and
	// after the account has answered: it may hold cards this browser does not.
	$effect(() => {
		if (!begin || asStart || only || review.offline || !ready || !loaded || !commonHere || day.wordCount) return;
		untrack(() => day.startWords());
	});
	$effect(() => {
		if (!begin || !ready || !settled || !(left || (today.held && !asStart)) || started) return;
		begin = false;
		untrack(asStart ? start : learnNew);
	});

	/** How many cards fall due on each of the days to come, for the calendar. */
	let forecast = $derived.by(() => {
		const today = dayNumber(now);
		const due: DayCounts = {};
		for (const word of new Set(words)) {
			const card = review.cards.get(word);
			if (!card || card.state !== REVIEW) continue;
			const day = dayNumber(card.due);
			if (day > today) due[keyOfDay(day)] = (due[keyOfDay(day)] ?? 0) + 1;
		}
		return due;
	});

	// What today's list on /learn has after the cards, to go on to from the round's end
	const day = new LearnDay(review, saved);
	onMount(() => day.load(page.data.user?.id ?? null));
	let onward = $derived.by(() => {
		// After a round of one deck there may be cards due in the others
		const task = nextTask(day.tasks.filter((task) => task.kind !== 'words' || (only !== null && task.due > 0)));
		return task && taskText(m, task, day.about);
	});

	/** When the next card in the decks falls due, once today's are done. */
	let nextDue = $derived.by(() => {
		let soonest = Infinity;
		for (const word of words) soonest = Math.min(soonest, review.cards.get(word)?.due ?? Infinity);
		return soonest;
	});

	// Ask for what today's cards show, a few hundred at a time.
	$effect(() => {
		if (!started) return;
		// The card on show too: just answered, or with its meaning changed on its back
		const coming = [...today.learning, ...today.due].map((card) => card.word).concat(today.fresh, current?.word ?? []);
		const missing = [...new Set(coming)].filter((word) => !asked.has(askKey(word)));
		if (!missing.length) return;
		for (const word of missing) asked.add(askKey(word));
		void fetchContent(missing);
	});

	// Every word begun, wherever it came from, as an Anki deck with its
	// schedule: the Saved page can only give the words saved there, and most
	// learners' cards are of the common words.
	let begunWords = $derived([...review.cards.keys()].filter((word) => !isPointKey(word)));
	let takingOut = $state(false);
	/** How many cards were in the deck just downloaded. */
	let tookOut = $state<number | null>(null);

	async function takeToAnki() {
		if (takingOut) return;
		takingOut = true;
		tookOut = null;
		try {
			const [{ downloadAnkiDeck }] = await Promise.all([import('#lib/anki-download.ts'), review.load()]);
			// The first exchange with the account failed: asked once more
			if (!review.hasCopy) await review.sync();
			if (!review.hasCopy) throw new Error('no progress yet');
			// The order they were begun in
			const words = [...begunWords].sort((a, b) => review.cards.get(a)!.added_at - review.cards.get(b)!.added_at);
			const cards = await fetchWordCards(words, (part) => cardMeanings(part, saved));
			const found = words.flatMap((word) => cards.get(word) ?? []);
			if (!found.length) throw new Error('nothing to export');
			await downloadAnkiDeck('nebokrai-flashcards', found, review.cards, (pos) => posLabel(m, pos));
			tookOut = found.length;
		} catch {
			toaster.addToast({ data: { title: m.export.failed } });
		} finally {
			takingOut = false;
		}
	}

	async function askCards(words: string[]): Promise<WordCard[]> {
		// With a limit: on a line that brings nothing, the kept cards take over
		return (await askJson<{ words: WordCard[] }>('/api/words/cards', posting({ words, recall: true, meanings: cardMeanings(words, saved), places: saved.placesOf(words) }))).words;
	}

	async function fetchContent(wanted: string[]) {
		// Every word of the page without a connection is a kept one
		if (review.offline) {
			content = new Map([...content, ...(kept ?? [])]);
			return;
		}
		try {
			for (let i = 0; i < wanted.length; i += SUMMARY_MAX) {
				const batch = wanted.slice(i, i + SUMMARY_MAX);
				const found = await askCards(batch);
				content = new Map([...content, ...found.map((card) => [card.word, card] as const)]);
				const has = new Set(found.map((card) => card.word));
				const lost = batch.filter((word) => !has.has(word));
				if (lost.length) gone = new Set([...gone, ...lost]);
				// The card on show is one of them: move on from it.
				if (current && gone.has(current.word)) advance();
			}
		} catch {
			// The connection may have gone since the page was opened: what is kept will do for the words it has.
			const have = await keptCards();
			content = new Map([...wanted.flatMap((word) => (have.has(word) ? [[word, have.get(word)!] as const] : [])), ...content]);
			// Asked again by "Try again".
			for (const word of wanted) if (!content.has(word)) asked.delete(askKey(word));
			failed = wanted.some((word) => !content.has(word));
		}
	}

	// For a day without a connection: the coming cards and the page itself are
	// kept, for someone who has begun some. When the decks are here, from all of
	// them though this visit may be for one, and again when they change: until
	// 2026-12-22 it was once a visit, and a deck ticked just before the train
	// left had no cards on it.
	let begun = $derived(review.cards.size > 0);
	let keeping: Promise<void> = Promise.resolve();
	$effect(() => {
		if (review.offline || !ready || !begun) return;
		if (!commonHere) return;
		const all = reviewWords(review.settings, savedWords, saved.lists, review.common);
		const fresh = newWords(review.settings, savedWords, saved.lists, review.common, review.start);
		const { new_per_day } = review.settings;
		// A moment later, so that three decks ticked in a row are one request. The
		// cards are read then, and not followed: each answer would ask again.
		const timer = setTimeout(() => {
			const ahead = wordsAhead(review.cards, all, fresh, new_per_day, Date.now(), review.related);
			// One after another, or the slower of two would write over the later choice.
			// Nothing is said when it fails: the next visit tries again
			keeping = keeping
				.then(() => keepCards(ahead, askCards, Date.now(), (word) => cardMeaning(word, saved), (word) => saved.placeOf(word)))
				.then(() => askToKeep(KEEP_PAGE)).catch(() => {});
		}, 500);
		return () => clearTimeout(timer);
	});

	/** Signed out, with cards enough to miss, in a browser that may delete them (review/forget.ts). */
	let atRisk = $state(false);
	onMount(() => {
		atRisk = !!page.data.providers?.length && !review.offline && mayForget(thisBrowser());
	});
	let warn = $derived(
		atRisk && ready && !saved.signedIn && Math.max(review.cards.size, savedWords.length) >= WORTH_KEEPING);

	/** A card has come up: its word to the front, with nothing answered or heard yet. */
	function comeUp() {
		player.stop();
		flipped = false;
		recalled = null;
		recallStep = 'word';
		leaving = null;
		hearing = soundOn;
		shown += 1;
	}

	// A new word is heard as it appears, and a word asked by ear as it is
	// asked: once for each card, when what it shows has come.
	let sounded = -1;
	$effect(() => {
		const url = info?.audio_url;
		if (!started || !url || !soundOn || sounded === shown || !(meeting || (byEar && !flipped))) return;
		sounded = shown;
		untrack(() => void play(url));
	});

	function advance() {
		now = Date.now();
		roundOver = capped && reviewed >= ROUND && left > 0;
		if (current) recent = [...recent.slice(1 - KIN_APART), current.word];
		day.now = now;
		current = roundOver ? null : nextUp(today, now, {
			newFirst: newAnyway && today.due.length > NEW_HOLD, met, turn: shown + 1,
			recent, kin: review.related.kin
		});
		comeUp();
	}

	// Which cards are due is not known before they are read, nor which words are
	// new before the decks have come, and the account may hold cards that this
	// browser does not. A round left halfway comes back by itself, and Start must
	// not begin a new one over it. So a press meanwhile waits: for the account's
	// cards as long as the round itself does (`settled`), for the decks not for
	// long, as they may not come at all.
	const DECKS_WAIT_MS = 4000;
	let counted = $derived(ready && loaded && (review.offline || commonHere));
	const whenReady = new WhenReady(() => !pending && settled && (counted || (ready && left > 0)), DECKS_WAIT_MS);
	/** No deck has a word in it and no card is begun. Only once counted: "First words" came and went while a learner's decks were on their way, and took the Start that was pressed with it. */
	let nothingBegun = $derived(counted && !newFrom.length && !words.some((word) => review.cards.has(word)));

	/** Decks that did not come are asked for again: the page asks by itself only once. */
	function pressStart() {
		if (!commonHere && !review.offline) review.fetchDecks(COMMON_DECKS.map((deck) => deck.id));
		whenReady.press('start', startAny);
	}

	/** Start, pressed perhaps before it was known what there is: for one who has nothing yet, it is the first words. */
	function startAny() {
		// The round left halfway came back, or ?start began one, while the press waited
		if (started) return;
		if (!settled || waiting) {
			// Waited long enough for the decks, but the account's cards are not here
			// yet. Once it did not answer, "Try again" stands where Start was.
			if (!notFetched) whenReady.press('start', startAny);
			return;
		}
		if (left) start();
		else if (nothingBegun && !only && !review.offline && review.start < PAST_DECKS) void firstWords();
	}

	function start() {
		// Start goes, as does "Another round" at a round's end: the card's first button takes their focus
		refocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body;
		started = true;
		pending = null;
		given = [];
		ticks = 0;
		capped = left >= ROUND;
		last = null;
		player.ready();
		advance();
	}

	// The card on show has been answered elsewhere, on another device or in
	// another tab: it is not asked again from where it stood before that.
	$effect(() => {
		const held = current && review.cards.get(current.word);
		if (!held || !current || leaving || !newer(held, current)) return;
		untrack(() => {
			drag = 0;
			pull = 0;
			advance();
		});
	});

	/** Go on with a round left for another page, on the card it was left at if that card is still to come. */
	function resume(place: RoundPlace) {
		started = true;
		given = place.given;
		ticks = 0;
		capped = place.capped;
		newAnyway = place.newAnyway;
		last = null;
		met = new Map(place.met);
		shown = place.shown;
		recent = place.recent;
		hushed = place.hushed;
		now = Date.now();
		const card = cardToday(place.word);
		if (!card) return advance();
		current = card;
		roundOver = false;
		comeUp();
		// A typed card is typed again: what was typed went with the page
		flipped = place.flipped && !typingOn;
	}

	/** Start with the new words that wait behind a long pile of reviews. */
	function learnNew() {
		newAnyway = true;
		start();
	}

	/** Nothing is ticked that has a word in it, and no card is begun: the first cards, with their deck switched on. */
	async function firstWords() {
		await review.load();
		if (waiting) return;
		day.startWords();
		if (left && !started) learnNew();
	}

	function stop() {
		started = false;
		pending = null;
		try {
			sessionStorage.removeItem(ROUND_KEY);
		} catch {
			// storage blocked: there was nothing kept
		}
		newAnyway = false;
		player.stop();
		hushed = false;
		met = new Map();
		changing = null;
		current = null;
		void review.sync();
	}

	function retry() {
		failed = false;
		now = Date.now(); // runs the effect that asks again
	}

	/** A new word has been looked at: it is asked a few cards on. */
	function gotIt() {
		if (!current || !meeting) return;
		noteFocus();
		met = new Map(met).set(current.word, shown + ASK_AFTER);
		advance();
	}

	/**
	 * An answer is sent with the next one, so that it can be undone until then.
	 * With no next one it goes after a while: the laptop left on in the middle
	 * of a round, the phone asked that card again (2026-12-25).
	 */
	const PAUSE_MS = 60_000;
	let sending: ReturnType<typeof setTimeout> | undefined;
	function sendAfter(ms: number) {
		clearTimeout(sending);
		sending = setTimeout(() => void review.flush(), ms);
	}
	onMount(() => () => {
		clearTimeout(sending);
		void review.flush();
	});

	function give(grade: Grade) {
		if (!current || !flipped || leaving) return;
		noteFocus();
		const card = current;
		last = { word: card.word, before: review.cards.get(card.word) ?? null };
		review.record(answered(card, grade, Date.now()));
		sendAfter(PAUSE_MS);
		given = [...given, { word: card.word, good: grade === GOOD }];
		if (grade === GOOD) ticks += 1;
		// The card is seen off before the next one is shown, unless the
		// visitor's system asks for no motion.
		leaving = grade === AGAIN ? 'left' : 'right';
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		setTimeout(() => {
			// Undone or stopped in the meantime: the card on show is no longer this one.
			if (current !== card) return;
			advance();
			// The last answer of a round, or of the day, has no next answer to
			// send it along. It goes when the time for Undo is over, or when the
			// page is left: sent at once, it took Undo away with it.
			if (!current) {
				sendAfter(UNDO_DELAY);
				sendFinished('review');
			}
		}, still ? 0 : LEAVE_MS);
	}

	function undo() {
		if (!last || !review.canUndo(last.word)) return;
		noteFocus();
		review.undo(last.word, last.before);
		clearTimeout(sending);
		given = given.slice(0, -1);
		ticks = 0;
		roundOver = false;
		now = Date.now();
		current = last.before ?? newCard(last.word, now);
		comeUp();
		last = null;
		toaster.addToast({ data: { title: m.review.undone } });
	}

	// A finger on the card: a tap turns it, and once the answer shows, a swipe
	// answers it, left for "Again" and right for "Good". The card follows the
	// finger; let go past a quarter of its width and it leaves that way,
	// short of that it springs back. Up and down still scroll the page.
	/** How far the card has been dragged sideways, in pixels. */
	let drag = $state(0);
	/** How near the drag is to answering, from 0 to 1: the card's tint and mark grow with it. */
	let pull = $state(0);
	/** Which way the card is going: the way it is dragged, or the way an answer sends it. */
	const toward = $derived(leaving ?? (drag < 0 ? 'left' : drag > 0 ? 'right' : null));
	/** When a tap last turned the card (an event's timeStamp), and how long its clicks are kept from the answer. */
	let turnedAt = -Infinity;
	const TURN_GUARD_MS = 400;

	/** How far a card must be dragged for letting go to answer: a quarter of its width, at most 110px. */
	const reach = (node: HTMLElement) => Math.min(110, node.offsetWidth / 4);

	function swipe(node: HTMLElement) {
		let pointer = -1;
		let startX = 0;
		let startY = 0;
		let moved = false;
		const down = (event: PointerEvent) => {
			if (event.pointerType === 'mouse' || leaving) return;
			// The play button and the fields to type in keep their own touches. A
			// link does not: a swipe may start on one (a form in the grammar line,
			// "Open the word"), and a tap still opens it, since only a swipe moves.
			// Nor does a button that opens a little card, as every word of the
			// example is (GlossWord.svelte): it opens on the click a tap ends in.
			const keeps = 'button:not([data-popover-trigger]), input, textarea, select, label';
			if (event.target instanceof Element && event.target.closest(keeps)) return;
			pointer = event.pointerId;
			startX = event.clientX;
			startY = event.clientY;
			moved = false;
			// While the finger is down the phone must not start selecting the text
			// under it or open a link's long-press menu: either takes the touch
			// away from the card, and the swipe ends without an answer.
			node.dataset.touching = '';
		};
		const move = (event: PointerEvent) => {
			if (event.pointerId !== pointer || !flipped) return;
			const dx = event.clientX - startX;
			if (!moved) {
				// Not yet a swipe: a small wobble, or the start of a scroll.
				if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(event.clientY - startY)) return;
				moved = true;
				node.setPointerCapture(pointer);
			}
			drag = dx;
			pull = Math.min(1, Math.abs(dx) / reach(node));
		};
		const up = (event: PointerEvent) => {
			if (event.pointerId !== pointer) return;
			pointer = -1;
			delete node.dataset.touching;
			if (!moved) {
				// A card to type is turned by its answer, not by a tap
				if (!flipped && !typing && !meeting && Math.abs(event.clientX - startX) < 12 && Math.abs(event.clientY - startY) < 12) {
					refocus = false; // a tap moves no focus
					flipped = true;
					turnedAt = event.timeStamp;
				}
				return;
			}
			const far = Math.abs(drag) > reach(node);
			const grade = drag < 0 ? AGAIN : GOOD;
			drag = 0;
			pull = 0;
			// A swipe that began on a link must not open it when the finger lifts
			turnedAt = event.timeStamp;
			if (far) give(grade);
		};
		const cancel = () => {
			pointer = -1;
			drag = 0;
			pull = 0;
			delete node.dataset.touching;
		};
		// The tap that turns the card ends in a click, and by then the answer is
		// under the finger: the click would open its link or a word of the
		// example. It belongs to the turn, as does a second tap already on its
		// way, so neither reaches the answer.
		const click = (event: MouseEvent) => {
			if (event.timeStamp - turnedAt > TURN_GUARD_MS) return;
			event.preventDefault();
			event.stopPropagation();
		};
		node.addEventListener('click', click, true);
		node.addEventListener('pointerdown', down);
		node.addEventListener('pointermove', move);
		node.addEventListener('pointerup', up);
		node.addEventListener('pointercancel', cancel);
		return () => {
			node.removeEventListener('click', click, true);
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('pointermove', move);
			node.removeEventListener('pointerup', up);
			node.removeEventListener('pointercancel', cancel);
		};
	}

	/** A card that is asked by ear and cannot be heard, offline or its file gone, shows its word instead. */
	const tellSilent = useTellSilent();
	async function play(url: string, pressed = false) {
		const card = shown;
		const went = await player.play(url);
		if (went !== 'failed') return;
		if (card === shown && !flipped) hearing = false;
		// Its own playing says nothing: a round without a connection would say it at every card
		if (pressed) tellSilent('failed');
	}

	// The keys are Anki's (qt/aqt/reviewer.py) until the visitor changes them
	// (src/lib/review/keys.ts): Space shows the answer and then gives the
	// default one, 1 and 3 answer, R plays the sound again, U undoes. They are
	// kept in this browser only: a keyboard belongs to a machine, not an account.
	const KEYS_KEY = 'review-keys';
	let keys = $state.raw(DEFAULT_KEYS);
	/** The action whose key was clicked and now waits for the key to replace it. */
	let changing = $state<Action | null>(null);

	onMount(() => {
		try {
			keys = parseBindings(JSON.parse(localStorage.getItem(KEYS_KEY) ?? 'null'));
		} catch {
			// storage blocked, or not JSON: the usual keys
		}
	});

	function setKeys(next: typeof keys) {
		keys = next;
		try {
			if (isDefault(next)) localStorage.removeItem(KEYS_KEY);
			else localStorage.setItem(KEYS_KEY, JSON.stringify(next));
		} catch {
			// storage blocked: the keys last until the page is closed
		}
	}

	function onkeydown(event: KeyboardEvent) {
		if (!started) return;
		pressOnce(event);
		// A key is being chosen: this press is the choice, whatever it used to do.
		if (changing) {
			event.preventDefault();
			if (event.code === 'Escape') changing = null;
			else if (bindable(event.code)) {
				setKeys(rebind(keys, changing, event.code));
				changing = null;
				// The key cap clicked still has the focus, and would swallow Space.
				if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
			}
			return;
		}
		// Not while typing in the quick search or another field.
		if (event.target instanceof Element && event.target.closest('input, textarea, select, [role="dialog"], [role="menu"]')) return;
		const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
		// Ctrl+Z as everywhere else, whatever the keys are.
		const action = plain ? actionFor(keys, event.code) : !event.altKey && event.code === 'KeyZ' ? 'undo' : null;
		if (!action) return;
		// A focused button or link is pressed by Space and Enter itself. A word
		// of the example is focused by pressing it for its card (GlossWord.svelte),
		// so Enter still answers the card there; Space opens the word's card again.
		const pressable = event.target instanceof Element ? event.target.closest('button, a') : null;
		const glossWord = pressable?.classList.contains('ui-gloss-word') && event.code === 'Enter';
		if ((event.code === 'Space' || event.code === 'Enter') && pressable && !glossWord) return;

		// Undo works on the last screen too, where there is no card.
		if (action === 'undo') {
			if (!canUndo) return;
			event.preventDefault();
			return undo();
		}
		// A key held down is one press: it graded card after card as "Good"
		if (event.repeat) return event.preventDefault();
		// Between two rounds the key that shows the answer goes on to the next one
		if (roundOver && action === 'show') {
			event.preventDefault();
			return start();
		}
		if (!current || !info) return;
		event.preventDefault(); // Space would scroll the page, F5 reload it
		if (action === 'replay') {
			if (info.audio_url) play(info.audio_url, true);
		} else if (meeting) {
			if (action === 'show') gotIt();
		} else if (action === 'show') {
			// Typed, the answer it suggests; a card still to type is not shown before it is
			if (flipped) give(suggestion === 'again' ? AGAIN : GOOD);
			else if (!typing) turn();
		} else give(action === 'again' ? AGAIN : GOOD);
	}

	/** Tick or untick a deck. Saved words ticked again are all of them, whatever list was chosen before. */
	function tick(deck: string, on: boolean) {
		const rest = review.settings.decks.filter((id) => id !== deck && (deck !== SAVED_DECK || listOfDeck(id) === null));
		const chosen = on ? [...rest, deck] : rest;
		// In the order shown; this also lets go of lists that have been deleted.
		review.change({ decks: decks.filter((id) => chosen.includes(id)) });
		now = Date.now();
	}

	/** New words from all the saved words ("saved"), or from one list of them. */
	function chooseSaved(scope: string) {
		const rest = review.settings.decks.filter((id) => id !== SAVED_DECK && listOfDeck(id) === null);
		review.change({ decks: decks.filter((id) => id === scope || rest.includes(id)) });
		now = Date.now();
	}

	function pause(deck: string, on: boolean) {
		const chosen = on ? [...review.settings.paused, deck] : review.settings.paused.filter((id) => id !== deck);
		review.change({ paused: DECK_IDS.filter((id) => chosen.includes(id)) });
		now = Date.now();
	}

	const label = (ms: number) => {
		const { n, unit } = span(ms);
		return m.review.span[unit](n);
	};
</script>

<svelte:window {onkeydown} />

<PageMeta title="{m.pageTitle.review} · {m.meta.site}" description={m.meta.review} />

<div class="ui-page page" class:wide={!started} class:round={started && !!current}>
	<header>
		<h1 class="ui-title">{m.pageTitle.review}</h1>
		<ReviewHelp />
		{#if started && current}
			<!-- How far the round has got; a short one, run until its cards are done, says how many are left -->
			<span class="ui-badge" title={capped ? m.review.left(left) : undefined}>
				{capped ? m.review.ofTotal(reviewed, ROUND) : m.review.left(left)}
			</span>
			<!-- Always there, so that Stop does not move when it comes and goes -->
			<span class="session">
				<button
					type="button"
					class="ui-icon-btn"
					aria-pressed={soundOn}
					aria-label={m.review.sound.label}
					title={soundOn ? m.review.habit.soundOn : m.review.habit.soundOff}
					onclick={(event) => {
						setSound(!soundOn);
						// Clicked, not pressed by a key: it would keep the focus and take the Space meant for the card
						if (event.detail) event.currentTarget.blur();
					}}
				>
					<Icon name={soundOn ? 'speaker' : 'speaker-off'} />
				</button>
				<button type="button" class="ui-btn" disabled={!canUndo} onclick={undo}>{m.review.undo}</button>
				<button type="button" class="ui-btn" onclick={stop}>{m.review.end}</button>
			</span>
		{/if}
	</header>

	{#if review.offline}
		<OfflineNote
			icon="cards" busy={started} back={linkTo(standsFor(page.url, OFFLINE_REVIEW))}
			works={nothingKept ? m.review.offline.none : `${m.review.offline.works} ${saved.signedIn ? m.review.offline.later : m.review.offline.here}`}
			link={saved.signedIn ? m.review.offline.send : m.review.offline.open}
		/>
	{/if}

	{#if !started}
		{#if warn}<ForgetNote />{/if}
		<!-- Before the decks, all at nought, are taken for the cards being gone -->
		{#if away && !review.offline}<section class="ui-card away"><KeptNote /></section>{/if}
		<!-- Before a round: the decks; Today and the pace; the settings, folded,
		     and the calendar. One column on a phone, two or three wider. -->
		<div class="setup">
			<div class="column one">
				<!-- /review#decks is where /learn's "Manage decks" leads -->
				<section class="ui-card options" id="decks">
					<h2 class="ui-label" id="new-from">{m.review.newFrom}</h2>
					<!-- Where the placement test moved the start of the common words, and the test to take or take again -->
					<p class="placement-note">
						{#if review.start > 1}
							<span title={m.path.startingNote}>{m.path.startingFrom(review.start.toLocaleString(settings.lang === 'uk' ? 'uk' : 'en'))}</span> ·
							<a href={linkTo('/placement')}>{m.path.retakeTest}</a>
						{:else}
							{m.path.newcomerAsk} <a href={linkTo('/placement')}>{m.path.takeTest}</a>
						{/if}
					</p>
				<!-- A deck as a row: its tick, its name, a few of its words, how far it has got, and a menu -->
				{#snippet deckRow(deck: string)}
					{@const all = wordsOf(deck)}
					{@const begun = all.filter((word) => review.cards.has(word)).length}
					{@const progress = progressOf(all)}
					{@const paused = isPaused(deck)}
					{@const href = wordsHref(deck)}
					<li>
						<!-- A paused deck gives no new words; its tick is kept for when it is resumed -->
						<input
							type="checkbox"
							id="deck-{deck}"
							checked={isTicked(deck) && !paused}
							disabled={paused}
							onchange={(event) => tick(deck, event.currentTarget.checked)}
						/>
						<div class="about">
							<span class="title">
								<label for="deck-{deck}" class:paused>{m.review.row[deck] ?? deckName(deck)}</label>
								{#if paused}<span class="ui-badge">{m.review.paused}</span>{/if}
								<!-- A few of its words, so that a step reads as a level: не, я, в… -->
								{#if deck !== SAVED_DECK && all.length}<small lang="uk">{all.slice(0, 3).join(', ')}…</small>{/if}
							</span>
							<span class="line">
								{#if deck === SAVED_DECK ? saved.ready : review.common.has(deck)}
									<span class="bar" aria-hidden="true">
										<i class="known" style:width="{share(progress.known, progress.total)}%"></i>
										<i class="learning" style:width="{share(progress.learning, progress.total)}%"></i>
									</span>
									<span
										class="amount"
										title={progress.known || progress.learning
											? [m.review.known(progress.known), m.review.learningCount(progress.learning), m.review.toGo(progress.left)].join(' · ')
											: m.review.notStarted}
									>
										{m.review.ofTotal(progress.known + progress.learning, progress.total)}
									</span>
								{/if}
								{#if paused}
									<button type="button" class="resume" onclick={() => pause(deck, false)}>
										{m.review.resumeShort}
									</button>
								{/if}
							</span>
							<!-- Which saved words: all, or one list. Only worth asking when there are lists. -->
							{#if deck === SAVED_DECK && savedScope && !paused && saved.lists.length}
								<DropdownMenu.Root>
									<DropdownMenu.Trigger class="ui-btn scope">
										{savedScope === SAVED_DECK ? m.review.savedScope.all : m.review.savedScope.list(deckName(savedScope))}
										<Icon name="chevron-down" size={14} />
									</DropdownMenu.Trigger>
									<DropdownMenu.Portal>
										<DropdownMenu.Content class="ui-popover ui-menu" align="start" sideOffset={6} collisionPadding={8}>
											<DropdownMenu.RadioGroup value={savedScope} onValueChange={chooseSaved}>
												<DropdownMenu.GroupHeading class="ui-menu-heading">
													{m.review.savedScope.heading}
												</DropdownMenu.GroupHeading>
												<DropdownMenu.RadioItem class="ui-menu-item" value={SAVED_DECK}>
													{m.review.savedScope.all}
													<span class="ui-menu-count">{savedWords.length}</span>
												</DropdownMenu.RadioItem>
												{#each saved.lists as list (list.id)}
													<DropdownMenu.RadioItem class="ui-menu-item" value={listDeck(list.id)}>
														{list.name}
														<span class="ui-menu-count">{list.words.length}</span>
													</DropdownMenu.RadioItem>
												{/each}
											</DropdownMenu.RadioGroup>
										</DropdownMenu.Content>
									</DropdownMenu.Portal>
								</DropdownMenu.Root>
							{/if}
						</div>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger class="ui-icon-btn more" aria-label={m.review.deckMenu(deckName(deck))} title={m.review.deckMenu(deckName(deck))}>
								<Icon name="more" size={18} />
							</DropdownMenu.Trigger>
							<DropdownMenu.Portal>
								<DropdownMenu.Content class="ui-popover ui-menu deck-menu" align="end" sideOffset={4} collisionPadding={8}>
									<DropdownMenu.Item class="ui-menu-item" onSelect={() => pause(deck, !paused)}>
										{paused ? m.review.resume : m.review.pause}
										{#if !paused}<span class="ui-menu-note">{m.review.pauseNote(begun)}</span>{/if}
									</DropdownMenu.Item>
									{#if href}
										<DropdownMenu.Item class="ui-menu-item">
											{#snippet child({ props })}
												<a {...props} href={linkTo(href)}>{m.review.showWords}</a>
											{/snippet}
										</DropdownMenu.Item>
									{/if}
								</DropdownMenu.Content>
							</DropdownMenu.Portal>
						</DropdownMenu.Root>
					</li>
				{/snippet}
					<ul class="decks" aria-labelledby="new-from">
						{@render deckRow(SAVED_DECK)}
					</ul>
					<h3 class="ui-label" id="common-words">{m.review.commonHeading}</h3>
					<ul class="decks" aria-labelledby="common-words">
						{#each commonDecks as deck (deck.id)}
							{@render deckRow(deck.id)}
						{/each}
					</ul>
					<!-- The colours of every bar above, said once -->
					<p class="legend">
						<span><i class="key known"></i>{m.review.keyKnown}</span>
						<span><i class="key learning"></i>{m.review.keyLearning}</span>
						<span>{m.review.newFromNote}</span>
					</p>
					<div>
						<div class="transfer">
							<a class="ui-btn" href={linkTo('/import?to=review')}>{m.review.imports.deck}</a>
							{#if begunWords.length && !review.offline}
								<button type="button" class="ui-btn" disabled={takingOut} onclick={takeToAnki}>
									{takingOut ? m.export.working : m.review.imports.takeOut}
								</button>
							{/if}
						</div>
						<!-- Here from the start: a status that comes along with its text is often not read out -->
						<div role="status">
							{#if tookOut}<p class="placement-note took-out">{m.review.imports.tookOut(tookOut)} {m.export.ankiDeckHint}</p>{/if}
						</div>
					</div>
					<!-- Last, and not a button: in five of six experiments students learned more
					     from cards they had made than from ready-made ones (Pan and others,
					     Journal of Applied Research in Memory and Cognition), so the words
					     a learner saves come first. Not without a connection, where it does not open -->
					{#if !review.offline}
						<p class="placement-note">{m.review.anki.use} <a href={ANKI_DECKS.commonWords}>{m.review.anki.deck}</a></p>
					{/if}
				</section>
			</div>

			<div class="column two">
				{#if nothingBegun}
					<!-- No deck has a word in it: three noughts over a Start that cannot be
					     pressed say nothing, so the way to begin is said in their place.
					     The decks to tick are the next thing down the page. -->
					<section class="ui-card today begin">
						<Icon name="cards" size={28} />
						{#if review.start >= PAST_DECKS}
							<p>{m.review.pastDecks}</p>
							<p><a href={linkTo('/read/your-text')}>{m.review.pastDecksText}</a></p>
						{:else if only || review.offline}
							<p>{m.review.noWords}</p>
						{:else}
							<p>{m.review.firstWords}</p>
							<button type="button" class="ui-btn ui-btn-primary" disabled={!commonHere} onclick={firstWords}>
								{m.learn.vocab.learnNew(day.fresh || review.settings.new_per_day)}
							</button>
						{/if}
						{#if only}
							<p class="muted">{m.review.onlyList(deckName(only))} <a href={linkTo('/review')}>{m.review.allDecks}</a></p>
						{/if}
					</section>
				{:else}
					<!-- What Start leads to: the next round, with the whole pile said
					     smaller. "300 to review" in large figures put people off. -->
					<section class="ui-card today" aria-busy={!ready}>
						<div role="status">
							{#if waiting}<p class="muted">{notFetched ? m.review.notFetched : m.review.fetching}</p>{/if}
						</div>
						{#if notFetched}<button type="button" class="ui-btn" onclick={fetchAgain}>{m.review.retry}</button>{/if}
						{#if !notFetched}<div class="next">
							<h2>{!counted && !left ? '–' : left ? m.review.nextRound(nextRound) : m.review.nothingToday}</h2>
							{#if ready && left}
								{#if doneToday || dayPieces.length > 1}{@render dayBar()}{/if}
								<p class="muted">
									{#if doneToday}
										{m.review.aboutMinutes(nextMinutes)} · {m.review.doneToday(doneToday, left)}
									{:else}
										{m.review.aboutMinutes(nextMinutes)}
										{#if left > nextRound}· {m.review.inAll(left)}{/if}
									{/if}
									{#if today.fresh.length}· {m.review.newAmong(today.fresh.length)}{/if}
								</p>
							{:else if ready && nextDue < Infinity && nextDue > now}
								<p class="muted">{m.review.next(label(nextDue - now))}</p>
							{/if}
						</div>
						<button type="button" class="ui-btn ui-btn-primary" disabled={counted && !left} aria-busy={whenReady.waiting !== null} onclick={pressStart}>
							{m.review.start}
						</button>{/if}
						{#if only}
							<p class="muted note">{m.review.onlyList(deckName(only))} <a href={linkTo('/review')}>{m.review.allDecks}</a></p>
						{/if}
						{#if ready && today.held}
							<p class="muted note">
								{m.review.held(today.held, NEW_HOLD)}
								<button type="button" class="resume" disabled={!settled} onclick={learnNew}>{m.review.learnNow}</button>
							</p>
						{/if}
						{@render hardOffer()}
					</section>
				{/if}

				<!-- The number of new words a day, and where it leads (review/pace.ts) -->
				<section class="ui-card options pace-card">
					<h2 class="ui-label">{m.review.pace.heading}</h2>
					<div class="setting">
						<span class="muted" id="new-per-day">{m.review.newPerDay}</span>
						<RadioGroup.Root
							class="ui-segmented"
							orientation="horizontal"
							aria-labelledby="new-per-day"
							value={String(review.settings.new_per_day)}
							onValueChange={(value) => review.change({ new_per_day: Number(value) })}
						>
							{#each NEW_PER_DAY as n (n)}
								<RadioGroup.Item class="ui-segment" value={String(n)}>{n}</RadioGroup.Item>
							{/each}
						</RadioGroup.Root>
					</div>
					{#if paceNow}
						<PaceEstimate
							pace={paceNow}
							newPerDay={review.settings.new_per_day}
							perWeek={practice.perWeek}
							basis={practice.basis}
							{now}
						/>
					{/if}
					<!-- What the choice will cost once the cards come back: from a simulation of the scheduler (decks.ts) -->
					<p class="muted hint">{m.review.goal.estimate(estimate.answers, estimate.minutes)}</p>
				</section>

			</div>

			<div class="column three">
				<!-- Settings changed once in a while fold away under a line that says
				     how they are set, at every width: the page then fits one screen -->
				<section class="ui-card options habit" class:open={habitOpen}>
					<!-- Said, not shown: a second label over "Weekly goal" only repeated it -->
					<h2 class="ui-sr-only">{m.review.habit.heading}</h2>
					<button
						type="button"
						class="fold"
						aria-expanded={habitOpen}
						aria-controls="habit"
						onclick={() => (habitOpen = !habitOpen)}
					>
						<span>
							<b>{m.review.habit.toggle}</b>
							<span class="muted">
								{review.settings.goal_days ? m.review.habit.days(review.settings.goal_days) : m.review.habit.noGoal}
								· {typingOn ? m.review.habit.typingOn : m.review.habit.typingOff}
								· {soundOn ? m.review.habit.soundOn : m.review.habit.soundOff}
							</span>
						</span>
						<Icon name="chevron-down" size={18} />
					</button>
					<div class="body" id="habit">
						<!-- The weekly goal and the if-then plan, shown on /learn (GoalCard) -->
						<h3 class="ui-label" id="weekly-goal">{m.review.goal.label}</h3>
						<RadioGroup.Root
							class="ui-segmented"
							orientation="horizontal"
							aria-labelledby="weekly-goal"
							value={String(review.settings.goal_days)}
							onValueChange={(value) => review.change({ goal_days: Number(value) })}
						>
							{#each Array.from({ length: MAX_GOAL_DAYS + 1 }, (_, i) => i) as n (n)}
								<RadioGroup.Item class="ui-segment" value={String(n)}>{n || m.review.goal.none}</RadioGroup.Item>
							{/each}
						</RadioGroup.Root>
						<p class="muted hint">{m.review.goal.hint}</p>

						<label class="ui-label" for="goal-plan">{m.review.goal.plan}</label>
						<input
							id="goal-plan"
							class="ui-field plan"
							type="text"
							maxlength={MAX_PLAN_LENGTH}
							autocomplete="off"
							placeholder={m.review.goal.planExample}
							value={review.settings.plan}
							onchange={(event) => review.change({ plan: cleanPlan(event.currentTarget.value) })}
						/>
						<p class="muted hint">{m.review.goal.planHint}</p>

						<ReminderForm goal={review.settings.goal_days} plan={review.settings.plan} />

						<h3 class="ui-label">{m.review.recall.heading}</h3>
						<div class="switched">
							<span class="name" id="typing">{m.review.recall.setting}</span>
							<span class="muted">{m.review.recall.settingNote}</span>
							<Switch.Root class="ui-switch" aria-labelledby="typing" checked={typingOn} onCheckedChange={setTyping}>
								<Switch.Thumb class="ui-switch-thumb" />
							</Switch.Root>
						</div>
						<div class="switched">
							<span class="name" id="sound">{m.review.sound.setting}</span>
							<span class="muted">{m.review.sound.settingNote}</span>
							<Switch.Root class="ui-switch" aria-labelledby="sound" checked={soundOn} onCheckedChange={setSound}>
								<Switch.Thumb class="ui-switch-thumb" />
							</Switch.Root>
						</div>
					</div>
				</section>

				<!-- The calendar comes with the first review: before it, every count on
				     it is nought and every square empty. Under the settings, the shortest column; near the end on a phone. -->
				{#if ready && (Object.keys(review.days).length || Object.keys(forecast).length)}
					<div class="heat">
						<ReviewHeatmap days={review.days} {forecast} today={dayNumber(now)} />
					</div>
				{/if}
				<!-- Offline, the note over the decks says where the answers go -->
				{#if !review.offline && !away}<div class="kept"><KeptNote /></div>{/if}
			</div>
		</div>
	{:else if current && info}
		<!-- The count in the badge, drawn: one part for each answer of a round,
		     and one line for a sitting too long for parts to be told apart -->
		<div class="progress" class:parts={roundSize <= ROUND} aria-hidden="true">
			{#if roundSize <= ROUND}
				{#each { length: roundSize }, i (i)}<i class:filled={i < reviewed}></i>{/each}
			{:else}
				<i class="filled" style:width="{(reviewed / roundSize) * 100}%"></i>
			{/if}
		</div>
		<div class="pile">
			{#if inRound > 2}<div class="ui-card under two"></div>{/if}
			{#if inRound > 1}<div class="ui-card under one"></div>{/if}
			{#key shown}
				<article
					class="ui-card card"
					class:dragged={drag !== 0}
					data-leaving={leaving}
					data-toward={toward ?? undefined}
					style:--pull={leaving ? 1 : pull}
					style:transform={drag ? `translateX(${drag}px) rotate(${drag / 30}deg)` : undefined}
					{@attach swipe}
				>
					{#if toward}
						<!-- Which answer the swipe gives: a tick for Good, Again's arrow -->
						<span class="mark" aria-hidden="true"><Icon name={toward === 'left' ? 'arrow-left' : 'check'} size={64} /></span>
					{/if}
					{#if meeting}<p class="ui-badge meet">{m.review.newWord}</p>{/if}
					{#if typing && info.recall}
						<RecallCard
							{info}
							recall={info.recall}
							{glosses}
							{others}
							bind:step={recallStep}
							ondone={(how) => {
								recalled = how;
								flipped = true;
							}}
							onplay={play}
							foot={otherMeaning}
						/>
					{:else if byEar && !flipped && info.audio_url}
						{@const url = info.audio_url}
						<!-- Asked by ear: the word is not shown, nor said to a screen reader -->
						<div class="ear">
							<button type="button" class="again-listen" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => play(url, true)}>
								<Icon name="speaker" size={40} />
							</button>
							<p>{m.review.sound.ask}</p>
						</div>
					{:else}
					<div class="front">
						<Headword text={info.headword} size="lg" tag="span" />
					</div>
					<!-- In the card's corner, not beside the word: beside it, the two were
					     centred together and the word stood left of the card's middle -->
					{#if info.audio_url}
						{@const url = info.audio_url}
						<button type="button" class="ui-icon-btn listen" aria-label={m.word.playRecording} title={m.word.playRecording} onclick={() => play(url, true)}>
							<Icon name="speaker" />
						</button>
					{/if}
					{#if flipped || meeting}
						<div class="back">
							<p class="grammar">
								<Grammar pos={info.pos} tags={info.tags} inline />
								<!-- As on the word's own page, by the same two settings: Latin
								     letters unless turned off, the phonetic alphabet only when
								     asked for. The card showed [ja] to everyone, which an
								     English reader says as "jah" -->
								{#if settings.roman === 'on' && headwordLatin(info.headword)}<span class="roman">{headwordLatin(info.headword)}</span>{/if}
								{#if settings.ipa === 'on' && info.ipa}<span class="ipa">{info.ipa}</span>{/if}
							</p>
							<ol class="glosses">
								{#each glosses as gloss, i (i)}<li lang="en">{gloss}</li>{/each}
							</ol>
							{#if info.example}
								<p class="example">
									<Sentence text={info.example.uk} own={new Set(info.recall?.forms ?? [plain(info.word)])} />
									<span class="muted" lang="en">{info.example.en}</span>
								</p>
							{/if}
							{#if info.met}<MetIn met={info.met} />{/if}
							{@render otherMeaning(info)}
							<a class="more" href={linkTo(wordPath(info.word))}>{m.review.openWord}</a>
						</div>
					{/if}
					{/if}
				</article>
			{/key}
			<!-- Outside the card, which is already on its way out -->
			{#key ticks}
				{#if ticks}<span class="tick" aria-hidden="true"><Icon name="check" size={28} /></span>{/if}
			{/key}
		</div>

		{#if meeting}
			<div class="answers">
				<button type="button" class="ui-btn ui-btn-primary show" onclick={gotIt} {@attach takeFocus}>{m.review.gotIt}</button>
			</div>
		{:else if flipped && ahead}
			<!-- Typed, the answer the typing suggests is the one in blue, and has
			     the focus, so Enter gives it; so it has when "Show answer" had it -->
			{@const first = (node: HTMLElement) => {
				if (typing) node.focus({ preventScroll: true });
				else takeFocus(node);
			}}
			<div class="answers">
				<button
					type="button"
					class="ui-btn answer again"
					class:ui-btn-primary={suggestion === 'again'}
					onclick={() => give(AGAIN)}
					{@attach suggestion === 'again' && first}
				>
					<span class="when">{m.review.backIn(label(ahead.again - now))}</span>
					<span class="what"><Icon name="arrow-left" size={16} />{m.review.again} <kbd class="ui-kbd">{keyLabel(keys.again)}</kbd></span>
				</button>
				<button
					type="button"
					class="ui-btn answer"
					class:ui-btn-primary={suggestion === 'good'}
					onclick={() => give(GOOD)}
					{@attach suggestion === 'good' && first}
				>
					<span class="when">{m.review.backIn(label(ahead.good - now))}</span>
					<span class="what">{m.review.good} <kbd class="ui-kbd">{keyLabel(keys.good)}</kbd><Icon name="arrow-right" size={16} /></span>
				</button>
			</div>
		{:else if typing}
			<!-- They answer the card's form (RecallCard.svelte); Enter in a field checks -->
			<div class="answers">
				<button type="submit" form="recall-answer" class="ui-btn" data-give-up>
					{recallStep === 'word' ? m.review.recall.dontKnow : m.review.show}
				</button>
				<button type="submit" form="recall-answer" class="ui-btn ui-btn-primary">
					{m.review.recall.check} <kbd class="ui-kbd">Enter</kbd>
				</button>
			</div>
		{:else}
			<div class="answers">
				{#if byEar}
					<button type="button" class="ui-btn" onclick={hush}>{m.review.sound.notNow}</button>
				{/if}
				<button type="button" class="ui-btn ui-btn-primary show" onclick={turn} {@attach takeFocus}>
					{m.review.show}
				</button>
			</div>
		{/if}
		<div class="under">
			<div class="keys">
				<ReviewKeys
					{keys}
					{changing}
					onpick={(action) => (changing = changing === action ? null : action)}
					onreset={() => setKeys(DEFAULT_KEYS)}
				/>
			</div>
		</div>
	{:else if current}
		<section class="ui-card end" role="status">
			{#if failed}
				<p>{m.review.loadFailed}</p>
				<button type="button" class="ui-btn" onclick={retry}>{m.review.retry}</button>
			{:else}
				<p class="muted">{m.review.loading}</p>
			{/if}
		</section>
	{:else if roundOver}
		{@render roundEnd(m.review.doneToday(doneToday, left))}
	{:else}
		{@render roundEnd(nextDue < Infinity && nextDue > now ? m.review.nextAfterRound(label(nextDue - now)) : '')}
	{/if}

	<!-- What changes on the card, said to a screen reader: the word as a card
	     comes, its meaning as it turns, how the round went at its end. On the
	     page from the start, since a live region made with its words already
	     in it is often not read; renewed with each card, so that the same word
	     twice running is said twice. A card to type speaks for itself
	     (RecallCard.svelte). The time to the next card is left out: the clock
	     changes it every few seconds. -->
	<p class="ui-sr-only" aria-live="polite">
		{#key shown}
			{#if started && current && info && !typing}
				{#if byEar && !flipped}{m.review.sound.ask}{:else}{#if meeting}{m.review.newWord}{': '}{/if}<span lang="uk">{plain(info.headword)}</span
				>{#if flipped || meeting}{': '}<span lang="en">{glosses.join('; ')}</span>{/if}{/if}
			{:else if started && !current}
				{result.words ? m.review.remembered(result.remembered, result.words) : m.review.done}
				{#if roundOver}{' '}{m.review.doneToday(doneToday, left)}.{/if}
			{/if}
		{/key}
	</p>
</div>

<!-- Not without a connection, where none of its pages opens -->
{#if !review.offline && (!started || !current)}<FeatureList end={started ? 'prose' : 'wide'} />{/if}

<!-- How the round went, then what is left or when the next card comes. The
     missed words open their small card here, so the round is not left for it.
     The page's live region reads out the heading and the line under it. -->
<!-- The day so far: a piece for each round of ROUND cards, filled as it is
     done, the one under way partly. The line under it says the same in words,
     so the bar is not read out. -->
<!-- For a saved word with several meanings. Not offline, where the card could not change with it -->
{#snippet otherMeaning(card: WordCard)}
	{#if card.entries && saved.has(card.word) && !review.offline}<MeaningPicker shown={card} entries={card.entries} />{/if}
{/snippet}

<!-- An extra round for words that the days between cards have not helped -->
{#snippet hardOffer()}
	{#if ready && hard >= HARD_OFFER}
		<p class="muted note">{m.review.hard.offer(hard)} · <a class="resume tall" href={linkTo('/review/hard')}>{m.review.hard.practise}</a></p>
	{/if}
{/snippet}

{#snippet dayBar()}
	<div class="day" aria-hidden="true">
		{#each dayPieces as full, i (i)}<span style:--full={full}></span>{/each}
	</div>
{/snippet}

{#snippet roundEnd(after: string)}
	<section class="ui-card end">
		<h2>{result.words ? m.review.remembered(result.remembered, result.words) : m.review.done}</h2>
		{#if result.missed.length}
			<div class="missed">
				<p class="muted">{m.review.lookAgain}</p>
				<p lang="uk">
					{#each result.missed as word, i (word)}{#if i}{', '}{/if}<GlossWord text={content.get(word)?.headword ?? word} />{/each}
				</p>
			</div>
		{/if}
		{#if dayPieces.length > 1}{@render dayBar()}{/if}
		{#if after}<p class="muted">{after}</p>{/if}
		{#if !roundOver}{@render hardOffer()}{/if}
		<div class="answers">
			{#if canUndo}<button type="button" class="ui-btn" onclick={undo}>{m.review.undo}</button>{/if}
			{#if roundOver}
				<button type="button" class="ui-btn" onclick={stop}>{m.review.stopHere}</button>
				<button type="button" class="ui-btn ui-btn-primary" onclick={start} {@attach takeFocus}>
					{left >= ROUND ? m.review.another(ROUND) : m.review.keepGoing}
				</button>
			{:else}
				<!-- The day's next thing beside the way back, named: until 2026-12-22 the
				     blue button led to the decks, and the way on said only "Learn" -->
				<button type="button" class={['ui-btn', { 'ui-btn-primary': review.offline }]} onclick={stop} {@attach review.offline && takeFocus}>{m.review.backToDecks}</button>
				{#if review.offline}
					<!-- No other page opens without a connection -->
				{:else if onward}
					<a class="ui-btn ui-btn-primary" href={linkTo(onward.href)} onclick={stop} {@attach takeFocus}>{m.path.go(onward.short ?? onward.name)} <Icon name="arrow-right" size={16} /></a>
				{:else}
					<a class="ui-btn ui-btn-primary" href={linkTo('/learn')} {@attach takeFocus}>{m.nav.learn}</a>
				{/if}
			{/if}
		</div>
	</section>
{/snippet}

<style>
	/* Under "New words from": the placement test's start, and the test. The
	   Anki deck at the foot of the card is said in the same small line */
	.placement-note {
		margin: 0;
		color: var(--muted);
		font-size: var(--text-sm);
	}

	/* Underlined: the colour alone is no sign to an eye that does not tell
	   the blue from the grey around it */
	.placement-note a {
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.page {
		/* A card leaving the pile must not widen the page */
		overflow-x: clip;
		display: grid;
		/* One column, never wider than the screen: something too wide inside it
		   wraps or shrinks instead of pushing the card past the edge */
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		max-width: var(--prose);
		padding-top: 1.75rem;
	}

	/* Before a round. On a phone every card in one column, the calendar last;
	   from a tablet up, two columns, the settings and calendar under the decks;
	   on a desktop three, so that the whole page is on one screen of a laptop. */
	.setup {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		align-items: start;
	}

	.column {
		display: contents;
	}

	/* On a phone Today first, then the goal, folded to its one line, then the
	   decks and the pace; the calendar after them, and the note on where
	   reviews are kept last of all. Until 2026-11-16 the goal came after the
	   pace, past the first screen, and nothing above it spoke of the week. */
	.today,
	.habit {
		order: -1;
	}

	.heat {
		order: 1;
	}

	.kept {
		order: 2;
	}

	.away {
		padding: 1rem 1.25rem;
	}

	.away :global(p) {
		color: var(--ink);
	}

	.kept:empty {
		display: none;
	}

	/* After the rules above, which these override */
	@media (min-width: 60rem) {
		.page.wide {
			max-width: var(--frame-width);
		}

		.setup {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-areas: 'one two' 'three two';
		}

		.column {
			display: grid;
			gap: 1rem;
			align-content: start;
		}

		/* In its own column here, under the decks or beside the pace */
		.habit {
			order: 0;
		}

		.one {
			grid-area: one;
		}

		.two {
			grid-area: two;
		}

		.three {
			grid-area: three;
		}
	}

	@media (min-width: 75rem) {
		.page.wide {
			max-width: var(--frame-width);
			padding-top: 1rem;
		}

		.setup {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			grid-template-areas: 'one two three';
		}

		/* A little less air, so that the page fits the screen of a laptop */
		.setup,
		.column {
			gap: 0.75rem;
		}

		/* Inside .setup, to outweigh the rules for every card further down */
		.setup .options {
			gap: 0.75rem;
			padding: 1rem;
		}

		.setup .today:not(.begin) {
			padding-block: 0.7rem;
		}

		/* A newcomer's card in place of Today: the icon before the words, and
		   the button under them, as beside it they had five short lines */
		.setup .begin {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem 0.75rem;
			padding: 0.9rem 1rem;
			text-align: start;
		}

		.setup .begin p:not(.muted) {
			flex: 1 0 calc(100% - 3rem);
			font-size: var(--text-sm);
		}

		/* In line with the words: the icon's 28px and the gap */
		.setup .begin .ui-btn {
			margin-left: calc(28px + 0.75rem);
		}

		.setup .begin .muted {
			flex-basis: 100%;
		}
	}

	/* On a phone the title and Undo and Stop do not fit on one line: the
	   buttons go to a second, on the right */
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.6rem;
	}

	/* With the text made large, Stop goes under Undo rather than off the edge */
	.session {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-left: auto;
	}

	p,
	h2,
	ul,
	ol {
		margin: 0;
	}

	.muted {
		color: var(--muted);
		font-size: var(--text-sm);
	}

	.today,
	.options,
	.end {
		display: grid;
		gap: 1rem;
		padding: 1.25rem;
	}

	.end,
	.begin {
		justify-items: center;
		text-align: center;
	}

	/* Today on one line: the counts, then Start at the far end */
	.today:not(.begin) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding-block: 0.9rem;
	}

	.today:not(.begin) .ui-btn {
		margin-left: auto;
	}

	/* A note under the counts takes a line of its own */
	.today:not(.begin) .note {
		flex-basis: 100%;
	}

	/* Before there is a word to review: a dashed sheet, as the Saved page has
	   before there is a word saved */
	.begin {
		padding-block: 2rem;
		border-style: dashed;
		box-shadow: none;
		color: var(--muted);
	}

	/* On a phone it was left out until 2026-12-24, to bring the decks further up:
	   it only said to tick one. "New words from" over the ticks was thought to
	   say that, but a beginner who came by "Flashcards" found a goal, decks and
	   a pace, and no button that starts anything. It has one now, so it stays. */
	@media (max-width: 600px) {
		.begin {
			padding-block: 1.25rem;
		}
	}

	.begin p:not(.muted) {
		max-width: 26rem;
		color: var(--ink-2);
		font-size: var(--text-lg);
		text-wrap: balance;
	}

	/* The next round gives way to Start, and wraps within its own half */
	.next {
		flex: 1;
		min-width: 0;
	}

	.next h2 {
		font-size: var(--text-xl);
		line-height: 1.15;
		font-variant-numeric: tabular-nums;
	}

	/* The day so far (dayBar): as the bar over a round's card, a piece a round */
	/* A width of its own: the card at a round's end centres what it holds */
	.day {
		display: flex;
		width: min(100%, 22rem);
		gap: 4px;
		margin: 0.6rem 0 0.4rem;
	}

	.day span {
		flex: 1;
		height: 0.4rem;
		border-radius: 999px;
		background: linear-gradient(to right, var(--accent) calc(var(--full) * 100%), var(--surface-2) 0);
	}

	.options ul {
		display: grid;
		gap: 0.75rem;
		padding: 0;
		list-style: none;
	}

	/* A deck: its tick, what it is, and a menu for the rarer things */
	.decks li {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: start;
		column-gap: 0.75rem;
	}

	/* A tick, not a switch: it chooses where new words come from, and
	   turns nothing off (the reviews go on) */
	.decks input {
		display: grid;
		place-content: center;
		width: 1.3rem;
		height: 1.3rem;
		margin: 0.1rem 0 0;
		border: 1.5px solid var(--border-field);
		border-radius: var(--radius-sm);
		background: var(--surface);
		cursor: pointer;
		appearance: none;
	}

	/* Under a finger: 24px, the least a target may be without leaning on the
	   room around it */
	@media (pointer: coarse) {
		.decks input {
			width: 1.5rem;
			height: 1.5rem;
			margin-top: 0;
		}
	}

	.decks input:checked {
		border-color: var(--accent);
		background: var(--accent);
	}

	.decks input:checked::after {
		content: '';
		width: 0.8rem;
		height: 0.8rem;
		background: var(--accent-ink);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m5 12.5 4.5 4.5L19 7.5'/%3E%3C/svg%3E")
			center / contain no-repeat;
	}

	/* Windows' high-contrast colours paint over the fill that said "ticked"
	   (app.css, at the end): the box takes the system's colours for it */
	@media (forced-colors: active) {
		.decks input {
			forced-color-adjust: none;
			border-color: ButtonText;
			background: Canvas;
		}

		.decks input:checked {
			border-color: Highlight;
			background: Highlight;
		}

		.decks input:checked::after {
			background: HighlightText;
		}
	}

	.decks input:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.decks input:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.about {
		display: grid;
		justify-items: start;
		gap: 0.3rem;
		min-width: 0;
	}

	/* The name, then a few of its words, cut short rather than wrapped */
	.title {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		max-width: 100%;
		min-width: 0;
	}

	/* Kept whole while it fits, and wrapped only when it is wider than the row by itself (large text) */
	.title label {
		flex: none;
		max-width: 100%;
		cursor: pointer;
	}

	.title :global(.ui-badge) {
		flex: none;
	}

	.title small {
		overflow: hidden;
		color: var(--muted);
		font-size: var(--text-xs);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.title label.paused {
		color: var(--muted);
	}

	.resume {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font: inherit;
		text-decoration: underline;
		text-underline-offset: 0.15em;
		cursor: pointer;
	}

	/* A link on a line of its own: 24px for a finger, without a taller line */
	.resume.tall {
		padding-block: 0.35rem;
	}

	/* How far a deck has got: known in the accent, learning paler, as on /learn */
	.line {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
	}

	.bar {
		display: flex;
		flex: 1;
		height: 0.4rem;
		overflow: hidden;
		border-radius: var(--radius-pill);
		/* The ink, faint: shows on a plain page and over a photo, in every theme */
		background: color-mix(in srgb, var(--ink) 12%, transparent);
	}

	.amount {
		color: var(--muted);
		font-size: var(--text-xs);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.known {
		background: var(--accent);
	}

	.learning {
		background: color-mix(in srgb, var(--accent) 45%, var(--surface));
	}

	/* What the colours of the bars mean, once for every deck */
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 1rem;
		color: var(--muted);
		font-size: var(--text-xs);
	}

	.key {
		display: inline-block;
		width: 0.55rem;
		height: 0.55rem;
		margin-right: 0.35rem;
		border-radius: var(--radius-pill);
	}

	.about :global(.scope) {
		margin-top: 0.2rem;
		font-size: var(--text-sm);
	}

	/* Level with the deck's name, not with the line under it */
	.decks :global(.more) {
		margin-top: -0.5rem;
		color: var(--muted);
	}

	.pace-card {
		gap: 0.75rem;
	}

	/* A setting on one line: what it is, then its choices */
	.setting {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem 1rem;
	}

	/* Goal, plan and typing: folded under a line that says how they are set */
	.habit .body {
		display: none;
	}

	.habit.open .body {
		display: grid;
	}

	.body {
		gap: 0.75rem;
	}

	.fold {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: start;
		cursor: pointer;
	}

	.fold > span {
		display: grid;
		gap: 0.1rem;
	}

	.fold b {
		font-weight: 600;
	}

	.fold :global(svg) {
		flex: none;
		color: var(--muted);
		transition: transform var(--duration);
	}

	.habit.open .fold :global(svg) {
		transform: rotate(180deg);
	}


	/* Typing and sound: the name and what it does, the switch beside them */
	.switched {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		column-gap: 0.75rem;
	}

	.switched .muted {
		grid-row: 2;
	}

	.switched :global(.ui-switch) {
		grid-row: 1 / span 2;
		grid-column: 2;
	}

	/* The menu sits at the end of <body>: a long note must wrap, not stretch it */
	:global(.deck-menu) {
		max-width: min(18rem, calc(100vw - 2rem));
	}

	:global(.deck-menu a) {
		color: inherit;
		text-decoration: none;
	}

	.took-out {
		margin-top: 0.75rem;
	}

	.transfer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.options :global(.ui-segmented) {
		justify-self: start;
		max-width: 100%;
	}

	/* The if-then plan: one line, as wide as it is likely to need */
	.plan {
		max-width: 28rem;
	}

	/* A hint belongs to the control above it, not to the next heading */
	.hint {
		margin-top: -0.5rem;
	}

	/* How far the round has got: a part for each answer */
	.progress {
		display: flex;
		height: 0.4rem;
		overflow: hidden;
		border-radius: 999px;
		background: var(--surface-2);
	}

	.progress.parts {
		gap: 2px;
		background: none;
	}

	.progress.parts i {
		flex: 1;
		background: var(--surface-2);
	}

	.progress i {
		transition: background-color 0.2s ease-out, width 0.2s ease-out;
	}

	.progress i.filled {
		background: var(--accent);
	}

	/* "Good": a tick where the card was, gone before the next word is read */
	.tick {
		z-index: 1;
		place-self: start end;
		margin: 0.75rem;
		color: var(--right);
		pointer-events: none;
		animation: tick 0.7s ease-out both;
	}

	@keyframes tick {
		0% {
			opacity: 0;
			transform: scale(0.6);
		}
		25%,
		60% {
			opacity: 1;
			transform: none;
		}
		100% {
			opacity: 0;
		}
	}

	.meet {
		justify-self: center;
	}

	.missed {
		display: grid;
		gap: 0.25rem;
	}

	/* The pile: the card on show, and the edges of up to two more under it */
	.pile {
		display: grid;
		margin-bottom: 1rem;
	}

	.pile > * {
		grid-area: 1 / 1;
	}

	.under.one {
		transform: translateY(0.6rem) scale(0.96);
	}

	.under.two {
		transform: translateY(1.2rem) scale(0.92);
		opacity: 0.7;
	}

	.card {
		position: relative;
		display: grid;
		gap: 1.25rem;
		min-height: 16rem;
		padding: 2rem 1.25rem;
		align-content: center;
		animation: come-up 0.24s ease-out both;
		transition:
			transform 0.26s ease-in,
			opacity 0.26s ease-in;
	}

	/* Under a finger: it follows at once, and only sideways swipes are the
	   card's; the page still scrolls up and down */
	.card {
		touch-action: pan-y;
	}

	/* Its children too: the example's words ask for `user-select: text` themselves */
	.card[data-touching],
	.card[data-touching] :global(*) {
		-webkit-user-select: none;
		user-select: none;
		-webkit-touch-callout: none;
	}

	.card.dragged {
		transition: none;
		cursor: grabbing;
	}

	/* While a swipe goes one way the card washes towards that answer, blue for
	   Good and grey for Again, more the nearer letting go is to answering, with
	   the answer's mark over it. --pull runs from 0 to 1. */
	.card[data-toward='right'] {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent-soft) calc(var(--pull) * 100%), var(--panel));
	}

	.card[data-toward='left'] {
		border-style: dashed;
		border-color: var(--border-strong);
		background: color-mix(in srgb, var(--muted) calc(var(--pull) * 18%), var(--panel));
	}

	.mark {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		opacity: var(--pull);
		pointer-events: none;
	}

	.card[data-toward='right'] .mark {
		color: var(--accent);
	}

	.card[data-toward='left'] .mark {
		color: var(--muted);
	}

	.card[data-leaving='left'] {
		transform: translateX(-110%) rotate(-10deg);
		opacity: 0;
	}

	.card[data-leaving='right'] {
		border-color: var(--accent);
		transform: translateX(110%) rotate(10deg);
		opacity: 0;
	}

	.back {
		animation: come-up 0.2s ease-out both;
	}

	@keyframes come-up {
		from {
			opacity: 0;
			transform: translateY(0.75rem) scale(0.98);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.card,
		.back,
		.progress i {
			animation: none;
			transition: none;
		}

		/* The bar says it without moving */
		.tick {
			display: none;
		}
	}

	/* The headword takes its size from this box's width (Headword.svelte), and
	   the play button goes under a word that needs the whole line */
	.front {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 0.25rem 0.5rem;
		text-align: center;
		container-type: inline-size;
	}

	/* A word asked by ear: the button that plays it stands where the word would */
	.ear {
		display: grid;
		justify-items: center;
		gap: 1rem;
		color: var(--ink-2);
		text-align: center;
	}

	.again-listen {
		display: grid;
		place-items: center;
		width: 5.5rem;
		height: 5.5rem;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: var(--surface-2);
		color: var(--accent);
		cursor: pointer;
	}

	/* The answer sits under the word, centred like it */
	.back {
		display: grid;
		justify-items: center;
		gap: 0.75rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border);
		text-align: center;
	}

	.grammar {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.25rem 0.75rem;
		color: var(--ink-2);
		font-size: var(--text-sm);
	}

	.ipa {
		font-family: var(--font-ipa);
	}

	/* The numbers stay with their lines, which are centred */
	/* The answer itself: heavier than the example under it, which it read as one with */
	.glosses {
		display: grid;
		gap: 0.25rem;
		padding-left: 0;
		list-style-position: inside;
		font-size: var(--text-lg);
		font-weight: 600;
	}

	.listen {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
	}

	/* One meaning needs no number */
	.glosses li:only-child {
		list-style: none;
	}

	/* Several meanings are a list: its numbers in a column of their own and the
	   lines beginning together, the whole of it in the card's middle. Centred
	   line by line, each number wandered with the length of its meaning and a
	   meaning's second line stood under its number. */
	.glosses:has(li + li) {
		max-width: 100%;
		padding-left: 1.6em;
		list-style-position: outside;
		text-align: left;
	}

	.glosses:has(li + li) li::marker {
		color: var(--muted);
		font-weight: 400;
	}

	/* A short rule over it, as the one under the word: the meaning ends here */
	.example {
		display: grid;
		gap: 0.15rem;
		justify-self: stretch;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border);
	}

	/* An outline alone, as quiet as a button's edge: a way out of the card, not one of its answers */
	.more {
		padding: 0.35rem 0.9rem;
		/* Down into the card's bottom padding, level with the speaker in the corner */
		margin-bottom: -1.4rem;
		border: 1px solid var(--border-strong);
		border-radius: var(--radius-pill);
		color: var(--ink);
		font-size: var(--text-sm);
		text-decoration: none;
	}

	/* The card's word in its sentence: bold alone was lost among the serif's
	   other words, and a frame round it was too loud. A thin line under it, in
	   the red of the stress mark */
	.example :global(b) {
		text-decoration: underline 1px var(--stress);
		text-underline-offset: 0.2em;
	}

	.more:hover {
		text-decoration: underline;
	}

	/* Side by side; one under the other only when the text is made large */
	.answers {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.75rem;
	}

	.answers .ui-btn {
		flex: 1;
		justify-content: center;
		max-width: 14rem;
		min-height: 3rem;
	}

	/* Short labels stay on one line: the row is only as wide as they need */
	.end .answers .ui-btn {
		white-space: nowrap;
	}

	/* But a lesson's name in "Next: …" is longer than a phone is wide */
	.end .answers a.ui-btn {
		flex-shrink: 1;
		max-width: 100%;
		white-space: normal;
	}

	/* When the card comes back, over what the answer is */
	.answer {
		flex-direction: column;
		gap: 0.1rem;
	}

	.what {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	.when {
		font-size: var(--text-sm);
		opacity: 0.8;
	}

	/* Muted already: faded as well, it fell to 3.6:1. Not on the filled
	   button, which Again is when the typed answer was wrong: grey on blue
	   was 1.1:1, so there it takes the button's own ink. */
	.again:not(:global(.ui-btn-primary)) .when {
		color: var(--muted);
		opacity: 1;
	}

	.under {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
		min-height: 2.5rem;
	}

	/* No keyboard to speak of on a phone: the keys and their row go, and the
	   help behind the question mark says how to tap and swipe */
	@media (hover: none) {
		.page > .under,
		.answers kbd {
			display: none;
		}
	}

	/* A round on a phone is to fit the screen without scrolling. The site's
	   footer would add a third of a screen under it, and the title pushes Undo
	   and Stop to a second line: the title is still said, and the site's
	   header still shows where this is. */
	@media (max-width: 600px) {
		:global(body:has(.page.round) footer) {
			display: none;
		}

		/* With no footer to keep clear of, the room under the page is only scroll */
		:global(main:has(.page.round)) {
			padding-bottom: 1rem;
		}

		.round .ui-title {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}

		/* A little closer, so the Ukrainian (3 з 20, the loudspeaker, Скасувати,
		   Зупинити) stays on one line at 390px; narrower, it wraps and the round still fits */
		.round header {
			column-gap: 0.35rem;
		}

		.round .session {
			gap: 0.35rem;
		}

		.round .session .ui-btn {
			padding-inline: 0.7rem;
		}

		.round {
			padding-top: 1rem;
		}
	}
</style>
