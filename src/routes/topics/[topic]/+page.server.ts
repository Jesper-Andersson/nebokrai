import { error } from '@sveltejs/kit';
import { topicSounds } from '#lib/server/topics.ts';
import { WORD_TOPICS, isWordTopic } from '#lib/word-topics.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const id = params.topic;
	if (!isWordTopic(id)) error(404, 'No such topic.');
	const all = await topicSounds(url.origin);
	return { id, sounds: Object.fromEntries(WORD_TOPICS[id].map(({ word }) => [word, all[word] ?? null])) };
};
