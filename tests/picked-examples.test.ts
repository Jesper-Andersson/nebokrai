// The example sentences named by hand for common words that had none:
// data/chosen-examples.tsv (Tatoeba's) and data/own-examples.tsv (written for
// Nebokrai), added by add_picked in data/import_wiktionary.py. The first tests
// run the Python on made-up entries; the last reads the built nebokrai.db.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { wordDetails } from '../src/lib/search/word.ts';
import { openLocal } from './local-db.ts';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// add_picked with `rows`, on two entries for зуб (the second the commoner) and a шахта that has two sentences
const picked = (rows: string) => JSON.parse(execFileSync(PYTHON, ['-c', `
import json, sqlite3, sys
sys.stdout.reconfigure(encoding="utf-8")
import import_wiktionary as iw
db = sqlite3.connect(":memory:")
db.executescript("CREATE TABLE entries(id, word, pos, freq_rank); CREATE TABLE senses(entry_id, gloss);"
                 "CREATE TABLE examples(id INTEGER PRIMARY KEY, entry_id, uk, en, tatoeba_id, adapted);")
db.executemany("INSERT INTO entries VALUES (?,?,?,?)", [(1, "зуб", "noun", None), (2, "зуб", "noun", 9), (3, "шахта", "noun", 5)])
db.executemany("INSERT INTO senses VALUES (?,?)", [(1, "tooth"), (1, "cog of a wheel"), (2, "tooth"), (3, "mine")])
db.executemany("INSERT INTO examples(entry_id, uk, en, tatoeba_id, adapted) VALUES (3,?,?,?,0)", [("А.", "A.", 1), ("Б.", "B.", 2)])
pairs = {7: ("Болить зуб.", "My tooth hurts.", False, None), 8: ("Новий.", "New.", True, "Старий.")}
stats = iw.add_picked(db, pairs, ${rows})
print(json.dumps([stats, db.execute("SELECT entry_id, uk, tatoeba_id, adapted, original FROM examples WHERE tatoeba_id NOT IN (1, 2) ORDER BY id").fetchall()]))
`], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));

test('a sentence goes to the entry its row names, the commoner of two alike', () => {
	const [stats, added] = picked('[("зуб", "noun", "tooth", 7, None), ("зуб", "noun", "cog", 0, ("Зуб.", "Cog."))]');
	assert.deepEqual(stats, { chosen_examples: 1, own_examples: 1, picked_unmatched: [] });
	assert.deepEqual(added, [[2, 'Болить зуб.', 7, 0, null], [1, 'Зуб.', 0, 0, null]]);
});

test('a corrected sentence keeps its mark and Tatoeba’s text', () => {
	assert.deepEqual(picked('[("зуб", "noun", "cog", 8, None)]')[1], [[1, 'Новий.', 8, 1, 'Старий.']]);
});

test('no entry gets a sentence twice, or more than three', () => {
	const own = (uk: string) => `("шахта", "noun", "mine", 0, ("${uk}", "x"))`;
	assert.deepEqual(picked(`[${own('А.')}, ${own('В.')}, ${own('Г.')}]`)[1], [[3, 'В.', 0, 0, null]]);
});

test('a row that names no entry, or a sentence gone from Tatoeba, is reported', () => {
	const [stats, added] = picked('[("зуб", "verb", "tooth", 7, None), ("шахта", "noun", "mine", 99, None)]');
	assert.deepEqual(stats.picked_unmatched, ['зуб', 'шахта']);
	assert.deepEqual(added, []);
});

const read = (name: string) => readFileSync(`data/${name}-examples.tsv`, 'utf8').split('\n')
	.filter((line) => line && !line.startsWith('#')).map((line) => line.split('\t'));
const chosen = read('chosen');
const own = read('own');

test('the two files are well formed: at most three to an entry, no sentence twice under one', () => {
	for (const row of chosen) assert.ok(row.length === 4 && /^\d+$/.test(row[3]), row.join(' | '));
	for (const row of own) {
		assert.equal(row.length, 5, row.join(' | '));
		const [, , , uk, en] = row;
		assert.match(uk, /^[«„А-ЯҐЄІЇ][^a-zA-Zыэъё\u0301]*[.?!…»]$/, uk);
		assert.match(en, /^["“A-Z][^а-яґєії]*[.?!…"”]$/, en);
	}
	const rows = [...chosen, ...own];
	assert.equal(new Set(own.map((row) => row[3])).size, own.length);
	assert.equal(new Set(rows.map((row) => row.slice(0, 4).join('\t'))).size, rows.length);
	const counts = new Map<string, number>();
	for (const row of rows) counts.set(row.slice(0, 3).join('\t'), (counts.get(row.slice(0, 3).join('\t')) ?? 0) + 1);
	assert.deepEqual([...counts].filter(([, n]) => n > 3), []);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('every sentence stands on its word’s page', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const missing: string[] = [];
	for (const word of new Set([...chosen, ...own].map(([w]) => w))) {
		const entries = await wordDetails(db, word);
		for (const [, pos, meaning, id, en] of [...chosen, ...own].filter(([w]) => w === word)) {
			const there = entries.some((e) => e.pos === pos && e.senses.some((s) => s.gloss.startsWith(meaning)) &&
				e.examples.some((x) => (en === undefined ? x.tatoeba_id === Number(id) : x.uk === id && x.en === en && x.tatoeba_id === 0)));
			if (!there) missing.push(`${word}: ${id}`);
		}
	}
	assert.deepEqual(missing, []);
});
