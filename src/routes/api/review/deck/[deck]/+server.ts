// GET /api/review/deck/<deck> — see docs/api.md. The words of a ready-made
// review deck, commonest first, with the words among all the common decks that
// a learner takes for one (browse.ts commonKin), which flashcards keep apart.
// The same for every visitor, so it is cached.
import { commonKin, commonRange } from '#lib/browse.ts';
import { cached } from '#lib/server/cache.ts';
import { getDatabases } from '#lib/server/db.ts';
import { COMMON_DECKS } from '#lib/review/decks.ts';
import type { RequestHandler } from './$types';

/** Every common deck's words, which a word's kin may be in. */
const ALL_COMMON = Math.max(...COMMON_DECKS.map((d) => d.to));

export const GET: RequestHandler = async ({ params, url }) => {
	const deck = COMMON_DECKS.find((d) => d.id === params.deck);
	if (!deck) return Response.json({ error: 'not_found', deck: params.deck }, { status: 404 });
	// "v2" since kin and minor came in: an answer cached before has neither.
	// "v3" since kin took in aspect pairs and words that look or mean alike.
	return cached(`${url.origin}/api/review/deck/${deck.id}?v3`, __ANSWER_CODE__, async () => {
		const { db } = await getDatabases();
		const words = await commonRange(db, deck.from, deck.to);
		const { kin, minor } = await commonKin(db, ALL_COMMON);
		return Response.json({
			deck: deck.id,
			words,
			kin: Object.fromEntries(words.filter((w) => kin.has(w)).map((w) => [w, kin.get(w)!])),
			minor: words.filter((w) => minor.has(w))
		});
	});
};
