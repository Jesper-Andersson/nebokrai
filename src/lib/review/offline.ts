// The names the flashcards without a connection go by, shared by the review
// page (kept.ts) and the service worker (src/service-worker/index.ts), which
// can import nothing that speaks of a page's window.

/** The browser's cache of what the coming cards show (kept.ts). The service worker leaves it alone. */
export const KEPT_CACHE = 'flashcards';
/** The page shown without a connection, the same for everyone. */
export const OFFLINE_REVIEW = '/review/offline';
/** What the review page sends the service worker to have that page kept. */
export const KEEP_PAGE = 'keep-flashcards-page';
