import { error, redirect } from '@sveltejs/kit';
import { localPath } from '#lib/address.ts';
import { COMMON_PER_PAGE, COMMON_WORDS, commonPath } from '#lib/browse.ts';
import { commonList } from '#lib/server/common-list.ts';
import type { PageServerLoad } from './$types';

// /common-words is the first hundred, /common-words/2 the second, to /common-words/10.
export const load: PageServerLoad = async ({ params, url, locals }) => {
	// One address for the first page
	if (params.page === '1') redirect(301, localPath(commonPath(), locals.settings.lang));
	const page = params.page === undefined ? 1 : /^[1-9]\d?$/.test(params.page) ? Number(params.page) : 0;
	const pages = COMMON_WORDS / COMMON_PER_PAGE;
	if (page < 1 || page > pages) error(404, 'No such page of the common words.');

	// The whole list is made once and kept: every page is a slice of it
	const words = await commonList(url.origin);
	const first = (page - 1) * COMMON_PER_PAGE;
	return { page, pages, first: first + 1, words: words.slice(first, first + COMMON_PER_PAGE) };
};
