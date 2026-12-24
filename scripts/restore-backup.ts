// Turn a backup made by the keeper (keeper/) into a file to load into a new
// database. docs/deploying.md ("Putting a backup back") has all the steps.
//   node scripts/restore-backup.ts users.sql.gz reports.sql.gz users-restored.sql
//
// The accounts deleted after the backup was made are taken out, by the list in
// the reports database (src/lib/server/deleted.ts): give the newest reports
// there are, a backup or an export of the live database. The database is built
// here first, so a damaged file is found before anything is loaded.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { gunzipSync } from 'node:zlib';
import { dump } from '../keeper/dump.ts';
import { deleteUser } from '../src/lib/server/users.ts';

const stop = (why: string): never => {
	console.error(why);
	process.exit(1);
};

function open(path: string): DatabaseSync {
	const file = readFileSync(path);
	const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
	db.exec((file[0] === 0x1f && file[1] === 0x8b ? gunzipSync(file) : file).toString('utf8'));
	return db;
}

const [from, reportsFrom, to] = process.argv.slice(2);
if (!from || !reportsFrom || !to) stop('Usage: node scripts/restore-backup.ts <users backup> <newest reports backup> <file to write>');
if (existsSync(to)) stop(`${to} is already there`);

const users = open(from);
const reports = open(reportsFrom);
const listed = reports.prepare("SELECT 1 FROM sqlite_master WHERE name = 'deleted_accounts'").get();
const gone = listed ? (reports.prepare('SELECT user_id FROM deleted_accounts').all() as { user_id: string }[]) : [];
const count = () => (users.prepare('SELECT count(*) AS n FROM users').get() as { n: number }).n;
const before = count();
const db = {
	all: async <T>(sql: string, params: unknown[] = []) => users.prepare(sql).all(...(params as string[])) as T[],
	run: async (sql: string, params: unknown[] = []) => void users.prepare(sql).run(...(params as string[]))
};
for (const { user_id } of gone) await deleteUser(db, user_id);

const damaged = [...users.prepare('PRAGMA integrity_check').all(), ...users.prepare('PRAGMA foreign_key_check').all()]
	.filter((row) => (row as { integrity_check?: string }).integrity_check !== 'ok');
if (damaged.length) stop(`The backup does not hold together: ${JSON.stringify(damaged.slice(0, 5))}`);

const { sql, rows } = await dump({ together: async (queries) => queries.map((query) => users.prepare(query).all()) }, ['sessions']);
writeFileSync(to, sql, { mode: 0o600 });
console.log(`${before} accounts in the backup, ${before - count()} of them deleted since and taken out.`);
if (!listed) console.log('The reports hold no list of deleted accounts, so none could be taken out.');
for (const [table, n] of Object.entries(rows)) console.log(`  ${table}: ${n}`);
console.log(`Written to ${to}. It holds personal data: delete it once it is loaded.`);
