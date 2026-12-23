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

// The word it is made from and its ending are in the tree as well, above the
// word: питання has "Ukrainian -ння" there. Cutting at the first Ukrainian line
// left most of the tree standing on 9,590 pages (2026-12-23).
import { plain } from './search/normalize.ts';

/** The etymology of `word` without the flattened tree it may open with. */
export function withoutTree(text: string, word: string): string {
	const lines = text.split('\n');
	if (lines[0].trim() !== 'Etymology tree') return text;
	// The tree ends with the word itself: "Ukrainian робити". On an ending's page
	// the sentence follows on the same line: "Ukrainian -а Inherited from…"
	const own = `ukrainian ${plain(word)}`;
	const last = lines.findLastIndex((line) => plain(line).startsWith(own));
	const rest = [last < 0 ? '' : plainCut(lines[last], own.length), ...lines.slice(last < 0 ? 1 : last + 1)].join('\n').trim();
	// A tree with no sentence after it is still all there is to show
	return rest || lines.slice(1).join('\n').trim();
}

/** The line after its first `length` letters, stress marks not counted. */
function plainCut(line: string, length: number): string {
	let at = 0;
	for (let left = length; at < line.length && (left > 0 || line[at] === '\u0301'); at++) if (line[at] !== '\u0301') left--;
	return line.slice(at);
}
