import { error } from '@sveltejs/kit';
import { isMoving } from '#lib/moving.ts';
import type { PageLoad } from './$types';

// The replies are in moving.ts: nothing is read from the dictionary
export const load: PageLoad = ({ params }) => {
	if (!isMoving(params.id)) error(404, 'No such situation.');
	return { id: params.id };
};
