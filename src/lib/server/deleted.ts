// Which accounts were deleted lately, so that they stay deleted. The keeper
// (keeper/) keeps backups of the accounts for 28 days, and one put back would
// bring back everybody who left after it was made. scripts/restore-backup.ts
// takes them out again with this list.
//
// Only the account's random id and the time. It is in the reports database and
// not beside the accounts, because it is needed when that one is lost.
//
// No SvelteKit imports here: the tests and the keeper use it as it is.
import type { SuggestionDb } from './suggestions.ts';

/** Longer than a backup is kept, and within the 30 days /privacy promises. */
export const DELETED_KEPT_DAYS = 29;
const DAY = 24 * 60 * 60 * 1000;

export const DELETED_SCHEMA = `CREATE TABLE IF NOT EXISTS deleted_accounts (
	user_id TEXT PRIMARY KEY,
	deleted_at INTEGER NOT NULL
) WITHOUT ROWID`;

/** With the oldest time to keep as its parameter. */
export const FORGET_DELETED = 'DELETE FROM deleted_accounts WHERE deleted_at < ?';

export async function rememberDeleted(db: SuggestionDb, userId: string, now = Date.now()): Promise<void> {
	await db.run('INSERT OR REPLACE INTO deleted_accounts (user_id, deleted_at) VALUES (?, ?)', [userId, now]);
	await db.run(FORGET_DELETED, [now - DELETED_KEPT_DAYS * DAY]);
}
