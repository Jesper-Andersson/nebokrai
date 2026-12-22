// The rules waiting to be practised (src/lib/practice/due.ts), as the search
// page and /learn count them. Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dueRules } from '../src/lib/practice/due.ts';
import { cardKey } from '../src/lib/practice/points.ts';
import type { ReviewCard } from '../src/lib/review/fsrs.ts';

const NOW = Date.UTC(2026, 11, 22, 12);
const card = (id: string, due: number) => [cardKey(id), { word: cardKey(id), due } as ReviewCard] as const;

test('rules whose day has come, the longest waiting first; words, later rules and rules not on offer left out', () => {
	const cards = new Map([
		card('u-loc', NOW), card('na-loc', NOW - 5), card('do-gen', NOW + 1), card('bez-gen', NOW - 9),
		['кава', { word: 'кава', due: 0 } as ReviewCard] as const
	]);
	const ids = (offered: string[]) => dueRules(offered, cards, NOW).map(({ id }) => id);
	assert.deepEqual(ids(['u-loc', 'na-loc', 'do-gen', 'z-gen']), ['na-loc', 'u-loc']);
	assert.deepEqual(ids([]), []);
});
