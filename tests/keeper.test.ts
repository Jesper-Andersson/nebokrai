// The keeper (keeper/): the backups can be put back, deleted accounts stay
// deleted, and the emails come when they should and not more often.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';

import { dump, type Source } from '../keeper/dump.ts';
import { AGAIN, MAX_MAILS, decide, type Seen, type State } from '../keeper/watch.ts';
import { DELETED_KEPT_DAYS, rememberDeleted } from '../src/lib/server/deleted.ts';
import { recordServerError, serverErrorKey } from '../src/lib/server/stats.ts';
import { SUGGESTIONS_SCHEMA } from '../src/lib/server/suggestions.ts';
import { SCHEMA } from '../src/lib/server/users.ts';
import { openMemoryStats, openMemorySuggestions } from './local-db.ts';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const source = (db: DatabaseSync): Source => ({
	together: async (queries) => queries.map((sql) => db.prepare(sql).all())
});

const NAMES = ["O'Brien; DROP TABLE users;--", 'Оле́на «Їжак» 🌻', 'two\r\nlines', '', 'nul\0inside', '-- not a comment'];

function madeUp(): DatabaseSync {
	const db = new DatabaseSync(':memory:');
	for (const sql of SCHEMA) db.exec(sql);
	NAMES.forEach((name, i) => {
		db.prepare('INSERT INTO users VALUES (?, ?, ?)').run(`id${i}`, name, 1_766_000_000_000 + i);
		db.prepare("INSERT INTO identities VALUES ('google', ?, ?)").run(`g${i}`, `id${i}`);
		db.prepare('INSERT INTO sessions VALUES (?, ?, 1)').run(`s${i}`, `id${i}`);
	});
	db.prepare('INSERT INTO users VALUES (?, NULL, 1)').run('nameless');
	const card = db.prepare('INSERT INTO review_cards VALUES (?, ?, 1, ?, 5, 2, 0, 1, 0, 1, 1, 1)');
	for (let i = 0; i < 4000; i++) card.run(`id${i % 3}`, `слово${i}`, i / 7);
	// Longer than D1 takes in one statement, with an emoji at every place a cut can fall
	db.prepare("INSERT INTO user_progress VALUES ('id1', 'stress', ?, 1)").run(JSON.stringify({ a: "'🌻їa".repeat(30_000) }));
	return db;
}

const all = (db: DatabaseSync, table: string) => db.prepare(`SELECT * FROM ${table}`).all().map((row) => ({ ...row }));

test('a database built from its backup is the same, but for who is logged in', async () => {
	const db = madeUp();
	const { sql, rows } = await dump(source(db), ['sessions']);
	const again = new DatabaseSync(':memory:');
	again.exec(sql);
	const parts = 'SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY name';
	assert.deepEqual(again.prepare(parts).all(), db.prepare(parts).all());
	for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]) {
		assert.deepEqual(all(again, name), name === 'sessions' ? [] : all(db, name), name);
	}
	assert.equal(rows.users, NAMES.length + 1);
	assert.equal(rows.review_cards, 4000);
	assert.ok(!sql.includes("'s1'"));
});

test('no statement of a backup is longer than D1 takes', async () => {
	const { sql } = await dump(source(madeUp()));
	// Every statement ends a line with ; and none of the made-up texts does
	for (const statement of sql.split(/;\n/)) assert.ok(Buffer.byteLength(statement) < 100_000, statement.slice(0, 80));
});

test('a backup stops at a value it cannot write', async () => {
	const db = new DatabaseSync(':memory:');
	db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, b BLOB); INSERT INTO t VALUES (1, x'00ff')");
	await assert.rejects(dump(source(db)), /cannot write/);
});

test('an account deleted after the backup does not come back with it', async () => {
	const folder = mkdtempSync(join(tmpdir(), 'keeper-'));
	try {
		const reports = new DatabaseSync(':memory:');
		for (const sql of SUGGESTIONS_SCHEMA) reports.exec(sql);
		reports.prepare('INSERT INTO deleted_accounts VALUES (?, 1)').run('id1');
		const [from, list, to] = ['users.sql.gz', 'reports.sql', 'out.sql'].map((name) => join(folder, name));
		writeFileSync(from, gzipSync((await dump(source(madeUp()), ['sessions'])).sql));
		writeFileSync(list, (await dump(source(reports))).sql);
		const said = execFileSync(process.execPath, ['scripts/restore-backup.ts', from, list, to], { encoding: 'utf8' });
		assert.match(said, /^7 accounts in the backup, 1 of them deleted since and taken out\.$/m);
		const db = new DatabaseSync(':memory:');
		db.exec(readFileSync(to, 'utf8'));
		assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 'id1'").get()!.n, 0);
		assert.equal(db.prepare('SELECT count(*) AS n FROM user_progress').get()!.n, 0);
		assert.equal(db.prepare('SELECT count(*) AS n FROM users').get()!.n, NAMES.length);
		assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
		if (process.platform !== 'win32') assert.equal(statSync(to).mode & 0o077, 0);
	} finally {
		rmSync(folder, { recursive: true });
	}
});

test('a deleted account is remembered by its id, for as long as a backup may hold it', async () => {
	const db = openMemorySuggestions();
	await rememberDeleted(db, 'early', 0);
	await rememberDeleted(db, 'late', DELETED_KEPT_DAYS * DAY + 1);
	assert.deepEqual(await db.all('SELECT * FROM deleted_accounts'), [{ user_id: 'late', deleted_at: DELETED_KEPT_DAYS * DAY + 1 }]);
	assert.ok(DELETED_KEPT_DAYS < 30);
	// index.ts is not loaded here, so its number is read
	const keep = Number(/KEEP_DAYS = (\d+)/.exec(readFileSync('keeper/index.ts', 'utf8'))![1]);
	assert.ok(keep < DELETED_KEPT_DAYS);
});

