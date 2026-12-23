import { error } from '@sveltejs/kit';
import { isTextId } from '#lib/modern-texts.ts';
import type { PageLoad } from './$types';

// The texts are in modern-texts.ts: nothing is read from the dictionary
export const load: PageLoad = ({ params }) => {
	if (!isTextId(params.id)) error(404, 'No such text.');
	return { id: params.id };
};
