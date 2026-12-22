import { error } from '@sveltejs/kit';
import { isNumberSet, linesOf } from '#lib/numbers/sets.ts';
import { numberSounds } from '#lib/server/numbers.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	const id = params.set;
	if (!isNumberSet(id)) error(404, 'No such page of numbers.');
	const all = await numberSounds(url.origin);
	// A line the dictionary lacks is left out: it has no page to link to
	return { id, sounds: Object.fromEntries(linesOf(id).filter((word) => word in all).map((word) => [word, all[word]])) };
};
