// The rules by which an answer is kept and handed out again; cache.ts gives
// them Cloudflare's cache. Apart from it, with no Cloudflare or SvelteKit
// import, so tests/cache.test.ts can run them on a cache of its own.
//
// An answer is fresh for an hour. For the rest of a day it is still handed out
// at once, and made again behind the visitor's back for the next one. Until
// 2026-12-22 it was thrown away after the hour, and on a site this quiet nearly
// every visitor came after it: a search or a word's page then took 0.6 to 1.3
// seconds from the United States, against 0.05 to 0.1 for a kept one.
//
// Cloudflare's cache does not do this by itself: `cache.match` never returns
// an expired answer, and `cache.put` ignores stale-while-revalidate
// (developers.cloudflare.com/workers/runtime-apis/cache). So the answer is
// stored for the day, with the moment it was made in a header of our own.

/** The part of a Worker's `caches.default` used here. Browsers' own `caches` has no `default`. */
export interface EdgeCache {
	match(key: string): Promise<Response | undefined>;
	put(key: string, response: Response): Promise<void>;
}

/** Seconds an answer is fresh, and seconds it may be handed out while a new one is made. */
export const FRESH = 60 * 60;
export const KEPT = 24 * 60 * 60;

/** When the answer was made (ms), by what code and dictionary, and the cache-control it goes out with. */
const MADE = 'x-kept-made';
const CODE = 'x-kept-code';
const CONTROL = 'x-kept-control';

export interface Keeper {
	cache: EdgeCache;
	/** Stands for the code and the dictionary that make the answer (scripts/answer-code.ts). */
	code: string;
	/** Let work go on after the answer has gone out. */
	later: (work: Promise<unknown>) => void;
	now: () => number;
}

// The answers being made again in this Worker: ten visitors who arrive
// together after the hour cause one set of database reads, not ten.
const renewing = new Set<string>();

/** The answer under `key`, or `produce`'s, kept for next time if it is a 200. */
export async function kept(
	{ cache, code, later, now }: Keeper,
	key: string,
	produce: () => Promise<Response>,
	cacheControl: string
): Promise<Response> {
	const make = async () => {
		const response = await produce();
		if (response.status !== 200) return response;
		response.headers.set('cache-control', cacheControl);
		const copy = new Response(response.clone().body, response);
		copy.headers.set('cache-control', `public, max-age=${KEPT}`);
		copy.headers.set(MADE, String(now()));
		copy.headers.set(CODE, code);
		copy.headers.set(CONTROL, cacheControl);
		// Stored after the answer has gone out, so the visitor does not wait for it.
		later(cache.put(key, copy).catch(() => {}));
		return response;
	};

	// A cache that fails must not take the search down with it.
	let hit: Response | undefined;
	try {
		hit = await cache.match(key);
	} catch {}
	// An answer made by other code, or from another dictionary, is not used,
	// however new: it may not hold what the page now expects to find in it.
	if (!hit || hit.headers.get(CODE) !== code) return make();

	const age = (now() - Number(hit.headers.get(MADE))) / 1000;
	// Dictionary corrections reach the live database without a release. None
	// may stay unseen for longer than a day, so no answer is used after one.
	if (!(age < KEPT)) return make();
	if (age >= FRESH && !renewing.has(key)) {
		renewing.add(key);
		// When it fails the old answer stays, and the next visitor tries again.
		later(make().catch(() => {}).finally(() => renewing.delete(key)));
	}

	// Copied, because the headers of a response from the cache cannot be
	// changed, and hooks.server.ts adds headers to every answer.
	const answer = new Response(hit.body, hit);
	answer.headers.set('cache-control', hit.headers.get(CONTROL) ?? cacheControl);
	for (const name of [MADE, CODE, CONTROL]) answer.headers.delete(name);
	return answer;
}
