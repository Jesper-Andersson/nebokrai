// A word of an answer as the dictionary spells its entry: за́між is заміж.
export const bare = (text: string): string => text.replaceAll('\u0301', '').replaceAll('’', "'");
