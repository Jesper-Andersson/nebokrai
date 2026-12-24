// POST /api/words/cards — see docs/api.md. What the Saved page's export puts on
// a flashcard. A POST for the same reason as /api/words/summary: the list of
// words can be longer than a URL allows.
import { fail } from '#lib/server/account.ts';
import { getDatabases } from '#lib/server/db.ts';
import { parseMeanings } from '#lib/meaning.ts';
import { parsePlaces } from '#lib/met.ts';
import { linesMet } from '#lib/server/met.ts';
import { readJson } from '#lib/server/request.ts';
import { MAX_WORD_LENGTH, SUMMARY_MAX } from '#lib/saved.ts';
import { wordCards } from '#lib/search/word.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	// 500 of the longest dictionary words come to about 62 KB, and as many meanings to twice that; the places are shorter.
	const body = await readJson(request, 256 * 1024);
	if (body instanceof Response) return body;
	const asked = (body as { words?: unknown } | null)?.words;
	if (!Array.isArray(asked) || asked.length > SUMMARY_MAX) return fail(400, 'invalid_words');
	const words = asked.filter((w): w is string => typeof w === 'string' && w.length <= MAX_WORD_LENGTH);
	// The review page asks for what typing a word needs; the exports do not
	const recall = (body as { recall?: unknown }).recall === true;
	// Which meaning each is wanted with, where the visitor saved it with one
	const meanings = parseMeanings((body as { meanings?: unknown }).meanings);
	// And the line it was met in, for a word saved from a text of ours
	const places = recall ? parsePlaces((body as { places?: unknown }).places) : new Map<string, string>();
	// Only the dictionary: nothing from VESUM may leave in an export, its
	// licence does not allow mixing it with Wiktionary's data. The forms the
	// review page marks typing against are the dictionary's too.
	const { db } = await getDatabases();
	const [cards, met] = await Promise.all([wordCards(db, words, { recall, meanings }), linesMet(db, [...places.values()])]);
	for (const card of cards) {
		const place = places.get(card.word);
		// Null, not left out, when it is gone: a kept card is then not asked for over and over
		if (place) card.met = met.get(place) ?? null;
	}
	return Response.json({ words: cards });
};
