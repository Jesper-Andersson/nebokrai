// The pages kept in the browser for a day without a connection, and what each
// stands in for. There are three: the flashcards (/review/offline), the
// saved words (/saved/offline), and the phrases, dialogues, words by topic, numbers and the way through moving to
// Ukraine (/phrases/offline), which are one page because their text is small
// and would be five copies of the same scripts as five. The service worker (src/service-worker/index.ts) keeps
// them and answers with them.
//
// Nothing here speaks of a page's window, so the service worker can import it,
// and nothing of SvelteKit, so `npm test` can run it.
import { KEEP_PAGE, OFFLINE_REVIEW } from './review/offline.ts';

/** The phrases, dialogues, topics, numbers and moving to Ukraine without a connection, the same page for everyone. */
export const OFFLINE_PHRASES = '/phrases/offline';
/** What a page sends the service worker to have that one kept. */
export const KEEP_PHRASES = 'keep-phrases-page';

/** The saved words without a connection (saved-kept.ts keeps their meanings). */
export const OFFLINE_SAVED = '/saved/offline';
/** What the Saved page sends the service worker to have that one kept. */
export const KEEP_SAVED = 'keep-saved-page';

/** The kept pages by the message that asks for each. */
export const KEPT_PAGES: Readonly<Record<string, string>> = {
	[KEEP_PAGE]: OFFLINE_REVIEW, [KEEP_PHRASES]: OFFLINE_PHRASES, [KEEP_SAVED]: OFFLINE_SAVED
};

/** The header that says which build a kept page is from. */
export const KEPT_BUILD = 'x-kept-build';

export const isOfflinePage = (path: string | null): boolean => path !== null && Object.values(KEPT_PAGES).includes(path);

/** /phrases, /phrases/thanks, /dialogues, /dialogues/cafe, /topics/cafe, /numbers/time, /moving-to-ukraine/taxi */
const PHRASES = /^\/(?:phrases|dialogues|topics|numbers|moving-to-ukraine)(?:\/[^/]+)?$/;

/** The bare address of the kept page that stands in for this one, or null: /dialogues/cafe is /phrases/offline?at=/dialogues/cafe. */
export function standIn(path: string, search = ''): { page: string; address: string } | null {
	if (path === '/review') return { page: OFFLINE_REVIEW, address: OFFLINE_REVIEW + search };
	if (path === '/saved') return { page: OFFLINE_SAVED, address: OFFLINE_SAVED + search };
	if (path !== OFFLINE_PHRASES && PHRASES.test(path)) return { page: OFFLINE_PHRASES, address: `${OFFLINE_PHRASES}?at=${path}` };
	return null;
}

/** The page a kept one stands in for, to go to with a connection: the other way round. */
export function standsFor(url: { search: string; searchParams: Pick<URLSearchParams, 'get'> }, page: string): string {
	if (page === OFFLINE_REVIEW) return `/review${url.search}`;
	if (page === OFFLINE_SAVED) return `/saved${url.search}`;
	const at = url.searchParams.get('at') ?? '';
	return standIn(at)?.page === OFFLINE_PHRASES ? at : '/phrases';
}

// --- The sound of the lines (spoken.ts) ---

/** The browser's cache of the lines' sound files (keep-phrases.ts). The service worker plays from it and changes nothing in it. */
export const SOUNDS_CACHE = 'spoken';
export const SOUNDS = '/audio/spoken/';

/**
 * A kept sound file as the player asks for it. Players ask for a part of a
 * file ("Range: bytes=0-"), and Safari plays nothing when it is answered with
 * the whole (https://web.dev/articles/sw-range-requests).
 */
export async function partOf(file: Response, range: string | null): Promise<Response> {
	const asked = /^bytes=(\d*)-(\d*)$/.exec(range ?? '');
	if (!asked || (!asked[1] && !asked[2])) return file;
	const bytes = await file.arrayBuffer();
	const size = bytes.byteLength;
	// "-500" is the last 500 bytes
	const from = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
	const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
	if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
	return new Response(bytes.slice(from, to + 1), {
		status: 206,
		headers: {
			'content-type': file.headers.get('content-type') ?? 'audio/mpeg',
			'content-range': `bytes ${from}-${to}/${size}`,
			'content-length': String(to + 1 - from),
			'accept-ranges': 'bytes'
		}
	});
}
