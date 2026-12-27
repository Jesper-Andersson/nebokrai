// Where the arrow keys go on the on-screen keyboard (UkrainianKeyboard.svelte).

/** A key's place: its row is its place in the list, its columns are the grid's. */
export interface Place {
	id: string;
	col: number;
	span: number;
}

/**
 * The key that an arrow leads to from the key `from`, or undefined when `key`
 * is no arrow or there is nothing further that way. Left and right run on from
 * the end of a row to the start of the next, so every key can be reached with
 * one of them. Up and down take the key that lies most under or over this one.
 */
export function keyTo(key: string, from: string, rows: readonly (readonly Place[])[]): string | undefined {
	const row = rows.findIndex((keys) => keys.some(({ id }) => id === from));
	if (row === -1) return undefined;
	const all = rows.flat();
	const at = all.findIndex(({ id }) => id === from);
	if (key === 'ArrowLeft') return all[at - 1]?.id;
	if (key === 'ArrowRight') return all[at + 1]?.id;
	if (key === 'Home') return rows[row][0].id;
	if (key === 'End') return rows[row].at(-1)!.id;
	if (key !== 'ArrowUp' && key !== 'ArrowDown') return undefined;
	const here = all[at];
	const shared = ({ col, span }: Place) => Math.min(col + span, here.col + here.span) - Math.max(col, here.col);
	const next = rows[row + (key === 'ArrowUp' ? -1 : 1)] ?? [];
	// The first of two that lie under it alike
	return next.reduce<Place | undefined>((best, each) => (!best || shared(each) > shared(best) ? each : best), undefined)?.id;
}
