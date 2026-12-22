// Two counts that several pages show, the same for every visitor. They are
// here and not in the pages so that one kept answer serves them all.
import { pointCounts } from '#lib/practice/gaps.ts';
import { countTexts } from '#lib/texts.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

/** Which grammar points have sentences, and how many. */
export const sentenceCounts = (origin: string) =>
	cachedJson(`${origin}/cache/practice`, __ANSWER_CODE__, async () => pointCounts((await getDatabases()).db));

/** How many stories /read has: 0 when the database has no stories' tables yet (data/import_stories.py not run on it). */
export const storyCount = (origin: string) =>
	cachedJson(`${origin}/cache/read-count`, __ANSWER_CODE__, async () => countTexts((await getDatabases()).db));
