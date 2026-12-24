// A database written out as SQL that builds it again, for the backups and for
// scripts/restore-backup.ts. Nothing here knows about Cloudflare, so the tests
// run it on SQLite in memory.
//
// Not Cloudflare's own export: that needs an API token able to change the
// databases, and the database answers nobody while it runs.

type Row = Record<string, unknown>;

export interface Source {
	/** Run the queries as one, so that all of them see the same moment. */
	together(queries: string[]): Promise<Row[][]>;
}

export interface Dump {
	sql: string;
	/** How many rows each table had */
	rows: Record<string, number>;
}

/** D1 refuses a statement above 100,000 bytes. Room is left for its beginning and end. */
const STATEMENT_BYTES = 80_000;
/** Text cut into pieces this long stays below that, at three bytes a letter and with every quote doubled. */
const PIECE = 10_000;

const bytes = new TextEncoder();
const quoteName = (name: string) => `"${name.replaceAll('"', '""')}"`;
const quoteText = (text: string) => `'${text.replaceAll("'", "''")}'`;

function literal(value: unknown): string {
	if (value === null || value === undefined) return 'NULL';
	if (typeof value === 'number') {
		// 3.0 read back from a REAL column is the number 3, and goes in as one again
		if (Number.isFinite(value)) return String(value);
	} else if (typeof value === 'string') {
		// SQLite reads a statement only as far as a NUL
		if (!value.includes('\0')) return quoteText(value);
		return `CAST(X'${[...bytes.encode(value)].map((b) => b.toString(16).padStart(2, '0')).join('')}' AS TEXT)`;
	}
	// No table has blobs. One that gets them must not be backed up wrongly in silence.
	throw new Error(`A value of a kind the backup cannot write: ${typeof value}`);
}

/** Text in pieces, never cut inside a letter outside the basic plane (an emoji). */
function pieces(text: string): string[] {
	const out: string[] = [];
	for (let from = 0; from < text.length; ) {
		let to = Math.min(text.length, from + PIECE);
		if (to < text.length && /[\uD800-\uDBFF]/.test(text[to - 1])) to--;
		out.push(text.slice(from, to));
		from = to;
	}
	return out;
}

/**
 * The whole database as SQL. The rows of the tables in `without` are left out,
 * and the tables themselves are kept.
 */
export async function dump(db: Source, without: string[] = []): Promise<Dump> {
	const [parts] = await db.together([
		`SELECT type, name, sql FROM sqlite_master
		 WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\'
		 ORDER BY rowid`
	]) as { type: string; name: string; sql: string }[][];
	const tables = parts.filter((part) => part.type === 'table');
	const read = tables.filter(({ name }) => !without.includes(name));
	const answers = await db.together(read.flatMap(({ name }) => [
		`SELECT name, pk FROM pragma_table_info(${quoteText(name)})`,
		`SELECT * FROM ${quoteName(name)}`
	]));

	// A row may come before the one it refers to
	const lines = ['PRAGMA defer_foreign_keys = ON;', ...tables.map(({ sql }) => `${sql};`)];
	const rows: Record<string, number> = {};
	read.forEach(({ name }, at) => {
		const columns = answers[2 * at] as { name: string; pk: number }[];
		const found = answers[2 * at + 1];
		rows[name] = found.length;
		if (!columns.length) return;
		const into = `INSERT INTO ${quoteName(name)} (${columns.map((column) => quoteName(column.name)).join(', ')}) VALUES`;
		let group: string[] = [];
		let size = 0;
		const close = () => {
			if (group.length) lines.push(`${into}\n${group.join(',\n')};`);
			group = [];
			size = 0;
		};
		for (const row of found) {
			const written = `(${columns.map((column) => literal(row[column.name])).join(', ')})`;
			const length = bytes.encode(written).length + 2;
			if (length > STATEMENT_BYTES) {
				close();
				lines.push(...longRow(name, into, columns, row));
				continue;
			}
			if (size + length > STATEMENT_BYTES) close();
			group.push(written);
			size += length;
		}
		close();
	});
	// Indexes last: the rows then go in once each
	lines.push(...parts.filter((part) => part.type !== 'table').map(({ sql }) => `${sql};`));
	return { sql: lines.join('\n') + '\n', rows };
}

/**
 * A row too long for one statement: it goes in with its long texts empty, and
 * they are then added to it piece by piece. A learner's progress can be one.
 */
function longRow(table: string, into: string, columns: { name: string; pk: number }[], row: Row): string[] {
	const long = columns.filter(({ name }) => typeof row[name] === 'string' && (row[name] as string).length > 1000);
	const keys = columns.filter(({ pk }) => pk > 0);
	if (!keys.length || long.some(({ pk }) => pk > 0)) throw new Error(`A row of ${table} is too long to back up`);
	const where = keys.map(({ name }) => `${quoteName(name)} = ${literal(row[name])}`).join(' AND ');
	return [
		`${into}\n(${columns.map((column) => (long.includes(column) ? "''" : literal(row[column.name]))).join(', ')});`,
		...long.flatMap(({ name }) => pieces(row[name] as string).map((piece) =>
			`UPDATE ${quoteName(table)} SET ${quoteName(name)} = ${quoteName(name)} || ${literal(piece)} WHERE ${where};`))
	];
}
