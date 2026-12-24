// The keeper of nebokrai.app. Every five minutes it looks whether the site and
// its databases answer, and sends an email when they stop (watch.ts says when).
// Once a night it backs up the two private databases, which nothing else could
// make again. wrangler.jsonc beside this file says what it may reach.
import { DELETED_KEPT_DAYS, FORGET_DELETED } from '../src/lib/server/deleted.ts';
import { dump, type Source } from './dump.ts';
import { decide, type Look, type Mail, type State } from './watch.ts';

// ---- The part of Cloudflare's runtime used here ----

// Only the default export leaves this file: the runtime refuses to start a
// Worker that exports a plain value beside it.

interface Statement {
	all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
	bind(...params: unknown[]): Statement;
	run(): Promise<unknown>;
}
interface D1 {
	prepare(sql: string): Statement;
	batch(statements: Statement[]): Promise<{ results: Record<string, unknown>[] }[]>;
}
interface Stored {
	key: string;
	uploaded: Date;
	size: number;
	customMetadata?: Record<string, string>;
}
interface Bucket {
	get(key: string): Promise<{ text(): Promise<string>; arrayBuffer(): Promise<ArrayBuffer> } | null>;
	put(key: string, value: string | ArrayBuffer, options?: { customMetadata?: Record<string, string> }): Promise<unknown>;
	list(options: { prefix: string; include?: string[] }): Promise<{ objects: Stored[] }>;
	delete(keys: string[]): Promise<void>;
}
export interface Env {
	SITE: { fetch(request: Request): Promise<Response> };
	USERS: D1;
	REPORTS: D1;
	STATS: D1;
	BACKUPS: Bucket;
	MAIL: { send(message: { to: string; from: { email: string; name: string }; subject: string; text: string }): Promise<unknown> };
	/** A secret: where the mails go. Cloudflare delivers only to an address verified in Email Routing. */
	REPORT_EMAIL?: string;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** Backups are deleted after this many days. /privacy promises 30, which leaves room for a night that failed. */
const KEEP_DAYS = 28;
/** The hour (UTC) from which the day's backup is made: night in Europe. */
const BACKUP_HOUR = 1;
const STATE = 'state.json';
const FROM = { email: 'keeper@nebokrai.app', name: 'Nebokrai keeper' };
const TIMEOUT = 15_000;

/** How each backup is made: the binding, and the tables whose rows are left out. */
const DATABASES = [
	// Who is logged in now is of no use later: after a restore people log in again
	{ name: 'users', binding: 'USERS', without: ['sessions'], count: 'users' },
	{ name: 'reports', binding: 'REPORTS', without: [], count: 'reports' }
] as const;

// ---- Looking ----

/** Pages that between them need the site's code, both languages and the dictionary. */
const PAGES: [name: string, path: string, holds: string][] = [
	['The front page', '/', '<h1'],
	['Learn, in Ukrainian', '/uk/learn', '<h1'],
	["A word's page", '/word/voda', 'вода'],
	// Never answered from the cache, so this one needs the dictionary to be there now
	['The dictionary (a practice sentence)', '/api/practice?points=bez-gen', '"gaps":[{']
];

/** An error's name only: its message can quote what a visitor sent. */
const nameOf = (error: unknown) => (error instanceof Error && /^\w{1,40}$/.test(error.name) ? error.name : 'Error');

/** `work`, given up after TIMEOUT. */
async function soon<T>(work: Promise<T>): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([work, new Promise<never>((_, reject) => {
			timer = setTimeout(() => reject(Object.assign(new Error(), { name: 'NoAnswerInTime' })), TIMEOUT);
		})]);
	} finally {
		clearTimeout(timer);
	}
}

async function look(name: string, work: () => Promise<string | null>): Promise<Look> {
	try {
		return { name, wrong: await soon(work()) };
	} catch (error) {
		console.error(`${name}:`, error);
		return { name, wrong: `failed (${nameOf(error)})` };
	}
}

