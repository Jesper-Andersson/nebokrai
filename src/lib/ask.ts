// Asking the server for an answer, and not waiting for it for ever.
//
// A fetch has no time limit of its own. On a train, a phone that still shows
// two bars can have a connection on which nothing comes back: the search then
// showed nothing at all, and grammar practice stayed on "Finding sentences…"
// for as long as anyone looked (20 seconds were tried, 2026-12-22). Past ten
// seconds people stop waiting for a page and turn to something else, so that
// is when it says so and offers to ask again.

/** How long an answer may take, to its last byte (ms). */
export const ANSWER_WAIT_MS = 10_000;

/** How long before a wait is worth a word (ms). Sooner, the message would only flicker by. */
export const SLOW_MS = 1000;

/**
 * How long a form that sends something waits (ms). Longer than for an answer to
 * read: it may have arrived all the same, and sending it twice is worse than waiting.
 */
export const SEND_WAIT_MS = 15_000;

/** The server answered, and the answer was no: 503, 429… */
export class Refused extends Error {
	readonly status: number;

	constructor(status: number) {
		super(`HTTP ${status}`);
		this.status = status;
	}
}

/**
 * The JSON at `url`. Throws `Refused` for an answer that is not a good one, and
 * whatever fetch throws when none came: no connection, stopped by the caller's
 * own `signal`, or no whole answer within `wait`.
 */
export async function askJson<T>(url: string, init: RequestInit = {}, wait = ANSWER_WAIT_MS): Promise<T> {
	// The two reasons to stop are joined by hand: AbortSignal.any is not in
	// the Safari of a phone from before 2024
	const controller = new AbortController();
	const { signal } = init;
	const stop = () => controller.abort(signal?.reason);
	if (signal?.aborted) stop();
	signal?.addEventListener('abort', stop, { once: true });
	const timer = setTimeout(() => controller.abort(new DOMException(`no answer in ${wait} ms`, 'TimeoutError')), wait);
	try {
		const res = await fetch(url, { ...init, signal: controller.signal });
		if (!res.ok) throw new Refused(res.status);
		// Under the same limit: the head of an answer can arrive and the rest never
		return (await res.json()) as T;
	} finally {
		clearTimeout(timer);
		signal?.removeEventListener('abort', stop);
	}
}

/** What a POST of `body` needs beside its address. */
export const posting = (body: unknown): RequestInit => ({
	method: 'POST',
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify(body)
});

/** Which account a request is for. */
export const ACCOUNT_HEADER = 'x-account';

/**
 * Said with every request about someone's own words and cards. The browser
 * sends the login it has now, and that may be another person's: logged in to in
 * another tab, while a page of the first one is still open. The server then
 * answers that they are signed out (hooks.server.ts).
 */
export const accountHeader = (userId: string | null): Record<string, string> => (userId ? { [ACCOUNT_HEADER]: userId } : {});

/** Whether a request that says so, or says nothing, is for the account that is logged in. */
export const isForAccount = (header: string | null, userId: string): boolean => !header || header === userId;
