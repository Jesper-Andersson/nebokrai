// What this site uses from Cloudflare's runtime module. The bindings are the
// five D1 databases, the mail sender and the two rate limits in
// wrangler.jsonc. Each is described by the few methods the code calls (see the files named below), not by Cloudflare's full types,
// so the type check needs no generated file.
//
// During `npm run dev` the SvelteKit adapter stands in for this module with
// empty local databases; the code under src/lib/server/ checks `dev` first and
// reads the .db files in the repo root instead.
//
// This file must stay free of top-level imports and exports, or TypeScript
// reads the block below as a change to a module it cannot find.
declare module 'cloudflare:workers' {
	export const env: {
		/** The built site's own files (see src/lib/server/page-dates.ts) */
		ASSETS?: { fetch(address: string): Promise<Response> };
		/** The dictionary: nebokrai.db loaded into D1 */
		DB?: Parameters<typeof import('#lib/search/db.ts').fromD1>[0];
		/** vesum.db, kept in a database of its own for its licence. The site works without it. */
		VESUM?: Parameters<typeof import('#lib/search/db.ts').fromD1>[0];
		/** "Report a problem" reports (private, see src/lib/server/reports.ts) */
		REPORTS?: import('#lib/server/reports.ts').D1Writable;
		/** Accounts and saved words (private, see src/lib/server/user-db.ts) */
		USERS?: import('#lib/server/user-db.ts').D1Users;
		/** Visit and search counts, no personal data (see src/lib/server/stats.ts) */
		STATS?: import('#lib/server/user-db.ts').D1Users;
		/** Sends the email that announces a new report (see src/lib/server/reports.ts) */
		MAIL?: import('#lib/server/reports.ts').Mailer;
		/** Requests per minute from a bot that names itself (see src/lib/server/crawler.ts) */
		CRAWLER_LIMIT?: RateLimit;
		/** Requests per minute from one address (see src/lib/server/crawler.ts) */
		VISITOR_LIMIT?: RateLimit;
	};

	/** A Rate Limiting binding: `success` is false once `key` is over the limit. */
	interface RateLimit {
		limit(options: { key: string }): Promise<{ success: boolean }>;
	}

	/** Keep the Worker running until `promise` settles, after the answer has been sent. */
	export function waitUntil(promise: Promise<unknown>): void;
}
