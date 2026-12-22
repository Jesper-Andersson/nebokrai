// The day's list (today.ts) from what this browser holds: made by /learn, the
// search page and the flashcards, each for itself, as Alphabet is. It asks the
// server for nothing; the pages fetch the decks as they did.
import { readKept } from '../placement-kept.ts';
import { ALPHABET_LETTERS } from '../alphabet/letters.ts';
import { knownAmong, metAmong } from '../alphabet/drill.ts';
import { dialogueReturns, type DialogueProgress } from '../dialogues.ts';
import { learnerInput, pathOf, workingStage } from '../path.ts';
import { dueGroups, nextGroup, type Progress } from '../phrases.ts';
import { dueRules } from '../practice/due.ts';
import { POINTS, isPointKey } from '../practice/points.ts';
import { plan } from '../review/cards.ts';
import { dayKey } from '../review/days.ts';
import { COMMON_DECKS, newWords, nextStart, reviewWords, withStartDeck } from '../review/decks.ts';
import { dayNumber } from '../review/fsrs.ts';
import { textsRead } from '../review/progress.ts';
import type { Review } from '../review.svelte.ts';
import type { SavedWords } from '../saved.svelte.ts';
import { readChoice, readReached, readsLetters, type PathChoice } from './start.ts';
import type { Known } from './today-text.ts';
import { nextTask, tasksOf } from './today.ts';

const LETTERS = ALPHABET_LETTERS.map(({ letter }) => letter);

export class LearnDay {
	#review: Review;
	#saved: SavedWords;
	#offered: () => readonly string[];
	#stories: () => boolean;

	/** Read from this browser's storage by `load`; 0 until then, when nothing is known. */
	now = $state(0);
	choice = $state<PathChoice>(null);
	reachedBefore = $state.raw<string[]>([]);
	placementLeft = $state(false);

	constructor(
		review: Review, saved: SavedWords,
		/** The grammar rules that have sentences; every rule, where the page does not know. */
		offered: () => readonly string[] = () => POINTS.map(({ id }) => id),
		/** Whether /read has stories. */
		stories: () => boolean = () => true
	) {
		this.#review = review;
		this.#saved = saved;
		this.#offered = offered;
		this.#stories = stories;
	}

	/** In the browser, once the page is live. `user` is the account's id, for a placement test begun in it. */
	load(user: string | null): void {
		this.now = Date.now();
		this.choice = readChoice();
		this.reachedBefore = readReached();
		this.placementLeft = readKept(() => localStorage, user, this.now) !== null;
	}

	// --- The letters ---

