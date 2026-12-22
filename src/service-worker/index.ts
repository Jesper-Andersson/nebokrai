// The service worker: with static/manifest.webmanifest, what lets a phone
// install the site as an app, and what the app shows when there is no
// connection. SvelteKit builds this file to /service-worker.js and registers
// it on every page.
//
// It does two things: a page that cannot be reached is answered with
// static/offline.html, kept from the day the worker was installed, and the
// flashcards are answered with a page of their own, /review/offline, for
// someone who has used them (src/lib/review/kept.ts keeps their words).
//
// It keeps nothing else, on purpose:
//
// - Not pages or API answers. A page differs by cookie (theme, language, who
//   is signed in), which is also why src/lib/server/cache.ts keeps pages out
//   of Cloudflare's cache: a kept copy would show one visitor's settings, or
//   their saved words, to whoever opens the app next. /review/offline is asked
//   for without cookies, so the copy kept is nobody's: it reads the settings
//   and the cards from the browser once it is open.
// - Not the build's scripts, styles and fonts, but for those of that page.
//   They are served with "immutable, max-age=31536000" (_headers), so the
//   browser's own cache already keeps them for a year; a second copy here
//   would save nothing. That page's are kept because it is one nobody has
//   opened with a connection, so the browser may not have them.
//
// Requests to other sites (a radio station's stream, a recording on Wikimedia
// Commons) are not touched at all.
//
// This folder has a tsconfig.json of its own: a service worker has no window
// or document, and its types (WebWorker) cannot be mixed with the pages'.
// `npm run check` checks it after the rest.
import { version } from '$app/env';
import { barePath, langOf, localPath } from '../lib/address.ts';
import { KEEP_PAGE, KEPT_CACHE, OFFLINE_REVIEW } from '../lib/review/offline.ts';

const sw = self as unknown as ServiceWorkerGlobalScope;

const OFFLINE = '/offline.html';
/**
 * Where the offline page is kept. It is never older than the last deploy:
 * SvelteKit writes each build's version into the built worker, so every deploy
 * is a new worker to the browser, and each new worker fetches the page again.
 */
const SHELL = 'shell';
/** The flashcards' page in each language: which one is asked for is only known without a connection. */
const REVIEW_PAGES = [OFFLINE_REVIEW, localPath(OFFLINE_REVIEW, 'uk')];
/** Where the flashcards' pages and their scripts and styles are kept. */
const REVIEW_PAGE = 'flashcards-page';
/** The header that says which build the kept page is from. */
const BUILD = 'x-kept-build';
/** Of the page's headers, those that go with the copy: its policy names the nonce of its own script. */
const HEADERS = ['content-type', 'content-security-policy', 'referrer-policy', 'x-content-type-options'];
/** The build's files, named by their content: the same address is always the same file. */
const BUILT = '/_app/immutable/';

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			// `reload`: from the network, not the browser's cache of an older copy
			const response = await fetch(new Request(OFFLINE, { cache: 'reload' }));
			// Failing here leaves the worker uninstalled, and the browser tries again on the next visit
			if (!response.ok) throw new Error(`${OFFLINE} answered ${response.status}`);
			// Kept as a new answer made from the page's bytes, not as the answer
			// that came. Cloudflare serves a .html file at the address without
			// the ending and redirects /offline.html there, and a browser will
			// not take an answer that arrived by a redirect as the answer to a
			// visit: it shows its own error page instead (seen 2026-11-12).
			const page = new Response(await response.blob(), {
				headers: { 'content-type': response.headers.get('content-type') ?? 'text/html; charset=utf-8' }
			});
			const cache = await caches.open(SHELL);
			await cache.put(OFFLINE, page);
		})()
	);
});

sw.addEventListener('activate', (event) => {
	// Whatever an earlier version of this file kept under another name. The
	// flashcards' page stays, from the last build with that build's own files,
	// until the flashcards are next opened with a connection.
	const ours = [SHELL, REVIEW_PAGE, KEPT_CACHE];
	event.waitUntil(
		caches.keys().then((names) => Promise.all(names.filter((name) => !ours.includes(name)).map((name) => caches.delete(name))))
	);
});

