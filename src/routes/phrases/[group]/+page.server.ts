import { error, redirect } from '@sveltejs/kit';
import { groupPath, isGroup } from '#lib/phrases.ts';
import { sounds } from '#lib/server/phrases.ts';
import type { PageServerLoad } from './$types';

// /phrases/thanks and the other groups after the first
export const load: PageServerLoad = async ({ params, url }) => {
	const id = params.group;
	if (!isGroup(id)) error(404, 'No such group of phrases.');
	// One address for the first group
	if (groupPath(id) === '/phrases') redirect(301, '/phrases');
	return { id, sounds: await sounds(url.origin) };
};
