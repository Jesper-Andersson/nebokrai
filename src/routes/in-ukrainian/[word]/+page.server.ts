import { error, redirect } from '@sveltejs/kit';
import { localPath } from '#lib/address.ts';
import { ANSWERS } from '#lib/in-ukrainian/answers.ts';
import { answerFor, answerPath, isAnswer } from '#lib/in-ukrainian/list.ts';
import { bare } from '#lib/in-ukrainian/words.ts';
import { answerSounds } from '#lib/server/answers.ts';
import type { PageServerLoad } from './$types';

// /in-ukrainian/friend. /in-ukrainian/grandma goes on to grandmother, which answers it too.
export const load: PageServerLoad = async ({ params, url, locals }) => {
	const id = params.word;
	if (!isAnswer(id)) {
		const meant = answerFor(id);
		if (meant) redirect(301, localPath(answerPath(meant), locals.settings.lang));
		error(404, 'No such page.');
	}
	const answer = ANSWERS[id];
	const all = await answerSounds(url.origin);
	const sounds = Object.fromEntries(
		answer.words.map(({ text }) => bare(text)).filter((word) => word in all).map((word) => [word, all[word]]));
	return { id, answer, sounds };
};
