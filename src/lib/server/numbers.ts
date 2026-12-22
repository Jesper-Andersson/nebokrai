import { NUMBER_LINES } from '#lib/numbers/sets.ts';
import { soundsOf } from '#lib/phrases.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

/** The recordings of the numbers, days, months and prices the dictionary has, the same for every visitor. */
export async function numberSounds(origin: string): Promise<Record<string, string | null>> {
	try {
		return await cachedJson(`${origin}/cache/numbers`, __ANSWER_CODE__, async () =>
			soundsOf((await getDatabases()).db, NUMBER_LINES));
	} catch {
		// The list still opens, read by the browser's voice
		return {};
	}
}
