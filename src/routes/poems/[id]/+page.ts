import { error } from '@sveltejs/kit';
import { isPoem } from '#lib/poems.ts';
import type { PageLoad } from './$types';

// The poems are in poems.ts: nothing is read from the dictionary
export const load: PageLoad = ({ params }) => {
	if (!isPoem(params.id)) error(404, 'No such poem.');
	return { id: params.id };
};
