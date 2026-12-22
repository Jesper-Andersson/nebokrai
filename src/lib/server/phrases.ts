import { phraseSounds } from '#lib/phrases.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

/** The phrases' recordings, the same for every visitor. The phrases themselves need no database. */
export async function sounds(origin: string): Promise<Record<string, string | null>> {
	try {
		return await cachedJson(`${origin}/cache/phrases`, __ANSWER_CODE__, async () => phraseSounds((await getDatabases()).db));
	} catch {
		// The list still opens, read by the browser's voice
		return {};
	}
}
