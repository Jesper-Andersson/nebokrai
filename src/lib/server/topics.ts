import { soundsOf } from '#lib/phrases.ts';
import { WORD_TOPICS, WORD_TOPIC_IDS } from '#lib/word-topics.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

/** The recordings of every topic's words, the same for every visitor. The words themselves need no database. */
export async function topicSounds(origin: string): Promise<Record<string, string | null>> {
	try {
		return await cachedJson(`${origin}/cache/topics`, __ANSWER_CODE__, async () =>
			soundsOf((await getDatabases()).db, WORD_TOPIC_IDS.flatMap((id) => WORD_TOPICS[id].map(({ word }) => word))));
	} catch {
		// The list still opens, read by the browser's voice
		return {};
	}
}
