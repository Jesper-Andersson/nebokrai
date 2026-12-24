// Splits a Ukrainian sentence into its words and what stands between them, so
// a page can treat each word by itself (Sentence.svelte).

export interface Token {
	text: string;
	/** A Ukrainian word; false for spaces, punctuation, numbers and Latin text. */
	word: boolean;
}

// The same words data/import_wiktionary.py finds when it attaches a sentence
// to its entries (TOKEN there), plus the stress mark, which the quotes taken
// from Wiktionary carry: «Вона́ чита́є кни́гу».
const WORD = /[Ѐ-ӿ́]+(?:['’ʼ-][Ѐ-ӿ́]+)*/g;

export function tokens(text: string): Token[] {
	const out: Token[] = [];
	let end = 0;
	for (const match of text.matchAll(WORD)) {
		if (match.index > end) out.push({ text: text.slice(end, match.index), word: false });
		out.push({ text: match[0], word: true });
		end = match.index + match[0].length;
	}
	if (end < text.length) out.push({ text: text.slice(end), word: false });
	return out;
}

/** A token with the marks that must stay on its line. */
export interface Held extends Token {
	/** Its place in the tokens given to `held`. */
	at: number;
	/** The marks that open on the word: « or ( */
	open: string;
	/** The marks that close on it: . or », */
	close: string;
}

// A few marks and an ordinary word at most: what is held cannot be broken, and
// "Ура" with sixty exclamation marks made a phone's page scroll sideways
const CLOSING = /^[.,!?…;:»”’)\]]{1,4}/;
const OPENING = /[«“„(\[]{1,4}$/;
const HELD_MAX = 24;

/**
 * The same tokens with each word given the marks that touch it. A word that
 * can be pressed is a button, and a browser may turn the line on either side
 * of one: a full stop then stood alone at the start of the next line. The text
 * read in order (open, text, close) is unchanged.
 */
export function held(parts: readonly Token[]): Held[] {
	const out: Held[] = parts.map((token, at) => ({ ...token, at, open: '', close: '' }));
	for (const [i, token] of out.entries()) {
		if (!token.word || token.text.length > HELD_MAX) continue;
		const next = out[i + 1];
		const before = out[i - 1];
		if (next && !next.word) {
			token.close = CLOSING.exec(next.text)?.[0] ?? '';
			next.text = next.text.slice(token.close.length);
		}
		if (before && !before.word) {
			token.open = OPENING.exec(before.text)?.[0] ?? '';
			before.text = before.text.slice(0, before.text.length - token.open.length);
		}
	}
	return out;
}

/**
 * The word that a key moves to from word `at` of `count`, or undefined when the
 * key is not one of these or there is no word further on. Up and Down are left
 * alone: they scroll the page.
 */
export function wordTo(key: string, at: number, count: number): number | undefined {
	const to = new Map([['ArrowLeft', at - 1], ['ArrowRight', at + 1], ['Home', 0], ['End', count - 1]]).get(key);
	return to === undefined || to === at || to < 0 || to >= count ? undefined : to;
}