/** Keep the flashcards' pages with every script and style they name, unless this build's are kept already. */
async function keepReviewPage(): Promise<void> {
	const cache = await caches.open(REVIEW_PAGE);
	const had = await Promise.all(REVIEW_PAGES.map((page) => cache.match(page)));
	if (had.every((page) => page?.headers.get(BUILD) === version)) return;
	const files = new Set<string>();
	const pages = new Map<string, Response>();
	for (const page of REVIEW_PAGES) {
		// `omit`: without cookies it is the page of someone signed out with no settings, and holds nothing of this visitor
		const response = await fetch(page, { credentials: 'omit', cache: 'reload' });
		if (!response.ok || response.redirected) return;
		const html = await response.text();
		// Named in the page or, for the ones to load early, in its Link header
		const named = `${response.headers.get('link') ?? ''} ${html}`.matchAll(/[^"'<>\s(]*\/_app\/immutable\/[^"'<>\s)]+/g);
		for (const [address] of named) files.add(new URL(address, response.url).href);
		const headers = new Headers({ [BUILD]: version });
		for (const name of HEADERS) {
			const value = response.headers.get(name);
			if (value) headers.set(name, value);
		}
		pages.set(page, new Response(html, { headers }));
	}
	await Promise.all([...files].map(async (address) => {
		if (await cache.match(address)) return;
		const file = await fetch(address);
		if (!file.ok) throw new Error(`${address} answered ${file.status}`);
		await cache.put(address, file);
	}));
	// The pages go in last: a copy of one is a copy with all it needs
	for (const [page, copy] of pages) await cache.put(page, copy);
	// The last build's files, which nothing kept names any more
	for (const request of await cache.keys()) {
		if (!REVIEW_PAGES.includes(new URL(request.url).pathname) && !files.has(request.url)) await cache.delete(request);
	}
}

sw.addEventListener('message', (event) => {
	// Not kept, the page is asked for again at the next visit to the flashcards
	if (event.data === KEEP_PAGE) event.waitUntil(keepReviewPage().catch(() => {}));
});

/** What a page that cannot be reached is answered with. */
async function withoutConnection(url: URL): Promise<Response> {
	const path = barePath(url.pathname);
	const kept = localPath(OFFLINE_REVIEW, langOf(url.pathname));
	const review = await caches.match(kept, { cacheName: REVIEW_PAGE, ignoreVary: true });
	if (review && path === OFFLINE_REVIEW) return review;
	// Its own address, so that the page knows what it is, reloaded too
	if (review && path === '/review') return Response.redirect(kept + url.search, 302);
	// (`ignoreVary`: the kept page is the answer whatever headers this request carries.)
	const page = await caches.match(OFFLINE, { ignoreVary: true });
	if (!page) return Response.error();
	if (!review) return page;
	// The way to the flashcards, which offline.html hides from those who have none kept
	return new Response((await page.text()).replace('id="flashcards" hidden', 'id="flashcards"'), { headers: page.headers });
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	// A script or style of the build: from the network or the browser's own
	// cache as ever, and only when neither has it from the flashcards' page.
	// An answer of "not found" counts too: a connection that comes back between
	// the kept page and its scripts may meet a newer build without them.
	if (url.pathname.startsWith(BUILT)) {
		event.respondWith(
			(async () => {
				const answer = await fetch(request).catch(() => null);
				if (answer?.ok) return answer;
				return (await caches.match(request.url, { cacheName: REVIEW_PAGE, ignoreVary: true })) ?? answer ?? Response.error();
			})()
		);
		return;
	}

	// Otherwise only a visitor going to a page of this site. Everything else
	// (the API, files in static/, other sites) goes to the network as if this
	// file were not here.
	if (request.mode !== 'navigate') return;

	// Any failure to reach the server at all: no connection, or none that
	// answers. An error page from the server is an answer, and is shown.
	event.respondWith(fetch(request).catch(() => withoutConnection(url)));
});