test('the keeper looks at the databases the site uses', () => {
	const ids = (path: string) => Object.fromEntries([...readFileSync(path, 'utf8')
		.matchAll(/"binding": "(USERS|REPORTS|STATS)",\s*"database_name": "([^"]+)",\s*"database_id": "([^"]+)"/g)]
		.map(([, binding, name, id]) => [binding, `${name} ${id}`]));
	assert.equal(Object.keys(ids('wrangler.jsonc')).length, 3);
	assert.deepEqual(ids('keeper/wrangler.jsonc'), ids('wrangler.jsonc'));
});

test('an error on the server is counted by its kind and route, without its message', async () => {
	assert.equal(serverErrorKey(new Error('D1_ERROR: no such column: мій секрет'), '/word/[slug]'), 'D1_ERROR /word/[slug]');
	assert.equal(serverErrorKey(new TypeError('мій секрет'), null), 'TypeError (no page)');
	assert.equal(serverErrorKey(Object.assign(new Error(), { name: 'мій секрет' }), '/'), 'Error /');
	assert.equal(serverErrorKey('мій секрет', '/'), 'Error /');
	const db = openMemoryStats();
	for (let i = 0; i < 2; i++) await recordServerError(db, 'Error /', Date.UTC(2026, 11, 24, 12));
	assert.deepEqual(await db.all('SELECT * FROM breakdowns'), [{ day: '2026-12-24', kind: 'server-error', key: 'Error /', count: 2 }]);
});

/** Looks five minutes apart, from the moment the keeper has said that it started. */
function watching(start = Date.UTC(2026, 11, 24, 12)) {
	let now = start;
	const look = (state: State | null, wrong: Record<string, string | null> = {}, errors: Seen['errors'] = {}) =>
		decide(state, { looks: ['Page', 'Accounts'].map((name) => ({ name, wrong: wrong[name] ?? null })), errors, backups: 'Backups: 3.' }, now);
	const first = look(null);
	let state = first.state;
	return {
		first: first.mail,
		see(wrong?: Record<string, string | null>, errors?: Seen['errors'], after = 5 * MINUTE) {
			now += after;
			const next = look(state, wrong, errors);
			state = next.state;
			return next.mail;
		}
	};
}

test('a mail when something breaks, one a day while it lasts, and one when it works again', () => {
	const site = watching();
	assert.equal(site.first?.subject, 'nebokrai.app: the keeper has started');
	assert.equal(site.see(), null);
	assert.equal(site.see({ Page: 'answered 500' }), null);
	const mail = site.see({ Page: 'answered 500' });
	assert.equal(mail?.subject, 'nebokrai.app: Page not working');
	assert.match(mail!.text, /^- Page: answered 500 \(since 2026-12-24 12:10 UTC\)$/m);
	let mails = 0;
	for (let i = 0; i < AGAIN / (5 * MINUTE) - 1; i++) if (site.see({ Page: 'answered 500' })) mails++;
	assert.equal(mails, 0);
	assert.equal(site.see({ Page: 'answered 500' })?.subject, 'nebokrai.app: Page still not working');
	assert.equal(site.see(), null);
	assert.equal(site.see()?.subject, 'nebokrai.app: Page working again');
	assert.equal(site.see(), null);
});

test('one bad look is not told, and neither is a mend that does not last', () => {
	const site = watching();
	for (let i = 0; i < 20; i++) assert.equal(site.see(i % 2 ? { Page: 'x' } : {}), null);
	site.see();
	site.see({ Page: 'x' });
	assert.ok(site.see({ Page: 'x' }));
	for (let i = 0; i < 20; i++) assert.equal(site.see(i % 2 ? { Page: 'x' } : {}), null);
});

test('never more than so many mails a day, and what was held back is told later', () => {
	const site = watching();
	let mails = 1;
	for (let i = 0; i < 280; i++) if (site.see(i % 4 < 2 ? { Page: 'x' } : {})) mails++;
	assert.equal(mails, MAX_MAILS);
	let later = 0;
	for (let i = 0; i < 20; i++) if (site.see({ Page: 'x', Accounts: 'y' })) later++;
	assert.ok(later > 0);
});

test('errors are told when there are many within an hour, once a day', () => {
	const site = watching();
	const day = '2026-12-24';
	assert.equal(site.see({}, { [`${day} Error /`]: 4 }), null);
	// An hour later those four are let go
	for (let i = 0; i < 12; i++) assert.equal(site.see({}, { [`${day} Error /`]: 4 }), null);
	assert.equal(site.see({}, { [`${day} Error /`]: 5 }), null);
	const mail = site.see({}, { [`${day} Error /`]: 6, [`${day} D1_ERROR /word/[slug]`]: 40 });
	assert.equal(mail?.subject, 'nebokrai.app: 42 errors on the server');
	assert.match(mail!.text, /^- 40 × D1_ERROR \/word\/\[slug\]\n- 2 × Error \/$/m);
	for (let i = 0; i < 50; i++) assert.equal(site.see({}, { [`${day} Error /`]: 100 * (i + 1) }), null);
});

test('once a month it says that it is still there', () => {
	const site = watching(Date.UTC(2026, 11, 31, 23, 50));
	assert.equal(site.see(), null);
	const mail = site.see();
	assert.equal(mail?.subject, 'nebokrai.app: monthly report');
	assert.match(mail!.text, /Backups: 3\./);
	assert.equal(site.see(), null);
});
