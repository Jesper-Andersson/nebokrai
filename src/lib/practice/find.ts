// Finding a lesson on /practice by what the visitor types: its name (future),
// a word it teaches (без), an ending (-ати), a case (genitive), or what one of
// its rules means (without). Each word typed must begin a word of the lesson:
// asked for anywhere in a word, "на" was in most of the 44 lessons.
//
// Pure, so `npm test` runs it (tests/practice-find.test.ts).

/** The words of a text as they are compared: small letters, no stress marks, one kind of apostrophe. */
const wordsOf = (text: string): string[] =>
	text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC').toLowerCase().replace(/[ʼ'`]/g, '’').match(/[\p{L}\p{N}’]+/gu) ?? [];

/** Whether anything was typed that can be looked for: a lone hyphen or space is nothing. */
export const isAsked = (query: string): boolean => wordsOf(query).length > 0;

/** Whether every word of `query` begins a word in one of `texts`. */
export function findsLesson(query: string, texts: readonly string[]): boolean {
	const words = texts.flatMap(wordsOf);
	return wordsOf(query).every((asked) => words.some((word) => word.startsWith(asked)));
}
