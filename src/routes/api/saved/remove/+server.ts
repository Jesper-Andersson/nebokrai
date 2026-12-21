// POST /api/saved/remove — see docs/api.md. Called by the Saved page to remove
// the ticked words in one request: a DELETE for each of 200 words took 200.
import { fail, signedIn } from '#lib/server/account.ts';
import { readJson } from '#lib/server/request.ts';
import { parseWords, removeWords } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	const who = await signedIn(locals);
	if (who instanceof Response) return who;
	// A full list of 5,000 long words comes to about 800 KB.
	const body = await readJson(request, 1024 * 1024);
	if (body instanceof Response) return body;
	const words = parseWords((body as { words?: unknown } | null)?.words);
	if (!words) return fail(400, 'invalid_words');
	await removeWords(who.users, who.user.id, words);
	return Response.json({ ok: true });
};
