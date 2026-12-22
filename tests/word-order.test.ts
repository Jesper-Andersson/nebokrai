// What a learner sees first of a word: how common it is taken to be, and which
// of its meanings leads (data/import_wiktionary.py). гривня opened with a
// medieval weight, and буда (doghouse) stood among the 250 commonest words
// (2026-12-22). The tests run the Python on made-up entries.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// Runs `body` in data/ with import_wiktionary imported as iw, and parses what it prints as JSON.
function py(body: string) {
	const script = `import json, os, sqlite3, sys, tempfile\nsys.stdout.reconfigure(encoding="utf-8")\nimport import_wiktionary as iw
def entry(db, word, pos, senses=(), forms=()):
    eid = db.execute("INSERT INTO entries(word, headword, pos, tags, head_forms, source) VALUES (?,?,?,'[]','[]','wiktionary')",
                     (word, word, pos)).lastrowid
    db.execute("INSERT INTO search_keys VALUES (?,?,'word')", (word, eid))
    for f in forms:
        db.execute("INSERT INTO search_keys VALUES (?,?,'form')", (f, eid))
    for n, (gloss, tags) in enumerate(senses, 1):
        db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples) VALUES (?,?,?,?,'[]')", (eid, n, gloss, json.dumps(tags)))
    return eid
def glosses(db, eid):
    return [g for g, in db.execute("SELECT gloss FROM senses WHERE entry_id = ? ORDER BY n", (eid,))]
db = sqlite3.connect(":memory:")
db.executescript(iw.SCHEMA)
${body}`;
	return JSON.parse(execFileSync(PYTHON, ['-c', script], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));
}

// бути has sentences of its own and буда none; "буду" is a form of both
const ranked = (rare: string) =>
	py(`
be = entry(db, "бути", "verb", forms=["був", "буду"])
kennel = entry(db, "буда", "noun", forms=["буду", "будою"])
pond = entry(db, "став", "noun", forms=["ставу"])
become = entry(db, "стати", "verb", forms=["став", "стала"])
index = {"бути": {be}, "був": {be}, "буду": {be, kennel}, "буда": {kennel}, "будою": {kennel},
         "став": {pond, become}, "ставу": {pond}, "стати": {become}, "стала": {become}}
with tempfile.TemporaryDirectory() as folder:
    path = os.path.join(folder, "freq.txt")
    with open(path, "w", encoding="utf-8") as f:
        f.write("бути 500\\nбув 900\\nбуду 800\\nбуда 1\\nстав 600\\nстати 200\\nстала 300\\n")
    reference = {"бути": 50, "був": 90, "буду": 80, "став": 60, "стати": 20, "стала": 30}
    iw.add_frequency(db, index, path, reference, rare=${rare})
print(json.dumps(dict(db.execute("SELECT word, freq FROM entries").fetchall())))
`);

test('a form shared with a common word lends a rare one little of its count', () => {
	const freq = ranked('None');
	assert.ok(freq['буда'] < freq['бути'] / 50, JSON.stringify(freq));
	// ...but the word whose dictionary form the spelling is keeps the greater share
	assert.ok(freq['став'] > 0);
});

test('a word in rare-words.tsv gets the number written there, and the others its spelling', () => {
	const before = ranked('None');
	const freq = ranked('{("став", "noun"): 8.0}');
	assert.equal(freq['став'], 8);
	assert.ok(freq['стати'] > before['стати']);
});

const ORDER = `
w = entry(db, "гривня", "noun", [("medieval weight", ["historical"]), ("copper coin", ["archaic"]), ("hryvnia", [])])
r = entry(db, "рейх", "noun", [("the Reich", ["historical"]), ("a harsh country", ["derogatory"])])
l = entry(db, "лист", "noun", [("leaf", []), ("letter", []), ("sheet", [])])
db.execute("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags) VALUES (?, 1, 'synonym', 'листок', 'листок', '[]')", (l,))
`;

test('meanings out of use go last, and the one named goes first with its synonyms', () => {
	const [result, hryvnia, reich, letter, synonym] = py(`${ORDER}
result = iw.order_meanings(db, [("лист", "noun", "letter")])
print(json.dumps([result, glosses(db, w), glosses(db, r), glosses(db, l), db.execute("SELECT sense_n FROM relations").fetchone()[0]]))`);
	assert.deepEqual(result, [2, []]);
	assert.deepEqual(hryvnia, ['hryvnia', 'medieval weight', 'copper coin']);
	// With only a derogatory meaning to take its place, the historical one stays
	assert.deepEqual(reich, ['the Reich', 'a harsh country']);
	assert.deepEqual(letter, ['letter', 'leaf', 'sheet']);
	assert.equal(synonym, 2, "leaf's synonym follows it");
});

test('a row that names no meaning is reported', () => {
	const result = py(`${ORDER}
print(json.dumps(iw.order_meanings(db, [("лист", "noun", "missive")])))`);
	assert.deepEqual(result, [1, ['лист']]);
});

test('a meaning an entry lacks is added once, and found by its English words', () => {
	const [first, again, senses, keys] = py(`
e = entry(db, "носити", "verb", [("to carry", [])])
rows = [("носити", "verb", "to wear (clothes)"), ("зарядка", "noun", "charger")]
first, again = iw.add_meanings(db, rows), iw.add_meanings(db, rows)
print(json.dumps([first, again, glosses(db, e),
                  [k for k, in db.execute("SELECT key FROM search_keys WHERE kind = 'english' ORDER BY key")]]))`);
	assert.deepEqual(first, [1, ['зарядка']]);
	assert.deepEqual(again, [0, ['носити', 'зарядка']]);
	assert.deepEqual(senses, ['to carry', 'to wear (clothes)']);
	assert.deepEqual(keys, ['to', 'wear']);
});

test('a page that points at another word is matched by the meaning it quotes', () => {
	const shown = py(`
kill = entry(db, "вбити", "verb", [("alternative form of уби́ти pf (“to kill, to murder”)", [])])
hammer = entry(db, "вбити", "verb", [("to hammer in", [])])
read = iw.sentence_readings(db, {"вбити": {kill, hammer}})
print(json.dumps([sorted(read("вбити", en)) == want for en, want in
                  [("They wanted to kill him.", [kill]), ("Hammer in the nail.", [hammer])]]))`);
	assert.deepEqual(shown, [true, true]);
});

test('the hand-written lists are read, one row to a word', () => {
	const [meanings, extra, rare] = py(`
print(json.dumps([iw.first_entries(iw.FIRST_MEANINGS), iw.extra_meanings(), [list(k) for k in iw.rare_words()]]))`) as string[][][];
	assert.ok(meanings.some(([word]) => word === 'гривня'));
	const keys = meanings.map(([word, pos]) => `${word} ${pos}`);
	assert.equal(new Set(keys).size, keys.length);
	assert.ok(extra.some(([word]) => word === 'зарядка'));
	assert.ok(rare.some(([word]) => word === 'том'));
});
