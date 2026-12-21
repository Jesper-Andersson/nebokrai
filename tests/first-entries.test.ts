// Which entry of a spelling comes first (data/first-entries.tsv, put_first in
// data/import_wiktionary.py). Word practice told a learner that тут means
// "mulberry" (2026-12-21). The first tests run the Python on made-up entries;
// the last reads the built nebokrai.db and is skipped without it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { wordCards } from '../src/lib/search/word.ts';
import { openLocal } from './local-db.ts';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// Runs `body` in data/ with import_wiktionary imported as iw, and parses what it prints as JSON.
function py(body: string) {
	const script = `import json, sqlite3, sys\nsys.stdout.reconfigure(encoding="utf-8")\nimport import_wiktionary as iw\n${body}`;
	return JSON.parse(execFileSync(PYTHON, ['-c', script], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));
}

const placed = (rows: string) =>
	py(`
db = sqlite3.connect(":memory:")
db.executescript("CREATE TABLE entries(id, word, pos, freq, freq_rank); CREATE TABLE senses(entry_id, gloss)")
db.executemany("INSERT INTO entries VALUES (?,?,?,?,?)", [
    (1, "тут", "noun", 9.5, 3), (2, "тут", "adv", 9.0, 4), (3, "там", "adv", 20.0, 1),
    (4, "музика", "noun", 5.0, 7), (5, "музика", "noun", 4.0, 9), (6, "музика", "noun", 0.0, None)])
db.executemany("INSERT INTO senses VALUES (?,?)", [
    (1, "mulberry"), (2, "here"), (3, "there"), (4, "musician"), (5, "music"), (6, "music")])
result = iw.put_first(db, ${rows})
print(json.dumps([result, db.execute("SELECT id, freq, freq_rank FROM entries ORDER BY id").fetchall()]))
`);

const BEFORE = [[1, 9.5, 3], [2, 9, 4], [3, 20, 1], [4, 5, 7], [5, 4, 9], [6, 0, null]];

test('the entry named takes the best rank of its spelling, and no other word moves', () => {
	const [result, entries] = placed('[("тут", "adv", "here")]');
	assert.deepEqual(result, [1, []]);
	assert.deepEqual(entries, [[1, 9, 4], [2, 9.5, 3], ...BEFORE.slice(2)]);
});

test('a whole meaning is taken before the start of another, and an entry with no rank is left out', () => {
	const [result, entries] = placed('[("музика", "noun", "music")]');
	assert.deepEqual(result, [1, []]);
	assert.deepEqual(entries.slice(3), [[4, 4, 9], [5, 5, 7], [6, 0, null]]);
});

test('a row that names no entry, or several, changes nothing and is reported', () => {
	const [result, entries] = placed('[("тут", "adv", "over here"), ("музика", "noun", "mus")]');
	assert.deepEqual(result, [0, ['тут', 'музика']]);
	assert.deepEqual(entries, BEFORE);
});

test('first-entries.tsv is read, one row to a spelling', () => {
	const rows: [string, string, string][] = py('print(json.dumps(iw.first_entries()))');
	assert.ok(rows.some(([word, pos, meaning]) => word === 'тут' && pos === 'adv' && meaning === 'here'));
	assert.equal(new Set(rows.map(([word]) => word)).size, rows.length);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('a card shows the meaning first-entries.tsv names', { skip }, async () => {
	const rows: [string, string, string][] = py('print(json.dumps(iw.first_entries()))');
	const cards = await wordCards(openLocal('nebokrai.db'), rows.map(([word]) => word));
	const wrong = rows.filter(([word, pos, meaning]) => {
		const card = cards.find((c) => c.word === word);
		return card?.pos !== pos || !card.glosses.some((gloss) => gloss.startsWith(meaning));
	});
	assert.deepEqual(wrong, []);
});
