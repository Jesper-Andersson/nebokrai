// The visitor's saved words, in the browser.
//
// Signed out, the list lives only in this browser's localStorage. Signed in,
// the account holds the list and localStorage is a copy of it: a change is
// shown at once, sent to the server, and undone if the server refuses.
//
// Which words have been exported (the Saved page's Export menu) is remembered
// beside the list and travels the same way: in this browser while signed out,
// in the account when signed in. A mark outlives its word being removed,
// because the card made from it is still in the visitor's flashcard app if
// the word is saved again.
//
// The lists the words are sorted into (lists.ts has the rules) travel the same
// way again. A list holds saved words only, so removing a word takes it out of
// its lists.
//
// A change that has not reached the account when the page is closed is sent at
// the next visit, and one refused because the login had expired once the
// visitor has logged in again (unsent.ts).
//
// One object per page, shared through Svelte context like the settings (a
// module variable would be shared between visitors on the server).
import { getContext, setContext } from 'svelte';
import { SEND_WAIT_MS, accountHeader } from './ask.ts';
import {
	cleanListName, fitListName, nameTaken, newListId, parseLists, pruneLists, rebased, renamed, withList, withWords, withoutList, withoutWords
} from './lists.ts';
import { checkedPlace } from './met.ts';
import { parseMeaning } from './meaning.ts';
import { dropChange, keepChange, markChange, mayOutlive, settles, waitingFor, type Change } from './unsent.ts';
import { MAX_LISTS, MAX_SAVED, type ExportedMarks, type SavedWord, type WordList } from './saved.ts';

const LIST_KEY = 'saved';
/** The id of the account the stored list is a copy of. Absent while signed out. */
const OWNER_KEY = 'saved-owner';
/** When each word was last exported: `{ "книга": 1794400000000 }`. */
const EXPORTED_KEY = 'saved-exported';
/** The lists, each with its words: `WordList[]`, oldest first. */
const LISTS_KEY = 'saved-lists';

const browser = () => localStorage;
/** Words to one change, where many are kept to be sent later: well below UNSENT_BODY_MAX. */
const KEPT_PART = 400;

/**
 * One change as a request. A small one is kept alive, so that leaving the page
 * does not stop it. The answer is read to its end though only its status is
 * used: unread, it counts as still on its way, and after some twenty changes
 * in a row the browser had no room for more of them, nor for the flashcards'
 * own, until the first ones timed out (2026-12-25).
 */
