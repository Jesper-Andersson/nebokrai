// Frequency ranks for words spelled with an apostrophe, and three slips in
// Wiktionary's extract that data/import_wiktionary.py puts right. The first
// tests run the Python functions on made-up input; the last ones read the
// built nebokrai.db and are skipped without it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { openLocal } from './local-db.ts';

const PYTHON = process.platform === 'win32' ? 'python' : 'python3';

// Runs `body` in data/ with import_wiktionary imported as iw, and parses what it prints as JSON.
function py(body: string) {
	const script = `import json, sys\nsys.stdout.reconfigure(encoding="utf-8")\nimport import_wiktionary as iw\n${body}`;
	return JSON.parse(execFileSync(PYTHON, ['-c', script], { cwd: 'data', encoding: 'utf8', stdio: 'pipe' }));
}

test('words the list split at the apostrophe are put back together', () => {
	// As FrequencyWords has it: п'ять as "п" + "ять", пам'ять as "пам" + "ять",
	// м'ясо as "м" + "ясо", сім'я as "сім" + "я", beside сім (seven) and я (I).
	const result = py(`
counts = {"п": 120, "ять": 130, "пам": 30, "м": 40, "ясо": 40, "сім": 300, "я": 5000}
keys = ["п'ять", "пам'ять", "м'ясо", "сім'я"]
words = {"п'ять", "пам'ять", "м'ясо", "сім'я", "сім", "я"}
reference = {"п'ять": 50, "пам'ять": 15, "м'ясо": 10, "сім'я": 20, "сім": 40, "я": 900}
joined, kept = iw.rejoin_apostrophes(counts, keys, words, reference, 10000)
print(json.dumps(dict(joined=joined, kept=kept)))
`);
	const { joined, kept } = result;
	// A piece that belongs to one word alone gives that word its count
	assert.ok(Math.abs(joined["м'ясо"] - 40) < 1, `м'ясо ${joined["м'ясо"]}`);
	assert.ok(Math.abs(joined["пам'ять"] - 30) < 1, `пам'ять ${joined["пам'ять"]}`);
	// "ять" holds пам'ять's 30; the rest is п'ять's, and "п" agrees
	assert.ok(Math.abs(joined["п'ять"] - 100) < 2, `п'ять ${joined["п'ять"]}`);
	// No piece gives out more than the list holds, and a word keeps the rest
	for (const [piece, count] of Object.entries({ п: 120, ять: 130, сім: 300, я: 5000 })) {
		assert.ok(kept[piece] >= 0 && kept[piece] <= count, piece);
	}
	assert.ok(joined["сім'я"] > 0 && kept['сім'] + joined["сім'я"] <= 300.5);
	assert.ok(kept['я'] > 4800 && Math.abs(kept['я'] + joined["сім'я"] - 5000) < 1, "я keeps what сім'я leaves");
});

test('a word one of whose pieces is missing from the list gets no count', () => {
	const { joined } = py(`
joined, kept = iw.rejoin_apostrophes({"п": 50}, ["п'ятниця"], {"п'ятниця"}, None, 1000)
print(json.dumps(dict(joined=joined)))
`);
	assert.equal(joined["п'ятниця"], 0);
});

test('a stress mark set apart by a space goes back on its letter', () => {
	const out = py(`print(json.dumps([iw.wiktionary_text(t) for t in ["ім'я ́", "все одно ́", "хай живе ́!", "кали́на"]]))`);
	assert.deepEqual(out, ["ім'я́", 'все одно́', 'хай живе́!', 'кали́на']);
});

test('spellings in the Latin alphabet alone are told apart', () => {
	const out = py(`print(json.dumps([iw.latin_only(t) for t in ["voný", "dva", "Pôlšča", "два", "QR-код", "IP-адре́са", "-"]]))`);
	assert.deepEqual(out, [true, true, true, false, false, false, false]);
});

test('gloss-corrections.tsv is read', () => {
	const out = py(`print(json.dumps({" ".join(k): v for k, v in iw.gloss_corrections().items()}, ensure_ascii=False))`);
	assert.deepEqual(out['поперек noun'], [['wait, loins', 'waist, loins']]);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('common words spelled with an apostrophe have a rank', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rank = async (word: string, pos: string) => {
		const rows = await db.all<{ r: number | null }>(
			'SELECT MIN(freq_rank) AS r FROM entries WHERE word = ? AND pos = ?',
			[word, pos]
		);
		return rows[0].r;
	};
	for (const [word, pos] of [
		["п'ять", 'num'],
		["пам'ять", 'noun'],
		["сім'я", 'noun'],
		["м'ясо", 'noun'],
		["комп'ютер", 'noun'],
		["здоров'я", 'noun'],
		["обов'язково", 'adv']
	]) {
		const r = await rank(word, pos);
		assert.ok(r !== null && r <= 3000, `${word} is ranked ${r}`);
	}
	const friday = await rank("п'ятниця", 'noun');
	assert.ok(friday !== null && friday <= 5000, `п'ятниця is ranked ${friday}`);
});

test('no headword has a space before its stress mark', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rows = await db.all<{ n: number }>(
		"SELECT (SELECT COUNT(*) FROM entries WHERE headword LIKE '% ́%' OR head_forms LIKE '% ́%')" +
			" + (SELECT COUNT(*) FROM relations WHERE word LIKE '% ́%') AS n"
	);
	assert.equal(rows[0].n, 0);
	const name = await db.all<{ headword: string }>("SELECT headword FROM entries WHERE word = 'ім''я'");
	assert.deepEqual(name.map((r) => r.headword), ["ім'я́"]);
});