const HEADERS = {
	'user-agent': 'Nebokrai keeper',
	// Not counted as a visit (stats.ts)
	dnt: '1'
};

function lookAtPages(env: Env): Promise<Look[]> {
	return Promise.all([
		...PAGES.map(([name, path, holds]) => look(name, async () => {
			// cf-connecting-ip: Cloudflare writes it for visitors, and the site needs one
			const answer = await env.SITE.fetch(new Request(`https://nebokrai.app${path}`, {
				headers: { ...HEADERS, accept: 'text/html', 'cf-connecting-ip': '127.0.0.1' }
			}));
			const text = await answer.text();
			if (answer.status !== 200) return `answered ${answer.status}`;
			return text.normalize('NFD').replaceAll('\u0301', '').normalize('NFC').includes(holds) ? null : 'answered without what it should hold';
		})),
		// By its public address as well, which the ones above pass by: the
		// domain and its certificate. A bot challenge (403) is an answer too.
		look('The address nebokrai.app', async () => {
			const answer = await fetch('https://nebokrai.app/about', { headers: HEADERS });
			await answer.body?.cancel();
			return answer.status >= 500 ? `answered ${answer.status}` : null;
		})
	]);
}

function lookAtDatabases(env: Env): Promise<Look[]> {
	const answers = (db: D1, table: string) => async () => {
		await db.prepare(`SELECT 1 FROM ${table} LIMIT 1`).all();
		return null;
	};
	return Promise.all([
		look('Accounts', answers(env.USERS, 'users')),
		look('Reports and corrections', answers(env.REPORTS, 'reports'))
	]);
}

/** Whether the newest backup is there and in proportion to the ones before it. */
function lookAtBackups(objects: Stored[], now: number): Look[] {
	return DATABASES.map(({ name, count }) => {
		const kept = objects.filter((o) => o.key.endsWith(`/${name}.sql.gz`)).sort((a, b) => b.key.localeCompare(a.key));
		const rows = kept.map((o) => Number(o.customMetadata?.[count] ?? 0));
		const wrong = !kept.length ? 'there is none'
			: now - kept[0].uploaded.getTime() > 26 * HOUR ? `the newest is from ${kept[0].uploaded.toISOString().slice(0, 10)}`
			// Something emptied the table: tell while a full copy is still kept
			: Math.max(...rows) >= 10 && rows[0] < Math.max(...rows) / 2 ? `the newest holds ${rows[0]} ${count}, and an earlier one ${Math.max(...rows)}. The full ones are deleted after ${KEEP_DAYS} days`
			: null;
		return { name: `The backup of ${name}`, wrong };
	});
}

async function countedErrors(env: Env): Promise<Record<string, number>> {
	// By the clock of the site's counts (Kyiv), so today and yesterday cover the turn of the day
	const { results } = await soon(env.STATS.prepare(
		`SELECT day, key, count FROM breakdowns WHERE kind = 'server-error' AND day >= date('now', '-1 day')`
	).all<{ day: string; key: string; count: number }>());
	return Object.fromEntries(results.map(({ day, key, count }) => [`${day} ${key}`, count]));
}

// ---- Backing up ----

const dayOf = (at: number) => new Date(at).toISOString().slice(0, 10);

const source = (db: D1): Source => ({
	// A batch is one transaction
	together: async (queries) => (await db.batch(queries.map((sql) => db.prepare(sql)))).map(({ results }) => results)
});

const through = (data: string | ArrayBuffer, stream: CompressionStream | DecompressionStream) =>
	new Response(new Response(data).body!.pipeThrough(stream as unknown as ReadableWritablePair<Uint8Array, Uint8Array>));

async function backUp(env: Env, name: (typeof DATABASES)[number], now: number): Promise<void> {
	const { sql, rows } = await dump(source(env[name.binding]), [...name.without]);
	const key = `backups/${dayOf(now)}/${name.name}.sql.gz`;
	await env.BACKUPS.put(key, await through(sql, new CompressionStream('gzip')).arrayBuffer(), {
		customMetadata: { [name.count]: String(rows[name.count] ?? 0) }
	});
	// Read back: a backup nobody can open is worse than none
	const stored = await env.BACKUPS.get(key);
	const same = stored && (await through(await stored.arrayBuffer(), new DecompressionStream('gzip')).text()) === sql;
	if (!same) {
		await env.BACKUPS.delete([key]);
		throw new Error(`The backup of ${name.name} could not be read back`);
	}
}

