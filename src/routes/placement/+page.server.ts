import { pointCounts } from '#lib/practice/gaps.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { countTexts } from '#lib/texts.ts';
import type { PageServerLoad } from './$types';

// Which grammar points have sentences, for the path the result shows: a rule
// with none is never asked, so the path must not count it as one still to be
// met, and how many stories there are, for the same reason. The same values,
// under the same names in the cache, as /learn and /practice read.
export const load: PageServerLoad = async ({ url }) => {
	const [sentences, stories] = await Promise.all([
		cachedJson(`${url.origin}/cache/practice`, async () => pointCounts((await getDatabases()).db)),
		cachedJson(`${url.origin}/cache/read-count`, async () => countTexts((await getDatabases()).db))
	]);
	return { sentences, stories };
};
