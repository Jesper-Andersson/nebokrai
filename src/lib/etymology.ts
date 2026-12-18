// A word's history as its page shows it.
//
// For nearly half the words that have one (12,155 of 26,713 in December
// 2026), Wiktionary's text opens with its "etymology tree": the heading and
// then every ancestor on a line of its own, down to the word itself.
//
//   Etymology tree
//   Proto-Indo-European *h₃erbʰ-
//   Proto-Indo-European *-os
//   …
//   Ukrainian робити
//   Inherited from Old East Slavic робити (robiti), from Proto-Slavic *orbiti.
//
// On Wiktionary that is a drawing, with the root's branch and the suffix's
// side by side. As lines of text the branches run into one another and say
// nothing, and the closed row's hint read "Etymology tree" in place of the
// sentence that follows, which names the same ancestors in order.

/** The etymology without the flattened tree it may open with. */
export function withoutTree(text: string): string {
	const lines = text.split('\n');
	if (lines[0].trim() !== 'Etymology tree') return text;
	// The tree ends with the word itself: "Ukrainian робити"
	const last = lines.findIndex((line, i) => i > 0 && line.startsWith('Ukrainian '));
	const rest = lines.slice(last < 0 ? 1 : last + 1).join('\n').trim();
	// A tree with no sentence after it is still all there is to show
	return rest || lines.slice(1).join('\n').trim();
}
