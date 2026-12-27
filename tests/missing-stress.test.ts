// What Wiktionary's pages leave out or get wrong and Nebokrai's own lists put
// right (2026-12-27): headwords without a stress mark (data/missing-stress.tsv),
// verbs whose table keeps the stress on the ending, a noun called a verb
// (data/pos-corrections.tsv) and a meaning nobody uses in an entry made from
// the translation tables. All but the last test run the Python on made-up entries.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { openLocal } from './local-db.ts';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// Runs `body` in data/ with import_wiktionary imported as iw, and parses what it prints as JSON.
function py(body: string) {
	const script = `import json, sqlite3, sys\nsys.stdout.reconfigure(encoding="utf-8")\nimport import_wiktionary as iw
db = sqlite3.connect(":memory:")
db.executescript("""CREATE TABLE entries(id, word, headword, pos, head_forms, roman, source);
CREATE TABLE forms(id, entry_id, form, tags, plain); CREATE TABLE relations(word); CREATE TABLE senses(id, entry_id, gloss);
CREATE TABLE search_keys(key, entry_id, kind)""")
all = lambda q: [list(r) for r in db.execute(q)]
def entry(id, word, headword, pos, roman=None, source="wiktionary-translations"):
    db.execute("INSERT INTO entries VALUES (?,?,?,?,'[]',?,?)", (id, word, headword, pos, roman, source))
${body}`;
	return JSON.parse(execFileSync(PYTHON, ['-c', script], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));
}

test('a mark typed twice is one mark', () => {
	assert.equal(py(`print(json.dumps(iw.wiktionary_text("краді\\u0301\\u0301й")))`), 'краді́й');
});

test('a headword without its stress gets it, and so does its Latin spelling', () => {
	const [result, entries] = py(`
entry(1, "зранку", "зранку", "adv", "zranku")
entry(2, "паки", "паки", "noun"); entry(3, "паки", "паки", "noun")
entry(4, "вербочка", "ве́рбочка", "noun", "vérbočka")
entry(5, "за рахунок", "за раху́нок", "prep", "za raxúnok")
result = iw.add_stress(db, [("зранку", "adv", "зра́нку"), ("паки", "noun", "па́ки"), ("вербочка", "noun", "вербо́чка"), ("немає", "adv", "нема́є")])
print(json.dumps([result, all("SELECT headword, roman FROM entries ORDER BY id")]))`);
	// паки is two entries, and немає none: neither can be meant
	assert.deepEqual(result, [1, ['паки', 'немає']]);
	assert.deepEqual(entries, [['зра́нку', 'zránku'], ['паки', null], ['паки', null], ['ве́рбочка', 'vérbočka'], ['за раху́нок', 'za raxúnok']]);
});

test('a Latin spelling has the stress of the headword, unless its vowels are others', () => {
	assert.deepEqual(
		py(`print(json.dumps([iw.stress_as(*x) for x in [("об'ї́зд", "objizd"), ("маршру́т", "maršrut"), ("бюро́", "bjuró"), ("піано́ла", "pianl"), ("е́ллінський", "ellíns'kyj")]]))`),
		["objízd", 'maršrút', 'bjuró', 'pianl', "éllins'kyj"]
	);
});

test('the stress steps back in the present, and stays where it was in the other forms', () => {
	const [changed, forms] = py(`
entry(1, "ворушити", "воруши́ти", "verb"); entry(2, "світити", "сві́тити", "verb")
db.executemany("INSERT INTO forms(id, entry_id, form, tags) VALUES (?,?,?,?)", [(i, 1, form, json.dumps(tags)) for i, (form, tags) in enumerate([
    ("ворушу́", ["present", "first-person", "singular"]), ("воруши́ш", ["present", "second-person", "singular"]),
    ("ворушимо́", ["present", "first-person", "plural"]), ("ворушачи́", ["present", "adverbial"]),
    ("воруши́", ["imperative", "second-person", "singular"]), ("воруши́тиму", ["future", "imperfective", "first-person", "singular"]),
    ("воруши́тимеш", ["future", "imperfective", "second-person", "singular"]), ("воруши́в", ["past", "masculine"]),
    ("ворушу́чий", ["present", "participle", "active"])])] + [(20, 2, "світи́ш", '["present", "second-person", "singular"]')])
print(json.dumps([iw.step_stress_back(db, ("ворушити", "світити")), all("SELECT form FROM forms ORDER BY id")]))`);
	assert.equal(changed, 3);
	// The last is of a verb stressed elsewhere
	assert.deepEqual(forms.flat(), ['ворушу́', 'вору́шиш', 'вору́шимо', 'вору́шачи', 'воруши́', 'воруши́тиму', 'воруши́тимеш', 'воруши́в', 'ворушу́чий', 'світи́ш']);
});

