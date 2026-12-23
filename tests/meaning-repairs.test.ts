// What data/import_wiktionary.py puts right in a page of Wiktionary that would
// show a visitor a card with no meaning, "<br>" for one, or a headword that is
// not the word (2026-12-23). The first tests run the Python functions on
// made-up input; the last ones read the built nebokrai.db.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { openLocal } from './local-db.ts';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// Runs `body` in data/ with import_wiktionary imported as iw, and parses what it prints as JSON.
function py(body: string) {
	const script = `import json, sqlite3, sys\nsys.stdout.reconfigure(encoding="utf-8")\nimport import_wiktionary as iw\n${body}`;
	return JSON.parse(execFileSync(PYTHON, ['-c', script], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));
}
const each = (fn: string, inputs: unknown[]) =>
	py(`print(json.dumps([iw.${fn}(*x) for x in json.loads(${JSON.stringify(JSON.stringify(inputs))})]))`);

test('marks an editor left in a meaning go, and a meaning made of nothing else is none', () => {
	assert.deepEqual(
		each('mended_gloss', [
			["snow leopard (a large feline mammal, ''Panthera uncia'')"],
			["to sink ((''intransitive'') descend into liquid, etc.)"],
			['<br>'], ['<!-- crimson, purple -->'], ['.'],
			['() walking beam'], ['to row out,'],
			['boor, cad (a \u0441rass man)'],
			['alternative form of кліфге́нгер (“cliffhanger”)']
		]),
		[
			'snow leopard (a large feline mammal, Panthera uncia)',
			'to sink (descend into liquid, etc.)',
			'', '', '',
			'walking beam', 'to row out',
			'boor, cad (a crass man)',
			'alternative form of кліфге́нгер (“cliffhanger”)'
		]
	);
});

test('Latin letters in a Ukrainian word become Ukrainian, stressed ones too', () => {
	assert.deepEqual(
		each('cyrillic_only', [['cтрива́ти'], ['шу́мнo'], ['Т\u00f3ня'], ['QR-код'], ['РоZZі́я'], ['Tom']]),
		['стрива́ти', 'шу́мно', 'То́ня', 'QR-код', 'РоZZі́я', 'Tom']
	);
});

test('what merely sticks to a headword is taken off', () => {
	assert.deepEqual(
		each('tidy_headword', [
			['к (k)', 'к'], ['сла́ва бо́гу !', 'слава богу'], ['бо́рзий m animal .', 'борзий'],
			['Па́пуа -Нова́ Гвіне́я', 'Папуа-Нова Гвінея'], ['мене́ зва́ти ...', 'мене звати'], ['обере́жно!', 'обережно']
		]),
		['к', 'сла́ва бо́гу!', 'бо́рзий', 'Па́пуа-Нова́ Гвіне́я', 'мене́ зва́ти ...', 'обере́жно!']
	);
});

test('one item of a list of related words can hold two words, or a note beside one', () => {
	assert.deepEqual(
		each('words_named', [
			['боло́тна пропа́сниця[marsh fever]]>'], ['натика́тися impf нашто́вхуватися'], ['млин m and моло́ти'],
			['випро́шувати impf прохати випро́хувати', 'прохати'], ['plural: лю́ди'], ['не́бо n'], ['Днѣпровая'],
			['мати справу', 'мати'], ['VIP квито́к']
		]),
		[
			['боло́тна пропа́сниця'], ['натика́тися', 'нашто́вхуватися'], ['млин', 'моло́ти'],
			['випро́шувати', 'випро́хувати'], ['лю́ди'], ['не́бо'], [],
			['мати справу'], ['VIP квито́к']
		]
	);
});

test('a meaning goes to the entry with that stress, and an entry left with none is dropped', () => {
	const left = py(`
db = sqlite3.connect(":memory:")
db.executescript("CREATE TABLE entries(id INTEGER PRIMARY KEY, word, headword, pos);"
                 "CREATE TABLE senses(entry_id, n, gloss, tags, examples); CREATE TABLE search_keys(key, entry_id, kind);"
                 "CREATE TABLE forms(entry_id); CREATE TABLE relations(entry_id)")
db.executemany("INSERT INTO entries VALUES (?,?,?,?)", [
    (1, "переходити", "перехо́дити", "verb"), (2, "переходити", "переходи́ти", "verb"),
    (3, "Росія", "Росі́я", "name"), (4, "Росія", "Росія", "noun")])
db.executemany("INSERT INTO senses VALUES (?,1,?,'[]','[]')", [(1, "to cross"), (3, "Russia")])
rows = [("переходи́ти", "verb", "to walk everywhere"), ("переходи́ти", "verb", "to take a move back")]
added = iw.add_meanings(db, rows)
print(json.dumps([added, iw.drop_meaningless(db), db.execute("SELECT entry_id, n, gloss FROM senses ORDER BY 1, 2").fetchall(),
                  db.execute("SELECT id FROM entries").fetchall()]))
`);
	assert.deepEqual(left, [
		[2, []], 1,
		[[1, 1, 'to cross'], [2, 1, 'to walk everywhere'], [2, 2, 'to take a move back'], [3, 1, 'Russia']],
		[[1], [2], [3]]
	]);
});

test('headword-corrections.tsv is read: a headword with its stress, or a page left out', () => {
	const rows: [string, string | null][] = py(
		'print(json.dumps([[w, h] for (w, _), h in iw.headword_corrections().items()]))');
	const of = new Map(rows);
	assert.equal(of.get('силою'), 'си́лою');
	assert.equal(of.get('бизнес'), null);
	for (const [word, headword] of rows) assert.ok(headword === null || !/[A-Za-z]/.test(headword), word);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('every entry has a meaning, and none is only marks', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	assert.deepEqual(await db.all('SELECT word FROM entries WHERE id NOT IN (SELECT entry_id FROM senses)'), []);
	const glosses = await db.all<{ gloss: string }>('SELECT gloss FROM senses');
	assert.deepEqual(glosses.filter(({ gloss }) => !/\p{L}/u.test(gloss) || /<[a-z!]|''/.test(gloss)).map((r) => r.gloss), []);
});