async function request({ method, url, body, owner }: Omit<Change, 'id' | 'at'>): Promise<Response> {
	const res = await fetch(url, {
		method,
		headers: { ...accountHeader(owner), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
		...(body === undefined ? {} : { body }),
		keepalive: mayOutlive(body),
		signal: AbortSignal.timeout(SEND_WAIT_MS)
	});
	await res.text().catch(() => '');
	return res;
}

function readList(): SavedWord[] {
	try {
		const list: unknown = JSON.parse(localStorage.getItem(LIST_KEY) ?? '[]');
		if (!Array.isArray(list)) return [];
		return list.filter((i) => typeof i?.word === 'string' && typeof i?.saved_at === 'number');
	} catch {
		return []; // storage blocked, or not JSON
	}
}

/** The account the lists kept in this browser are a copy of; undefined where storage is blocked. */
function copyOf(): string | null | undefined {
	try {
		return localStorage.getItem(OWNER_KEY);
	} catch {
		return undefined;
	}
}

function readExported(): Map<string, number> {
	try {
		const marks: unknown = JSON.parse(localStorage.getItem(EXPORTED_KEY) ?? '{}');
		if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return new Map();
		return new Map(Object.entries(marks).filter((mark): mark is [string, number] => typeof mark[1] === 'number'));
	} catch {
		return new Map(); // storage blocked, or not JSON
	}
}

function readLists(): WordList[] {
	try {
		return parseLists(JSON.parse(localStorage.getItem(LISTS_KEY) ?? '[]'));
	} catch {
		return []; // storage blocked, or not JSON
	}
}

/**
 * The ids of the lists a newly saved word goes into without asking; absent
 * while the bookmark still asks. A habit of this browser, like the Anki
 * settings, so the account does not hold it.
 */
const DEFAULT_KEY = 'saved-default-lists';

function readDefault(): string[] | null {
	try {
		const ids: unknown = JSON.parse(localStorage.getItem(DEFAULT_KEY) ?? 'null');
		return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : null;
	} catch {
		return null; // storage blocked, or not JSON
	}
}

function store(key: string, value: string | null): void {
	try {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
	} catch {
		// Storage blocked or full: the list still works until the page is closed.
	}
}

/** Words removed together, and what each of their lists held of them: what Undo needs. */
export interface RemovedWords {
	items: SavedWord[];
	lists: WordList[];
}

export class SavedWords {
	/** Newest first. */
	items = $state.raw<SavedWord[]>([]);
	/** The lists the words are sorted into, oldest first. */
	lists = $state.raw<WordList[]>([]);
	/**
	 * Where a newly saved word goes without asking: the ids of some lists, or
	 * none of them for "in no list". Null while the bookmark asks each time.
	 */
	defaultLists = $state.raw<string[] | null>(null);
	/** False until the browser's list has been read. */
	ready = $state(false);
	/** On /review/offline it is known only once the browser's copy has been read (load). */
	signedIn = $state(false);
	/** The account's last answer was that nobody is logged in: the login has run out since the page was opened. */
	expired = $state(false);

	#words = $derived(new Map(this.items.map((i) => [i.word, i])));
	#exported = $state.raw(new Map<string, number>());
	#listsByWord = $derived.by(() => {
		const byWord = new Map<string, WordList[]>();
		for (const list of this.lists) {
			for (const word of list.words) {
				const lists = byWord.get(word);
				if (lists) lists.push(list);
				else byWord.set(word, [list]);
			}
		}
		return byWord;
	});
	#userId: string | null;
	/** This browser's lists have been this account's since the page was opened. */
	#claimed = false;
	/** Settles when the account's list has come, or will not. */
	#reading: Promise<void> = Promise.resolve();
	/** Imports on their way, which take longer than a word: logging out waits for them. */
	importing = 0;
	/** The last change sent to the account; the next one waits for it. */
	#queue: Promise<unknown> = Promise.resolve();
	/**
	 * Words saved or removed here whose request has not been answered yet: the
	 * word as saved, or null when removed, in a box of its own so a later click
	 * on the same word can be told apart. A list that arrives meanwhile (the
	 * account's answer to load(), another tab's copy) was read before the
	 * change, so the change is laid over it instead of being lost.
	 */
	#pending = new Map<string, { item: SavedWord | null }>();

	/** On /review/offline, and where the server could not look up who is signed in: the account is not asked, and the list is the copy of whoever it was last for (review.svelte.ts). */
	readonly #unsure: boolean;

	constructor(userId: string | null, unsure = false) {
		this.#userId = userId;
		this.#unsure = unsure;
		this.signedIn = userId !== null;
	}

	/**
	 * Whether this browser's lists are still this page's account's, or nobody's
	 * yet. Another tab may have logged out since, or logged in as someone else,
	 * and they must not find this account's words among theirs.
	 */
	#mine(): boolean {
		const owner = copyOf();
		return owner === undefined || !this.#userId || owner === this.#userId || (owner === null && !this.#claimed);
	}

	/** The saved words, for whoever keeps something about them in this browser; null when it is no longer this account's. */
	ownWords(): string[] | null {
		return this.#mine() ? this.items.map((item) => item.word) : null;
	}

	#keep(key: string, value: string): void {
		if (this.#mine()) store(key, value);
	}

	/** Settles when every change made so far has been answered: before logging out. */
	flush(): Promise<unknown> {
		return this.#queue;
	}

	has(word: string): boolean {
		return this.#words.has(word);
	}

	/** When the word was saved (ms). */
	savedAt(word: string): number | undefined {
		return this.#words.get(word)?.saved_at;
	}

	/** Which meaning the word was saved with (meaning.ts); undefined when nothing says. */
	meaningOf(word: string): string | undefined {
		return parseMeaning(this.#words.get(word)?.meaning);
	}

	/** The meanings these words were saved with, as the server is asked with them: `{ "ніж": "noun|ніж|knife" }`. */
	meaningsOf(words: readonly string[]): Record<string, string> {
		return Object.fromEntries(words.flatMap((word) => {
			const meaning = this.meaningOf(word);
			return meaning ? [[word, meaning] as const] : [];
		}));
	}

	/** The line of our own texts the word was saved from (met.ts); undefined when it was saved elsewhere. */
	placeOf(word: string): string | undefined {
		return checkedPlace(this.#words.get(word)?.place);
	}

	/** Where these words were met, as the server is asked with them. */
	placesOf(words: readonly string[]): Record<string, string> {
		return Object.fromEntries(words.flatMap((word) => {
			const place = this.placeOf(word);
			return place ? [[word, place] as const] : [];
		}));
	}

	/** The lists this word is in, oldest first. */
	listsOf(word: string): WordList[] {
		return this.#listsByWord.get(word) ?? [];
	}

	/** When the word was last exported from this browser (milliseconds), if it ever was. */
	exportedAt(word: string): number | undefined {
		return this.#exported.get(word);
	}

	/** Remember that these words have just been exported. */
	async markExported(words: string[]): Promise<void> {
		const now = Date.now();
		this.#setExported(new Map([...this.#exported, ...words.map((w) => [w, now] as const)]));
		if (!this.#userId) return;
		// Not undone if this fails: the file has been downloaded either way. The
		// marks then last until the next page load, which shows the account's.
		await request({ owner: this.#userId, method: 'POST', url: '/api/saved/exported', body: JSON.stringify({ words }) }).catch(() => null);
	}

	#setExported(marks: Map<string, number>): void {
		this.#exported = marks;
		this.#keep(EXPORTED_KEY, JSON.stringify(Object.fromEntries(marks)));
	}

	#set(items: SavedWord[]): void {
		this.items = items;
		this.#keep(LIST_KEY, JSON.stringify(items));
	}

	/** The list with this page's unanswered changes laid over it, newest first. */
	#withPending(list: SavedWord[]): SavedWord[] {
		if (this.#pending.size === 0) return list;
		const kept = list.filter((i) => !this.#pending.has(i.word));
		const saved = [...this.#pending.values()].flatMap(({ item }) => (item ? [item] : []));
		return [...saved, ...kept].sort((a, b) => b.saved_at - a.saved_at);
	}

	/** The account's lists, with what was done here since `before` (lists.ts). */
	#withNewer(answer: WordList[], before: WordList[]): WordList[] {
		return rebased(answer, before, this.lists, new Set(this.items.map((i) => i.word)));
	}

	/** Send one word's change, keeping it laid over any list that arrives until the account answers. */
	async #sendWord(word: string, item: SavedWord | null, method: 'PUT' | 'DELETE', body?: unknown): Promise<boolean> {
		const mark = { item };
		this.#pending.set(word, mark);
		const ok = await this.#send(method, `/api/saved/${encodeURIComponent(word)}`, body, true);
		// A later click on the same word is still on its way: it stays laid over.
		const done = () => {
			if (this.#pending.get(word) === mark) this.#pending.delete(word);
		};
		// So does one the account took while its list was on the way here: the list may be from before
		if (ok) void this.#reading.then(done);
		else done();
		return ok;
	}

	#setLists(lists: WordList[]): void {
		this.lists = lists;
		this.#keep(LISTS_KEY, JSON.stringify(lists));
	}

	/** Choose where newly saved words go without asking, or null to be asked each time. */
	setDefaultLists(ids: string[] | null): void {
		this.defaultLists = ids;
		if (!this.#mine()) return;
		store(DEFAULT_KEY, ids === null ? null : JSON.stringify(ids));
	}

	/**
	 * Where new words go names lists by their ids, and a list can be gone by now:
	 * deleted on another device, or folded into the account's list of the same
	 * name. New words then went to no list, and nothing asked. The list of that
	 * name takes its place; with none left, the bookmark asks again.
	 */
	#settleDefault(before: WordList[]): void {
		if (!this.defaultLists?.length) return;
		const ids = this.defaultLists.flatMap((id) => {
			if (this.lists.some((l) => l.id === id)) return [id];
			const name = before.find((l) => l.id === id)?.name;
			return this.lists.find((l) => name && nameTaken([l], name))?.id ?? [];
		});
		if (ids.join() !== this.defaultLists.join()) this.setDefaultLists(ids.length ? [...new Set(ids)] : null);
	}

	/**
	 * Send a change to the account and say whether it was accepted. Signed
	 * out there is no one to tell, so the answer is yes.
	 *
	 * Changes go one at a time, in the order they were made. A word is often
	 * saved and put in a list within a second, and the server skips a word
	 * that is not saved yet: sent side by side, the second request could
	 * arrive first and be lost while this browser showed it as done. While a
	 * change waits its turn it is written down, in case the page is closed first.
	 *
	 * With `afterLogin`, one refused because the login has run out stays written
	 * down, to be sent once they have logged in: for changes whose message says so.
	 */
	#send(method: 'PUT' | 'POST' | 'DELETE', url: string, body?: unknown, afterLogin = false): Promise<boolean> {
		// Logged out, there may still have been a log-in in another tab since: the
		// browser's words are that account's now, and its next page sends this one
		const owner = this.#userId ?? copyOf();
		if (!owner) return Promise.resolve(true);
		const change: Change = {
			id: crypto.randomUUID(), owner, at: Date.now(), method, url,
			...(body === undefined ? {} : { body: JSON.stringify(body) })
		};
		keepChange(browser, change);
		if (!this.#userId) return Promise.resolve(true);
		const sent = this.#queue.then(async () => {
			markChange(browser, change.id, true);
			// Another tab has since logged in as someone else, and the browser would
			// send this with their login: it is not theirs
			if (!this.#mine()) {
				this.expired = true;
				if (afterLogin) markChange(browser, change.id, false);
				else dropChange(browser, change.id);
				return false;
			}
			try {
				const res = await request(change);
				this.expired = res.status === 401;
				if (this.expired && afterLogin) markChange(browser, change.id, false);
				else dropChange(browser, change.id);
				return res.ok;
			} catch {
				this.expired = false;
				dropChange(browser, change.id);
				return false; // offline, or no answer in time
			}
		});
		this.#queue = sent;
		return sent;
	}

	/** Send what an earlier visit left behind. Changes made meanwhile wait for it. */
	#sendLeft(owner: string): Promise<unknown> {
		const left = waitingFor(browser, owner, Date.now());
		if (!left.length) return Promise.resolve();
		this.#queue = this.#queue.then(async () => {
			for (const change of left) {
				markChange(browser, change.id, true);
				try {
					const { status } = await request(change);
					if (settles(status)) dropChange(browser, change.id);
					else markChange(browser, change.id, false);
				} catch (error) {
					// No connection: it goes at the next visit, with the rest. After a
					// wait with no answer it may have arrived, and is not sent again.
					if ((error as Error).name !== 'TimeoutError') markChange(browser, change.id, false);
					return;
				}
			}
		});
		return this.#queue;
	}

	/** Browser only, once per page load: read the stored list and bring it in line with the account. */
	async load(): Promise<void> {
		// Another tab saved or removed a word, or changed a list. Without the
		// lists here, this tab's next change would write its old copy over them.
		addEventListener('storage', (event) => {
			if (!this.#mine()) return;
			if (event.key === LIST_KEY) this.items = this.#withPending(readList());
			if (event.key === LISTS_KEY) this.lists = readLists();
			if (event.key === EXPORTED_KEY) this.#exported = readExported();
			if (event.key === DEFAULT_KEY) this.defaultLists = readDefault();
		});

		const local = readList();
		let owner: string | null = null;
		try {
			owner = localStorage.getItem(OWNER_KEY);
		} catch {
			// storage blocked
		}
		if (this.#unsure) {
			this.#userId = owner;
			this.signedIn = owner !== null;
		}
		// The marks go with the list: after signing out, or signing in to another
		// account, they are someone else's.
		const localMarks = owner && owner !== this.#userId ? new Map<string, number>() : readExported();
		this.#setExported(localMarks);
		// So do the lists. Words that are no longer saved are dropped from them:
		// a tab still running the site as it was before lists removes a word
		// without knowing it is in one.
		const localLists = owner && owner !== this.#userId
			? []
			: pruneLists(readLists(), new Set(local.map((i) => i.word)));
		// And the choice of where new words go, which names those lists.
		if (owner && owner !== this.#userId) {
			this.defaultLists = null;
			store(DEFAULT_KEY, null);
		} else this.defaultLists = readDefault();

		if (!this.#userId) {
			// Just signed out: the list was a copy of the account, and the next
			// person at this browser must not inherit it.
			if (owner) {
				store(OWNER_KEY, null);
				this.#set([]);
				this.#setLists([]);
			} else {
				this.items = local;
				this.lists = localLists;
			}
			this.ready = true;
			return;
		}

		const mine = owner === this.#userId;
		this.#claimed = mine && copyOf() === this.#userId;
		// Show the copy while the account answers. So too the words saved here while
		// signed out, on their way to it: with none shown, a word saved in that
		// moment was written down as the only one, and when the way failed the
		// others were lost for good (2026-12-23).
		if (mine || !owner) {
			this.items = local;
			this.lists = localLists;
		} else {
			// The copy is of another account, which still has it all
			store(OWNER_KEY, null);
			this.#set([]);
			this.#setLists([]);
			this.#setExported(new Map());
		}
		this.ready = mine;
		if (this.#unsure) return;
		// Before the account is asked for its list, or the answer would lack them
		await this.#sendLeft(this.#userId);
		// A change made while the words saved here are on their way goes after
		// them: a word removed first would come back with them
		let settled = () => {};
		if (!mine) this.#queue = this.#queue.then(() => new Promise<void>((resolve) => (settled = resolve)));
		let read = () => {};
		this.#reading = new Promise<void>((resolve) => (read = resolve));
		try {
			// First load after signing in: words saved here while signed out join
			// the account, with their lists and exported marks. (A copy of some
			// other account is not sent anywhere.)
			const merge = () => fetch('/api/saved/merge', {
				method: 'POST',
				headers: { 'content-type': 'application/json', ...accountHeader(this.#userId) },
				signal: AbortSignal.timeout(4 * SEND_WAIT_MS),
				body: JSON.stringify({
					words: owner ? [] : local,
					exported: owner ? {} : Object.fromEntries(localMarks),
					lists: owner ? [] : localLists
				})
			});
			const res = await (mine ? fetch('/api/saved', {
				headers: accountHeader(this.#userId), signal: AbortSignal.timeout(4 * SEND_WAIT_MS)
			}) : merge());
			if (!res.ok) throw new Error(String(res.status));
			const account: { words: SavedWord[]; exported?: ExportedMarks; lists?: unknown } = await res.json();
			// A word saved or removed while the answer was on its way is not in it.
			this.#set(this.#withPending(account.words));
			this.#setExported(new Map(Object.entries(account.exported ?? {})));
			// No lists in the answer: during a deploy this page can meet the
			// server as it was before lists. This browser's lists are then kept,
			// and without the owner mark the next page load merges them again.
			const answered = Array.isArray(account.lists);
			if (answered) {
				// What was done to the lists while the answer was on its way is not in it either
				this.#setLists(this.#withNewer(parseLists(account.lists), localLists));
				this.#settleDefault(localLists);
			}
			if (!mine && answered && this.#mine()) {
				store(OWNER_KEY, this.#userId);
				this.#claimed = true;
			}
		} catch {
			// Offline or the server failed: this browser keeps what it has. Without
			// the owner mark, the next page load tries the merge again.
		}
		settled();
		read();
		this.ready = true;
	}

	/**
	 * Save the word, or remove it if it is saved. The change shows at once; the
	 * answer is false if the account refused it and it was undone.
	 */
	toggle(word: string): Promise<boolean> {
		return this.has(word) ? this.remove(word) : this.save(word);
	}

	/**
	 * Save the word with the meaning it was seen with (meaning.ts), and put it
	 * in these lists: what Undo gives back to a word that was removed, with the
	 * day it was saved (`savedAt`), which has its place in the list. `place` is
	 * the line of our own texts it stands in (met.ts). False if the account
	 * refused it and it was undone.
	 */
	async save(word: string, listIds: string[] = [], meaning?: string, savedAt?: number, place?: string): Promise<boolean> {
		if (this.has(word) || this.items.length >= MAX_SAVED) return true;
		const item: SavedWord = { word, saved_at: savedAt ?? Date.now(), ...(meaning ? { meaning } : {}), ...(place ? { place } : {}) };
		this.#set([item, ...this.items].sort((a, b) => b.saved_at - a.saved_at));
		const ids = listIds.filter((id) => this.lists.some((l) => l.id === id));
		if (ids.length) this.#setLists(ids.reduce((lists, id) => withWords(lists, id, [word]), this.lists));
		const body = {
			...(ids.length ? { lists: ids } : {}), ...(meaning ? { meaning } : {}), ...(place ? { place } : {}),
			...(savedAt === undefined ? {} : { saved_at: savedAt })
		};
		if (await this.#sendWord(word, item, 'PUT', Object.keys(body).length ? body : undefined)) return true;
		// Undo only this word: other words may have changed in the meantime.
		this.#set(this.items.filter((i) => i.word !== word));
		this.#setLists(withoutWords(this.lists, null, [word]));
		return false;
	}

	/**
	 * Have a saved word stand for another of its meanings. It keeps its date,
	 * its lists and its card's schedule: a meaning not known yet is answered
	 * "Again" and comes back soon by itself. False if the account refused it
	 * and it was undone.
	 */
	async setMeaning(word: string, meaning: string): Promise<boolean> {
		const before = this.#words.get(word);
		if (!before || before.meaning === meaning) return true;
		const item = { ...before, meaning };
		const put = (to: SavedWord) => this.#set(this.items.map((i) => (i.word === word ? to : i)));
		put(item);
		// The lists and the place go along: this change takes the place of one to the same word still waiting (unsent.ts)
		const lists = this.listsOf(word).map((l) => l.id);
		if (await this.#sendWord(word, item, 'PUT', { meaning, ...(lists.length ? { lists } : {}), ...(before.place ? { place: before.place } : {}) })) return true;
		if (this.meaningOf(word) === meaning) put(before);
		return false;
	}

	/** Remove the word, which also takes it out of its lists. False if the account refused it and it was undone. */
	async remove(word: string): Promise<boolean> {
		const before = this.items.find((i) => i.word === word);
		if (!before) return true;
		const ids = this.listsOf(word).map((l) => l.id);
		this.#set(this.items.filter((i) => i.word !== word));
		this.#setLists(withoutWords(this.lists, null, [word]));
		if (await this.#sendWord(word, null, 'DELETE')) return true;
		// Undo only this word, as above. A list deleted in the meantime stays deleted.
		if (!this.has(word)) this.#set([...this.items, before].sort((a, b) => b.saved_at - a.saved_at));
		this.#setLists(ids.reduce((lists, id) => withWords(lists, id, [word]), this.lists));
		return false;
	}

	/**
	 * Remove many words in one request, which also takes them out of their
	 * lists. Returns what was removed, for restoreWords(), and whether the
	 * account took it; if it refused, the words are back already.
	 */
	removeWords(words: string[]): { removed: RemovedWords; answer: Promise<boolean> } {
		const gone = new Set(words);
		const removed: RemovedWords = {
			items: this.items.filter((i) => gone.has(i.word)),
			lists: this.lists.flatMap((l) => {
				const had = l.words.filter((w) => gone.has(w));
				return had.length ? [{ ...l, words: had }] : [];
			})
		};
		this.#set(this.items.filter((i) => !gone.has(i.word)));
		this.#setLists(withoutWords(this.lists, null, words));
		const answer = this.#sendWords(removed.items.map((i) => [i.word, null]), '/api/saved/remove', {
			words: removed.items.map((i) => i.word)
		}).then((ok) => {
			if (!ok) this.#putBack(removed);
			return ok;
		});
		return { removed, answer };
	}

	/**
	 * Undo removeWords(): the words come back where they stood, with the dates
	 * they were saved on, and into those of their lists that are still there.
	 * False if the account refused.
	 */
	async restoreWords(removed: RemovedWords): Promise<boolean> {
		const back = this.#putBack(removed);
		const ok = await this.#sendWords(back.items.map((i) => [i.word, i]), '/api/saved/merge', {
			words: back.items, lists: back.lists
		});
		if (ok) return true;
		const words = back.items.map((i) => i.word);
		this.#set(this.items.filter((i) => !words.includes(i.word)));
		this.#setLists(withoutWords(this.lists, null, words));
		return false;
	}

	/** Lay removed words back over the list as it is now. Returns those that were put back. */
	#putBack({ items, lists }: RemovedWords): RemovedWords {
		// One saved again in the meantime stays as it is
		const room = Math.max(0, MAX_SAVED - this.items.length);
		const back = items.filter((i) => !this.has(i.word)).slice(0, room);
		const words = new Set(back.map((i) => i.word));
		const into = lists
			.filter((l) => this.lists.some((now) => now.id === l.id))
			.map((l) => ({ ...l, words: l.words.filter((w) => words.has(w)) }));
		this.#set([...this.items, ...back].sort((a, b) => b.saved_at - a.saved_at));
		this.#setLists(into.reduce((now, l) => withWords(now, l.id, l.words), this.lists));
		return { items: back, lists: into };
	}

	/** Send a change to many words, each laid over any list that arrives until the account answers (#sendWord). */
	async #sendWords(changes: [word: string, item: SavedWord | null][], url: string, body: unknown): Promise<boolean> {
		if (!changes.length) return true;
		const marks = changes.map(([word, item]) => [word, { item }] as const);
		for (const [word, mark] of marks) this.#pending.set(word, mark);
		const ok = await this.#send('POST', url, body);
		const done = () => {
			for (const [word, mark] of marks) if (this.#pending.get(word) === mark) this.#pending.delete(word);
		};
		// As in #sendWord
		if (ok) void this.#reading.then(done);
		else done();
		return ok;
	}

	/**
	 * Make a list, with these saved words in it. Returns the list, or why
	 * there is none: the name is empty or too long, another list has it, or
	 * there are MAX_LISTS already.
	 */
	createList(rawName: string, words: string[] = []): WordList | 'invalid' | 'taken' | 'full' {
		const name = cleanListName(rawName);
		if (name === null) return 'invalid';
		if (nameTaken(this.lists, name)) return 'taken';
		if (this.lists.length >= MAX_LISTS) return 'full';
		const list: WordList = {
			id: newListId(), name, created_at: Date.now(), words: words.filter((w) => this.has(w))
		};
		this.#setLists(withList(this.lists, list));
		this.#sendList(list);
		return list;
	}

	/**
	 * Put back a list that deleteList() returned (Undo). False if its name
	 * has been taken since, or there is no room for it any more.
	 */
	restoreList(list: WordList): boolean {
		if (nameTaken(this.lists, list.name, list.id) || this.lists.length >= MAX_LISTS) return false;
		const restored = { ...list, words: list.words.filter((w) => this.has(w)) };
		this.#setLists(withList(this.lists, restored));
		this.#sendList(restored);
		return true;
	}

	/** Tell the account about a whole list; take it away again here if the account refuses it. */
	#sendList(list: WordList): void {
		const url = `/api/lists/${list.id}`;
		void this.#send('PUT', url, { name: list.name }).then((ok) => {
			if (!ok) this.#setLists(withoutList(this.lists, list.id));
		});
		if (!list.words.length) return;
		void this.#send('POST', `${url}/words`, { add: list.words }).then((ok) => {
			if (!ok) this.#setLists(withoutWords(this.lists, list.id, list.words));
		});
	}

	renameList(id: string, rawName: string): 'ok' | 'invalid' | 'taken' {
		const before = this.lists.find((l) => l.id === id);
		const name = cleanListName(rawName);
		if (!before || name === null) return 'invalid';
		if (nameTaken(this.lists, name, id)) return 'taken';
		if (name === before.name) return 'ok';
		this.#setLists(renamed(this.lists, id, name));
		void this.#send('PUT', `/api/lists/${id}`, { name }).then((ok) => {
			if (!ok) this.#setLists(renamed(this.lists, id, before.name));
		});
		return 'ok';
	}

	/** Delete a list; its words stay saved. Returns it as it was, for Undo. */
	deleteList(id: string): WordList | undefined {
		const before = this.lists.find((l) => l.id === id);
		if (!before) return undefined;
		this.#setLists(withoutList(this.lists, id));
		// New words were going here: with nowhere left to put them, ask again.
		if (this.defaultLists?.includes(id)) {
			const rest = this.defaultLists.filter((other) => other !== id);
			this.setDefaultLists(rest.length ? rest : null);
		}
		void this.#send('DELETE', `/api/lists/${id}`).then((ok) => {
			if (!ok && !nameTaken(this.lists, before.name)) this.#setLists(withList(this.lists, before));
		});
		return before;
	}

	/**
	 * Save many words at once, in this order, and put them all in a list named
	 * `listName` (made if there is none by that name). The import page's last
	 * step. Signed in, it is one POST /api/saved/merge, which skips words
	 * beyond the limit and folds the list into one of the same name. `meanings`
	 * says which meaning a word is saved with, where that is not its commonest
	 * (chosen-meanings.ts), and `places` the line it stands in (met.ts); a word
	 * that was saved before keeps its own. Returns
	 * how many words were newly saved, or null if the account refused.
	 */
	async importWords(words: string[], listName: string, meanings: Readonly<Record<string, string>> = {}, places: Readonly<Record<string, string>> = {}): Promise<number | null> {
		const now = Date.now();
		const fresh = words.filter((w) => !this.has(w)).slice(0, Math.max(0, MAX_SAVED - this.items.length));
		// A moment apart, so the Saved page, newest first, shows them in the file's order
		const items = fresh.map((word, i): SavedWord => ({
			word, saved_at: now - i, ...(Object.hasOwn(meanings, word) ? { meaning: meanings[word] } : {}),
			...(Object.hasOwn(places, word) ? { place: places[word] } : {})
		}));
		const saved = new Set([...this.items.map((i) => i.word), ...fresh]);
		const name = cleanListName(fitListName(listName));
		const existing = name ? this.lists.find((l) => nameTaken([l], name)) : undefined;
		const list: WordList | null = !name
			? null
			: existing ?? (this.lists.length < MAX_LISTS ? { id: newListId(), name, created_at: now, words: [] } : null);

		const before = this.lists;
		this.#set([...items, ...this.items].sort((a, b) => b.saved_at - a.saved_at));
		if (list) {
			const inList = words.filter((w) => saved.has(w));
			this.#setLists(existing ? withWords(this.lists, list.id, inList) : withList(this.lists, { ...list, words: inList }));
		}
		const sentList = list && this.lists.find((l) => l.id === list.id);
		const body = JSON.stringify({ words: items, lists: sentList ? [sentList] : [] });
		if (!this.#userId) {
			// As in #send: the browser may be an account's by now
			const owner = copyOf();
			// In parts, as a long one is not kept (unsent.ts): the words first, for a list takes saved words only
			const keep = (part: object) => keepChange(browser, {
				id: crypto.randomUUID(), owner: owner!, at: now, method: 'POST', url: '/api/saved/merge', body: JSON.stringify(part)
			});
			if (owner) {
				for (let i = 0; i < items.length; i += KEPT_PART) keep({ words: items.slice(i, i + KEPT_PART), lists: [] });
				for (let i = 0; sentList && i < sentList.words.length; i += KEPT_PART) {
					keep({ words: [], lists: [{ ...sentList, words: sentList.words.slice(i, i + KEPT_PART) }] });
				}
			}
			return fresh.length;
		}

		this.importing += 1;
		const answer = this.#queue.then(async () => {
			try {
				const res = await fetch('/api/saved/merge', {
					method: 'POST',
					headers: { 'content-type': 'application/json', ...accountHeader(this.#userId) },
					// Longer than for one word, but not for ever: every later change waits for it
					signal: AbortSignal.timeout(4 * SEND_WAIT_MS),
					body
				});
				this.expired = res.status === 401;
				if (!res.ok) return false;
				const account: { words: SavedWord[]; exported?: ExportedMarks; lists?: unknown } = await res.json();
				// A word saved while the import was on its way is not in the answer
				this.#set(this.#withPending(account.words));
				this.#setExported(new Map(Object.entries(account.exported ?? {})));
				if (Array.isArray(account.lists)) this.#setLists(this.#withNewer(parseLists(account.lists), before));
				return true;
			} catch {
				this.expired = false;
				return false; // offline
			}
		});
		this.#queue = answer;
		const taken = await answer;
		this.importing -= 1;
		if (taken) return fresh.length;
		// Undo the import and nothing else: a word may have been saved meanwhile
		const gone = new Set(fresh.filter((w) => !this.#pending.has(w)));
		this.#set(this.items.filter((i) => !gone.has(i.word)));
		if (list) {
			const had = new Set(existing?.words);
			this.#setLists(existing
				? withoutWords(this.lists, list.id, words.filter((w) => !had.has(w)))
				: withoutList(this.lists, list.id));
		}
		return null;
	}

	/** Put saved words into a list (`on`), or take them out of it. */
	setInList(id: string, words: string[], on: boolean): void {
		const list = this.lists.find((l) => l.id === id);
		if (!list) return;
		const inList = new Set(list.words);
		const changed = words.filter((w) => this.has(w) && inList.has(w) !== on);
		if (!changed.length) return;
		this.#setLists((on ? withWords : withoutWords)(this.lists, id, changed));
		void this.#send('POST', `/api/lists/${id}/words`, on ? { add: changed } : { remove: changed }).then((ok) => {
			if (ok) return;
			// Undo only these words, and only those still saved.
			const back = on ? changed : changed.filter((w) => this.has(w));
			this.#setLists((on ? withoutWords : withWords)(this.lists, id, back));
		});
	}
}

const KEY = Symbol('saved');

export function provideSaved(userId: string | null, unsure = false): SavedWords {
	return setContext(KEY, new SavedWords(userId, unsure));
}

export function useSaved(): SavedWords {
	return getContext<SavedWords>(KEY);
}
