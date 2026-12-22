import { pointCounts } from '#lib/practice/gaps.ts';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { countTexts } from '#lib/texts.ts';
import type { PageServerLoad } from './$types';

// Which grammar points have sentences: a rule with none is never asked, so
// the dashboard must not count it as one still to be met. The same value,
// under the same name in the cache, as /practice reads.
//
// `stories` is how many stories /read has, for its door: 0 when the database
// has no stories' tables yet (data/import_stories.py not run on it).
export const load: PageServerLoad = async ({ url }) => {
	const [sentences, stories] = await Promise.all([
		cachedJson(`${url.origin}/cache/practice`, async () => pointCounts((await getDatabases()).db)),
		cachedJson(`${url.origin}/cache/read-count`, async () => countTexts((await getDatabases()).db))
	]);
	return { sentences, stories };
};
