// SQLite in the browser (sql.js), for reading an Anki deck and for writing one.
// Fetched only when someone does either.
import initSqlJs from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';

/**
 * The engine's file is fetched here and not by sql.js itself, which remembers
 * a failed fetch: after one on a weak connection every later try failed as
 * well, until the page was opened again (found 2026-12-27).
 */
export async function sqlEngine() {
	const answer = await fetch(wasm);
	if (!answer.ok) throw new Error(String(answer.status));
	return initSqlJs({ wasmBinary: await answer.arrayBuffer() });
}
