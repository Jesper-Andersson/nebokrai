// What en.ts and uk.ts both write their texts with.

/** "a, b and c" from the items that are there. */
export function listOf(items: (string | false | null)[], and: string): string {
	const have = items.filter((item): item is string => Boolean(item));
	return have.length > 1 ? `${have.slice(0, -1).join(', ')} ${and} ${have.at(-1)}` : (have[0] ?? '');
}

/** One note under several keys: the endings it is said of, `genitive:singular:` and then each ending. */
export function sameNote(prefix: string, endings: string[], note: string): Record<string, string> {
	return Object.fromEntries(endings.map((ending) => [prefix + ending, note]));
}
