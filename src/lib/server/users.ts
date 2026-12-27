// Accounts, sessions, saved words and review cards. They live in a private database of their
// own, never nebokrai.db: the dictionary database is rebuilt from open data and
// published under CC BY-SA, while these rows are personal and must survive
// rebuilds. See user-db.ts for where that database is.
//
// What is stored about a person: the id their provider (Google or GitHub) gives
// them, their display name, the words they saved, when they exported them, the
// lists they sorted them into, how their flashcard reviews went, and their
// progress outside the cards (placement test, letters, texts read). A list's
// name is the only text here that the person writes themselves. No email, no
// password.
//
// Also the comments under grammar point pages, which belong to no account:
// anyone may write one, and it keeps only the page, the text, the name typed
// (if any) and the time.
//
// Nothing here imports from SvelteKit, so `npm test` can run it against an
// in-memory SQLite database.
import { MAX_LISTED, type Comment } from '../comments.ts';
import { planListMerge } from '../lists.ts';
import { checkedPlace } from '../met.ts';
import { parseMeaning } from '../meaning.ts';
import { MAX_REVIEW } from '../review/cards.ts';
import { IMPORT_DEVICE, type DayCounts } from '../review/days.ts';
import { parseSettings, type ReviewSettings } from '../review/decks.ts';
import type { ReviewCard } from '../review/fsrs.ts';
import {
	PROGRESS_KINDS, mergeRecords, parseRecords, type ProgressKind, type ProgressRecords
} from '../review/progress.ts';
import {
	MAX_LISTS, MAX_SAVED, MAX_WORD_LENGTH, type ExportedMarks, type SavedWord, type WordList
} from '../saved.ts';

/** The database as this file needs it: read rows, or run a statement. */
export interface UserDb {
	all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
	run(sql: string, params?: unknown[]): Promise<void>;
}

/** One statement per item: D1 prepares a single statement at a time. */
export const SCHEMA = [
	`CREATE TABLE IF NOT EXISTS users (
		id TEXT PRIMARY KEY,
		name TEXT,
		created_at INTEGER NOT NULL
	)`,
	// One row per provider login, so one user could later connect both.
	`CREATE TABLE IF NOT EXISTS identities (
		provider TEXT NOT NULL,
		provider_user_id TEXT NOT NULL,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		PRIMARY KEY (provider, provider_user_id)
	) WITHOUT ROWID`,
	// id is the SHA-256 of the cookie's token: a leaked database opens no session.
	`CREATE TABLE IF NOT EXISTS sessions (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	)`,
	// word is entries.word (книга). Never an entry id, which changes on every
	// rebuild of nebokrai.db, and never a slug, which several words can share.
	`CREATE TABLE IF NOT EXISTS saved_words (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		saved_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, word)
	) WITHOUT ROWID`,
	// Which of a spelling's meanings a word was saved with, as meaningKey()
	// (meaning.ts) writes it: noun|ніж|knife. Only dictionary meanings: the
	// endpoints check. A table of its own, not a column of saved_words, because
	// IF NOT EXISTS then adds it to the database that is there. It goes with its word.
	`CREATE TABLE IF NOT EXISTS saved_meanings (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		meaning TEXT NOT NULL,
		PRIMARY KEY (user_id, word)
	) WITHOUT ROWID`,
	// The line of the site's own texts a word was saved from, as a reference
	// (met.ts): poem/hope/4/мрії. Never the line itself, and never a text of the
	// learner's own. A table of its own for the same reason as the meanings.
	`CREATE TABLE IF NOT EXISTS saved_places (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		place TEXT NOT NULL,
		PRIMARY KEY (user_id, word)
	) WITHOUT ROWID`,
	// When a word was last exported to a file (the Saved page's Export menu).
	// A table of its own, not a column of saved_words: the mark outlives the
	// word being removed, because the flashcard made from it still exists if
	// the word is saved again.
	`CREATE TABLE IF NOT EXISTS exported_words (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		exported_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, word)
	) WITHOUT ROWID`,
	// One flashcard's schedule (src/lib/review/fsrs.ts). Like an exported mark
	// it outlives the word being removed from the saved list. updated_at is
	// this server's clock, and is what another browser asks by: "what changed
	// since I last looked"; every other time is the browser's.
	`CREATE TABLE IF NOT EXISTS review_cards (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		due INTEGER NOT NULL,
		stability REAL NOT NULL,
		difficulty REAL NOT NULL,
		state INTEGER NOT NULL,
		step INTEGER NOT NULL,
		reps INTEGER NOT NULL,
		lapses INTEGER NOT NULL,
		added_at INTEGER NOT NULL,
		last_review INTEGER NOT NULL,
		updated_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, word)
	) WITHOUT ROWID`,
	// How many cards were reviewed on a day, for the heatmap and the streak.
	// One row per browser (device, a random name it gives itself): a browser
	// sends its own count for the day and replaces its own row, so a count
	// sent twice is still counted once, and two browsers never overwrite each
	// other. day is the visitor's own date, "2026-11-12".
	`CREATE TABLE IF NOT EXISTS review_days (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		day TEXT NOT NULL,
		device TEXT NOT NULL,
		count INTEGER NOT NULL,
		PRIMARY KEY (user_id, day, device)
	) WITHOUT ROWID`,
	// The decks switched on and the new cards a day, as JSON (ReviewSettings).
	`CREATE TABLE IF NOT EXISTS review_settings (
		user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
		settings TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	)`,
	// The learner's progress outside the cards, a record to a row: the placement
	// test, the alphabet, the texts read, the phrases, dialogues and word stress
	// practised, and the days of it (review/progress.ts), as JSON. Each is joined with the copy a browser sends, never replaced by it.
	`CREATE TABLE IF NOT EXISTS user_progress (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		kind TEXT NOT NULL,
		value TEXT NOT NULL,
		updated_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, kind)
	) WITHOUT ROWID`,
	// The lists a person sorts saved words into. id is made in the browser
	// (lists.ts), so a list made while signed out is the same list after the
	// merge. The name is not UNIQUE here: «Їжа» and «їжа» count as one name, and
	// SQLite cannot fold Cyrillic, so putList() checks it.
	`CREATE TABLE IF NOT EXISTS lists (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		id TEXT NOT NULL,
		name TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, id)
	) WITHOUT ROWID`,
	// Which saved words are in which list; a word can be in several. word comes
	// before list_id in the key because removing a saved word, the common
	// delete, then needs no index of its own.
	`CREATE TABLE IF NOT EXISTS list_words (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		word TEXT NOT NULL,
		list_id TEXT NOT NULL,
		PRIMARY KEY (user_id, word, list_id)
	) WITHOUT ROWID`,
	// Comments under a grammar point's page (src/lib/comments.ts). Written by
	// anyone, signed in or not, so no user id: page is the point's id
	// ('genitive-after-bez'), name what the writer typed or NULL. No address
	// or account is kept with one. hidden is set by the site's keeper; reports
	// counts the Report clicks.
	`CREATE TABLE IF NOT EXISTS comments (
		id INTEGER PRIMARY KEY,
		page TEXT NOT NULL,
		name TEXT,
		body TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		hidden INTEGER NOT NULL DEFAULT 0,
		reports INTEGER NOT NULL DEFAULT 0
	)`,
	`CREATE INDEX IF NOT EXISTS comments_by_page ON comments (page, created_at)`
];

