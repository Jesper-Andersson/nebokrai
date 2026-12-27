// The service worker: with static/manifest.webmanifest, what lets a phone
// install the site as an app, and what the app shows when there is no
// connection. SvelteKit builds this file to /service-worker.js and registers
// it on every page.
//
// It does two things: a page that cannot be reached is answered with
// static/offline.html, kept from the day the worker was installed, and three
// parts of the site are answered with a page of their own, for someone who has
// used them: the flashcards with /review/offline (src/lib/review/kept.ts keeps
// their words), the saved words with /saved/offline (src/lib/saved-kept.ts keeps
// their meanings), and the phrases, dialogues, words by topic, numbers and moving
// to Ukraine with /phrases/offline (src/lib/keep-phrases.ts keeps their sound).
//
// It keeps nothing else, on purpose:
//
// - Not pages or API answers. A page differs by cookie (theme, language, who
//   is signed in), which is also why src/lib/server/cache.ts keeps pages out
//   of Cloudflare's cache: a kept copy would show one visitor's settings, or
//   their saved words, to whoever opens the app next. The three above are asked
//   for without cookies, so the copy kept is nobody's: it reads the settings
//   and the cards from the browser once it is open.
// - Not the build's scripts, styles and fonts, but for those of these pages.
//   They are served with "immutable, max-age=31536000" (_headers), so the
//   browser's own cache already keeps them for a year; a second copy here
//   would save nothing. These pages' are kept because nobody has opened them
//   with a connection, so the browser may not have them.
//
// Requests to other sites (a radio station's stream, a recording on Wikimedia
// Commons) are not touched at all.
//
// This folder has a tsconfig.json of its own: a service worker has no window
// or document, and its types (WebWorker) cannot be mixed with the pages'.
// `npm run check` checks it after the rest.
import { version } from '$app/env';
import { barePath, langOf, localPath } from '../lib/address.ts';
import { ANSWER_WAIT_MS } from '../lib/ask.ts';
import { KEPT_BUILD, KEPT_PAGES, SOUNDS, SOUNDS_CACHE, isOfflinePage, partOf, standIn } from '../lib/offline.ts';
import { KEPT_CACHE } from '../lib/review/offline.ts';

const sw = self as unknown as ServiceWorkerGlobalScope;

const OFFLINE = '/offline.html';
/**
 * Where the offline page is kept. It is never older than the last deploy:
 * SvelteKit writes each build's version into the built worker, so every deploy
 * is a new worker to the browser, and each new worker fetches the page again.
 */
const SHELL = 'shell';
/** A kept page in each language: which one is asked for is only known without a connection. */
const inBoth = (page: string) => [page, localPath(page, 'uk')];
/**
 * Where the kept pages and their scripts and styles are. One cache for both,
 * as they share most of those. Named when the flashcards were the only one: another
 * name would leave everyone without them until they next opened them.
 */
const PAGES = 'flashcards-page';
/** Of the page's headers, those that go with the copy: its policy names the nonce of its own script. */
const HEADERS = ['content-type', 'content-security-policy', 'referrer-policy', 'x-content-type-options'];
/** The build's files, named by their content: the same address is always the same file. */
const BUILT = '/_app/immutable/';

sw.addEventListener('install', (event) => {
	// At once, and not when the last tab of the site is closed: a phone that kept
	// one open, or the installed app, went on with the worker of the day it was
	// opened, which takes its own build for the newest and never kept a newer page
	// (tried across a release, 2026-12-25). Nothing here depends on the page's build.
	void sw.skipWaiting();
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
	// kept pages stay, from the last build with that build's own files, until
	// what they stand in for is next opened with a connection.
	const ours = [SHELL, PAGES, KEPT_CACHE, SOUNDS_CACHE];
	event.waitUntil(
		caches.keys().then((names) => Promise.all(names.filter((name) => !ours.includes(name)).map((name) => caches.delete(name))))
	);
});

let keeping: Promise<void> = Promise.resolve();

/**
 * Keep a page with every script and style it names, unless this build's is kept
 * already. The others that are kept are fetched anew with it: their files are
 * then this build's too, and the last build's can all go.
 */