test('no entry is headed in the Latin alphabet, and no Latin spelling is an alternative form', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const latin = await db.all<{ word: string }>(
		"SELECT word FROM entries WHERE word IN ('vony', 'pered', 'šče', 'я називаюсє', 'одін')"
	);
	assert.deepEqual(latin, []);
	const two = await db.all<{ head_forms: string }>("SELECT head_forms FROM entries WHERE word = 'два'");
	assert.ok(two.length > 0 && two.every((r) => !r.head_forms.includes('"dva"')));
	// A symbol written in Latin letters is still there
	assert.equal((await db.all("SELECT 1 FROM entries WHERE word = 'Z'")).length, 1);
});

test('по́перек is the waist, not "wait"', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rows = await db.all<{ gloss: string }>(
		"SELECT s.gloss FROM senses s JOIN entries e ON e.id = s.entry_id WHERE e.word = 'поперек' AND e.pos = 'noun'"
	);
	assert.ok(rows.some((r) => r.gloss.startsWith('waist, loins')));
	assert.ok(rows.every((r) => !r.gloss.startsWith('wait,')));
});

test('a personal pronoun keeps the rows of its own person and number', () => {
	// As Wiktionary has it: each pronoun lists the table of them all
	const out = py(`
p = ["personal", "pronoun"]
table = [dict(form="я", tags=p + ["first-person", "singular", "nominative"]),
         dict(form="мене́", tags=p + ["first-person", "singular", "genitive"]),
         dict(form="він", tags=p + ["third-person", "singular", "masculine", "nominative"]),
         dict(form="ньо́го", tags=p + ["third-person", "singular", "masculine", "genitive"]),
         dict(form="ним", tags=p + ["third-person", "singular", "masculine", "instrumental"]),
         dict(form="не́ю", tags=p + ["third-person", "singular", "feminine", "instrumental"])]
word = [dict(form="ру́ки", tags=["genitive", "singular"]), dict(form="ру́ці", tags=["dative", "singular"])]
print(json.dumps([[f["form"] for f in iw.own_rows(w, t)] for w, t in [("я", table), ("він", table), ("рука", word)]]))
`);
	assert.deepEqual(out, [['я', 'мене́'], ['він', 'ньо́го', 'ним'], ['ру́ки', 'ру́ці']]);
});

test("a table that never names the word is another word's", () => {
	// домо́влений's Wiktionary page declines спрямо́ваний; тикати's is the bound stem -тика́ти
	const out = py(`
other = [dict(form="спрямо́ваний", tags=["masculine", "nominative", "singular"]),
         dict(form="спрямо́ваного", tags=["masculine", "genitive", "singular"])]
own = [dict(form="домо́влений", tags=["masculine", "nominative", "singular"])]
stem = [dict(form="-тика́ти", tags=["infinitive"])]
apostrophe = [dict(form="розв'яза́ння", tags=["nominative", "singular"])]
secondary = [dict(form="а̀втостра́да", tags=["nominative", "singular"])]
print(json.dumps([iw.is_own_table("домовлений", other), iw.is_own_table("домовлений", own),
                  iw.is_own_table("тикати", stem), iw.is_own_table("розвʼязання", apostrophe),
                  iw.is_own_table("автострада", secondary)]))
`);
	assert.deepEqual(out, [false, true, true, true, true]);
});

test('домовлений in the dictionary has no other word\'s forms', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rows = await db.all<{ plain: string }>(
		"SELECT f.plain FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.word = 'домовлений'"
	);
	assert.ok(rows.every((r) => r.plain.startsWith('домовлен')), rows.map((r) => r.plain).join(' '));
});

test('pronoun tables in the dictionary are their own', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const forms = async (word: string) =>
		(await db.all<{ plain: string }>(
			"SELECT f.plain FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.word = ? AND e.pos = 'pron'",
			[word]
		)).map((r) => r.plain);
	const me = await forms('я');
	assert.ok(me.includes('мене') && me.includes('мною') && !me.includes('ним') && !me.includes('вас'), me.join(' '));
	const he = await forms('він');
	assert.ok(['нього', 'ним', 'йому', 'ньому'].every((f) => he.includes(f)) && !he.includes('нею'), he.join(' '));
	const she = await forms('вона');
	assert.ok(she.includes('нею') && she.includes('неї') && !she.includes('ним'), she.join(' '));
});

test('a name does not take its rank from another word\'s form', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const [maine] = await db.all<{ r: number | null }>("SELECT freq_rank AS r FROM entries WHERE word = 'Мен'");
	assert.ok(maine.r === null || maine.r > 5000, `Мен is ranked ${maine.r}`);
});
