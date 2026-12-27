// The visitor's flashcard reviews, in the browser.
//
// The schedule is worked out here (src/lib/review/fsrs.ts), not on the server,
// so review works signed out and an answer never waits for the network. As
// with the saved words: signed out, the cards live only in this browser's
// localStorage; signed in, the account holds them too and the two are brought
// together with POST /api/review/sync, where the copy of a card reviewed
// later wins.
//
// An answer is not sent the moment it is given but when the next one is, or
// when the page is left. Until then it can be undone: once the account has a
// review, an older state of the card would lose to it.
//
// How many cards were reviewed each day is counted beside the cards, for the
// heatmap and the weekly goal. Each browser counts its own reviews and sends the
// account its own numbers; the account answers with the other browsers' sum.
// A number sent twice is the same number, so nothing is ever counted double.
//
// The progress outside the cards (review/progress.ts: the placement test, the
// letters, the texts read, the phrases, dialogues and word stress practised)
// travels with the same exchange, a record at a time,
// each joined with the account's copy rather than replaced by it.
// The days a round or a story was finished on are kept beside the counts,
// never in them (review/days.ts DayList): they add a day practised to the
// weekly goal, not a review. They are a progress record too. The days of the
// letters are also kept in this browser alone, as they all were until
// 2026-12-22: today's list on /learn asks whether the letters are done.
//
// Reviews brought in from Anki (the Import page) are counted the same way,
// under a name of their own instead of this browser's, so importing a deck
// twice does not count its history twice.
//
// One object per page, shared through Svelte context (a module variable would
// be shared between visitors on the server).
import { getContext, setContext } from 'svelte';
import type { CoverageTable } from './coverage.ts';
import { SYNC_MAX, mergeCards, parseCards, type Related } from './review/cards.ts';
import { isPointKey } from './practice/points.ts';
import { ALL_COMMON_DECKS, COMMON_DECKS, DEFAULT_SETTINGS, FURTHER_DECKS, furtherShown, parseSettings, type ReviewSettings } from './review/decks.ts';
import { DAYS_MAX, IMPORT_DEVICE, addDay, addDays, dayKey, parseDayList, parseDays, type DayCounts, type DayList } from './review/days.ts';
import { DAY, dayNumber, type ReviewCard } from './review/fsrs.ts';
import { accountHeader, askJson } from './ask.ts';
import { dropKept, keepDeck, keptDeck, type KeptDeck } from './review/kept.ts';
import {
	mergeRecords, oldLetters, oldPractice, parseRecords, placedOf, placementInForce, startOf, withDay, withPastDays, withSets, type ProgressKind, type ProgressRecords
} from './review/progress.ts';
import { addWaiting, isSent, parseRoom, rejoin, type Waiting } from './review/waiting.ts';

const CARDS_KEY = 'review';
/** The id of the account the stored cards are a copy of. Absent while signed out. */
const OWNER_KEY = 'review-owner';
const SETTINGS_KEY = 'review-settings';
/** The server's time at the last exchange: what to ask "changed since" by. */
const SYNCED_KEY = 'review-synced';
/** Words whose cards the account has not yet been sent. */
const UNSENT_KEY = 'review-unsent';
/** Reviews by day in this browser: `{ "2026-11-12": 34 }`. */
const DAYS_KEY = 'review-days';
/** The same for the account's other browsers, as the account last gave it. */
const OTHER_DAYS_KEY = 'review-days-others';
/** Days whose count the account has not yet been sent. */
const UNSENT_DAYS_KEY = 'review-days-unsent';
/** The progress records (review/progress.ts), by kind. */
const PROGRESS_KEY = 'review-progress';
/** `true` while the account has not been sent the latest progress records. */
const UNSENT_PROGRESS_KEY = 'review-progress-unsent';
/** Where the alphabet trainer kept its letters, and "I read Cyrillic already", until 2026-12-21 (oldLetters). */
const OLD_LETTERS_KEY = 'alphabet';
const OLD_SKIPPED_KEY = 'alphabet-skipped';
/** Where the first phrases, the dialogues and the stress practice each kept theirs until 2026-12-22 (oldPractice). */
const OLD_PRACTICE_KEYS = ['phrases', 'dialogues', 'stress-practice'] as const;
/** Days a round of the letters was finished on in this browser: `["2026-12-17"]`. Never sent, never dropped. */
const LETTER_DAYS_KEY = 'alphabet-days';
/** A random name for this browser, under which the account keeps its day counts. */
const DEVICE_KEY = 'review-device';
/** Reviews by day brought in from another app, not yet sent to the account (or kept here while signed out). */
const IMPORTED_DAYS_KEY = 'review-days-imported';
/** Answers put aside for an account that is no longer signed in here (review/waiting.ts). */
const WAITING_KEY = 'review-waiting';
/** `true` while a change to the settings has not reached the account. */
const UNSENT_SETTINGS_KEY = 'review-settings-unsent';
/** `true` from the moment an account's cards left this browser until someone logs in here again. */
const AWAY_KEY = 'review-away';
/** How long one exchange with the account may take before the next one is let through. */
const SYNC_WAIT_MS = 15_000;
/**
 * The most an exchange may send and still be kept alive when the page is left.
 * Browsers refuse a kept-alive request over 64 KB outright, also on a page
 * that stays open, and a thousand stress answers alone come to more. A larger
 * one goes as an ordinary request; cut off, it is sent again by the next page.
 */
