// GET /api/gloss?w=…&before=…&after=…&stop=1&in=… and POST /api/gloss — see docs/api.md.
import { glossFor, MAX_GLOSS_WORD } from '#lib/gloss.ts';
import { fail } from '#lib/server/account.ts';
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { readJson } from '#lib/server/request.ts';
import { apartIn, meaningsAround } from '#lib/text-meanings.ts';
import type { RequestHandler } from './$types';

// `before` and `after` may each hold two words
const tooLong = (word: string, sides: string[]) =>
	word.length > MAX_GLOSS_WORD || sides.some((s) => s.length > MAX_GLOSS_WORD * 2 + 1);

export const GET: RequestHandler = async ({ url }) => {
	const read = (name: string) => (url.searchParams.get(name) ?? '').trim();
	const word = read('w');
	const before = read('before');
	const after = read('after');
	const stop = read('stop') === '1';
	if (!word) return Response.json({ phrase: null, readings: [] });
	if (tooLong(word, [before, after])) return fail(400, 'word_too_long');

	const params = new URLSearchParams({ w: word });
	if (before) params.set('before', before);
	if (after) params.set('after', after);
	if (stop) params.set('stop', '1');
	const text = read('in');
	const meant = meaningsAround(text, word, before, after);
	const apart = apartIn(text);
	// Named in the kept answer's address only when the text chose something
	if (text && (meant || apart)) params.set('in', text);
	return cached(`${url.origin}/api/gloss?${params}`, __ANSWER_CODE__, async () => {
		const { db, vesum } = await getDatabases();
		return Response.json(await glossFor(db, vesum, word, before || undefined, after || undefined, { stop, meant, apart }));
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
	if (tooLong(word, [before, after])) return fail(400, 'word_too_long');
	const { db, vesum } = await getDatabases();
	return Response.json(await glossFor(db, vesum, word, before || undefined, after || undefined, { stop: asked.stop === true }), { headers });
};
