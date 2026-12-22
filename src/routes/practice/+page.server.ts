import { sentenceCounts } from '#lib/server/counts.ts';
import type { PageServerLoad } from './$types';

// Which grammar points have sentences, and how many: the same for every
// visitor until the dictionary is built again, so it is read once an hour at
// most. What the visitor has practised is the browser's to know.
export const load: PageServerLoad = async ({ url }) => ({
	sentences: await sentenceCounts(url.origin)
});