/** Make the backups of the day that are due, and delete the old ones. */
async function keepBackups(env: Env, objects: Stored[], now: number): Promise<void> {
	const at = new Date(now);
	for (const database of DATABASES) {
		const have = objects.filter((o) => o.key.endsWith(`/${database.name}.sql.gz`));
		// Once an hour until it succeeds; the very first at once
		const due = !have.length || (at.getUTCHours() >= BACKUP_HOUR && at.getUTCMinutes() < 5 && !have.some((o) => o.key.includes(dayOf(now))));
		if (!due) continue;
		try {
			await backUp(env, database, now);
			console.log(`Backed up ${database.name}`);
		} catch (error) {
			// lookAtBackups tells of it once the newest is too old
			console.error(`Backup of ${database.name} failed:`, error);
		}
	}
	// By the day in the name. The bucket has a rule of its own that does the same if this Worker stops.
	const old = objects.filter((o) => o.key.slice('backups/'.length, 'backups/2026-12-24'.length) < dayOf(now - KEEP_DAYS * DAY));
	if (old.length) await env.BACKUPS.delete(old.map((o) => o.key));
	if (at.getUTCHours() === BACKUP_HOUR && at.getUTCMinutes() < 5) {
		await env.REPORTS.prepare(FORGET_DELETED).bind(now - DELETED_KEPT_DAYS * DAY).run()
			.catch((error) => console.error('Old deletions not forgotten:', error));
	}
}

// ---- Every five minutes ----

async function tick(env: Env, now: number): Promise<void> {
	// Where the state is. When it cannot be read nothing is sent: without it
	// every look would seem the first, and a mail would go out every five minutes.
	const saved = await env.BACKUPS.get(STATE);
	const kept = saved && (await saved.text());
	const before = kept ? (JSON.parse(kept) as State) : null;
	const { objects } = await env.BACKUPS.list({ prefix: 'backups/', include: ['customMetadata'] });

	const [pages, databases] = await Promise.all([lookAtPages(env), lookAtDatabases(env)]);
	let errors: Record<string, number> | null = null;
	const counts = await look('The count of errors', async () => {
		errors = await countedErrors(env);
		return null;
	});
	// Before the first backup is made there is nothing to miss
	const backups = before ? lookAtBackups(objects, now) : [];
	const newest = objects.map((o) => o.key.split('/')[1]).sort().at(-1);
	const { state, mail } = decide(before, {
		looks: [...pages, ...databases, counts, ...backups],
		errors,
		backups: newest
			? `Nights with a backup that is still kept: ${new Set(objects.map((o) => o.key.split('/')[1])).size}. The newest is from ${newest}.`
			: 'The first backup is being made now.'
	}, now);
	let unsent: unknown;
	try {
		if (mail) await send(env, mail);
		const next = JSON.stringify(state);
		if (next !== kept) await env.BACKUPS.put(STATE, next);
	} catch (error) {
		// The old state stays, so the next look tries again. The backups below do not wait for it.
		unsent = error;
	}

	// Last, so that a backup that breaks the Worker does not stop the mail about it
	await keepBackups(env, objects, now);
	if (unsent) throw unsent;
}

async function send(env: Env, mail: Mail): Promise<void> {
	if (!env.REPORT_EMAIL) throw new Error(`No REPORT_EMAIL, so this was not sent: ${mail.subject}`);
	await env.MAIL.send({ to: env.REPORT_EMAIL, from: FROM, ...mail });
}

export default {
	async scheduled(event: { scheduledTime: number }, env: Env): Promise<void> {
		await tick(env, event.scheduledTime);
	}
};
