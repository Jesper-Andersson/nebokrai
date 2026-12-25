// Changes to the saved words and lists that the account has not had yet, kept
// in the browser so that closing the page does not lose them.
//
// Changes go to the account one at a time (saved.svelte.ts, #send). One that
// is on its way when the page is left still arrives (`keepalive`), but one
// waiting behind it was only in the page's memory: two words saved within half
// a second and the tab closed, and the second was gone by the next visit. The
// same record holds what the account refused because the login had expired: it
// is sent once the same account is logged in again.
//
// (Only the one word saved or removed, whose message says so. A list, or many
// words at once, is undone on the page and has to be done again.)
//
// Only changes that never arrived may be sent again. One that did arrive and
// was sent a week later would undo what was done on another device since, so a
// change is marked as sent when it leaves, and a marked one is dropped at the
// next visit. One that waits is dropped after a week for the same reason, and
// when the same word is saved or removed again.

export const UNSENT_KEY = 'saved-unsent';
/** How long a change waits to be sent (ms). */
export const UNSENT_MS = 7 * 24 * 60 * 60 * 1000;
/** The most changes kept; the oldest go first. */
export const UNSENT_MAX = 200;
/** The longest body kept, in characters: removing a few thousand words at once is not. */
export const UNSENT_BODY_MAX = 100_000;

/**
 * The longest body, in bytes, of a request that may outlive its page. A browser
 * allows 64 KiB to all of a page's requests together and fails the one that
 * goes over; the flashcards send theirs the same way.
 */
export const KEEPALIVE_MAX = 16 * 1024;

export const mayOutlive = (body: string | undefined): boolean =>
	body === undefined || new TextEncoder().encode(body).length <= KEEPALIVE_MAX;

export interface Change {
	id: string;
	/** The account it is for. Never sent to another. */
	owner: string;
	method: 'PUT' | 'POST' | 'DELETE';
	url: string;
	/** When it was made (ms). */
	at: number;
	/** JSON, as it is sent. */
	body?: string;
	/** It has left this browser, and may have arrived. */
	sent?: boolean;
}

const METHODS = new Set(['PUT', 'POST', 'DELETE']);

/** Asked for each time, and inside a try: where storage is blocked, naming `localStorage` is itself an error. */
type Store = () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const isChange = (x: Partial<Change> | null): x is Change =>
	typeof x?.id === 'string' && typeof x.owner === 'string' && typeof x.at === 'number' && METHODS.has(x.method ?? '')
	// Only ever a request to this site's own lists and words
	&& typeof x.url === 'string' && /^\/api\/(saved|lists)\//.test(x.url)
	&& (x.body === undefined || typeof x.body === 'string');

function read(store: Store): Change[] {
	try {
		const list: unknown = JSON.parse(store().getItem(UNSENT_KEY) ?? '[]');
		return Array.isArray(list) ? list.filter(isChange) : [];
	} catch {
		return []; // storage blocked, or not JSON
	}
}

function write(store: Store, changes: Change[]): void {
	try {
		if (changes.length) store().setItem(UNSENT_KEY, JSON.stringify(changes.slice(-UNSENT_MAX)));
		else store().removeItem(UNSENT_KEY);
	} catch {
		// Storage blocked or full: the change is still sent while the page is open
	}
}

/** One word saved or removed: of two such changes to a word, only the later says how it should be. */
const isWord = ({ method, url }: Change) => method !== 'POST' && url.startsWith('/api/saved/');

/** Keep a change until the account has answered it. */
export function keepChange(store: Store, change: Change): void {
	if ((change.body?.length ?? 0) > UNSENT_BODY_MAX) return;
	const before = isWord(change) ? read(store).filter((other) => other.url !== change.url || other.owner !== change.owner) : read(store);
	write(store, [...before, change]);
}

/** A kept change has left (`sent`), or is to be sent again after all. It keeps its place: a word is saved before it goes in a list. */
export function markChange(store: Store, id: string, sent: boolean): void {
	const all = read(store);
	if (all.some((change) => change.id === id)) write(store, all.map((change) => (change.id === id ? { ...change, sent } : change)));
}

/** The account has answered it. */
export function dropChange(store: Store, id: string): void {
	const all = read(store);
	if (all.some((change) => change.id === id)) write(store, all.filter((change) => change.id !== id));
}

/**
 * What `owner` has still to be sent, in order. Changes that had left and old
 * ones are forgotten. Another account's stay for when it is logged in to
 * again: whoever lost their login was told that the word would be sent then,
 * and someone else logging in first is no reason to drop it.
 */
export function waitingFor(store: Store, owner: string, now: number): Change[] {
	const all = read(store);
	const waiting = all.filter((change) => !change.sent && now - change.at <= UNSENT_MS);
	if (waiting.length < all.length) write(store, waiting);
	return waiting.filter((change) => change.owner === owner);
}

/** The account has been deleted: nothing here is to wait for it. */
export function dropOwner(store: Store, owner: string): void {
	write(store, read(store).filter((change) => change.owner !== owner));
}

/** Whether an answer settles a change. Not an expired login, a server that is down or one that asks to wait: those are worth sending again. */
export const settles = (status: number): boolean => status !== 401 && status !== 429 && status < 500;
