// Limits the search box and the search endpoint share.

/**
 * Longest query /api/search answers; the search box stops typing there. The
 * longest dictionary word has 60 letters, and no useful English query is longer.
 */
export const MAX_QUERY_LENGTH = 100;

/** A query cut where the search box stops typing, and never through the middle of an emoji: half of one is in no address. */
export const cutQuery = (query: string): string => query.slice(0, MAX_QUERY_LENGTH).replace(/[\uD800-\uDBFF]$/, '');