const KEEPALIVE_MAX = 60_000;
/** Come back to after this long, a page asks the account what was reviewed elsewhere meanwhile. */
const STALE_MS = 10_000;

function read(key: string): unknown {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null; // storage blocked, or not JSON
	}
}

function store(key: string, value: unknown): void {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage blocked or full: review still works until the page is closed.
	}
}

const readStrings = (key: string): string[] => {
	const value = read(key);
	return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
};

// This browser's own clock may run ahead of the server's; a day is allowed for.
const readCards = () => new Map(parseCards(read(CARDS_KEY), Date.now() + DAY).map((card) => [card.word, card]));

interface SyncAnswer {
	cards: unknown;
	settings: unknown;
	days: unknown;
	progress?: unknown;
	now: number;
}

export class Review {
	/** By word. Replaced, never changed in place. */
	cards = $state.raw<ReadonlyMap<string, ReviewCard>>(new Map());
	settings = $state.raw<ReviewSettings>(DEFAULT_SETTINGS);
	/** False until the browser's cards have been read. */
	ready = $state(false);
	/** The words of each deck of common words, once fetched (fetchDecks). */
	common = $state.raw<ReadonlyMap<string, string[]>>(new Map());
	/** The common words a learner takes for one, kept apart on flashcards: from the same fetch, every deck's together. */
	related = $state.raw<Related>({ kin: new Map(), minor: new Set() });
	/** How often each common word is used, for the coverage figure, once fetched (fetchFrequency). */
	frequency = $state.raw<CoverageTable | null>(null);
	/** What was learnt outside the cards (review/progress.ts). Replaced, never changed in place. */
	progress = $state.raw<ProgressRecords>({});
	/** Where new common words start, from the placement test in force: 1 without one (decks.ts newWords). */
	start = $derived(startOf(this.progress.placement));
	/** The grammar lessons the placement test placed out (lessons.ts lessonRows). */
	placedLessons = $derived(placedOf(this.progress.placement));

	/** When that test was taken, while it says something. */
	placedAt = $derived(placementInForce(this.progress.placement)?.at);

	#ownDays = $state.raw<DayCounts>({});
	#otherDays = $state.raw<DayCounts>({});
	#importedDays = $state.raw<DayCounts>({});
	/** Reviews by day, in every browser of the account, and those imported. */
	days = $derived(addDays(addDays(this.#ownDays, this.#otherDays), this.#importedDays));
	/** Days a round of the letters was finished on, in this browser: days practised, not reviews. */
	letterDays = $state.raw<DayList>([]);
	/** Days something was finished that is no review, in every browser of the account, and the letters in this one. */
	practisedDays = $derived<DayList>([...new Set([...this.letterDays, ...(this.progress.practice?.days ?? [])])]);

	#unsent = $state.raw<ReadonlySet<string>>(new Set());
	#unsentDays = new Set<string>();
	#unsentProgress = false;
	/** A page has asked for the decks of common words (fetchDecks). */
	#wantsDecks = false;
	#device = '';
	/** The account's clock at its last answer. State: the page waits for the first one (hasCopy). */
	#synced = $state(0);
	#unsentSettings = false;
	/** The words whose answers are on their way to the account, and in how many exchanges. */
	#sending = $state.raw<ReadonlyMap<string, number>>(new Map());
	/** When the last exchange was begun, on this browser's clock. */
	#exchanged = 0;
	/** This browser's copy was made this account's own when the page was opened (peek). */
	#claimed = false;
	#away = $state(false);
	/** Nobody is logged in, and an account's cards were here before: they are in the account, and not gone. */
	away = $derived(this.#away && !this.cards.size);
	#userId: string | null;
	/** The account the page's cards are for, null for none. On a page that could not ask, whose they were here last. */
	get owner(): string | null {
		return this.#userId;
	}

	/** There is a copy of the account's cards here, or no account. Before the first answer of an account there is none. */
	get hasCopy(): boolean {
		return !this.#userId || this.#unsure || this.#synced > 0;
	}

	/** Something here has not been sent. */
	get #owes(): boolean {
		return this.#unsent.size > 0 || this.#unsentDays.size > 0 || this.#unsentProgress || this.#unsentSettings;
	}

	/** Exchanges with the account run one after another, never two at once. */
	#queue: Promise<void> = Promise.resolve();
	#loading: Promise<void> | undefined;
	#read = false;
	#asked = new Set<string>();
	#askedFrequency = false;

	/**
	 * On /review/offline: nothing is asked of the server and nothing sent. That
	 * page is the same for everyone and cannot say who is signed in, so the
	 * cards belong to whoever this browser last held them for, and their
	 * answers wait, marked as unsent, for the next page with a connection.
	 */
	readonly offline: boolean;
	/**
	 * The page cannot say who is signed in: it is the one above, or the server
	 * could not look it up just then. That is not a sign-out, so nothing is
	 * emptied, and nothing is sent until a page knows.
	 */
	readonly #unsure: boolean;

	constructor(userId: string | null, offline = false, unsure = offline) {
		this.#userId = userId;
		this.offline = offline;
		this.#unsure = unsure;
	}

	/**
	 * Whether what this browser stores is still this page's account's. Another
	 * tab may have logged out since, or logged in as someone else: a page left
	 * open then wrote its cards over theirs, and sent them to their account
	 * (2026-12-25).
	 */
	#mine(): boolean {
		return !this.#claimed || read(OWNER_KEY) === this.#userId;
	}

	/** Store something of the account's here, or put it aside for the account when this browser is no longer its. */
	#keep(key: string, value: unknown): void {
		if (this.#mine()) store(key, value);
		else this.#putAside(this.#userId, this.#lacking());
	}

	#setCards(cards: ReadonlyMap<string, ReviewCard>): void {
		this.cards = cards;
		this.#keep(CARDS_KEY, [...cards.values()]);
	}

	#setUnsent(words: ReadonlySet<string>): void {
		this.#unsent = words;
		this.#keep(UNSENT_KEY, words.size ? [...words] : null);
	}

