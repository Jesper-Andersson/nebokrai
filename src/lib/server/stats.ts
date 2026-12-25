// How many people use the site: page views, visitors a day and searches,
// counted by the site itself (POST /api/hit) into a private database of its
// own (stats-db.ts), never nebokrai.db or users.db.
//
// No cookie is set and no IP address is stored. A visitor is the SHA-256 of
// a random salt for the day, their IP address and their browser's user agent.
// The salt and the hashes are deleted once the day is over, so even the
// database cannot tell whether yesterday's visitor came back today: what is
// left is counts per day, per page and per search.
//
// Every count is made twice: once for all that came in (`daily`), and once
// for visits in which a person showed themselves (`engaged_daily`): a click,
// a key, a scroll, ten seconds on screen, or a second page (hit.ts). /stats
// shows the second. When a visitor is first engaged on a day, four things
// about the visit are added to that day's counts (the `breakdowns` table):
// the country Cloudflare names for the request, phone or desktop, the site
// that sent them (its host name only, never the address of the page), and
// whether the browser asks first for Polish or Swedish (no other language).
// They are counts beside the others, not columns of the visitor: nothing ties
// a country to a search. Before engaged counting began they were counted at
// a visitor's first page of the day instead.
//
// Also day totals in `breakdowns`, with no visitor kept: rounds finished
// (FINISHED), engaged opens of word pages that have no meaning, per word, and
// errors of the site's script in browsers (client-errors.ts), per place.
//
// The words people search for are kept per day for 90 days, and only when
// they are short (MAX_QUERY_KEPT): a pasted sentence counts as a search but
// its text is not kept. The /stats page shows only words searched by two or
// more visitors in a day.
//
// Nothing here imports from SvelteKit, so `npm test` runs it against an
// in-memory SQLite database (tests/stats.test.ts).
import { ERROR_NAMES, PLACE } from '../client-errors.ts';
import {
	DIRECT, ENGAGED_TWIN, FINISHED, NOT_FOUND, OTHER, SECTION_NAMES, shownCount, type Counted, type Finished,
	type Section
} from '../stats-sections.ts';

export { DIRECT, FINISHED, OTHER, type Finished };

/** A statement and its parameters. */
export type Statement = [sql: string, params: unknown[]];

/**
 * The database as this file needs it: read rows, or run a statement. `batch`
 * is for a database that is a network trip away (D1): several statements in
 * one trip and one transaction, each answering with its rows. Without it the
 * statements are run one by one.
 */
export interface StatsDb {
	all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
	run(sql: string, params?: unknown[]): Promise<void>;
	batch?(statements: Statement[]): Promise<Record<string, unknown>[][]>;
}

async function runTogether(db: StatsDb, statements: Statement[]): Promise<Record<string, unknown>[][]> {
	if (db.batch) return db.batch(statements);
	const out: Record<string, unknown>[][] = [];
	for (const [sql, params] of statements) out.push(await db.all(sql, params));
	return out;
}

/** One statement per item: D1 prepares a single statement at a time. */
export const STATS_SCHEMA = [
	// Today's salt. Deleted with the visitors when the day is over.
	`CREATE TABLE IF NOT EXISTS salts (
		day TEXT PRIMARY KEY,
		salt TEXT NOT NULL
	)`,
	// Today's visitors, only so that a second page view is not a second visitor.
	`CREATE TABLE IF NOT EXISTS visitors (
		day TEXT NOT NULL,
		hash TEXT NOT NULL,
		signed_in INTEGER NOT NULL,
		PRIMARY KEY (day, hash)
	) WITHOUT ROWID`,
	// Who searched for a word today, only to count them once each.
	`CREATE TABLE IF NOT EXISTS search_visitors (
		day TEXT NOT NULL,
		query TEXT NOT NULL,
		hash TEXT NOT NULL,
		PRIMARY KEY (day, query, hash)
	) WITHOUT ROWID`,
	// The totals of a day, kept for good. day is Kyiv's date, "2026-11-14".
	`CREATE TABLE IF NOT EXISTS daily (
		day TEXT PRIMARY KEY,
		views INTEGER NOT NULL DEFAULT 0,
		visitors INTEGER NOT NULL DEFAULT 0,
		signed_in_visitors INTEGER NOT NULL DEFAULT 0,
		searches INTEGER NOT NULL DEFAULT 0,
		empty_searches INTEGER NOT NULL DEFAULT 0
	)`,
	`CREATE TABLE IF NOT EXISTS page_views (
		day TEXT NOT NULL,
		path TEXT NOT NULL,
		views INTEGER NOT NULL,
		PRIMARY KEY (day, path)
	) WITHOUT ROWID`,
	// empty: how many of those searches found nothing, the words the
	// dictionary lacks.
	`CREATE TABLE IF NOT EXISTS searches (
		day TEXT NOT NULL,
		query TEXT NOT NULL,
		count INTEGER NOT NULL,
		visitors INTEGER NOT NULL,
		empty INTEGER NOT NULL,
		PRIMARY KEY (day, query)
	) WITHOUT ROWID`,
	// Counts of a day by something else than page or search word. kind is
	// 'referrer' (key: a host name or DIRECT), 'country' (key: "UA"), 'device'
	// (key: 'phone' or 'desktop'), each counted once per visitor, or 'search'
	// (key: 'guessed', per search).
	`CREATE TABLE IF NOT EXISTS breakdowns (
		day TEXT NOT NULL,
		kind TEXT NOT NULL,
		key TEXT NOT NULL,
		count INTEGER NOT NULL,
		PRIMARY KEY (day, kind, key)
	) WITHOUT ROWID`,
	// The day's totals again, counting only visits in which a person showed
	// themselves (engagedSince() below), and the searches that found a guess.
	// Kept for good like `daily`. Every day counted since this table came has
	// a row, so a day with none is one from before. Not named `engaged`: an
	// unfinished version used that name with fewer columns, and a developer's
	// stats.db may still hold it.
	`CREATE TABLE IF NOT EXISTS engaged_daily (
		day TEXT PRIMARY KEY,
		views INTEGER NOT NULL DEFAULT 0,
		visitors INTEGER NOT NULL DEFAULT 0,
		signed_in_visitors INTEGER NOT NULL DEFAULT 0,
		searches INTEGER NOT NULL DEFAULT 0,
		empty_searches INTEGER NOT NULL DEFAULT 0,
		guessed_searches INTEGER NOT NULL DEFAULT 0
	)`,
	// Today's engaged visitors, only to count each once (and once signed in,
	// as `visitors`). Deleted with the salt.
	`CREATE TABLE IF NOT EXISTS engaged_hashes (
		day TEXT NOT NULL,
		hash TEXT NOT NULL,
		signed_in INTEGER NOT NULL,
		PRIMARY KEY (day, hash)
	) WITHOUT ROWID`,
	// page_views again, for engaged views only: /stats lists these from the day
	// after engaged counting began, so a surge cannot fill the list of pages.
	`CREATE TABLE IF NOT EXISTS engaged_page_views (
		day TEXT NOT NULL,
		path TEXT NOT NULL,
		views INTEGER NOT NULL,
		PRIMARY KEY (day, path)
	) WITHOUT ROWID`
];

