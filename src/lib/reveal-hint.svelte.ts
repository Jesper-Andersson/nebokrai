// Which blurred translation carries the words "Show the English"
// (Translation.svelte). They used to stand on every blurred line until one
// was pressed, so the word of the day said them four times over, on each
// meaning and on its example, and a word's page once for every example. Once
// is enough to say what the blur is: the first blurred line of the page says
// it and the rest are blurs alone.
//
// The lines put themselves down here in the order the page is built, and the
// one at the head of the row has the words. A line that leaves the page
// (the next sentence in practice, another word) leaves the row, so the words
// pass to the line that is first now. One row per page, shared through Svelte
// context like the settings: a module variable would be shared between
// visitors on the server.
import { getContext, onDestroy, setContext } from 'svelte';

const KEY = Symbol('reveal-hint');

class Row {
	lines = $state<symbol[]>([]);
}

export function provideRevealHint(): void {
	setContext(KEY, new Row());
}

/**
 * Called once by each blurred line as it is made. The answer says whether
 * this line is the first of the page, and so the one to carry the words.
 */
export function useRevealHint(): () => boolean {
	const row = getContext<Row | undefined>(KEY);
	// Outside the frame (a component drawn alone) every line says it, as before
	if (!row) return () => true;
	const line = Symbol();
	row.lines.push(line);
	onDestroy(() => {
		const at = row.lines.indexOf(line);
		if (at !== -1) row.lines.splice(at, 1);
	});
	return () => row.lines[0] === line;
}
