// The thousand commonest words, made once and kept: /common-words shows it a
// page at a time, and a word's page finds its neighbours in it.
import { commonWords } from '#lib/browse.ts';
import { cachedJson } from './cache.ts';
import { getDatabases } from './db.ts';

export const commonList = (origin: string) =>
	cachedJson(`${origin}/cache/common-words`, __ANSWER_CODE__, async () => commonWords((await getDatabases()).db));