/**
 * Days whose counts were swamped by programs and are left out of /stats:
 * its averages, calendar and lists. Their rows stay in the database as they
 * were counted. A day is added here by hand, after reading what came in.
 * Only days shown by their plain counts need it (statsReport): those before
 * engaged counting, and the day it began. From then on a surge shows as plain
 * counts far above the engaged ones, and is left out of the figures by not
 * being engaged.
 */
export const BOT_SURGES: { from: string; to: string; reason: string }[] = [
	{
		// About 98,000 one-page visits through residential addresses in many
		// countries (PK, AR, BD, BR, IN, ZA…), all desktop, none from another
		// site, walking /word pages and searching words in order. They ran the
		// page's script with navigator.webdriver hidden, so they were counted.
		from: '2026-11-26',
		to: '2026-11-28',
		reason: 'scraper'
	},
	{
		// 1,489 visitors against 14 the day before, 1,509 of the 1,595 views on
		// / and /report, about one page each. It went on over the 18th (6,931
		// visitors, 27 of them engaged), but engaged counting began on the 17th
		// itself, so only this day still showed its plain count.
		from: '2026-12-17',
		to: '2026-12-17',
		reason: 'one-page visits to / and /report'
	}
];

/** Whether `day` ("2026-11-27") is in one of BOT_SURGES. */
export function isSurge(day: string): boolean {
	return BOT_SURGES.some((surge) => day >= surge.from && day <= surge.to);
}

/** Longest search text kept (after normalising); longer ones are only counted. */
export const MAX_QUERY_KEPT = 40;
/** How long search words and page counts are kept, in days. Day totals are kept for good. */
export const SEARCH_DAYS = 90;
/** Page counts, and the breakdowns. */
export const PAGE_DAYS = 400;
/** Most keys of one kind in a day's breakdowns; what comes after is counted as OTHER. */
export const MAX_KEYS_A_DAY = 300;

const DAY_MS = 24 * 60 * 60 * 1000;
const KYIV = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' });

/** The date in Kyiv at `now`, "2026-11-14": most readers are in Europe, and a day should end at night there. */
export function statsDay(now: number): string {
	return KYIV.format(new Date(now));
}

// The site's own sections. Anything else (a mistyped address, a scanner
// trying /wp-admin) is counted as OTHER, so the table cannot fill with junk.
const SECTIONS = new Set([
	'', 'about', 'alphabet', 'build', 'check', 'common-words', 'dialogues', 'extension', 'from-home', 'grammar', 'import', 'in-ukrainian', 'is-ukrainian-hard', 'learn', 'list', 'listening', 'look-alikes', 'look-up', 'modern-texts', 'moving-to-ukraine', 'numbers', 'phrases', 'placement', 'poems', 'practice', 'privacy',
	'read', 'reading', 'report', 'resources', 'review', 'russian-or-ukrainian', 'saved', 'sound-and-spelling', 'sources', 'spelling', 'stress', 'support', 'teachers', 'topics', 'typing', 'updates', 'vocabulary', 'words', 'your-name'
]);

