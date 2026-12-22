// GET /api/practice?points=bez-gen,do-gen,…[&set=k7m2qx] — see docs/api.md. One sentence
// with a noun left out for each grammar point named, drawn at random. Never
// cached: the same request must give other sentences the next time. It reads
// few rows (the sentences asked for and their nouns' forms), so it need not be.
// With a set, homework's (practice/homework.ts), everyone gets the same sentences.
import { getDatabases } from '#lib/server/db.ts';
import { MAX_GAPS, drawRound, drawSet } from '#lib/practice/gaps.ts';
import { parseSet } from '#lib/practice/homework.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const points = (url.searchParams.get('points') ?? '').split(',').filter(Boolean);
	if (!points.length || points.length > MAX_GAPS) {
		return Response.json({ error: 'bad_points', max: MAX_GAPS }, { status: 400 });
	}
	const { db } = await getDatabases();
	const set = parseSet(url.searchParams.get('set'));
	return Response.json(
		{ gaps: set ? await drawSet(db, points, set) : await drawRound(db, points, Math.random) },
		{ headers: { 'cache-control': 'no-store' } }
	);
};