test('the table of another verb takes the stress of its own headword', () => {
	const [result, forms, relations] = py(`
entry(1, "поводити", "пово́дити", "verb"); entry(2, "поводити", "поводи́ти", "verb")
db.executemany("INSERT INTO forms(id, entry_id, form, tags) VALUES (?,?,?,'[]')", [(1, 1, "поводжу́"), (2, 1, "поводи́тиму"), (3, 2, "поводжу́")])
db.execute("INSERT INTO relations VALUES ('поводи́ти')")
result = iw.correct_stress(db, [("поводити", "verb", "*", "пово́дити")])
print(json.dumps([result, all("SELECT form FROM forms ORDER BY id"), all("SELECT word FROM relations")]))`);
	assert.deepEqual(result, [1, []]);
	assert.deepEqual(forms.flat(), ['пово́джу', 'пово́дитиму', 'поводжу́']);
	assert.deepEqual(relations.flat(), ['поводи́ти']);
});

test('a form that is another verb’s is replaced or taken out, in search too', () => {
	const [changed, forms, keys] = py(`
entry(1, "двоїти", "двої́ти", "verb"); entry(2, "двоїти", "дво́їти", "verb")
db.executemany("INSERT INTO forms VALUES (?,?,?,'[]',?)", [(1, 1, "двой", "двой"), (2, 1, "двою́", "двою"), (3, 1, "дво́йте", "двойте"), (4, 2, "двой", "двой")])
db.executemany("INSERT INTO search_keys VALUES (?,?,'form')", [("двой", 1), ("двою", 1), ("двойте", 1), ("двой", 2)])
changed = iw.correct_forms(db, {("двоїти", "двої́ти"): {"двой": "двій", "дво́йте": None}})
print(json.dumps([changed, all("SELECT form, plain FROM forms ORDER BY id"), all("SELECT key, entry_id FROM search_keys WHERE kind = 'form' ORDER BY entry_id, key")]))`);
	assert.equal(changed, 2);
	assert.deepEqual(forms, [['двій', 'двій'], ['двою́', 'двою'], ['двой', 'двой']]);
	assert.deepEqual(keys, [['двою', 1], ['двій', 1], ['двой', 2]]);
});

test('a noun called a verb becomes a noun, and loses the "to" of a verb', () => {
	const [result, entries, glosses] = py(`
entry(1, "домовласник", "домовла́сник", "verb"); entry(2, "розплавитися", "розпла́витися", "adj")
entry(3, "веган", "вега́н", "adj"); entry(4, "веган", "вега́н", "noun")
db.executemany("INSERT INTO senses VALUES (?,?,?)", [(1, 1, "to landlord"), (2, 2, "melt")])
result = iw.correct_pos(db, [("домовласник", "verb", "noun"), ("розплавитися", "adj", "verb"), ("веган", "adj", "noun")])
print(json.dumps([result, all("SELECT pos FROM entries ORDER BY id"), all("SELECT gloss FROM senses ORDER BY id")]))`);
	assert.deepEqual(result, [2, ['веган']]);
	assert.deepEqual(entries.flat(), ['noun', 'verb', 'adj', 'noun']);
	assert.deepEqual(glosses.flat(), ['landlord', 'to melt']);
});

test('a corrected meaning is found by its new English and no longer by the old', () => {
	const [changed, glosses, keys] = py(`
entry(1, "зранку", "зра́нку", "adv"); entry(2, "зранку", "зра́нку", "adv", None, "wiktionary")
db.executemany("INSERT INTO senses VALUES (?,?,?)", [(1, 1, "ack emma"), (2, 1, "in the dawn (early)"), (3, 2, "ack emma")])
db.executemany("INSERT INTO search_keys VALUES (?,?,'english')", [(k, 1) for k in ("ack", "emma", "in", "the", "dawn")])
changed = iw.correct_thin_glosses(db, {("зранку", "adv"): [("ack emma", "in the morning")]})
print(json.dumps([changed, all("SELECT gloss FROM senses ORDER BY id"), all("SELECT key FROM search_keys ORDER BY key")]))`);
	assert.equal(changed, 1);
	// The page of Wiktionary's own is corrected as it is read, by build()
	assert.deepEqual(glosses.flat(), ['in the morning', 'in the dawn (early)', 'ack emma']);
	assert.deepEqual(keys.flat(), ['dawn', 'in', 'morning', 'the']);
});

test('every row of the lists is well formed and named once', () => {
	const [stresses, parts] = py(`print(json.dumps([iw.missing_stresses(), iw.pos_corrections()]))`) as [string[][], string[][]];
	assert.ok(stresses.length > 1800);
	for (const rows of [stresses, parts]) {
		const names = rows.map((row) => row.slice(0, 2).join('|'));
		assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), []);
	}
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('the dictionary has the corrections', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const forms = async (headword: string) =>
		(await db.all<{ form: string }>('SELECT f.form FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.headword = ?', [headword])).map((r) => r.form);
	assert.ok((await forms('воруши́тися')).includes('вору́шиться'));
	assert.ok(!(await forms('пово́дити')).includes('поводжу́'));
	assert.ok((await forms('пово́дити')).includes('пово́дь'));
	const glosses = async (headword: string) =>
		(await db.all<{ gloss: string }>('SELECT s.gloss FROM senses s JOIN entries e ON e.id = s.entry_id WHERE e.headword = ? ORDER BY e.id, s.n', [headword])).map((r) => r.gloss);
	assert.equal((await glosses('зра́нку'))[0], 'in the morning');
	const become = await glosses('ста́ти');
	for (const start of ['to become', 'to stand', 'to begin']) assert.ok(become.some((gloss) => gloss.startsWith(start)), start);
});
