import { error } from '@sveltejs/kit';
import { cachedJson } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { STORY_MEANINGS } from '#lib/story-meanings.ts';
import { notesOf } from '#lib/story-notes.ts';
import { withChosenWords } from '#lib/story-words.ts';
import { aroundText, textBySlug } from '#lib/texts.ts';
import type { PageServerLoad } from './$types';

// One story with its pages and sentences, addressed by its slug
// (/read/duzhe-vysokyi-cholovik), kept in the cache as /read's list is.
export const load: PageServerLoad = async ({ params, url }) => {
	const { text, next, series } = await cachedJson(`${url.origin}/cache/read/${encodeURIComponent(params.slug)}`, __ANSWER_CODE__, async () => {
		const { db } = await getDatabases();
		const [text, around] = await Promise.all([textBySlug(db, params.slug), aroundText(db, params.slug)]);
		return { text, ...around };
	});
	if (!text) error(404, 'No story at this address.');
	// Only this story's: all of them are 70 kB
	const meanings = STORY_MEANINGS[text.slug];
	return { text: withChosenWords(text, meanings), next, series, notes: notesOf(text.slug), meanings };
};
