// /grammar/cases/genitive and the other six (practice/cases.ts). The text is
// fixed, so the page asks the dictionary for nothing.
import { error } from '@sveltejs/kit';
import { casePageOf } from '#lib/practice/cases.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const page = casePageOf(params.case);
	if (!page) error(404, 'No such case.');
	return { id: page.id };
};
