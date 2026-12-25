import { storyList } from '#lib/server/counts.ts';
import { seriesOf, sourceOf } from '#lib/texts.ts';
import type { PageServerLoad } from './$types';

// The stories' names alone: the words each is made of are most of the kept
// answer's size, and of no use here.
export const load: PageServerLoad = async ({ url }) => {
	const texts = await storyList(url.origin);
	return {
		stories: texts.map((text) => ({
			slug: text.slug, title: text.title, title_en: text.title_en, source: sourceOf(text), series: seriesOf(texts, text.slug)
		}))
	};
};
