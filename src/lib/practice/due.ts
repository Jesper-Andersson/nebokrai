// Which grammar rules wait to be practised, counted the same on the search page
// (PickUp.svelte) and on /learn (GrammarPoints.svelte), which said nothing of
// them until 2026-12-22. No Svelte, so `npm test` runs this file.
import type { ReviewCard } from '../review/fsrs.ts';
import { cardKey, pointOf, type Point } from './points.ts';

/** The rules of `ids` whose day has come, the one that has waited longest first. */
export const dueRules = (ids: readonly string[], cards: ReadonlyMap<string, ReviewCard>, now: number): Point[] =>
	ids
		.map((id) => ({ point: pointOf(id), due: cards.get(cardKey(id))?.due ?? Infinity }))
		.filter((rule): rule is { point: Point; due: number } => rule.point !== undefined && rule.due <= now)
		.sort((a, b) => a.due - b.due)
		.map(({ point }) => point);