/** Whether a part of an address can be read back: /word/%zz cannot, and would break the page that lists it. */
function decodes(part: string): boolean {
	try {
		decodeURIComponent(part);
		return true;
	} catch {
		return false;
	}
}

/**
 * The path a page view is counted under: /word/voda keeps its word, a
 * section keeps one level below it (/words/a), the query string is dropped.
 * A later page of a list is its list: /words/a/2 is /words/a, and
 * /common-words/7 is /common-words. A page that does not exist arrives as
 * NOT_FOUND (+layout.svelte) and is kept as that.
 */
export function countedPath(path: string): string {
	if (path === NOT_FOUND) return NOT_FOUND;
	if (typeof path !== 'string' || !path.startsWith('/') || path.length > 200) return OTHER;
	const parts = path.split(/[?#]/)[0].split('/').slice(1);
	if (parts.at(-1) === '' && parts.length > 1) parts.pop();
	const [section, sub, ...rest] = parts;
	const page = /^\d{1,4}$/;
	if (section === 'words' && rest.length === 1 && page.test(rest[0])) rest.pop();
	if (rest.length) return OTHER;
	const segment = (part: string) => /^[\w%.-]{1,100}$/.test(part) && decodes(part);
	if (section === 'word') return sub && segment(sub) ? `/word/${sub}` : OTHER;
	if (!SECTIONS.has(section)) return OTHER;
	if (sub === undefined || (section === 'common-words' && page.test(sub))) return `/${section}`;
	return segment(sub) ? `/${section}/${sub}` : OTHER;
}

/** A search as it is counted: one spacing, lower case, no stress marks (во́да and вода are one word). */
export function countedQuery(query: string): string {
	return query.normalize('NFC').replace(/́/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('uk');
}

/** User agents that are programs, not people. Most never run the page's script anyway. */
const BOT = /bot|crawl|spider|slurp|scrap|headless|lighthouse|pagespeed|preview|fetch|curl|wget|python|java\/|httpclient|okhttp|go-http/i;

/** Whether a request should not be counted: a program, or a browser that asks not to be followed. */
export function skipCounting(headers: { get(name: string): string | null }): boolean {
	const ua = headers.get('user-agent') ?? '';
	return !ua || BOT.test(ua) || headers.get('sec-gpc') === '1' || headers.get('dnt') === '1';
}

export interface Visit {
	ip: string;
	userAgent: string;
	signedIn: boolean;
	now: number;
	/** Cloudflare's two-letter code for where the request came from; absent on a developer's machine. */
	country?: string;
	/** The browser's first language when it is Polish or Swedish (browserLanguage); any other is not kept. */
	language?: Language;
}

/** What a hit says about a person being there (hit.ts): a page they used, or a later page of their visit. */
export interface Engagement {
	/** countedReferrer() of the site the visit came from; null or absent when the page did not know it. */
	referrer?: string | null;
	/** The page is a word's that has no meaning, only forms (a word only VESUM knows). */
	noMeaning?: boolean;
}

/** The only browser languages counted: a trial of Polish and Swedish meanings depends on how many ask. */
export const LANGUAGES = ['pl', 'sv'] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * The browser's first language from its Accept-Language header, when it is
 * one of LANGUAGES: `pl-PL,pl;q=0.9,en;q=0.8` is 'pl', and `en-GB,pl` is
 * undefined, because Polish is not what that browser asks for first.
 */
export function browserLanguage(header: string | null | undefined): Language | undefined {
	const first = (header ?? '').split(',')[0].split(';')[0].trim().toLowerCase().split('-')[0];
	return (LANGUAGES as readonly string[]).includes(first) ? (first as Language) : undefined;
}

/**
 * The key a referring site is counted under, from the host name the page
 * sends with its engaged hits (hit.ts): `www.reddit.com` is `reddit.com`,
 * nothing or the site itself (`own`) is DIRECT. null when nothing was sent,
 * as from a page opened from another of the site's pages, which cannot know
 * where the visit came from, or when it is not a host name: then no
 * referrer is counted.
 */
export function countedReferrer(host: unknown, own: string): string | null {
	if (typeof host !== 'string') return null;
	if (host === '') return DIRECT;
	// Lower case as URL.hostname gives it, with a dot: not `localhost`, not a whole address
	if (host.length > 100 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(host)) return null;
	const bare = (name: string) => name.replace(/^www\./, '');
	return bare(host) === bare(own) ? DIRECT : bare(host);
}

/** Phone or desktop, by the user agent. A tablet counts as a desktop: an iPad says it is a Mac. */
export function deviceOf(userAgent: string): 'phone' | 'desktop' {
	return /Mobi|iPhone|iPod|Opera Mini/.test(userAgent) ? 'phone' : 'desktop';
}

/**
 * Add one to a day's count of `key`. A key that is new when the day already
 * has MAX_KEYS_A_DAY of its kind is counted as OTHER, so made-up referrers
 * cannot fill the table.
 */
function countKey(day: string, kind: string, key: string): Statement {
	return [
		`INSERT INTO breakdowns (day, kind, key, count)
		 SELECT ?, ?, CASE
			WHEN EXISTS (SELECT 1 FROM breakdowns WHERE day = ? AND kind = ? AND key = ?)
				OR (SELECT count(*) FROM breakdowns WHERE day = ? AND kind = ?) < ?
			THEN ? ELSE ? END, 1 WHERE true
		 ON CONFLICT (day, kind, key) DO UPDATE SET count = count + 1`,
		[day, kind, day, kind, key, day, kind, MAX_KEYS_A_DAY, key, OTHER]
	];
}

const hex = (bytes: ArrayBuffer | Uint8Array) =>
	[...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The account ids in the secret STATS_USER_IDS: who may read /stats, and whose own visits are not counted. */
export function ownerIds(secret: string | undefined): string[] {
	return (secret ?? '').split(',').map((id) => id.trim()).filter(Boolean);
}

/** Delete what only mattered for a finished day, and counts past their keeping time. */
async function clearOld(db: StatsDb, now: number): Promise<void> {
	const today = statsDay(now);
	await db.run('DELETE FROM visitors WHERE day < ?', [today]);
	await db.run('DELETE FROM engaged_hashes WHERE day < ?', [today]);
	await db.run('DELETE FROM search_visitors WHERE day < ?', [today]);
	await db.run('DELETE FROM salts WHERE day < ?', [today]);
	await db.run('DELETE FROM searches WHERE day < ?', [statsDay(now - SEARCH_DAYS * DAY_MS)]);
	await db.run('DELETE FROM page_views WHERE day < ?', [statsDay(now - PAGE_DAYS * DAY_MS)]);
	await db.run('DELETE FROM engaged_page_views WHERE day < ?', [statsDay(now - PAGE_DAYS * DAY_MS)]);
	await db.run('DELETE FROM breakdowns WHERE day < ?', [statsDay(now - PAGE_DAYS * DAY_MS)]);
}

/**
 * Count the visitor for today, once, and with `engaged` as an engaged visitor
 * too, once. Returns their hash, and the statements that add them to the
 * day's totals, for the caller to send with its own.
 *
 * A visitor's first engaged hit of the day also adds their device, their
 * country when Cloudflare gave one, their language when it is one of
 * LANGUAGES, and the referring site when the page knew it: once per visitor
 * per day, so a reload or a second tab is not a second arrival. Counted
 * there and not at the first page, or a surge of programs that open one page
 * each would fill these lists as it did the visitor count.
 *
 * Three trips to the database for a count: the day's salt, the visitor, and
 * the totals. Old rows are cleared by whichever request makes the day's
 * salt, so once a day and not once per Worker started.
 */
async function countVisitor(
	db: StatsDb, day: string, visit: Visit, engaged?: Engagement
): Promise<{ hash: string; totals: Statement[] }> {
	let [row] = await db.all<{ salt: string }>('SELECT salt FROM salts WHERE day = ?', [day]);
	if (!row) {
		const salt = hex(crypto.getRandomValues(new Uint8Array(32)));
		await db.run('INSERT OR IGNORE INTO salts (day, salt) VALUES (?, ?)', [day, salt]);
		// Another request may have made the day's salt first: use the one that was kept.
		[row] = await db.all<{ salt: string }>('SELECT salt FROM salts WHERE day = ?', [day]);
		// Two requests clearing the same day is harmless: the second finds nothing.
		await clearOld(db, visit.now);
	}
	const data = new TextEncoder().encode(`${row.salt}\n${visit.ip}\n${visit.userAgent}`);
	const hash = hex(await crypto.subtle.digest('SHA-256', data));

	const signedIn = visit.signedIn ? 1 : 0;
	const statements: Statement[] = [
		['INSERT OR IGNORE INTO daily (day) VALUES (?)', [day]],
		// Made with the day's first count of any kind: a day without it is from before engaged counting
		['INSERT OR IGNORE INTO engaged_daily (day) VALUES (?)', [day]],
		['INSERT OR IGNORE INTO visitors (day, hash, signed_in) VALUES (?, ?, ?) RETURNING 1 AS added', [day, hash, signedIn]]
	];
	if (engaged) {
		// Signed in if this hit is, or an earlier one today was
		statements.push([
			`INSERT OR IGNORE INTO engaged_hashes (day, hash, signed_in)
			 SELECT ?, ?, max(?, coalesce((SELECT signed_in FROM visitors WHERE day = ? AND hash = ?), 0))
			 RETURNING signed_in`,
			[day, hash, signedIn, day, hash]
		]);
	}
	const [, , added, newlyEngaged = []] = await runTogether(db, statements);
	const totals: Statement[] = [];
	if (added.length) {
		totals.push([
			'UPDATE daily SET visitors = visitors + 1, signed_in_visitors = signed_in_visitors + ? WHERE day = ?',
			[signedIn, day]
		]);
	} else if (signedIn) {
		// Read signed out earlier today, signed in now: one visitor, now a signed-in
		// one. The total first, while the visitor's row still says signed out.
		totals.push(
			[
				`UPDATE daily SET signed_in_visitors = signed_in_visitors + 1 WHERE day = ?
				 AND EXISTS (SELECT 1 FROM visitors WHERE day = ? AND hash = ? AND signed_in = 0)`,
				[day, day, hash]
			],
			['UPDATE visitors SET signed_in = 1 WHERE day = ? AND hash = ?', [day, hash]]
		);
	}
	if (engaged && newlyEngaged.length) {
		totals.push([
			'UPDATE engaged_daily SET visitors = visitors + 1, signed_in_visitors = signed_in_visitors + ? WHERE day = ?',
			[Number(newlyEngaged[0].signed_in) ? 1 : 0, day]
		]);
		totals.push(countKey(day, 'device', deviceOf(visit.userAgent)));
		// Two capital letters; XX is Cloudflare's "unknown" and T1 its code for Tor
		if (visit.country && /^[A-Z]{2}$/.test(visit.country) && visit.country !== 'XX') {
			totals.push(countKey(day, 'country', visit.country));
		}
		if (engaged.referrer) totals.push(countKey(day, 'referrer', engaged.referrer));
		if (visit.language) totals.push(countKey(day, 'language', visit.language));
	} else if (signedIn) {
		// Engaged earlier today while signed out, signed in now: as for `daily` above
		totals.push(
			[
				`UPDATE engaged_daily SET signed_in_visitors = signed_in_visitors + 1 WHERE day = ?
				 AND EXISTS (SELECT 1 FROM engaged_hashes WHERE day = ? AND hash = ? AND signed_in = 0)`,
				[day, day, hash]
			],
			['UPDATE engaged_hashes SET signed_in = 1 WHERE day = ? AND hash = ?', [day, hash]]
		);
	}
	return { hash, totals };
}

/** The statements that count an engaged view of `path`, beside what countVisitor() gives. */
function engagedView(day: string, path: string, engaged: Engagement): Statement[] {
	const counted = countedPath(path);
	const out: Statement[] = [
		['UPDATE engaged_daily SET views = views + 1 WHERE day = ?', [day]],
		[
			`INSERT INTO engaged_page_views (day, path, views) VALUES (?, ?, 1)
			 ON CONFLICT (day, path) DO UPDATE SET views = views + 1`,
			[day, counted]
		]
	];
	// Which words people open and find no meaning for: the ones worth writing one for first
	if (engaged.noMeaning && counted.startsWith('/word/')) out.push(countKey(day, 'no-meaning', counted));
	return out;
}

/**
 * Count one page view. With `engaged` the view is a person's from the start:
 * a later page of a visit (hit.ts), so it is counted as an engaged view too.
 */
export async function recordView(db: StatsDb, path: string, visit: Visit, engaged?: Engagement): Promise<void> {
	const day = statsDay(visit.now);
	const { totals } = await countVisitor(db, day, visit, engaged);
	await runTogether(db, [
		...totals,
		['UPDATE daily SET views = views + 1 WHERE day = ?', [day]],
		[
			`INSERT INTO page_views (day, path, views) VALUES (?, ?, 1)
			 ON CONFLICT (day, path) DO UPDATE SET views = views + 1`,
			[day, countedPath(path)]
		],
		...(engaged ? engagedView(day, path, engaged) : [])
	]);
}

/**
 * Count that a person showed themselves on a page they were counted on
 * (hit.ts): an engaged view, and the visitor's first of the day an engaged
 * visitor. The visitor is counted too if the view was not (a page opened
 * before midnight and used after).
 */
export async function recordEngaged(db: StatsDb, path: string, visit: Visit, engaged: Engagement = {}): Promise<void> {
	const day = statsDay(visit.now);
	const { totals } = await countVisitor(db, day, visit, engaged);
	await runTogether(db, [...totals, ...engagedView(day, path, engaged)]);
}

/**
 * Count one search, and what it found. A search with no results but with
 * `suggested` guesses ("did you mean") did not find nothing: the visitor was
 * shown a word, most often the one they meant. It is counted as 'guessed'
 * and stays out of the searches that found nothing.
 *
 * Only an `engaged` search (made in a visit in which a person showed
 * themselves, hit.ts) keeps its words and counts among the engaged
 * searches: a scraper opening /?q=… for every word would fill the list of
 * searches, and of words the dictionary lacks, with its own. The page sends
 * each search once, when it knows which it was.
 */
export async function recordSearch(
	db: StatsDb, query: string, results: number, visit: Visit, suggested = 0, engaged = true
): Promise<void> {
	const text = countedQuery(query);
	if (!text) return;
	const day = statsDay(visit.now);
	const { hash, totals } = await countVisitor(db, day, visit);
	const guessed = results <= 0 && suggested > 0 ? 1 : 0;
	const empty = results > 0 || guessed ? 0 : 1;
	const writes: Statement[] = [
		...totals,
		['UPDATE daily SET searches = searches + 1, empty_searches = empty_searches + ? WHERE day = ?', [empty, day]]
	];
	if (engaged) {
		writes.push([
			`UPDATE engaged_daily SET searches = searches + 1, empty_searches = empty_searches + ?,
			 guessed_searches = guessed_searches + ? WHERE day = ?`,
			[empty, guessed, day]
		]);
	}
	if (guessed) writes.push(countKey(day, 'search', 'guessed'));
	if (engaged && text.length <= MAX_QUERY_KEPT) {
		writes.push(
			['INSERT OR IGNORE INTO search_visitors (day, query, hash) VALUES (?, ?, ?)', [day, text, hash]],
			// visitors: counted from the rows above, which now include this one
			[
				`INSERT INTO searches (day, query, count, visitors, empty)
				 VALUES (?, ?, 1, (SELECT count(*) FROM search_visitors WHERE day = ? AND query = ?), ?)
				 ON CONFLICT (day, query) DO UPDATE SET count = count + 1, visitors = excluded.visitors,
				 empty = empty + excluded.empty`,
				[day, text, day, text, empty]
			]
		);
	}
	await runTogether(db, writes);
}

export interface DayRow {
	day: string;
	views: number;
	visitors: number;
	signed_in_visitors: number;
	searches: number;
	empty_searches: number;
	/** Searches that found no word but offered a guess (the 'guessed' breakdown). */
	guessed_searches: number;
	/**
	 * The same counts for engaged visits only (`engaged_daily`): null on a day
	 * before engaged counting, and on the day it began, which also holds
	 * visits from before (engagedSince); 0 on a later day without any.
	 */
	engaged_views: number | null;
	engaged_visitors: number | null;
	engaged_signed_in_visitors: number | null;
	engaged_searches: number | null;
	engaged_empty_searches: number | null;
	engaged_guessed_searches: number | null;
	/** A day in BOT_SURGES without engaged counts, left out of the averages, calendar and lists. */
	surge: boolean;
}

/** The visitors of a day as /stats shows them: the engaged ones once they were counted, else all. */
export function people(day: DayRow): number {
	return shownCount(day, 'visitors');
}

export interface Ranked {
	key: string;
	count: number;
	visitors?: number;
}

const LEARN = new Set(['learn', 'list', 'dialogues', 'phrases', 'placement', 'poems', 'practice', 'read', 'review', 'grammar', 'alphabet', 'common-words', 'stress', 'topics', 'in-ukrainian', 'look-alikes', 'modern-texts', 'moving-to-ukraine', 'numbers', 'from-home', 'spelling', 'typing', 'listening', 'your-name', 'build', 'check', 'vocabulary', 'sound-and-spelling', 'reading', 'look-up', 'is-ukrainian-hard', 'russian-or-ukrainian']);

/** Which part of the site a counted path is in: /word/voda and /words/a are words, / is search. */
export function sectionOf(path: string): Section {
	if (path === '/') return 'search';
	if (!path.startsWith('/')) return 'other'; // OTHER and NOT_FOUND
	const top = path.split('/')[1];
	if (top === 'word' || top === 'words') return 'words';
	if (LEARN.has(top)) return 'learn';
	if (top === 'saved') return 'saved';
	return 'other';
}

export interface StatsReport {
	/** The last `days` days, oldest first, a day without visits as zeros. */
	days: DayRow[];
	/**
	 * Visitors a day on average (people(), so engaged ones where counted), over
	 * the whole days of the period on which anything was counted at all: not the
	 * days before counting began, not surge days, and not today, which is not
	 * over (unless today is all there is).
	 */
	visitorsADay: number;
	/** people() a day for the calendar: whole weeks from a Monday, the last one up to today. */
	calendar: { day: string; visitors: number; surge: boolean }[];
	sections: Record<Section, number>;
	pages: Ranked[];
	searches: Ranked[];
	missing: Ranked[];
	/** The top keys of each kind in `breakdowns`, summed over the period. */
	breakdowns: Record<BreakdownKind, Ranked[]>;
	/** Each day of the period, oldest first: rounds finished, and visitors whose browser asks for Polish or Swedish. */
	tallies: DayTally[];
	/** Word pages without a meaning opened in engaged visits over the period, by counted path, the most opened first. */
	noMeaning: Ranked[];
	/** Errors of the site's script in visitors' browsers over the period, by errorKey(), the most frequent first. */
	errors: Ranked[];
}

/** One day's counts of things done, from `breakdowns` (hit.ts sends them; no visitor is kept with one). */
export interface DayTally {
	day: string;
	/** Rounds finished: of the alphabet trainer, of grammar practice, of flashcards (20 answers, or fewer when the cards ran out). */
	finished: Record<Finished, number>;
	/** Engaged visitors whose browser's first language is this one, once per visitor and day. */
	languages: Record<Language, number>;
}

export const BREAKDOWN_KINDS = ['referrer', 'country', 'device', 'search'] as const;
export type BreakdownKind = (typeof BREAKDOWN_KINDS)[number];
// Also in `breakdowns`: 'finished' (key: a FINISHED name), 'language' (key: a
// LANGUAGES code), 'no-meaning' (key: a /word/ path) and 'error' (key: errorKey()),
// read on their own below, and 'server-error' (key: serverErrorKey()), which the
// keeper reads (keeper/index.ts).

/** The date `n` days after `day` ("2026-11-14"), by the calendar, not by hours. */
export function addDays(day: string, n: number): string {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Weeks shown in the calendar. */
export const CALENDAR_WEEKS = 13;

/**
 * The numbers the /stats page shows for the last `days` days: each day, the
 * parts of the site visited, and the top pages, searches and searches that
 * found nothing. A search shows only on a day two or more visitors made it.
 */
export async function statsReport(db: StatsDb, now: number, days = 30, top = 20): Promise<StatsReport> {
	const today = statsDay(now);
	const since = addDays(today, 1 - days);
	// Monday of the first calendar week (getUTCDay: Sunday is 0)
	const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
	const calendarFrom = addDays(today, -weekday - 7 * (CALENDAR_WEEKS - 1));
	const first = since < calendarFrom ? since : calendarFrom;

	const began = await engagedSince(db);
	// Engaged counts stand for a day from the day after they began: that day also holds visits from before
	const engagedOn = (day: string) => began !== null && day > began;
	const surgeOn = (day: string) => isSurge(day) && !engagedOn(day);
	const rows = await db.all<{ day: string } & Record<string, number | null>>(
		`SELECT d.*, e.views AS engaged_views, e.visitors AS engaged_visitors,
		 e.signed_in_visitors AS engaged_signed_in_visitors, e.searches AS engaged_searches,
		 e.empty_searches AS engaged_empty_searches, e.guessed_searches AS engaged_guessed_searches,
		 coalesce((SELECT count FROM breakdowns b WHERE b.day = d.day AND b.kind = 'search' AND b.key = 'guessed'), 0)
		   AS guessed_searches
		 FROM daily d LEFT JOIN engaged_daily e ON e.day = d.day WHERE d.day >= ? ORDER BY d.day`,
		[first]
	);
	const dayRow = (day: string, row?: Record<string, number | null>): DayRow => {
		const plain = (name: Counted) => Number(row?.[name] ?? 0);
		const engaged = (name: Counted) => (engagedOn(day) ? Number(row?.[ENGAGED_TWIN[name]] ?? 0) : null);
		return {
			day,
			views: plain('views'), visitors: plain('visitors'), signed_in_visitors: plain('signed_in_visitors'),
			searches: plain('searches'), empty_searches: plain('empty_searches'), guessed_searches: plain('guessed_searches'),
			engaged_views: engaged('views'), engaged_visitors: engaged('visitors'),
			engaged_signed_in_visitors: engaged('signed_in_visitors'), engaged_searches: engaged('searches'),
			engaged_empty_searches: engaged('empty_searches'), engaged_guessed_searches: engaged('guessed_searches'),
			surge: surgeOn(day)
		};
	};
	const byDay = new Map(rows.map((row) => [row.day, dayRow(row.day, row)]));
	const zero = (day: string): DayRow => dayRow(day);
	const range = (from: string) => {
		const out: string[] = [];
		for (let day = from; day <= today; day = addDays(day, 1)) out.push(day);
		return out;
	};
	// The lists below leave out surge days: one JSON parameter, read with json_each
	const surgeDays = JSON.stringify(range(since).filter(surgeOn));
	const notSurge = 'AND day NOT IN (SELECT value FROM json_each(?))';

	// Page views as the other figures count them: every view up to the day
	// engaged counting began, only engaged ones after it
	const plainUntil = began ?? today;
	const viewed = `(SELECT path, views FROM page_views WHERE day >= ? AND day <= ? ${notSurge}
		UNION ALL SELECT path, views FROM engaged_page_views WHERE day >= ? AND day > ?)`;
	const viewedParams = [since, plainUntil, surgeDays, since, plainUntil];

	// Word pages are thousands of paths: summed as one in the database.
	const grouped = await db.all<{ path: string; views: number }>(
		`SELECT CASE WHEN path LIKE '/word/%' THEN '/word' ELSE path END AS path, sum(views) AS views
		 FROM ${viewed} GROUP BY 1`,
		viewedParams
	);
	const sections = Object.fromEntries(SECTION_NAMES.map((name) => [name, 0])) as Record<Section, number>;
	for (const { path, views } of grouped) sections[sectionOf(path)] += views;

	const pages = await db.all<Ranked>(
		`SELECT path AS key, sum(views) AS count FROM ${viewed}
		 GROUP BY path ORDER BY count DESC, path LIMIT ?`,
		[...viewedParams, top]
	);
	const shown = `FROM searches WHERE day >= ? ${notSurge} AND visitors >= 2`;
	const searches = await db.all<Ranked>(
		`SELECT query AS key, sum(count) AS count, sum(visitors) AS visitors ${shown}
		 GROUP BY query ORDER BY count DESC, query LIMIT ?`,
		[since, surgeDays, top]
	);
	const missing = await db.all<Ranked>(
		`SELECT query AS key, sum(empty) AS count, sum(visitors) AS visitors ${shown} AND empty > 0
		 GROUP BY query ORDER BY count DESC, query LIMIT ?`,
		[since, surgeDays, top]
	);
	// Every key of the period, the largest first; a day holds MAX_KEYS_A_DAY of a kind at most
	const keys = await db.all<{ kind: string; key: string; count: number }>(
		`SELECT kind, key, sum(count) AS count FROM breakdowns WHERE day >= ? ${notSurge}
		 AND kind IN (SELECT value FROM json_each(?))
		 GROUP BY kind, key ORDER BY count DESC, key`,
		[since, surgeDays, JSON.stringify(BREAKDOWN_KINDS)]
	);
	const breakdowns = Object.fromEntries(BREAKDOWN_KINDS.map((kind) => [
		kind,
		keys.filter((row) => row.kind === kind).slice(0, top).map(({ key, count }) => ({ key, count }))
	])) as Record<BreakdownKind, Ranked[]>;
	const tallied = await db.all<{ day: string; kind: string; key: string; count: number }>(
		`SELECT day, kind, key, count FROM breakdowns WHERE day >= ? AND kind IN ('finished', 'language')`,
		[since]
	);
	const noMeaning = await db.all<Ranked>(
		`SELECT key, sum(count) AS count FROM breakdowns WHERE day >= ? AND kind = 'no-meaning'
		 GROUP BY key ORDER BY count DESC, key LIMIT ?`,
		[since, top]
	);
	const errors = await db.all<Ranked>(
		`SELECT key, sum(count) AS count FROM breakdowns WHERE day >= ? AND kind = 'error'
		 GROUP BY key ORDER BY count DESC, key LIMIT ?`,
		[since, top]
	);
	const [{ counting }] = await db.all<{ counting: string | null }>('SELECT min(day) AS counting FROM daily');
	const period = range(since).map((day) => byDay.get(day) ?? zero(day));
	const counted = counting ? period.filter((d) => d.day >= counting) : [];
	const whole = (counted.length > 1 ? counted.slice(0, -1) : counted).filter((d) => !d.surge);
	return {
		days: period,
		visitorsADay: whole.length ? Math.round(whole.reduce((sum, d) => sum + people(d), 0) / whole.length) : 0,
		calendar: range(calendarFrom).map((day) => {
			const row = byDay.get(day) ?? zero(day);
			return { day, visitors: people(row), surge: row.surge };
		}),
		sections,
		pages,
		searches,
		missing,
		breakdowns,
		tallies: range(since).map((day) => {
			const of = (kind: string, key: string) =>
				tallied.find((row) => row.day === day && row.kind === kind && row.key === key)?.count ?? 0;
			return {
				day,
				finished: Object.fromEntries(FINISHED.map((name) => [name, of('finished', name)])) as Record<Finished, number>,
				languages: Object.fromEntries(LANGUAGES.map((code) => [code, of('language', code)])) as Record<Language, number>
			};
		}),
		noMeaning,
		errors
	};
}

/**
 * The day engaged counting began: the first day with an `engaged_daily` row,
 * or null before any. Its own counts are left as they were (DayRow): the
 * site's script that sends engaged hits went out during that day, so the
 * day's engaged figures miss its first hours, and its breakdowns hold some
 * visitors counted at their first page and again at their first engaged hit.
 */
export async function engagedSince(db: StatsDb): Promise<string | null> {
	const [{ since }] = await db.all<{ since: string | null }>('SELECT min(day) AS since FROM engaged_daily');
	return since;
}

/** A finished round counted: one more in the day's 'finished' breakdown. No visitor is counted with it. */
export async function recordFinished(db: StatsDb, what: Finished, now: number): Promise<void> {
	await db.run(...countKey(statsDay(now), 'finished', what));
}

/**
 * The key an error is counted under, `TypeError /read chunks/BJuSivRJ.js:2:1782`,
 * from what the page sent (client-errors.ts), or null when it is not of that
 * shape: whatever else a request holds is not kept.
 */
export function errorKey(name: unknown, section: unknown, place: unknown): string | null {
	if (!(ERROR_NAMES as readonly unknown[]).includes(name)) return null;
	if (typeof place !== 'string' || !PLACE.test(place)) return null;
	const top = typeof section === 'string' && /^\/[a-z-]{0,20}$/.test(section) ? section.slice(1) : null;
	const known = top !== null && (SECTIONS.has(top) || top === 'word');
	return `${name} ${known ? section : OTHER} ${place}`;
}

/**
 * The key an error in the site's own server code is counted under,
 * `D1_ERROR /word/[slug]`: its kind and the route, never the message or the
 * address, which can hold a word or a search. The email about errors shows it.
 */
export function serverErrorKey(error: unknown, route: string | null): string {
	const { name, message } = error instanceof Error ? error : { name: '', message: '' };
	// D1 says what failed at the start of the message: "D1_ERROR: no such table"
	const kind = /^D1_[A-Z_]{1,30}(?=:)/.exec(message)?.[0] ?? (/^[A-Za-z]{1,40}$/.test(name) ? name : 'Error');
	return `${kind} ${route ?? '(no page)'}`;
}

/** An error on the server counted: one more in the day's 'server-error' breakdown. */
export async function recordServerError(db: StatsDb, key: string, now: number): Promise<void> {
	await db.run(...countKey(statsDay(now), 'server-error', key));
}

/** An error in a browser counted: one more in the day's 'error' breakdown. No visitor is counted with it. */
export async function recordError(db: StatsDb, key: string, now: number): Promise<void> {
	await db.run(...countKey(statsDay(now), 'error', key));
}
