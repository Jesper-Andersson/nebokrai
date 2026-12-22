import { sentenceCounts, storyCount } from '#lib/server/counts.ts';
import type { PageServerLoad } from './$types';

// Which grammar points have sentences, for the path the result shows: a rule
// with none is never asked, so the path must not count it as one still to be
// met, and how many stories there are, for the same reason. The same values,
// under the same names in the cache, as /learn and /practice read.
export const load: PageServerLoad = async ({ url }) => {
	const [sentences, stories] = await Promise.all([
		sentenceCounts(url.origin),
		storyCount(url.origin)
	]);
	return { sentences, stories };
};