export type Provider = 'google' | 'github';

export interface User {
	id: string;
	name: string | null;
}

const DAY = 24 * 60 * 60 * 1000;
export const SESSION_COOKIE = 'session';
export const SESSION_MS = 30 * DAY;
/** A session used with less than this left is extended to the full length again. */
const RENEW_BELOW_MS = 15 * DAY;

function randomToken(bytes: number): string {
	const raw = crypto.getRandomValues(new Uint8Array(bytes));
	return btoa(String.fromCharCode(...raw)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

async function sha256Hex(text: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The user behind a provider login, created on their first sign-in. Returns the user id. */
export async function findOrCreateUser(
	db: UserDb, provider: Provider, providerUserId: string, name: string | null, now = Date.now()
): Promise<string> {
	const find = () => db.all<{ user_id: string }>(
		'SELECT user_id FROM identities WHERE provider = ? AND provider_user_id = ?', [provider, providerUserId]);
	const [known] = await find();
	if (known) {
		await db.run('UPDATE users SET name = ? WHERE id = ?', [name, known.user_id]);
		return known.user_id;
	}
	const id = randomToken(16);
	await db.run('INSERT INTO users (id, name, created_at) VALUES (?, ?, ?)', [id, name, now]);
	await db.run(
		'INSERT OR IGNORE INTO identities (provider, provider_user_id, user_id) VALUES (?, ?, ?)',
		[provider, providerUserId, id]);
	// Two sign-ins at the same moment: the first identity row wins, the other user is dropped.
	const [winner] = await find();
	if (winner.user_id !== id) await db.run('DELETE FROM users WHERE id = ?', [id]);
	return winner.user_id;
}

/**
 * What a session token looks like: the 32 random bytes of createSession() in
 * base64url. A cookie that is anything else is refused without a database query.
 */
export const SESSION_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** Start a session. `token` goes in the cookie; only its hash is stored. */
export async function createSession(
	db: UserDb, userId: string, now = Date.now()
): Promise<{ token: string; expiresAt: number }> {
	const token = randomToken(32);
	const expiresAt = now + SESSION_MS;
	await db.run('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)',
		[await sha256Hex(token), userId, expiresAt]);
	// Sign-in is rare, so it is a cheap moment to clear out sessions nobody ended.
	await db.run('DELETE FROM sessions WHERE expires_at <= ?', [now]);
	return { token, expiresAt };
}

/**
 * Who a cookie token belongs to, or null if the session is unknown or over.
 * `renewed` says the expiry moved, so the cookie must be set again.
 */
export async function validateSession(
	db: UserDb, token: string, now = Date.now()
): Promise<{ user: User; expiresAt: number; renewed: boolean } | null> {
	const id = await sha256Hex(token);
	const [row] = await db.all<{ expires_at: number; user_id: string; name: string | null }>(
		`SELECT s.expires_at, u.id AS user_id, u.name FROM sessions s JOIN users u ON u.id = s.user_id
		 WHERE s.id = ?`, [id]);
	if (!row) return null;
	if (row.expires_at <= now) {
		await db.run('DELETE FROM sessions WHERE id = ?', [id]);
		return null;
	}
	const user = { id: row.user_id, name: row.name };
	if (row.expires_at - now >= RENEW_BELOW_MS) return { user, expiresAt: row.expires_at, renewed: false };
	const expiresAt = now + SESSION_MS;
	await db.run('UPDATE sessions SET expires_at = ? WHERE id = ?', [expiresAt, id]);
	return { user, expiresAt, renewed: true };
}

export async function deleteSession(db: UserDb, token: string): Promise<void> {
	await db.run('DELETE FROM sessions WHERE id = ?', [await sha256Hex(token)]);
}

/** Delete an account and everything kept for it. */
export async function deleteUser(db: UserDb, userId: string): Promise<void> {
	// Spelled out rather than left to ON DELETE CASCADE, so nothing is left
	// behind even where foreign keys are not enforced.
	const tables = [
		'user_progress', 'review_settings', 'review_days', 'review_cards', 'list_words', 'lists', 'exported_words', 'saved_meanings', 'saved_places', 'saved_words',
		'sessions', 'identities'
	];
	for (const table of tables) {
		await db.run(`DELETE FROM ${table} WHERE user_id = ?`, [userId]);
	}
	await db.run('DELETE FROM users WHERE id = ?', [userId]);
}

/** Newest first. */
export async function listSaved(db: UserDb, userId: string): Promise<SavedWord[]> {
	const rows = await db.all<{ word: string; saved_at: number; meaning: string | null; place: string | null }>(
		`SELECT s.word, s.saved_at, m.meaning, p.place FROM saved_words s
		 LEFT JOIN saved_meanings m ON m.user_id = s.user_id AND m.word = s.word
		 LEFT JOIN saved_places p ON p.user_id = s.user_id AND p.word = s.word
		 WHERE s.user_id = ? ORDER BY s.saved_at DESC, s.word`, [userId]);
	return rows.map(({ word, saved_at, meaning, place }) => ({ word, saved_at, ...(meaning ? { meaning } : {}), ...(place ? { place } : {}) }));
}

/** Save one word. False when the list is full (MAX_SAVED). Saving a word twice is fine. */
export async function saveWord(db: UserDb, userId: string, word: string, now = Date.now()): Promise<boolean> {
	await db.run(
		`INSERT OR IGNORE INTO saved_words (user_id, word, saved_at)
		 SELECT ?, ?, ? WHERE (SELECT count(*) FROM saved_words WHERE user_id = ?) < ?`,
		[userId, word, now, userId, MAX_SAVED]);
	const found = await db.all('SELECT 1 FROM saved_words WHERE user_id = ? AND word = ?', [userId, word]);
	return found.length > 0;
}

/** Keep which meaning a saved word stands for, in place of any kept before. Does nothing for a word that is not saved. */
export async function setMeaning(db: UserDb, userId: string, word: string, meaning: string): Promise<void> {
	await db.run(
		`INSERT INTO saved_meanings (user_id, word, meaning)
		 SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM saved_words WHERE user_id = ? AND word = ?)
		 ON CONFLICT (user_id, word) DO UPDATE SET meaning = excluded.meaning`,
		[userId, word, meaning, userId, word]);
}

/** Keep the line a saved word was met in, in place of any kept before. Does nothing for a word that is not saved. */
export async function setPlace(db: UserDb, userId: string, word: string, place: string): Promise<void> {
	await db.run(
		`INSERT INTO saved_places (user_id, word, place)
		 SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM saved_words WHERE user_id = ? AND word = ?)
		 ON CONFLICT (user_id, word) DO UPDATE SET place = excluded.place`,
		[userId, word, place, userId, word]);
}

/** Remove one word, and take it out of every list: a list holds saved words only. */
export async function removeWord(db: UserDb, userId: string, word: string): Promise<void> {
	// The lists first: if the second statement fails, the word is still saved
	// and merely in no list, rather than listed without being saved.
	await db.run('DELETE FROM list_words WHERE user_id = ? AND word = ?', [userId, word]);
	await db.run('DELETE FROM saved_meanings WHERE user_id = ? AND word = ?', [userId, word]);
	await db.run('DELETE FROM saved_places WHERE user_id = ? AND word = ?', [userId, word]);
	await db.run('DELETE FROM saved_words WHERE user_id = ? AND word = ?', [userId, word]);
}

/** Remove many words at once, as removeWord() removes one. */
export async function removeWords(db: UserDb, userId: string, words: string[]): Promise<void> {
	if (!words.length) return;
	// One JSON parameter for all of them: D1 binds at most 100.
	const sent = JSON.stringify(words);
	await db.run('DELETE FROM list_words WHERE user_id = ? AND word IN (SELECT value FROM json_each(?))', [userId, sent]);
	await db.run('DELETE FROM saved_meanings WHERE user_id = ? AND word IN (SELECT value FROM json_each(?))', [userId, sent]);
	await db.run('DELETE FROM saved_places WHERE user_id = ? AND word IN (SELECT value FROM json_each(?))', [userId, sent]);
	await db.run('DELETE FROM saved_words WHERE user_id = ? AND word IN (SELECT value FROM json_each(?))', [userId, sent]);
}

/**
 * Add a browser's list to the account and return the whole list. A word already
 * in the account keeps its date, its meaning and where it was met, so that no card changes under
 * the learner; words beyond MAX_SAVED are left out.
 */
export async function mergeSaved(db: UserDb, userId: string, words: SavedWord[]): Promise<SavedWord[]> {
	if (words.length) {
		// Both tables by the same steps; the names are ours, never sent
		const beside = (['meaning', 'place'] as const).flatMap((column) => {
			const kept = words.filter((w) => w[column]);
			return kept.length ? [{ column, table: `saved_${column}s`, kept }] : [];
		});
		for (const { column, table, kept } of beside) {
			// Before the words, while those the account has can still be told from the new
			await db.run(
				`INSERT OR REPLACE INTO ${table} (user_id, word, ${column})
				 SELECT ?, json_extract(value, '$.word'), json_extract(value, '$.${column}') FROM json_each(?)
				 WHERE json_extract(value, '$.word') NOT IN (SELECT word FROM saved_words WHERE user_id = ?)`,
				[userId, JSON.stringify(kept), userId]);
		}
		// The list goes in as one JSON parameter: D1 binds at most 100.
		await db.run(
			`INSERT OR IGNORE INTO saved_words (user_id, word, saved_at)
			 SELECT ?, json_extract(value, '$.word'), json_extract(value, '$.saved_at') FROM json_each(?)
			 WHERE json_extract(value, '$.word') NOT IN (SELECT word FROM saved_words WHERE user_id = ?)
			 LIMIT max(0, ? - (SELECT count(*) FROM saved_words WHERE user_id = ?))`,
			[userId, JSON.stringify(words), userId, MAX_SAVED, userId]);
		for (const { table } of beside) {
			// Those of the words there was no room for
			await db.run(
				`DELETE FROM ${table} WHERE user_id = ?
				 AND word NOT IN (SELECT word FROM saved_words WHERE user_id = ?)`, [userId, userId]);
		}
	}
	return listSaved(db, userId);
}

/** When each word of the account was last exported. Includes words since removed from the list. */
export async function listExported(db: UserDb, userId: string): Promise<ExportedMarks> {
	const rows = await db.all<{ word: string; exported_at: number }>(
		'SELECT word, exported_at FROM exported_words WHERE user_id = ?', [userId]);
	return Object.fromEntries(rows.map((r) => [r.word, r.exported_at]));
}

/**
 * Remember when words were exported. Only words in the account's list are
 * marked, so this stores nothing but dictionary words and cannot outgrow the
 * dictionary. A word marked before keeps the later of its two dates.
 */
export async function markExported(db: UserDb, userId: string, marks: ExportedMarks): Promise<void> {
	const rows = Object.entries(marks).map(([word, exported_at]) => ({ word, exported_at }));
	if (!rows.length) return;
	// One JSON parameter for the whole list: D1 binds at most 100.
	await db.run(
		`INSERT INTO exported_words (user_id, word, exported_at)
		 SELECT ?, json_extract(value, '$.word'), json_extract(value, '$.exported_at') FROM json_each(?)
		 WHERE json_extract(value, '$.word') IN (SELECT word FROM saved_words WHERE user_id = ?)
		 ON CONFLICT (user_id, word) DO UPDATE SET exported_at = max(exported_at, excluded.exported_at)`,
		[userId, JSON.stringify(rows), userId]);
}

/** Read the exported marks sent by a browser (`{ word: when }`), dropping anything malformed. */
export function parseExportedMarks(value: unknown, now = Date.now()): ExportedMarks {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	const marks: ExportedMarks = {};
	for (const [word, at] of Object.entries(value).slice(0, MAX_SAVED)) {
		if (!word || word.length > MAX_WORD_LENGTH) continue;
		marks[word] = Number.isInteger(at) && at > 0 && at <= now ? at : now;
	}
	return marks;
}

/** Read a list of words sent by a browser as exported just now. */
export function parseExportedWords(value: unknown, now = Date.now()): ExportedMarks {
	if (!Array.isArray(value)) return {};
	const marks: ExportedMarks = {};
	for (const word of value.slice(0, MAX_SAVED)) {
		if (typeof word === 'string' && word && word.length <= MAX_WORD_LENGTH) marks[word] = now;
	}
	return marks;
}

/** Read a list of saved words sent by a browser, dropping anything malformed. */
export function parseSavedWords(value: unknown, now = Date.now()): SavedWord[] {
	if (!Array.isArray(value)) return [];
	const seen = new Set<string>();
	const words: SavedWord[] = [];
	for (const item of value.slice(0, MAX_SAVED)) {
		const word = item?.word;
		if (typeof word !== 'string' || !word || word.length > MAX_WORD_LENGTH || seen.has(word)) continue;
		seen.add(word);
		const at = item.saved_at;
		const meaning = parseMeaning(item.meaning);
		const place = checkedPlace(item.place);
		words.push({
			word, saved_at: Number.isInteger(at) && at > 0 && at <= now ? at : now, ...(meaning ? { meaning } : {}), ...(place ? { place } : {})
		});
	}
	return words;
}

const CARD_COLUMNS = ['due', 'stability', 'difficulty', 'state', 'step', 'reps', 'lapses', 'added_at', 'last_review'];
const CARD_VALUES = CARD_COLUMNS.map((column) => `json_extract(value, '$.${column}')`).join(', ');

/**
 * Take in the cards a browser reviewed. Of two copies of a card the one
 * reviewed later is kept, so the same cards can arrive twice, or late from a
 * browser that was offline, and do no harm. New cards beyond MAX_REVIEW are
 * left out. Only dictionary words should get this far: the endpoint checks.
 */
export async function saveReviewCards(
	db: UserDb, userId: string, cards: ReviewCard[], now = Date.now()
): Promise<void> {
	if (!cards.length) return;
	// One JSON parameter for the whole list: D1 binds at most 100.
	const sent = JSON.stringify(cards);
	await db.run(
		`INSERT INTO review_cards (user_id, word, ${CARD_COLUMNS.join(', ')}, updated_at)
		 SELECT ?, json_extract(value, '$.word'), ${CARD_VALUES}, ? FROM json_each(?)
		 WHERE json_extract(value, '$.word') IN (SELECT word FROM review_cards WHERE user_id = ?)
		 ON CONFLICT (user_id, word) DO UPDATE SET
		   ${CARD_COLUMNS.map((column) => `${column} = excluded.${column}`).join(', ')}, updated_at = excluded.updated_at
		 WHERE excluded.last_review > review_cards.last_review
		    OR (excluded.last_review = review_cards.last_review AND excluded.reps > review_cards.reps)`,
		[userId, now, sent, userId]);
	await db.run(
		`INSERT OR IGNORE INTO review_cards (user_id, word, ${CARD_COLUMNS.join(', ')}, updated_at)
		 SELECT ?, json_extract(value, '$.word'), ${CARD_VALUES}, ? FROM json_each(?)
		 WHERE json_extract(value, '$.word') NOT IN (SELECT word FROM review_cards WHERE user_id = ?)
		 LIMIT max(0, ? - (SELECT count(*) FROM review_cards WHERE user_id = ?))`,
		[userId, now, sent, userId, MAX_REVIEW, userId]);
}

/**
 * How far before `since` cards are looked for, too. A card is dated when its
 * request comes in and stored after the words are looked up: one that another
 * device sent just before this one asked could be stored just after, with the
 * earlier time, and this device never heard of it. Receiving a card twice
 * costs nothing.
 */
export const SINCE_OVERLAP_MS = 10_000;

/** The account's cards that changed since `since` on this server's clock, or shortly before; all of them from 0. */
export async function listReviewCards(db: UserDb, userId: string, since = 0): Promise<ReviewCard[]> {
	return db.all<ReviewCard>(
		`SELECT word, ${CARD_COLUMNS.join(', ')} FROM review_cards WHERE user_id = ? AND updated_at >= ? ORDER BY word`,
		[userId, since - SINCE_OVERLAP_MS]);
}

/** Keep the settings, unless the account already has ones changed later. */
export async function saveReviewSettings(db: UserDb, userId: string, settings: ReviewSettings): Promise<void> {
	await db.run(
		`INSERT INTO review_settings (user_id, settings, updated_at) VALUES (?, ?, ?)
		 ON CONFLICT (user_id) DO UPDATE SET settings = excluded.settings, updated_at = excluded.updated_at
		 WHERE excluded.updated_at > review_settings.updated_at`,
		[userId, JSON.stringify(settings), settings.updated_at]);
}

export async function getReviewSettings(db: UserDb, userId: string): Promise<ReviewSettings | null> {
	const rows = await db.all<{ settings: string }>('SELECT settings FROM review_settings WHERE user_id = ?', [userId]);
	try {
		// Checked against the clock when they were stored: no need to again.
		return rows.length ? parseSettings(JSON.parse(rows[0].settings), Infinity) : null;
	} catch {
		return null;
	}
}

/** The account's progress records, each read as a browser's would be. */
export async function getProgress(db: UserDb, userId: string): Promise<ProgressRecords> {
	const rows = await db.all<{ kind: string; value: string }>(
		'SELECT kind, value FROM user_progress WHERE user_id = ?', [userId]);
	const sent: Record<string, unknown> = {};
	for (const { kind, value } of rows) {
		try {
			sent[kind] = JSON.parse(value);
		} catch {
			// A row that is not JSON is as good as none: the browser's copy replaces it
		}
	}
	// Checked against the clock when they were stored: no need to again.
	return parseRecords(sent, Infinity);
}

/**
 * Take in a browser's progress records, each joined with the account's copy
 * (mergeRecords), and give back the account's records as they now stand.
 */
export async function saveProgress(
	db: UserDb, userId: string, records: ProgressRecords, now = Date.now()
): Promise<ProgressRecords> {
	const kinds = PROGRESS_KINDS.filter((kind) => records[kind]);
	if (!kinds.length) return getProgress(db, userId);
	const merged = mergeRecords(await getProgress(db, userId), records);
	for (const kind of kinds as ProgressKind[]) {
		await db.run(
			`INSERT INTO user_progress (user_id, kind, value, updated_at) VALUES (?, ?, ?, ?)
			 ON CONFLICT (user_id, kind) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
			[userId, kind, JSON.stringify(merged[kind]), now]);
	}
	return merged;
}

/** A browser's name for itself: a UUID, or anything as plain. */
export const DEVICE = /^[A-Za-z0-9_-]{8,64}$/;
/** The most day rows kept for one account: ten years of three browsers. */
const MAX_DAY_ROWS = 11000;

/**
 * Keep a browser's own review counts for some days, replacing what it sent
 * before for those days. New rows beyond MAX_DAY_ROWS are left out. Of days
 * imported from another app the larger count stays: a second deck with fewer
 * reviews on a day took away those of the first.
 */
export async function saveReviewDays(db: UserDb, userId: string, device: string, days: DayCounts): Promise<void> {
	const rows = Object.entries(days).map(([day, count]) => ({ day, count }));
	if (!rows.length) return;
	// One JSON parameter for the whole list: D1 binds at most 100.
	await db.run(
		`INSERT INTO review_days (user_id, day, device, count)
		 SELECT ?, json_extract(value, '$.day'), ?, json_extract(value, '$.count') FROM json_each(?)
		 WHERE (SELECT count(*) FROM review_days WHERE user_id = ?) < ?
		    OR json_extract(value, '$.day') IN (SELECT day FROM review_days WHERE user_id = ? AND device = ?)
		 ON CONFLICT (user_id, day, device) DO UPDATE SET
		   count = CASE WHEN excluded.device = ? THEN max(count, excluded.count) ELSE excluded.count END`,
		[userId, device, JSON.stringify(rows), userId, MAX_DAY_ROWS, userId, device, IMPORT_DEVICE]);
}

/** The account's reviews by day, summed over every browser but `exceptDevice`, which knows its own. */
export async function listReviewDays(db: UserDb, userId: string, exceptDevice = ''): Promise<DayCounts> {
	const rows = await db.all<{ day: string; count: number }>(
		`SELECT day, sum(count) AS count FROM review_days WHERE user_id = ? AND device <> ? AND count > 0
		 GROUP BY day ORDER BY day`,
		[userId, exceptDevice]);
	return Object.fromEntries(rows.map((r) => [r.day, r.count]));
}

/** The account's lists with their words, oldest list first. */
export async function listLists(db: UserDb, userId: string): Promise<WordList[]> {
	const [lists, members] = await Promise.all([
		db.all<Omit<WordList, 'words'>>(
			'SELECT id, name, created_at FROM lists WHERE user_id = ? ORDER BY created_at, id', [userId]),
		db.all<{ list_id: string; word: string }>(
			'SELECT list_id, word FROM list_words WHERE user_id = ? ORDER BY word', [userId])
	]);
	const byId = new Map(lists.map((l) => [l.id, { ...l, words: [] as string[] }]));
	for (const { list_id, word } of members) byId.get(list_id)?.words.push(word);
	return [...byId.values()];
}

export async function hasList(db: UserDb, userId: string, id: string): Promise<boolean> {
	return (await db.all('SELECT 1 FROM lists WHERE user_id = ? AND id = ?', [userId, id])).length > 0;
}

/**
 * Create the list, or rename it if the account has it. `name` is already
 * cleaned (cleanListName). 'name_taken' when another of the account's lists
 * has the name, in any letter case; 'full' when a new list would be one more
 * than MAX_LISTS.
 */
export async function putList(
	db: UserDb, userId: string, id: string, name: string, now = Date.now()
): Promise<'ok' | 'name_taken' | 'full'> {
	const lists = await db.all<{ id: string; name: string }>('SELECT id, name FROM lists WHERE user_id = ?', [userId]);
	const key = name.toLowerCase();
	if (lists.some((l) => l.id !== id && l.name.toLowerCase() === key)) return 'name_taken';
	if (lists.length >= MAX_LISTS && !lists.some((l) => l.id === id)) return 'full';
	await db.run(
		`INSERT INTO lists (user_id, id, name, created_at) VALUES (?, ?, ?, ?)
		 ON CONFLICT (user_id, id) DO UPDATE SET name = excluded.name`,
		[userId, id, name, now]);
	return 'ok';
}

/** Delete a list. Its words stay saved. */
export async function deleteList(db: UserDb, userId: string, id: string): Promise<void> {
	await db.run('DELETE FROM list_words WHERE user_id = ? AND list_id = ?', [userId, id]);
	await db.run('DELETE FROM lists WHERE user_id = ? AND id = ?', [userId, id]);
}

/** Most [list, word] pairs in one statement, which keeps the JSON parameter far below what D1 takes in one value. */
const PAIRS_PER_STATEMENT = 5000;

/**
 * Put words into lists, given as [list id, word] pairs. A pair is skipped
 * unless the word is saved and the list is the account's, so this stores
 * nothing but dictionary words; a pair that is already there changes nothing.
 */
export async function addToLists(db: UserDb, userId: string, pairs: [listId: string, word: string][]): Promise<void> {
	for (let start = 0; start < pairs.length; start += PAIRS_PER_STATEMENT) {
		// One JSON parameter for the whole chunk: D1 binds at most 100.
		await db.run(
			`INSERT OR IGNORE INTO list_words (user_id, word, list_id)
			 SELECT ?, json_extract(value, '$[1]'), json_extract(value, '$[0]') FROM json_each(?)
			 WHERE json_extract(value, '$[1]') IN (SELECT word FROM saved_words WHERE user_id = ?)
			   AND json_extract(value, '$[0]') IN (SELECT id FROM lists WHERE user_id = ?)`,
			[userId, JSON.stringify(pairs.slice(start, start + PAIRS_PER_STATEMENT)), userId, userId]);
	}
}

/** Take words out of one list. They stay saved. */
export async function removeFromList(db: UserDb, userId: string, listId: string, words: string[]): Promise<void> {
	if (!words.length) return;
	await db.run(
		'DELETE FROM list_words WHERE user_id = ? AND list_id = ? AND word IN (SELECT value FROM json_each(?))',
		[userId, listId, JSON.stringify(words)]);
}

/**
 * Add a browser's lists to the account and return all of the account's lists.
 * planListMerge (lists.ts) has the rules. Call it after mergeSaved: a word
 * that did not make it into the account is put in no list.
 */
export async function mergeLists(db: UserDb, userId: string, sent: WordList[]): Promise<WordList[]> {
	if (!sent.length) return listLists(db, userId);
	const { create, pairs } = planListMerge(await listLists(db, userId), sent);
	if (create.length) {
		await db.run(
			`INSERT OR IGNORE INTO lists (user_id, id, name, created_at)
			 SELECT ?, json_extract(value, '$.id'), json_extract(value, '$.name'), json_extract(value, '$.created_at')
			 FROM json_each(?)`,
			[userId, JSON.stringify(create)]);
	}
	await addToLists(db, userId, pairs);
	return listLists(db, userId);
}

/**
 * Read the words a browser sends for a list, dropping anything malformed.
 * Null when it is not a list of words at all, or longer than any list can be.
 */
export function parseWords(value: unknown): string[] | null {
	if (!Array.isArray(value) || value.length > MAX_SAVED) return null;
	return [...new Set(value.filter((w): w is string => typeof w === 'string' && !!w && w.length <= MAX_WORD_LENGTH))];
}

export interface AccountStats {
	users: number;
	withSavedWords: number;
	/** Sign-ups in each of the last `weeks` weeks of 7 days, oldest first; the last ends at `now`. */
	signUps: number[];
}

/** Counts over all accounts, for the /stats page. No account is named. */
export async function accountStats(db: UserDb, now: number, weeks = 12): Promise<AccountStats> {
	const WEEK = 7 * 24 * 60 * 60 * 1000;
	const count = async (sql: string, params: unknown[] = []) =>
		(await db.all<{ n: number }>(sql, params))[0]?.n ?? 0;
	const since = now - weeks * WEEK;
	const created = await db.all<{ created_at: number }>('SELECT created_at FROM users WHERE created_at > ?', [since]);
	const signUps = Array<number>(weeks).fill(0);
	for (const { created_at } of created) {
		const week = Math.min(weeks - 1, Math.floor((created_at - since) / WEEK));
		signUps[week] += 1;
	}
	return {
		users: await count('SELECT count(*) AS n FROM users'),
		withSavedWords: await count('SELECT count(DISTINCT user_id) AS n FROM saved_words'),
		signUps
	};
}

/** Signed-in learners who did something in the last 1, 7 and 30 days (learnerActivity). */
export interface LearnerActivity {
	day: number;
	week: number;
	month: number;
}

/**
 * How many accounts did some learning in the last 1, 7 and 30 days, each
 * counted once however often and in however many ways, for /stats. No
 * account is named, and the ids in `excludeIds` (the site's owner) are left
 * out. Only times that mean the learner did something count:
 *
 * - review_days: a day with reviews, by the browser's own date (a day either
 *   way does not matter here);
 * - review_cards.last_review: when a card was last answered. Not updated_at,
 *   which is this server's clock when a browser sent the card: signing in
 *   on a new browser sends every card again and would make an old learner
 *   look active;
 * - saved_words.saved_at: when the word was saved, which a browser's list
 *   keeps when it is merged into the account;
 * - the `updated_at` inside each user_progress record (a placement test
 *   taken or undone, letters learnt, a text read, phrases practised), not the row's own, which
 *   is set whenever a browser sends its records.
 *
 * Times from a browser were capped at this server's clock when they came in.
 */
export async function learnerActivity(db: UserDb, now: number, excludeIds: string[] = []): Promise<LearnerActivity> {
	const DAY = 24 * 60 * 60 * 1000;
	const MONTH = 30;
	const since = now - MONTH * DAY;
	const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);
	// Each row: a learner, and whether what they did falls in the last day and the last week
	const [row] = await db.all<LearnerActivity>(
		`WITH done (user_id, day, week) AS (
			SELECT user_id, day > ?, day > ? FROM review_days WHERE count > 0 AND day > ?
			UNION ALL
			SELECT user_id, last_review > ?, last_review > ? FROM review_cards WHERE last_review > ?
			UNION ALL
			SELECT user_id, saved_at > ?, saved_at > ? FROM saved_words WHERE saved_at > ?
			UNION ALL
			SELECT user_id, at > ?, at > ? FROM (
				SELECT user_id, CASE WHEN json_valid(value) THEN json_extract(value, '$.updated_at') END AS at
				FROM user_progress
			) WHERE typeof(at) = 'integer' AND at > ?
		)
		SELECT count(DISTINCT CASE WHEN day THEN user_id END) AS day,
			count(DISTINCT CASE WHEN week THEN user_id END) AS week,
			count(DISTINCT user_id) AS month
		FROM done WHERE user_id NOT IN (SELECT value FROM json_each(?))`,
		[
			date(now - DAY), date(now - 7 * DAY), date(since),
			...[now - DAY, now - 7 * DAY, since],
			...[now - DAY, now - 7 * DAY, since],
			...[now - DAY, now - 7 * DAY, since],
			JSON.stringify(excludeIds)
		]
	);
	return { day: row?.day ?? 0, week: row?.week ?? 0, month: row?.month ?? 0 };
}

/**
 * A page's comments, newest first. The site's keeper (`withHidden`) also gets
 * the hidden ones, marked, so a comment hidden by mistake can be shown again,
 * and how often each was reported.
 */
export async function listComments(db: UserDb, page: string, withHidden = false): Promise<Comment[]> {
	const rows = await db.all<{
		id: number; name: string | null; body: string; created_at: number; hidden: number; reports: number;
	}>(
		`SELECT id, name, body, created_at, hidden, reports FROM comments
		 WHERE page = ? ${withHidden ? '' : 'AND hidden = 0'}
		 ORDER BY created_at DESC, id DESC LIMIT ?`, [page, MAX_LISTED]);
	return rows.map(({ hidden, reports, ...row }) => (withHidden ? { ...row, hidden: hidden === 1, reports } : row));
}

/** Store a comment (already cleaned by cleanComment) and return it as the page shows it. */
export async function addComment(
	db: UserDb, page: string, comment: { name: string | null; body: string }, now = Date.now()
): Promise<Comment> {
	await db.run('INSERT INTO comments (page, name, body, created_at) VALUES (?, ?, ?, ?)',
		[page, comment.name, comment.body, now]);
	// Not last_insert_rowid(): on D1 each statement may run on its own connection
	const [row] = await db.all<{ id: number }>(
		'SELECT max(id) AS id FROM comments WHERE page = ? AND created_at = ? AND body = ?', [page, now, comment.body]);
	return { id: row.id, name: comment.name, body: comment.body, created_at: now };
}

/**
 * Count a report of a shown comment. Returns the comment with its new count,
 * or null when there is no such comment or it is hidden already.
 */
export async function reportComment(
	db: UserDb, id: number
): Promise<{ page: string; body: string; reports: number } | null> {
	await db.run('UPDATE comments SET reports = reports + 1 WHERE id = ? AND hidden = 0', [id]);
	const [row] = await db.all<{ page: string; body: string; reports: number }>(
		'SELECT page, body, reports FROM comments WHERE id = ? AND hidden = 0', [id]);
	return row ?? null;
}

/** Hide a comment from everyone but the site's keeper, or show it again. False when there is no such comment. */
export async function setCommentHidden(db: UserDb, id: number, hidden: boolean): Promise<boolean> {
	const found = await db.all('SELECT 1 FROM comments WHERE id = ?', [id]);
	if (!found.length) return false;
	await db.run('UPDATE comments SET hidden = ? WHERE id = ?', [hidden ? 1 : 0, id]);
	return true;
}
