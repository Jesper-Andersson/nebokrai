// GET /api/gloss?w=…&before=…&after=…&in=… and POST /api/gloss — see docs/api.md.
import { glossFor, MAX_GLOSS_WORD } from '#lib/gloss.ts';
import { fail } from '#lib/server/account.ts';
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { readJson } from '#lib/server/request.ts';
import { meaningsAround } from '#lib/text-meanings.ts';
import type { RequestHandler } from './$types';

const tooLong = (words: string[]) => words.some((s) => s.length > MAX_GLOSS_WORD);

export const GET: RequestHandler = async ({ url }) => {
	const read = (name: string) => (url.searchParams.get(name) ?? '').trim();
	const word = read('w');
	const before = read('before');
	const after = read('after');
	if (!word) return Response.json({ phrase: null, readings: [] });
	if (tooLong([word, before, after])) return fail(400, 'word_too_long');

	const params = new URLSearchParams({ w: word });
	if (before) params.set('before', before);
	if (after) params.set('after', after);
	const text = read('in');
	const meant = meaningsAround(text, word, before, after);
	// Named in the kept answer's address only when the text chose something
	if (text && meant) params.set('in', text);
	return cached(`${url.origin}/api/gloss?${params}`, __ANSWER_CODE__, async () => {
		const { db, vesum } = await getDatabases();
		return Response.json(await glossFor(db, vesum, word, before || undefined, after || undefined, meant));
	});
};

// The same for a word of a reader's own text (/read/your-text). The words are
// in the body and the answer is in no cache, so nothing of the text is left in
// a log or a cache, as the privacy page says.
export const POST: RequestHandler = async ({ request }) => {
	const body = await readJson(request, 4 * 1024);
	if (body instanceof Response) return body;
	const asked = (body ?? {}) as Record<string, unknown>;
	const read = (name: string) => (typeof asked[name] === 'string' ? asked[name].trim() : '');
	const word = read('w');
	const before = read('before');
	const after = read('after');
	const headers = { 'cache-control': 'no-store' };
	if (!word) return Response.json({ phrase: null, readings: [] }, { headers });
	if (tooLong([word, before, after])) return fail(400, 'word_too_long');
	const { db, vesum } = await getDatabases();
	return Response.json(await glossFor(db, vesum, word, before || undefined, after || undefined), { headers });
};
