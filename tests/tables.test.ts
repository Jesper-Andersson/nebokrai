// Run with: npm test
//
// Making a database's tables (src/lib/server/tables.ts): in one trip, however many there are.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { STATS_SCHEMA } from '../src/lib/server/stats.ts';
import { makeTables } from '../src/lib/server/tables.ts';
import { SCHEMA } from '../src/lib/server/users.ts';

for (const [name, schema] of [['accounts', SCHEMA], ['statistics', STATS_SCHEMA]] as const) {
	test(`the tables of the ${name} are made in one trip, and making them again changes nothing`, async () => {
		const sqlite = new DatabaseSync(':memory:');
		let trips = 0;
		const d1 = {
			prepare: (sql: string) => sql,
			// As D1 does it: in order, in one transaction
			async batch(statements: string[]) {
				trips += 1;
				sqlite.exec('BEGIN');
				for (const statement of statements) sqlite.prepare(statement).run();
				sqlite.exec('COMMIT');
			}
		};
		const made = () => sqlite.prepare('SELECT name, sql FROM sqlite_master ORDER BY name').all();
		await makeTables(d1, schema);
		assert.equal(trips, 1);
		const first = made();
		assert.ok(first.length >= schema.length);
		await makeTables(d1, schema);
		assert.deepEqual(made(), first);
	});
}
