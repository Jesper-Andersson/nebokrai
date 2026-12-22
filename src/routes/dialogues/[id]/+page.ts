import { error } from '@sveltejs/kit';
import { isDialogue } from '#lib/dialogues.ts';
import type { PageLoad } from './$types';

// The dialogues are in dialogues.ts: nothing is read from the dictionary
export const load: PageLoad = ({ params }) => {
	if (!isDialogue(params.id)) error(404, 'No such dialogue.');
	return { id: params.id };
};
