// Finds the Ukrainian inside an English text, so a page can mark it as such
// (Mixed.svelte). No Svelte and no browser, so `npm test` runs this file.

export interface Run {
	text: string;
	uk: boolean;
}

// A word, or the piece of one that a rule speaks of (-ю, най-, -ва-)
const WORD = String.raw`-?[\p{Script=Cyrillic}\u0301]+(?:['’ʼ-][\p{Script=Cyrillic}\u0301]+)*-?`;
// Words side by side are one piece with the marks between them (йти, ходити;
// на що? на кого?; у / на): a voice that changed at every comma would stop there
const UKRAINIAN = new RegExp(String.raw`${WORD}(?:[?!….,;:]*[\s/]+${WORD}|,${WORD})*\??`, 'gu');

/** The text cut where its alphabet changes; joined again it is the text as it was. */
export function runs(text: string): Run[] {
	const out: Run[] = [];
	let end = 0;
	for (const match of text.matchAll(UKRAINIAN)) {
		if (match.index > end) out.push({ text: text.slice(end, match.index), uk: false });
		out.push({ text: match[0], uk: true });
		end = match.index + match[0].length;
	}
	if (end < text.length) out.push({ text: text.slice(end), uk: false });
	return out;
}
