// A word list as a link: /list#n=<name>&c=<how many words>&w=<the words>.
// Made on the Saved page (ShareList.svelte), opened by routes/list.
//
// The list is in the link itself and nowhere else. A stored copy with a short
// address was the other way, and would have made part of an account public:
// something to switch off, to delete with the account and to answer for. What
// this way cannot do is change or take back a list that has been sent, and the
// Saved page says so before the link is copied. The part after # is one a
// browser keeps to itself: the site receives the words when the page looks
// them up, as it does for any saved word, and never the list's name.
//
// A word is written a letter to a letter, so that a lesson's words stay short
// enough for a message: 20 words come to about 150 characters, where the
// usual %D0%BA for each letter would make them 900.
//
// Nothing here imports from SvelteKit, so `npm test` can run it.
import { cleanListName } from './lists.ts';
import { MAX_WORD_LENGTH } from './saved.ts';

/**
 * Most words in one link: about 1,600 characters. Chats and mail pass on
 * links of 2,000, and beyond that some cut them (a rule of thumb, not measured).
 */
export const SHARE_MAX = 200;

const LETTERS: Record<string, string> = {
	а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'E', ж: 'Z', з: 'z', и: 'y', і: 'i', ї: 'I', й: 'j',
	к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'c', ч: 'C',
	ш: 'S', щ: 'W', ь: 'q', ю: 'U', я: 'A', "'": 'Q', ' ': '_', '-': '-'
};
const BACK = new Map(Object.entries(LETTERS).map(([letter, code]) => [code, letter]));
/** Before a letter: it is a capital. */
const CAPITAL = 'X';
/** Around any other character's number in hexadecimal: "." is O2eO. */
const OTHER = 'O';
/** Between two words. */
const NEXT = '.';
/**
 * After the last word: a link without it was cut short. A letter, because a
 * chat that makes a link of an address leaves a last "." or "-" out of it.
 */
const END = 'X';

const encodeWord = (word: string): string =>
	[...word].map((char) => {
		const small = char.toLowerCase();
		if (LETTERS[char]) return LETTERS[char];
		if (LETTERS[small]) return CAPITAL + LETTERS[small];
		return OTHER + char.codePointAt(0)!.toString(16) + OTHER;
	}).join('');

/** A capital, a letter, or another character's number. */
const PARTS = /X([a-zA-Z])|O([0-9a-f]{1,6})O|([a-zA-Z_-])/y;

/** The word again, or null for what encodeWord never writes. */
function decodeWord(code: string): string | null {
	let word = '';
	PARTS.lastIndex = 0;
	while (PARTS.lastIndex < code.length) {
		const [, capital, other, letter] = PARTS.exec(code) ?? [];
		if (other) {
			const point = parseInt(other, 16);
			if (point > 0x10ffff) return null;
			word += String.fromCodePoint(point);
			continue;
		}
		const found = BACK.get(capital ?? letter);
		if (!found) return null;
		word += capital ? found.toUpperCase() : found;
	}
	return word || null;
}

/** What a link holds. */
export interface SharedList {
	name: string;
	words: string[];
	/** How many of its words the link lost on the way, cut off by what passed it on. */
	lost: number;
}

/**
 * The bare path of the page that opens the list. No language in it: whoever
 * opens it reads the site in their own, not in the sender's.
 */
export function sharedListPath(name: string, words: readonly string[]): string {
	const parts = new URLSearchParams({ n: name, c: String(words.length) });
	return `/list#${parts}&w=${words.map(encodeWord).join(NEXT)}${END}`;
}

/**
 * What a chat or a mail program took into the link from the sentence around it:
 * "…mamaX." or "(…mamaX)". Until 2026-12-25 the last word was then lost and the
 * page said that the link had been cut short.
 */
const CAUGHT = new RegExp(`${END}[^A-Za-z0-9]+$`);

/**
 * The part after # as it was made. Some programs write it anew on the way:
 * all its marks as %3D and %26, or each & as the &amp; of a web page.
 */
function asSent(part: string): string {
	const whole = (text: string) => new URLSearchParams(text).has('w');
	if (whole(part)) return part;
	const plain = part.replaceAll('&amp;', '&');
	if (whole(plain)) return plain;
	try {
		return decodeURIComponent(part);
	} catch {
		return part;
	}
}

/** The list in an address's part after #, or null when there is none to be read. */
export function readSharedList(hash: string): SharedList | null {
	const parts = new URLSearchParams(asSent(hash.replace(/^#/, '')));
	const name = cleanListName(parts.get('n'));
	const sent = parts.get('w')?.replace(CAUGHT, END);
	if (name === null || !sent) return null;
	const said = Number(parts.get('c'));
	const count = Number.isInteger(said) && said <= SHARE_MAX ? said : 0;
	const ends = sent.endsWith(END);
	const codes = (ends ? sent.slice(0, -END.length) : sent).split(NEXT);
	// The X at the end may also be the start of a capital, with the letter cut
	// off: then no word stands before it, or there are fewer than the link counts
	const whole = ends && codes.at(-1) !== '' && codes.length >= count;
	// A link cut short ends in the middle of a word, and half a word can be another word
	if (!whole) codes.pop();
	const lost = whole ? 0 : Math.max(1, count - codes.length);
	const words = codes.slice(0, SHARE_MAX).map(decodeWord)
		.filter((word): word is string => word !== null && word.length <= MAX_WORD_LENGTH);
	return words.length ? { name, words: [...new Set(words)], lost } : null;
}
