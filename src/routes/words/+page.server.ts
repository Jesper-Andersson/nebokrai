import { letterIndex } from '#lib/browse.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

// The index of the index: every letter with the guide words of its pages, so
// each page of words is one step from here.
export const load: PageServerLoad = async ({ url }) => ({
	// Every spelling in the dictionary is read to make this: kept whole, so that is once an hour at most
	letters: await cachedJson(`${url.origin}/cache/words`, __ANSWER_CODE__, async () => letterIndex((await getDatabases()).db))
});