async function keepPage(wanted: string): Promise<void> {
	const cache = await caches.open(PAGES);
	const isKept = async (page: string) => (await Promise.all(inBoth(page).map((each) => cache.match(each)))).every(Boolean);
	const isNew = async (page: string) => (await cache.match(page))?.headers.get(KEPT_BUILD) === version;
	const bases: string[] = [];
	for (const page of Object.values(KEPT_PAGES)) if (page === wanted || (await isKept(page))) bases.push(page);
	const addresses = bases.flatMap(inBoth);
	if ((await Promise.all(addresses.map(isNew))).every(Boolean)) return;
	const files = new Set<string>();
	const pages = new Map<string, Response>();
	for (const page of addresses) {
		// `omit`: without cookies it is the page of someone signed out with no settings, and holds nothing of this visitor
		const response = await fetch(page, { credentials: 'omit', cache: 'reload' });
		if (!response.ok || response.redirected) return;
		const html = await response.text();
		// Named in the page or, for the ones to load early, in its Link header
		const named = `${response.headers.get('link') ?? ''} ${html}`.matchAll(/[^"'<>\s(]*\/_app\/immutable\/[^"'<>\s)]+/g);
		for (const [address] of named) files.add(new URL(address, response.url).href);
		const headers = new Headers({ [KEPT_BUILD]: version });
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
		if (!pages.has(new URL(request.url).pathname) && !files.has(request.url)) await cache.delete(request);
	}
}

sw.addEventListener('message', (event) => {
	const page = typeof event.data === 'string' ? KEPT_PAGES[event.data] : undefined;
	if (!page) return;
	// One at a time, as each clears away the files that the pages it kept do not
	// name. Not kept, the page is asked for again at the next visit.
	keeping = keeping.then(() => keepPage(page)).catch(() => {});
	event.waitUntil(keeping);
});

const keptPage = (address: string) => caches.match(address, { cacheName: PAGES, ignoreVary: true });

/** The kept page that can stand in for the one asked for, if there is one. */
function keptFor(url: URL): Promise<Response | undefined> {
	const path = barePath(url.pathname);
	const instead = standIn(path.replace(/(?<=.)\/$/, ''), url.search);
	return keptPage(localPath(instead?.page ?? path, langOf(url.pathname)));
}

/** How long a kept page waits for a newer one from the server. */
const NEWER_WAIT_MS = 2000;
/**
 * How long a page with no kept copy may take to begin. The installed app opens
 * on such a page, and on a line that brings nothing it stayed blank for minutes.
 * The slowest page takes about 5 seconds on the server.
 */
const LAST_WAIT_MS = 2 * ANSWER_WAIT_MS;
/** Logging in is a page of the server's own, or another site's: a second try with the same address would fail. */
const ONE_TRY = /^\/(?:login|logout|auth)\//;
/**
 * Kept pages a visitor is on the way to because the server has just not
 * answered: asking it again there took two seconds more.
 */
const straight = new Set<string>();

/** The answer, or null when it failed or has not begun after `wait`. */
async function inTime(answer: Promise<Response>, wait: number): Promise<Response | null> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), wait)));
	const first = await Promise.race([answer.catch(() => null), late]);
	clearTimeout(timer);
	return first;
}

/**
 * A page from the server. On a line that is there and brings nothing (a train, a
 * phone at the edge of its network) the browser itself waits for minutes, with
 * the kept page in the phone all the while. An address without a kept page is
 * waited for longer, as late is better than not at all.
 */
async function visit(request: Request, url: URL): Promise<Response> {
	if (straight.delete(url.pathname + url.search)) return withoutConnection(url);
	const answer = fetch(request);
	// Asked for at once, and only waited for below
	answer.catch(() => {});
	const path = barePath(url.pathname);
	if (ONE_TRY.test(path)) return answer.catch(() => withoutConnection(url));
	const wait = !(await keptFor(url)) ? LAST_WAIT_MS : isOfflinePage(path) ? NEWER_WAIT_MS : ANSWER_WAIT_MS;
	return (await inTime(answer, wait)) ?? withoutConnection(url);
}

/** What a page that cannot be reached is answered with. */
async function withoutConnection(url: URL): Promise<Response> {
	const path = barePath(url.pathname);
	const lang = langOf(url.pathname);
	const instead = standIn(path.replace(/(?<=.)\/$/, ''), url.search);
	const kept = await keptPage(localPath(instead?.page ?? path, lang));
	if (kept && isOfflinePage(path)) return kept;
	// Its own address, so that the page knows what it is, reloaded too
	if (kept && instead) {
		const address = new URL(localPath(instead.address, lang), url);
		straight.add(address.pathname + address.search);
		return Response.redirect(address.href, 302);
	}
	// (`ignoreVary`: the kept page is the answer whatever headers this request carries.)
	const page = await caches.match(OFFLINE, { ignoreVary: true });
	if (!page) return Response.error();
	// The ways to what is kept, which offline.html hides from those who have none
	let html = await page.text();
	for (const each of Object.values(KEPT_PAGES)) {
		if (await keptPage(localPath(each, lang))) html = html.replace(`data-kept="${each}" hidden`, `data-kept="${each}"`);
	}
	return new Response(html, { headers: page.headers });
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	// A script or style of the build: the kept one if there is one, as the same
	// address is always the same file, and else from the network or the browser's
	// own cache. Until 2026-12-25 the network was asked first, and on a line that
	// brings nothing every kept page stood two seconds without its scripts.
	if (url.pathname.startsWith(BUILT)) {
		event.respondWith(
			caches.match(request.url, { cacheName: PAGES, ignoreVary: true }).catch(() => undefined).then((kept) => kept ?? fetch(request))
		);
		return;
	}

	// The sound of a line: what was kept when its page was opened, and else from
	// the network. A line worded anew has a file of another name, so a kept one is
	// never out of date, and on a line that brings nothing it plays at once.
	if (url.pathname.startsWith(SOUNDS)) {
		event.respondWith(
			caches.match(url.pathname, { cacheName: SOUNDS_CACHE, ignoreVary: true }).catch(() => undefined)
				.then((file) => (file ? partOf(file, request.headers.get('range')) : fetch(request)))
		);
		return;
	}

	// Otherwise only a visitor going to a page of this site. Everything else
	// (the API, files in static/, other sites) goes to the network as if this
	// file were not here.
	if (request.mode !== 'navigate') return;

	// Any failure to reach the server at all: no connection, or none that
	// answers. An error page from the server is an answer, and is shown.
	event.respondWith(visit(request, url));
});