	#marks = $derived.by(() => this.#review.progress.alphabet?.letters ?? {});
	known = $derived(knownAmong(this.#marks, LETTERS));
	met = $derived(metAmong(this.#marks, LETTERS));
	total = LETTERS.length;
	letters = $derived.by(() => ({
		known: this.known, total: LETTERS.length, skipped: this.#review.progress.alphabet?.skipped ?? false
	}));

	// --- The words ---

	#savedWords = $derived.by(() => this.#saved.items.map((item) => item.word));
	#decksHere = $derived.by(() => COMMON_DECKS.every((deck) => this.#review.common.has(deck.id)));

	/**
	 * The choice of decks that gives new words: the learner's own while it has
	 * one left, or else with the next deck of common words switched on. One who
	 * had met all of the first 500 was led to a page with no card on it.
	 */
	#startDecks = $derived.by(() => {
		const { settings, common, cards, related, start } = this.#review;
		return withStartDeck(settings, nextStart(common, (word) => cards.has(word) || related.minor.has(word), start));
	});

	/** Today's cards as /review and the header count them. */
	cards = $derived.by(() => {
		const review = this.#review;
		return plan(
			review.cards, reviewWords(review.settings, this.#savedWords, this.#saved.lists, review.common),
			review.settings.new_per_day, this.now,
			newWords(review.settings, this.#savedWords, this.#saved.lists, review.common, review.start));
	});
	due = $derived(this.cards.learning.length + this.cards.due.length);
	#wordCards = $derived.by(() => [...this.#review.cards.values()].filter((card) => !isPointKey(card.word)));
	wordCount = $derived(this.#wordCards.length);
	#metToday = $derived.by(() => this.#wordCards.filter((card) => dayNumber(card.added_at) === dayNumber(this.now)).length);

	/** New words there are to meet today, held back or not: from the decks ticked, or the one a press would switch on. */
	fresh = $derived.by(() => {
		const review = this.#review;
		const room = Math.max(0, review.settings.new_per_day - this.#metToday);
		// The decks not here yet, as for one with no card on the search page: there are words in them
		if (!room || !this.#decksHere) return review.start > COMMON_DECKS[COMMON_DECKS.length - 1].to ? 0 : room;
		const words = (settings: Pick<typeof review.settings, 'decks' | 'paused'>) => plan(
			review.cards, [], review.settings.new_per_day, this.now,
			newWords(settings, this.#savedWords, this.#saved.lists, review.common, review.start), false, review.related).fresh.length;
		// A first round is never of the one word just saved: the commonest come with it
		const own = this.wordCount ? words(review.settings) : 0;
		return own || words(this.#startDecks ?? review.settings);
	});

	/**
	 * Before following a link to /review?start: switches on a deck that has a
	 * new word, when none ticked has, and the common words for a first round.
	 */
	startWords(): void {
		const review = this.#review;
		const has = newWords(review.settings, this.#savedWords, this.#saved.lists, review.common, review.start)
			.some((word) => !review.cards.has(word) && !review.related.minor.has(word));
		if ((!has || !this.wordCount) && this.#startDecks) review.change(this.#startDecks);
	}

	// --- The path, for its next lesson and story ---

	#input = $derived.by(() => {
		const review = this.#review;
		return learnerInput({
			cards: review.cards, common: review.common, frequency: review.frequency, letters: this.letters, start: review.start,
			offered: this.#offered(), placed: review.placedLessons,
			texts: this.#stories() ? textsRead(review.progress.reading) : null, now: this.now
		});
	});
	path = $derived.by(() => pathOf(this.#input, this.reachedBefore));
	stage = $derived(workingStage(this.path));
	/** Steps of the stage still open. One who hid the path is offered no new lesson or story from it. */
	#open = $derived.by(() => (this.choice === 'off' ? [] : this.stage.criteria.filter((criterion) => !criterion.done)));

	// --- The list ---

	tasks = $derived.by(() => {
		const review = this.#review;
		if (!this.now || !review.ready || !this.#saved.ready) return [];
		const today = dayNumber(this.now);
		const isToday = (at: number) => at > 0 && dayNumber(at) === today;
		const phrases: Progress = review.progress.phrases?.sets ?? {};
		const dialogues: DialogueProgress = review.progress.dialogues?.sets ?? {};
		const lesson = this.#open.find((c) => c.kind === 'lessons' && c.lesson && c.again !== 'tomorrow');
		const story = this.#open.find((c) => c.kind === 'texts');
		return tasksOf({
			placementLeft: this.placementLeft,
			letters: { read: readsLetters(this.letters, review.start), today: review.letterDays.includes(dayKey(this.now)) },
			words: {
				due: this.due, fresh: this.fresh, met: this.#metToday,
				answered: this.#wordCards.some((card) => isToday(card.last_review))
			},
			grammar: {
				due: dueRules(this.#offered(), review.cards, this.now).length,
				today: [...review.cards.values()].some((card) => isPointKey(card.word) && isToday(card.last_review)),
				lesson: lesson?.lesson ? { id: lesson.lesson, href: lesson.href } : null
			},
			phrases: {
				due: dueGroups(phrases, today), today: Object.values(phrases).some(({ day }) => day === today),
				next: nextGroup(phrases), begun: Object.keys(phrases).length > 0
			},
			dialogues: dialogueReturns.due(dialogues, today),
			story: {
				level: story ? Number(story.key) : null,
				today: textsRead(review.progress.reading).some(({ at }) => isToday(at))
			}
		});
	});
	next = $derived(nextTask(this.tasks));
	/** What today-text.ts says the tasks with. */
	about = $derived.by((): Known => ({
		met: this.met, known: this.known, total: LETTERS.length, few: !readsLetters(this.letters, this.#review.start),
		begun: this.wordCount > 0, lessons: this.#input.lessons
	}));
}