	#setUnsentDays(days: Iterable<string>): void {
		this.#unsentDays = new Set(days);
		this.#keep(UNSENT_DAYS_KEY, this.#unsentDays.size ? [...this.#unsentDays] : null);
	}

	#setProgress(records: ProgressRecords): void {
		this.progress = records;
		this.#keep(PROGRESS_KEY, Object.keys(records).length ? records : null);
		this.#fetchFurther();
	}

	#setUnsentProgress(on: boolean): void {
		this.#unsentProgress = on;
		this.#keep(UNSENT_PROGRESS_KEY, on ? true : null);
	}

	#setUnsentSettings(on: boolean): void {
		this.#unsentSettings = on;
		this.#keep(UNSENT_SETTINGS_KEY, on ? true : null);
	}

	/**
	 * This page was opened logged out, and another tab has logged in since: the
	 * browser's cards are that account's now, so what is done here is marked as
	 * unsent for it.
	 */
	#markForOther(key: typeof UNSENT_KEY | typeof UNSENT_DAYS_KEY, item: string): void {
		if (!this.#userId && read(OWNER_KEY)) store(key, [...new Set([...readStrings(key), item])]);
	}

	/**
	 * Take what the pages once kept in entries of their own into the progress
	 * records, once. After the account has been looked at, not before: it was
	 * nobody's copy, so signing out must not drop it unseen.
	 */
	#takeOldProgress(): void {
		const letters = oldLetters(read(OLD_LETTERS_KEY), read(OLD_SKIPPED_KEY));
		const [phrases, dialogues, stress] = OLD_PRACTICE_KEYS.map(read);
		const old: ProgressRecords = { ...oldPractice(phrases, dialogues, stress), ...(letters ? { alphabet: letters } : {}) };
		if (!Object.keys(old).length) return;
		this.#setProgress(mergeRecords(this.progress, old));
		if (this.#userId) this.#setUnsentProgress(true);
		for (const key of [OLD_LETTERS_KEY, OLD_SKIPPED_KEY, ...OLD_PRACTICE_KEYS]) store(key, null);
	}

	/** Give the progress its days practised before those were kept, once (review/progress.ts withPastDays). */
	#takePastDays(): void {
		const records = withPastDays(this.progress);
		if (records === this.progress) return;
		this.#setProgress(records);
		if (this.#userId) this.#setUnsentProgress(true);
	}

	/** One review more, or with -1 one fewer, on the day of `ms`. */
	#count(ms: number, by: number): void {
		const day = dayKey(ms);
		this.#ownDays = { ...this.#ownDays, [day]: Math.max(0, (this.#ownDays[day] ?? 0) + by) };
		this.#keep(DAYS_KEY, this.#ownDays);
		if (this.#userId) this.#setUnsentDays([...this.#unsentDays, day]);
		else this.#markForOther(UNSENT_DAYS_KEY, day);
	}

	/**
	 * Forget the day counts: they were a copy of an account's. The browser's
	 * name goes too, so that the rows the account keeps under the old name
	 * count as another browser's from now on.
	 */
	#dropDays(): void {
		for (const key of [DAYS_KEY, OTHER_DAYS_KEY, UNSENT_DAYS_KEY, DEVICE_KEY, IMPORTED_DAYS_KEY]) store(key, null);
		this.#ownDays = {};
		this.#otherDays = {};
		this.#importedDays = {};
		this.#unsentDays = new Set();
	}

	/**
	 * Forget the pace, decks and goal: they were an account's too, and the
	 * decks may name its lists. Left in place they would be sent to the next
	 * account signed in to here, as though chosen for it.
	 */
	#dropSettings(): void {
		store(SETTINGS_KEY, null);
		this.settings = DEFAULT_SETTINGS;
		this.#setUnsentSettings(false);
		this.#setProgress({});
		this.#setUnsentProgress(false);
	}

	/** What this page knows that its account has not been sent. */
	#lacking(): Waiting {
		return {
			cards: [...this.#unsent].flatMap((word) => this.cards.get(word) ?? []),
			device: this.#device || null,
			days: this.#ownDays,
			unsentDays: [...this.#unsentDays],
			imported: this.#importedDays,
			progress: this.#unsentProgress ? this.progress : null,
			settings: this.#unsentSettings ? this.settings : null
		};
	}

	/** The same of the account the stored cards are a copy of, as stored. */
	#storedLacking(cards: ReadonlyMap<string, ReviewCard>): Waiting {
		const device = read(DEVICE_KEY);
		return {
			cards: readStrings(UNSENT_KEY).flatMap((word) => cards.get(word) ?? []),
			device: typeof device === 'string' ? device : null,
			days: this.#ownDays,
			unsentDays: readStrings(UNSENT_DAYS_KEY),
			imported: this.#importedDays,
			progress: read(UNSENT_PROGRESS_KEY) === true ? this.progress : null,
			settings: read(UNSENT_SETTINGS_KEY) === true ? this.settings : null
		};
	}

	/** Put aside what the account `owner` has not been sent, before its cards are emptied from here (review/waiting.ts). */
	#putAside(owner: unknown, waiting: Waiting): void {
		if (typeof owner !== 'string') return;
		if (isSent(waiting)) return;
		// Joined with what is there: two pages left open may each put something aside
		const room = parseRoom(read(WAITING_KEY), Date.now() + DAY);
		store(WAITING_KEY, { ...room, [owner]: Object.hasOwn(room, owner) ? addWaiting(room[owner], waiting) : waiting });
	}

	/** Take back what was put aside for this account, now that it is signed in again. */
	#takeWaiting(owner: string): void {
		const { [owner]: waiting, ...others } = parseRoom(read(WAITING_KEY), Date.now() + DAY);
		if (!waiting) return;
		const all = rejoin(waiting, { cards: this.cards, days: this.#ownDays, imported: this.#importedDays, progress: this.progress });
		this.#setCards(all.cards);
		this.#setUnsent(new Set([...this.#unsent, ...waiting.cards.map((card) => card.word)]));
		this.#ownDays = all.days;
		store(DAYS_KEY, all.days);
		this.#setUnsentDays(all.unsentDays);
		this.#importedDays = all.imported;
		store(IMPORTED_DAYS_KEY, Object.keys(all.imported).length ? all.imported : null);
		this.#setProgress(all.progress);
		if (waiting.progress) this.#setUnsentProgress(true);
		if (waiting.settings && waiting.settings.updated_at > this.settings.updated_at) {
			this.settings = waiting.settings;
			store(SETTINGS_KEY, this.settings);
			this.#setUnsentSettings(true);
		}
		// The name its days are counted under, or they would be counted twice
		if (waiting.device) store(DEVICE_KEY, waiting.device);
		store(WAITING_KEY, Object.keys(others).length ? others : null);
	}

	/** The account has been deleted: nothing here is to wait for it. */
	accountDeleted(): void {
		const { [String(this.#userId)]: _, ...others } = parseRoom(read(WAITING_KEY), Date.now() + DAY);
		store(WAITING_KEY, Object.keys(others).length ? others : null);
		// Emptied here and not by the next page, which would take it for a
		// log-out and say that the cards are in the account
		this.#setCards(new Map());
		this.#setUnsent(new Set());
		this.#dropDays();
		this.#dropSettings();
		for (const key of [SYNCED_KEY, OWNER_KEY]) store(key, null);
		void dropKept();
	}

	/**
	 * What is still to be sent, as stored. Another tab may have answered cards
	 * without a connection, where only these marks say that the account lacks
	 * them: a tab writing its own older marks over them would lose the answers.
	 */
	#readUnsent(): void {
		if (!this.#userId) return;
		this.#unsent = new Set(readStrings(UNSENT_KEY).filter((word) => this.cards.has(word)));
		this.#unsentDays = new Set(readStrings(UNSENT_DAYS_KEY));
		this.#unsentProgress = read(UNSENT_PROGRESS_KEY) === true;
		this.#unsentSettings = read(UNSENT_SETTINGS_KEY) === true;
	}

	/**
	 * Browser only: read the stored cards and bring them in line with the
	 * account. Called by the pages that show reviews, so the dictionary pages
	 * cost the account nothing; a second call does nothing.
	 */
	load(): Promise<void> {
		this.peek();
		return (this.#loading ??= this.sync());
	}

	/**
	 * Fetch the words of these decks of common words, each once. They are the
	 * same for everyone and cached, and are needed to tell which cards belong
	 * to a deck that is switched on.
	 */
	fetchDecks(ids: readonly string[]): void {
		this.#wantsDecks ||= ids.length > 0;
		this.#fetchEach(ids);
		this.#fetchFurther();
	}

	/**
	 * The decks past the first 2,000 words, on a page that asked for decks,
	 * once the learner has got that far (furtherShown), or has cards begun that
	 * may be from them: those keep coming back though every deck is unticked.
	 */
	#fetchFurther(): void {
		if (!this.#wantsDecks) return;
		const first = COMMON_DECKS.every((deck) => this.common.has(deck.id))
			? new Set(COMMON_DECKS.flatMap((deck) => this.common.get(deck.id) ?? []))
			: null;
		const begun = first !== null && [...this.cards.keys()].some((word) => !isPointKey(word) && !first.has(word));
		if (begun || furtherShown(this.settings, this.start)) this.#fetchEach(FURTHER_DECKS.map((deck) => deck.id));
	}

	#fetchEach(ids: readonly string[]): void {
		for (const id of ids) {
			// Saved words and their lists are this browser's own; only the common decks are on the server.
			if (!COMMON_IDS.has(id) || this.#asked.has(id)) continue;
			this.#asked.add(id);
			void this.#fetchDeck(id)
				.then((found) => {
					this.common = new Map(this.common).set(id, found.words);
					this.#fetchFurther();
					this.related = {
						kin: new Map([...this.related.kin, ...Object.entries(found.kin ?? {})]),
						minor: new Set([...this.related.minor, ...(found.minor ?? [])])
					};
				})
				.catch(() => this.#asked.delete(id)); // asked again by the next call
		}
	}

	/** A common deck from the server, or as it was last kept when the server cannot be reached. */
	async #fetchDeck(id: string): Promise<KeptDeck> {
		try {
			if (this.offline) throw new Error('offline');
			const found = await askJson<KeptDeck>(`/api/review/deck/${id}`);
			void keepDeck(id, found);
			return found;
		} catch (error) {
			const kept = await keptDeck(id);
			if (!kept) throw error;
			return kept;
		}
	}

	/**
	 * Fetch the table the coverage figure is worked out from, once. The same
	 * for everyone and cached for a day; about 60 KB on the wire.
	 */
	fetchFrequency(): void {
		if (this.#askedFrequency) return;
		this.#askedFrequency = true;
		void fetch('/api/coverage')
			.then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
			.then((table: CoverageTable) => (this.frequency = table))
			.catch(() => (this.#askedFrequency = false)); // asked again by the next call
	}

	/**
	 * Browser only: read what this browser holds, without asking the account.
	 * Enough for the header's count of cards due; a second call does nothing.
	 */
	peek(): void {
		if (this.#read) return;
		this.#read = true;
		// Another tab reviewed a card or changed the settings.
		addEventListener('storage', (event) => {
			// Another account's cards, or none: not this page's to show
			if (!this.#mine()) return;
			// Logged in to this account again, with what this page had put aside
			if (event.key === OWNER_KEY) {
				this.#readAgain();
				// The other tab may not have fetched the cards: this one shows them
				if (this.#loading && !this.hasCopy) void this.sync();
			}
			if (event.key === UNSENT_KEY || event.key === UNSENT_DAYS_KEY || event.key === UNSENT_PROGRESS_KEY
				|| event.key === UNSENT_SETTINGS_KEY) this.#readUnsent();
			if (event.key === CARDS_KEY) this.cards = readCards();
			if (event.key === SETTINGS_KEY) this.settings = parseSettings(read(SETTINGS_KEY)) ?? DEFAULT_SETTINGS;
			if (event.key === DAYS_KEY) this.#ownDays = parseDays(read(DAYS_KEY));
			if (event.key === LETTER_DAYS_KEY) this.letterDays = parseDayList(read(LETTER_DAYS_KEY));
			if (event.key === PROGRESS_KEY) this.progress = parseRecords(read(PROGRESS_KEY), Date.now() + DAY);
		});
		// Come back to with the Back button, a page is as it was left and heard
		// nothing of what other pages stored meanwhile.
		addEventListener('pageshow', (event) => {
			if (event.persisted && this.#mine()) this.#readAgain();
		});
		// Leaving the page: send what was answered, while there is still time to.
		addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'hidden') {
				if (this.#owes) void this.sync();
			// Come back to: a phone that still had this page open offered the cards
			// answered on the laptop since, as they were before (2026-12-25)
			} else if (this.#loading && Date.now() - this.#exchanged > STALE_MS) void this.sync();
		});

		// A round finished without a connection waited for the next page to be opened
		addEventListener('online', () => {
			if (this.#owes || (this.#loading && !this.hasCopy)) void this.sync();
		});

		this.settings = parseSettings(read(SETTINGS_KEY)) ?? DEFAULT_SETTINGS;
		this.progress = parseRecords(read(PROGRESS_KEY), Date.now() + DAY);
		const owner = read(OWNER_KEY);
		if (this.#unsure) this.#userId = typeof owner === 'string' ? owner : null;
		const local = readCards();
		this.#ownDays = parseDays(read(DAYS_KEY));
		this.#importedDays = parseDays(read(IMPORTED_DAYS_KEY));
		// Before the account is looked at: the letters' days stay with this browser whoever signs in or out
		this.letterDays = parseDayList(read(LETTER_DAYS_KEY));

		if (!this.#userId) {
			// Just signed out: the cards were a copy of the account, and the next
			// person at this browser must not inherit them.
			if (owner) {
				this.#putAside(owner, this.#storedLacking(local));
				for (const key of [OWNER_KEY, SYNCED_KEY, UNSENT_KEY]) store(key, null);
				store(AWAY_KEY, true);
				this.#setCards(new Map());
				this.#dropDays();
				this.#dropSettings();
				void dropKept();
			} else this.cards = local;
			this.#away = read(AWAY_KEY) === true;
			this.#takeOldProgress();
			this.#takePastDays();
			this.ready = true;
			return;
		}

		if (owner === this.#userId) {
			this.cards = local;
			this.#otherDays = parseDays(read(OTHER_DAYS_KEY));
			this.#readUnsent();
			const synced = read(SYNCED_KEY);
			this.#synced = typeof synced === 'number' ? synced : 0;
		} else if (owner) {
			// A copy of some other account: it is not sent anywhere.
			this.#putAside(owner, this.#storedLacking(local));
			for (const key of [OWNER_KEY, SYNCED_KEY]) store(key, null);
			this.#setCards(new Map());
			this.#setUnsent(new Set());
			this.#dropDays();
			this.#dropSettings();
			void dropKept();
		} else {
			// First load after signing in: what was reviewed here while signed out joins the account.
			this.cards = local;
			this.#setUnsent(new Set(local.keys()));
			this.#setUnsentDays(Object.keys(this.#ownDays));
			this.#setUnsentProgress(Object.keys(this.progress).length > 0);
			// The account's own pace, decks and goal stand, if it has any: a deck
			// ticked on a new phone before logging in there replaced them all
			// (2026-12-25). These go along with the earliest time there is.
			if (this.settings.updated_at) {
				this.settings = { ...this.settings, updated_at: 1 };
				store(SETTINGS_KEY, this.settings);
			}
		}
		this.#takeWaiting(this.#userId);
		const device = read(DEVICE_KEY);
		this.#device = typeof device === 'string' ? device : crypto.randomUUID();
		store(DEVICE_KEY, this.#device);
		// From now on the copy is this account's, though it may not have answered
		// yet: what it lacks is marked above
		store(OWNER_KEY, this.#userId);
		store(AWAY_KEY, null);
		this.#claimed = read(OWNER_KEY) === this.#userId;
		this.#takeOldProgress();
		this.#takePastDays();
		this.ready = true;
		// Answers from a round without a connection, or from a page that could
		// not send its last: they go from whichever page is opened next, so that
		// someone who then logs out has not lost them. Nothing waiting, nothing asked.
		if (this.#owes) this.#loading ??= this.sync();
	}

	/**
	 * What this browser holds of the account, read anew. With when it last heard
	 * from the account and the name it counts its days under: after a log-out
	 * and a log-in in another tab both are new. A page that kept the old time
	 * asked only for what had changed since then, wrote that down as all there
	 * was, and every card before it was gone from this browser (2026-12-25).
	 */
	#readAgain(): void {
		const synced = read(SYNCED_KEY);
		this.#synced = typeof synced === 'number' ? synced : 0;
		this.#exchanged = 0;
		const device = read(DEVICE_KEY);
		if (typeof device === 'string') this.#device = device;
		this.#otherDays = parseDays(read(OTHER_DAYS_KEY));
		this.settings = parseSettings(read(SETTINGS_KEY)) ?? DEFAULT_SETTINGS;
		this.cards = readCards();
		this.#ownDays = parseDays(read(DAYS_KEY));
		this.#importedDays = parseDays(read(IMPORTED_DAYS_KEY));
		this.progress = parseRecords(read(PROGRESS_KEY), Date.now() + DAY);
		this.#readUnsent();
	}

	/** True while the last answer for `word` can still be taken back. */
	canUndo(word: string): boolean {
		// Not while it is being sent: the account's answer would bring it back. Nor
		// once put aside for an account that has been logged out of
		return !this.#userId || (this.#unsent.has(word) && !this.#sending.has(word) && this.#mine());
	}

	/** Keep the card as it stands after an answer. */
	record(card: ReviewCard): void {
		// The answers before this one go to the account now; this one waits,
		// so that it can be undone.
		void this.sync();
		// Later than the answer it follows, whatever this device's clock says:
		// with one twenty minutes slow the account kept the older of the two
		const had = this.cards.get(card.word);
		const last_review = Math.max(card.last_review, (had?.last_review ?? 0) + 1);
		this.#setCards(new Map(this.cards).set(card.word, { ...card, last_review, due: Math.max(card.due, last_review) }));
		if (this.#userId) this.#setUnsent(new Set(this.#unsent).add(card.word));
		else this.#markForOther(UNSENT_KEY, card.word);
		this.#count(last_review, 1);
	}

	/**
	 * Something that is no review was finished at `ms`, a whole round or a
	 * story: the day counts as practised. A second one that day adds nothing.
	 * Sends the account what the round changed as well, so a page that keeps a
	 * record of it does that first, with `send` false.
	 *
	 * `exercise` for one that today's list offers by turns and that has no day
	 * of its own in a record: the list says that it is done.
	 */
	finishRound(ms: number, exercise?: 'listening' | 'build' | 'stress'): void {
		this.peek();
		if (exercise) {
			// Always once, so that of two devices' copies the later day wins (progress.ts mergeSets)
			const mark = { [exercise]: { times: 1, day: dayNumber(ms) } };
			this.changeProgress('lately', withSets(this.progress.lately, mark, ms), false);
		}
		this.changeProgress('practice', withDay(this.progress.practice, ms));
	}

	/** The same for a round of the letters (/alphabet), whose days are also kept for themselves. */
	finishLetterRound(ms: number): void {
		this.peek();
		this.finishRound(ms);
		const days = addDay(this.letterDays, dayKey(ms));
		if (days === this.letterDays) return;
		this.letterDays = days;
		store(LETTER_DAYS_KEY, days);
	}

	/** Take back the last answer for a word: `before` is its card as it was, or null if it had none. */
	undo(word: string, before: ReviewCard | null): void {
		const answered = this.cards.get(word);
		if (answered) this.#count(answered.last_review, -1);
		const cards = new Map(this.cards);
		if (before) cards.set(word, before);
		else cards.delete(word);
		this.#setCards(cards);
		if (!before) this.#setUnsent(new Set([...this.#unsent].filter((w) => w !== word)));
	}

	/**
	 * Take in cards and day counts from another app (the Import page). A word
	 * that already has a card keeps whichever copy was reviewed later. Signed
	 * in, everything goes to the account at once; the promise settles when it
	 * has, or has failed and will be tried again with the next exchange.
	 */
	importCards(cards: ReviewCard[], days: DayCounts = {}): Promise<void> {
		this.peek();
		const merged = mergeCards(this.cards.values(), cards);
		this.#setCards(merged);
		if (this.#userId) {
			const taken = cards.filter((card) => merged.get(card.word) === card).map((card) => card.word);
			this.#setUnsent(new Set([...this.#unsent, ...taken]));
		} else if (read(OWNER_KEY)) {
			// As in #markForOther, for all of them at once
			store(UNSENT_KEY, [...new Set([...readStrings(UNSENT_KEY), ...cards.map((card) => card.word)])]);
		}
		if (Object.keys(days).length) {
			// Of a day imported before the larger count stays: the same deck brought
			// in twice counts once, and a second, smaller deck takes nothing away
			const had = this.#importedDays;
			this.#importedDays = {
				...had, ...Object.fromEntries(Object.entries(days).map(([day, count]) => [day, Math.max(count, had[day] ?? 0)]))
			};
			this.#keep(IMPORTED_DAYS_KEY, this.#importedDays);
		}
		return this.sync();
	}

	change(settings: Partial<Pick<ReviewSettings, 'new_per_day' | 'decks' | 'paused' | 'goal_days' | 'plan'>>): void {
		// Before the account has said what it has, these are not newer than its own:
		// one press on a new device put the defaults over them
		this.settings = { ...this.settings, ...settings, updated_at: this.hasCopy ? Date.now() : 1 };
		if (this.#mine()) store(SETTINGS_KEY, this.settings);
		if (this.#userId) this.#setUnsentSettings(true);
		else if (read(OWNER_KEY)) store(UNSENT_SETTINGS_KEY, true); // as in #markForOther
		this.#fetchFurther();
		void this.sync();
	}

	/**
	 * Keep a progress record as it now stands (a placement result taken or
	 * undone, review/progress.ts addResult and undoResult; letters learnt; a
	 * text read; a round of phrases), and send it to the account. With `send` false it waits for
	 * the next exchange, at the latest when the page is left: a letter is
	 * answered every second or two, and each needs no request of its own.
	 */
	changeProgress<K extends ProgressKind>(kind: K, record: NonNullable<ProgressRecords[K]>, send = true): void {
		// The days first, from the records as they were: this may replace the only trace of one
		this.#setProgress({ practice: { days: [], updated_at: 1 }, ...withPastDays(this.progress), [kind]: record });
		if (this.#userId) this.#setUnsentProgress(true);
		else if (read(OWNER_KEY)) store(UNSENT_PROGRESS_KEY, true); // as in #markForOther
		if (send) void this.sync();
	}

	/** Send what is still waiting to be sent, if anything, and settle when it has gone or could not: before logging out. */
	flush(): Promise<void> {
		return this.#owes ? this.sync() : this.#queue;
	}

	/** Send the account what it has not had, and take in what changed elsewhere. Does nothing signed out. */
	sync(): Promise<void> {
		if (!this.#userId || this.#unsure) return Promise.resolve();
		// Another tab has signed in to another account since: the session is
		// theirs now, and so would everything sent from here be.
		if (!this.#mine()) return Promise.resolve();
		this.#exchanged = Date.now();
		// What to send is settled now, not when its turn in the queue comes: an
		// answer given a moment after this call must wait for the next one, or
		// it could not be undone.
		const sending = [...this.#unsent].flatMap((word) => this.cards.get(word) ?? []);
		const days: DayCounts = {};
		for (const day of [...this.#unsentDays].slice(0, DAYS_MAX)) days[day] = this.#ownDays[day] ?? 0;
		const imported = this.#importedDays;
		const progress = this.#unsentProgress ? this.progress : null;
		const device = this.#device;
		const count = (by: number) => {
			const now = new Map(this.#sending);
			for (const { word } of sending) {
				const n = (now.get(word) ?? 0) + by;
				if (n > 0) now.set(word, n);
				else now.delete(word);
			}
			this.#sending = now;
		};
		if (sending.length) count(1);
		// Offline or the server failed: the cards stay marked as unsent and go with the next exchange.
		this.#queue = this.#queue
			.then(() => this.#sendImported(imported))
			.then(() => this.#exchange(sending, days, progress, device))
			.catch(() => {})
			.then(() => {
				if (sending.length) count(-1);
			});
		return this.#queue;
	}

	/**
	 * Give the account the imported day counts, under their own name. Once it
	 * has them they come back with the other browsers' counts, so this
	 * browser's copy is dropped.
	 */
	async #sendImported(imported: DayCounts): Promise<void> {
		const entries = Object.entries(imported);
		for (let i = 0; i < entries.length; i += DAYS_MAX) {
			const res = await fetch('/api/review/sync', {
				method: 'POST',
				headers: { 'content-type': 'application/json', ...accountHeader(this.#userId) },
				signal: AbortSignal.timeout(SYNC_WAIT_MS),
				body: JSON.stringify({ device: IMPORT_DEVICE, days: Object.fromEntries(entries.slice(i, i + DAYS_MAX)) })
			});
			if (!res.ok) throw new Error(String(res.status));
		}
		if (entries.length && this.#importedDays === imported) {
			this.#importedDays = {};
			this.#keep(IMPORTED_DAYS_KEY, null);
		}
	}

	async #exchange(sending: ReviewCard[], days: DayCounts, progress: ProgressRecords | null, device: string): Promise<void> {
		const batches: ReviewCard[][] = [];
		for (let i = 0; i < sending.length; i += SYNC_MAX) batches.push(sending.slice(i, i + SYNC_MAX));
		if (!batches.length) batches.push([]);

		for (const [i, batch] of batches.entries()) {
			const last = i === batches.length - 1;
			const since = this.#synced;
			const { settings } = this;
			const body = new Blob([JSON.stringify({
				cards: batch,
				...(last
					? { since, settings, device, days, ...(progress ? { progress } : {}) }
					: {})
			})]);
			const res = await fetch('/api/review/sync', {
				method: 'POST',
				headers: { 'content-type': 'application/json', ...accountHeader(this.#userId) },
				// Kept alive, so an exchange begun as the page is left still arrives.
				keepalive: body.size <= KEEPALIVE_MAX,
				// Exchanges wait in line, so one that stalls would hold back every
				// later one. A closed page's timer never fires, so this does not cut
				// short an exchange sent as the page is left.
				signal: AbortSignal.timeout(SYNC_WAIT_MS),
				body
			});
			if (!res.ok) throw new Error(String(res.status));
			const answer: SyncAnswer = await res.json();
			// A card answered again while this was on its way is still unsent.
			const sent = new Set(batch.filter((card) => this.cards.get(card.word) === card).map((card) => card.word));
			this.#setUnsent(new Set([...this.#unsent].filter((word) => !sent.has(word))));
			if (!last) continue;

			this.#setCards(mergeCards(this.cards.values(), parseCards(answer.cards, Date.now() + DAY)));
			const theirs = parseSettings(answer.settings);
			// Or as old: both were chosen before logging in, and the account's came first
			const mine = this.settings.updated_at;
			if (theirs && (theirs.updated_at > mine || (theirs.updated_at === 1 && mine === 1))) {
				this.settings = theirs;
				if (this.#mine()) store(SETTINGS_KEY, theirs);
			}
			if (this.#unsentSettings && (this.settings === settings || this.settings === theirs)) this.#setUnsentSettings(false);
			// A day reviewed on again while this was on its way is still unsent.
			this.#setUnsentDays([...this.#unsentDays].filter((day) => !(day in days) || this.#ownDays[day] !== days[day]));
			// The account's records, joined with any changed here while this was on its way
			const sentAsIs = progress !== null && this.progress === progress;
			this.#setProgress(mergeRecords(this.progress, parseRecords(answer.progress, Date.now() + DAY)));
			if (sentAsIs) this.#setUnsentProgress(false);
			// A new browser hears of the practice here, from an account that has not its days yet
			this.#takePastDays();
			this.#otherDays = parseDays(answer.days);
			// Read anew meanwhile (#readAgain): this answer lacks what is older than it asked for
			if (this.#synced !== since) return;
			this.#synced = answer.now;
			// Logged out in another tab while this was on its way: the browser is no longer this account's
			if (!this.#mine()) return;
			store(OTHER_DAYS_KEY, this.#otherDays);
			store(SYNCED_KEY, answer.now);
		}
	}
}

const COMMON_IDS = new Set<string>(ALL_COMMON_DECKS.map((deck) => deck.id));

const KEY = Symbol('review');

export function provideReview(userId: string | null, offline = false, unsure = offline): Review {
	return setContext(KEY, new Review(userId, offline, unsure));
}

export function useReview(): Review {
	return getContext<Review>(KEY);
}
