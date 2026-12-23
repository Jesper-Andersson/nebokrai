// What the pages under /in-ukrainian need from the dictionary: which of their
// words have a page of their own, and their recordings.
import { ANSWERS } from '#lib/in-ukrainian/answers.ts';
import { ANSWER_IDS, type AnswerId } from '#lib/in-ukrainian/list.ts';
import { bare } from '#lib/in-ukrainian/words.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

/** By word, without stress: its recording, null for none. A word the dictionary lacks is not there. */
export async function answerSounds(origin: string): Promise<Record<string, string | null>> {
	try {
		return await cachedJson(`${origin}/cache/in-ukrainian`, __ANSWER_CODE__, async () => {
			const words = [...new Set(ANSWER_IDS.flatMap((id) => ANSWERS[id].words.map(({ text }) => bare(text))))];
			const { db } = await getDatabases();
			const rows = await db.all<{ word: string; headword: string; audio_url: string | null }>(
				`SELECT word, headword, audio_url FROM entries WHERE word IN (SELECT value FROM json_each(?))
				 ORDER BY freq_rank IS NULL, freq_rank, id`, [JSON.stringify(words)]);
			const texts = new Set(ANSWER_IDS.flatMap((id) => ANSWERS[id].words.map(({ text }) => text)));
			const sounds: Record<string, string | null> = {};
			// шкода́ "a pity" and шко́да "a rascal" are spelled alike: the recording is of the one meant
			for (const { word, headword, audio_url } of rows) {
				sounds[word] ??= null;
				// мене́ зва́ти is "мене́ зва́ти ..." there, з Вели́коднем "з Вели́коднем!"
				if (texts.has(headword.replace(/\s*(?:!|\.{3})$/, ''))) sounds[word] ??= audio_url;
			}
			return sounds;
		});
	} catch (err) {
		// The page still says which word it is, read by the browser's voice
		console.error('Answer words failed:', err);
		return {};
	}
}

const BY_WORD = new Map<string, AnswerId[]>();
for (const id of ANSWER_IDS) {
	for (const { text } of ANSWERS[id].words) BY_WORD.set(bare(text), [...(BY_WORD.get(bare(text)) ?? []), id]);
}

/** The pages that weigh this word against its neighbours: друг is on "friend". */
export const answersWith = (word: string): AnswerId[] => BY_WORD.get(word) ?? [];
