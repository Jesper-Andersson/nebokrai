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
// After the dictionary is replaced (data/README.md, "Publishing to D1"),
// answers can be up to an hour old, with the entry ids of the old build: a
// release is a new build of the site, and an answer from another build is
// dropped after its hour. A row changed in the live database without a deploy
// is different: the first visitor in each data centre after the hour can still
// be given the old answer, and the one after them gets the new.
// A page's data is kept under an address of its own, not the page's:
// /word/khokhol reads /cache/word/khokhol (cachedJson below), and the API
// answers under their own URLs. So a purge of the page's URL never reaches
// it; purge everything, or the prefix nebokrai.app/cache/, in the dashboard.
// After the release of 17 November 2026 a dashboard purge still left хохол
// and канєшно old in at least one data centre until their hour ran out:
// check a word the release changed before calling it live, and keep the old
// database, the way back, until that word shows the new build.
// /api/coverage is kept for a day, by browsers too, not an hour: after a
// release its table can be a day old, which moves the percentage by a hair.
//
// This is the Cache API, called from here. Cloudflare's "Workers Cache",
// which caches by response headers alone, is deliberately not switched on in
// wrangler.jsonc: pages differ by cookie (theme, language) and must not be
// cached; only what is the same for every visitor goes through this file.
import { waitUntil } from 'cloudflare:workers';
import { dev, version } from '$app/env';
import { kept, type EdgeCache } from './kept.ts';

const HOUR = 60 * 60;
/** Browsers keep an answer for five minutes; it is fresh for an hour at Cloudflare. */
const CACHE_CONTROL = `public, max-age=300, s-maxage=${HOUR}`;

/**
 * Answer from the cache, or call `produce` and remember its answer if it is a 200.
 *
 * `key` must be an absolute URL built only from what the answer depends on.
 * Never pass the request's own URL: extra parameters (`&x=1`, `&x=2`) would
 * each get an entry of their own and reach the database every time.
 *
 * `cacheControl` is for an answer that goes stale sooner than the dictionary
 * does: the song a radio station is playing lasts seconds, not an hour.
 */
export async function cached(
	key: string,
	produce: () => Promise<Response>,
	cacheControl: string = CACHE_CONTROL
): Promise<Response> {
	// Not in dev: the adapter provides a stand-in cache there, and an hour-old
	// answer is the last thing wanted while changing the search.
	const cache = dev ? undefined : (globalThis.caches as { default?: EdgeCache } | undefined)?.default;
	if (!cache) return produce();

	// An answer with a lifetime of its own (the song playing now) must not
	// outlive it, so only the dictionary's answers are handed out past their hour.
	if (cacheControl === CACHE_CONTROL) {
		return kept({ cache, build: version, later: waitUntil, now: Date.now }, key, produce, cacheControl);
	}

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
 * The same for a value that is not an answer of its own but part of a page:
 * the words under a letter, which several pages are cut from. `key` is an
 * address used only as the value's name in the cache; nothing is served there.
 */
export async function cachedJson<T>(key: string, produce: () => Promise<T>): Promise<T> {
	const response = await cached(key, async () => Response.json(await produce()));
	return response.json();
}
