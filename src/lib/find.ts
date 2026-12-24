// Finding one of a list by what the visitor types: a grammar lesson (/practice)
// by its name (future), a word it teaches (без), an ending (-ати), a case or
// what a rule of it means (without); a way to practise (/learn) by its name or
// by what it is for (listening). Each word typed must begin a word of the thing
// looked for: asked for anywhere in a word, "на" was in most of the 44 lessons.
//
// Pure, so `npm test` runs it (tests/find.test.ts).

/** The words of a text as they are compared: small letters, no stress marks, one kind of apostrophe. */
const wordsOf = (text: string): string[] =>
	text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toLowerCase().replace(/[ʼ'`]/g, '’').match(/[\p{L}\p{N}’]+/gu) ?? [];

/** Whether anything was typed that can be looked for: a lone hyphen or space is nothing. */
export const isAsked = (query: string): boolean => wordsOf(query).length > 0;

/** Whether every word of `query` begins a word in one of `texts`. */
export function finds(query: string, texts: readonly string[]): boolean {
	const words = texts.flatMap(wordsOf);
	return wordsOf(query).every((asked) => words.some((word) => word.startsWith(asked)));
}
