import { sentenceCounts, storyCount } from '#lib/server/counts.ts';
import type { PageServerLoad } from './$types';

// Which grammar points have sentences: a rule with none is never asked, so
// the dashboard must not count it as one still to be met. The same value,
// under the same name in the cache, as /practice reads.
//
// `stories` is how many stories /read has, for its door: 0 when the database
// has no stories' tables yet (data/import_stories.py not run on it).
export const load: PageServerLoad = async ({ url }) => {
	const [sentences, stories] = await Promise.all([
		sentenceCounts(url.origin),
		storyCount(url.origin)
	]);
	return { sentences, stories };
};
