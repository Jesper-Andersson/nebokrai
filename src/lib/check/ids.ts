// The checks of the path's stages (/check) by name, and what counts as passed.
// Apart from check.ts, which brings the dialogues and every text with it: /learn
// and the sitemap need only this.

/** Every stage of the path (path.ts) but the letters, whose own page tests them. The sets of /build are named after them too. */
export const CHECK_IDS = ['first-words', 'everyday', 'getting-around', 'conversations', 'reading'] as const;
export type CheckId = (typeof CHECK_IDS)[number];
export const isCheck = (id: string): id is CheckId => (CHECK_IDS as readonly string[]).includes(id);
export const checkPath = (id: CheckId): string => `/check/${id}`;

/** Four in five right: the stage holds. */
export const PASS = 0.8;
export const passed = (right: number, total: number): boolean => total > 0 && right / total >= PASS;
