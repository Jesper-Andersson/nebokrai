// POST /api/words/lemmas — see docs/api.md. Which dictionary words each word
// of a learner's own text may be (/read/your-text). A POST because the list is
// longer than a URL allows, and because an address is written in the request
// logs, where words from somebody's private text must not be.
import { fail } from '#lib/server/account.ts';
import { getDatabases } from '#lib/server/db.ts';
import { readJson } from '#lib/server/request.ts';
import { MAX_WORD_LENGTH } from '#lib/saved.ts';
import { MATCH_MAX, lemmasOf } from '#lib/search/match.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	const body = await readJson(request, 128 * 1024);
	if (body instanceof Response) return body;
	const asked = (body as { words?: unknown } | null)?.words;
	if (!Array.isArray(asked) || asked.length > MATCH_MAX) return fail(400, 'invalid_words');
	const words = asked.filter((w): w is string => typeof w === 'string' && !!w && w.length <= MAX_WORD_LENGTH);
	const { db, vesum } = await getDatabases();
	return Response.json({ words: await lemmasOf(db, words, vesum) }, { headers: { 'cache-control': 'no-store' } });
};
