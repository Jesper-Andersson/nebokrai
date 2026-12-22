// Keeps answers that are the same for every visitor (a search, a word's
// details) in Cloudflare's cache for a while, so asking the same thing again
// costs no database read. One search can read tens of thousands of rows
// ("of" matches 7,442 entries), which is the cheapest way to use up the
// database's allowance; with this, repeating it is free.
//
// The cache belongs to each Cloudflare data centre, so the first visitor in
// each one still reaches the database. During `npm run dev` nothing is cached
// and every request is answered afresh.
//
// An answer older than an hour is still handed out, for up to a day, while a
// new one is made for the next visitor (kept.ts says why and by what rules).
//
// Each answer is kept with a hash of the code and the dictionary that made it
// (scripts/answer-code.ts). A release that changes either makes its answers
// again at once, and any other release leaves them be. A row changed in the
// live database without a release is seen by neither: the answer is renewed by
// its age, so the first visitor in each data centre after the hour can still be
// given the old one, the visitor after them gets the new, and after a day the
// old one is given to nobody.
//
// A page's data is kept under an address of its own, not the page's:
// /word/khokhol reads /cache/word/khokhol (cachedJson below), and the API
// answers under their own URLs. So a purge of the page's URL never reaches
// it; purge everything, or the prefix nebokrai.app/cache/, in the dashboard.
// /api/coverage is kept for a day, by browsers too, not an hour: after a
// release its table can be a day old, which moves the percentage by a hair.
//
// This is the Cache API, called from here. Cloudflare's "Workers Cache",
// which caches by response headers alone, is deliberately not switched on in
// wrangler.jsonc: pages differ by cookie (theme, language) and must not be
// cached; only what is the same for every visitor goes through this file.
import { waitUntil } from 'cloudflare:workers';
import { dev } from '$app/env';
import { kept, type EdgeCache } from './kept.ts';

const HOUR = 60 * 60;
/** Browsers keep an answer for five minutes; it is fresh for an hour at Cloudflare. */
const CACHE_CONTROL = `public, max-age=300, s-maxage=${HOUR}`;

const edge = () =>
	// Not in dev: the adapter provides a stand-in cache there, and an hour-old
	// answer is the last thing wanted while changing the search.
	dev ? undefined : (globalThis.caches as { default?: EdgeCache } | undefined)?.default;

/**
 * Answer from the cache, or call `produce` and remember its answer if it is a 200.
 *
 * `key` must be an absolute URL built only from what the answer depends on.
 * Never pass the request's own URL: extra parameters (`&x=1`, `&x=2`) would
 * each get an entry of their own and reach the database every time.
 *
 * `code` is always `__ANSWER_CODE__`, written in the file that has `produce`:
 * the build puts the hash of that file there. Two files that shared a key would
 * each throw out the other's answer, so what several pages show has a file of
 * its own (counts.ts, common-list.ts).
 */
export async function cached(key: string, code: string, produce: () => Promise<Response>): Promise<Response> {
	const cache = edge();
	if (!cache) return produce();
	return kept({ cache, code, later: waitUntil, now: Date.now }, key, produce, CACHE_CONTROL);
}

/**
 * The same for an answer with a lifetime of its own, `cacheControl`, which it
 * must not outlive: the song a radio station is playing lasts seconds.
 */
export async function cachedFor(
	key: string,
	cacheControl: string,
	produce: () => Promise<Response>
): Promise<Response> {
	const cache = edge();
	if (!cache) return produce();

	// A cache that fails must not take the player down with it.
	try {
		const hit = await cache.match(key);
		// Copied, because the headers of a response from the cache cannot be
		// changed, and hooks.server.ts adds headers to every answer.
		if (hit) return new Response(hit.body, hit);
	} catch {}

	const response = await produce();
	if (response.status !== 200) return response;
	response.headers.set('cache-control', cacheControl);
	// Stored after the answer has gone out, so the visitor does not wait for it.
	waitUntil(cache.put(key, response.clone()).catch(() => {}));
	return response;
}

/**
 * As `cached`, for a value that is not an answer of its own but part of a page:
 * the words under a letter, which several pages are cut from. `key` is an
 * address used only as the value's name in the cache; nothing is served there.
 */
export async function cachedJson<T>(key: string, code: string, produce: () => Promise<T>): Promise<T> {
	const response = await cached(key, code, async () => Response.json(await produce()));
	return response.json();
}
