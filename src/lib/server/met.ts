// Finds the line a saved word was met in (../met.ts) for its flashcard.
//
// The place is a hint and the word the check: when a text has been changed and
// its lines have moved, the first line that has the word is taken, and when
// none has it the card goes without.
import { findWord, parsePlace, sentenceWith, type Met, type Place } from '../met.ts';
import { isTextId, TEXTS, textPath } from '../modern-texts.ts';
import { isPoem, poemPath, POEMS } from '../poems.ts';
import type { Db } from '../search/db.ts';

interface Line { at: string; uk: string; en?: string }

/** The line at the place if it has the word, else the first that has. */
function lineOf(lines: readonly Line[], place: Place): Line | undefined {
	const has = (line: Line | undefined) => !!line && !!findWord(line.uk, place.word);
	const there = lines.find((line) => line.at === place.at);
	// The rest are read only when it has moved: a merge can bring thousands of places
	return has(there) ? there : lines.find(has);
}

function met(key: string, place: Place, lines: readonly Line[], title: string, path: string): Met | null {
	const line = lineOf(lines, place);
	const uk = line && (sentenceWith(line.uk, place.word) ?? line.uk).trim();
	const at = uk && findWord(uk, place.word);
	return at ? { place: key, uk, ...at, ...(line.en ? { en: line.en } : {}), title, path } : null;
}

/** The lines of these places, by the place. One whose text or word is gone is left out. */
export async function linesMet(db: Db, keys: readonly string[]): Promise<Map<string, Met>> {
	const places = new Map([...new Set(keys)].flatMap((key) => {
		const place = parsePlace(key);
		return place ? [[key, place] as const] : [];
	}));
	const slugs = [...new Set([...places.values()].flatMap((place) => (place.kind === 'story' ? [place.id] : [])))];
	// One JSON parameter for all of them: D1 binds at most 100
	const rows = slugs.length
		? await db.all<{ slug: string; title: string; page: number; n: number; uk: string }>(
			`SELECT t.slug, t.title, s.page, s.n, s.uk FROM texts t JOIN text_sentences s ON s.text_id = t.id
			 WHERE t.slug IN (SELECT value FROM json_each(?)) ORDER BY t.id, s.page, s.n`, [JSON.stringify(slugs)])
		: [];
	const stories = Map.groupBy(rows, (row) => row.slug);

	const out = new Map<string, Met>();
	for (const [key, place] of places) {
		let found: Met | null = null;
		if (place.kind === 'poem' && isPoem(place.id)) {
			const poem = POEMS[place.id];
			const lines = poem.stanzas.flat().map((line, i) => ({ at: String(i), uk: line.text, en: line.meaning }));
			found = met(key, place, lines, poem.title, poemPath(place.id));
		} else if (place.kind === 'text' && isTextId(place.id)) {
			const text = TEXTS[place.id];
			found = met(key, place, text.paragraphs.map((p, i) => ({ at: String(i), uk: p.text })), text.title, textPath(place.id));
		} else if (place.kind === 'story') {
			const story = stories.get(place.id);
			if (story) {
				const lines = story.map((s) => ({ at: `${s.page}.${s.n}`, uk: s.uk }));
				found = met(key, place, lines, story[0].title, `/read/${place.id}`);
			}
		}
		if (found) out.set(key, found);
	}
	return out;
}
