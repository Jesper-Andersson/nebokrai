import { error } from '@sveltejs/kit';
import { isCheck } from '#lib/check/ids.ts';
import type { PageLoad } from './$types';

// What is asked is drawn in the browser when the check begins, so the page itself is the same for everyone
export const load: PageLoad = ({ params }) => {
	if (!isCheck(params.stage)) error(404, 'No such check.');
	return { id: params.stage };
};
