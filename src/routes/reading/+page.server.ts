import { storyList } from '#lib/server/counts.ts';
import type { PageServerLoad } from './$types';

// The stories' names alone: the words each is made of are most of the kept
// answer's size, and of no use here.
export const load: PageServerLoad = async ({ url }) => ({
	stories: (await storyList(url.origin)).map(({ slug, title, title_en }) => ({ slug, title, title_en }))
});
