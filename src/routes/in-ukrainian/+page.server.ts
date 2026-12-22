import { ANSWERS } from '#lib/in-ukrainian/answers.ts';
import { ANSWER_IDS, type AnswerId } from '#lib/in-ukrainian/list.ts';
import type { PageServerLoad } from './$types';

// The words of each page, for the list. Not their texts, which would send all of them to the browser.
export const load: PageServerLoad = () => ({
	words: Object.fromEntries(ANSWER_IDS.map((id) => [id, ANSWERS[id].words.map(({ text }) => text)])) as Record<AnswerId, string[]>
});
