// Making a database's tables when a new copy of the Worker first opens it.
// Apart from user-db.ts and the others that use it, with no Cloudflare import,
// so tests/tables.test.ts can run it.

/** The part of Cloudflare's D1Database used here. */
export interface D1Tables<Statement = unknown> {
	prepare(sql: string): Statement;
	batch(statements: Statement[]): Promise<unknown>;
}

/**
 * Run the statements of `schema`, in order, in one trip to the database.
 *
 * Until 2026-12-24 each was a trip of its own, one after another. The accounts
 * have 15, and Cloudflare starts a new copy of the Worker many times a day, so
 * now and then a grammar lesson, which shows comments, took 2.2 to 3.4 seconds
 * from the United States, against 0.25. A batch is one transaction: either all
 * the tables are there afterwards or the call fails, and the next request
 * tries again (developers.cloudflare.com/d1/worker-api/d1-database).
 */
export async function makeTables<Statement>(d1: D1Tables<Statement>, schema: readonly string[]): Promise<void> {
	await d1.batch(schema.map((statement) => d1.prepare(statement)));
}
