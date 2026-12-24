// How much room a headword asks for, for the places that make a long one
// smaller, or give it a line to itself, rather than break it in the middle
// (Headword.svelte, WordCard.svelte).

/** The letters of its longest part. A phrase can turn the line at a space and
    a compound at its hyphen, so it is the part between them that has to fit;
    the stress mark takes no room. */
export const longestPart = (text: string): number =>
	Math.max(1, ...text.replaceAll('\u0301', '').split(/[\s-]+/).map((part) => part.length));

/** The steps the styles of WordCard.svelte have a width for. */
export const LENGTHS = [8, 11, 14, 15, 18] as const;

/** The first step a headword is no longer than, or `more` past the last one. */
export const lengthStep = (letters: number): (typeof LENGTHS)[number] | 'more' =>
	LENGTHS.find((most) => letters <= most) ?? 'more';
