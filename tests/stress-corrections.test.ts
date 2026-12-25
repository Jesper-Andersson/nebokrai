// Words Wiktionary stresses on the wrong syllable, and the sounds of a word's
// twin (data/stress-corrections.tsv, correct_stress and own_sound in
// data/import_wiktionary.py). горо́д "garden" was read aloud as го́род "town"
// (2026-12-25). All but the last test run the Python on made-up entries.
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

test('the stressed vowel is counted without й, and in Latin letters too', () => {
	assert.deepEqual(each('stressed_vowel', [['молоко́'], ['найти́'], ['ї́хати'], ['molokó'], ['кіт']]), [2, 1, 0, 2, null]);
});

test('a stress moves only from the vowel that was wrong', () => {
	assert.deepEqual(
		each('stress_moved', [['поба́жанням', 1, 2], ['нульо́вого', 1, 2], ['nul\u02b9óvyj', 1, 2], ['найспокійні́шого', 3, 2], ['побажа́нь', 1, 2]]),
		['побажа́нням', 'нульово́го', 'nul\u02b9ovýj', 'найспокі́йнішого', 'побажа́нь']
	);
});

const corrected = (rows: string) =>
	py(`
db = sqlite3.connect(":memory:")
db.executescript("""CREATE TABLE entries(id, word, headword, pos, head_forms, roman);
CREATE TABLE forms(id, entry_id, form, tags); CREATE TABLE relations(word); CREATE TABLE senses(id, gloss)""")
db.executemany("INSERT INTO entries VALUES (?,?,?,?,?,?)", [
    (1, "показ", "пока́з", "noun", '[{"form": "пока́зу"}]', "pokáz"),
    (2, "вишивати", "вишива́ти", "verb", "[]", "vyšyváty"),
    (5, "хирявий", "хиря́вий", "adj", '[{"form": "хиря́віший"}, {"form": "найхиря́віший"}]', "xyrjávyj"),
    (6, "звірствувати", "звірствува́ти", "verb", "[]", None),
    (3, "кидати", "кида́ти", "verb", "[]", None), (4, "кидати", "ки́дати", "verb", "[]", None)])
db.executemany("INSERT INTO forms VALUES (?,?,?,?)", [
    (1, 1, "пока́зом", "[]"), (2, 2, "виши́ваю", "[]"), (3, 2, "виши́ваний", '["passive"]'), (4, 4, "ки́даю", "[]"),
    (5, 6, "звірству́ю", "[]"), (6, 6, "звірствува́в", "[]")])
db.executemany("INSERT INTO relations VALUES (?)", [("пока́з",), ("ки́дати",)])
db.executemany("INSERT INTO senses VALUES (?,?)", [(1, "synonym of пока́з"), (2, "verbal noun of пока́зувати")])
result = iw.correct_stress(db, ${rows})
all = lambda q: [list(r) for r in db.execute(q)]
print(json.dumps([result, all("SELECT headword, head_forms, roman FROM entries ORDER BY id"), all("SELECT form FROM forms ORDER BY id"),
    all("SELECT word FROM relations"), all("SELECT gloss FROM senses")]))
`);

test('the headword, its forms and where other pages name it are put right', () => {
	const [result, entries, forms, relations, glosses] = corrected('[("показ", "noun", "пока́з", "по́каз")]');
	assert.deepEqual(result, [1, []]);
	assert.deepEqual(entries[0], ['по́каз', '[{"form": "по́казу"}]', 'pókaz']);
	assert.deepEqual(forms[0], ['по́казом']);
	assert.deepEqual(relations[0], ['по́каз']);
	// пока́зувати is another word
	assert.deepEqual(glosses, [['synonym of по́каз'], ['verbal noun of пока́зувати']]);
});

test('where only the table is wrong it alone changes, and the passive participle keeps its stress', () => {
	const [result, entries, forms] = corrected('[("вишивати", "verb", "виши́вати", "вишива́ти")]');
	assert.deepEqual(result, [1, []]);
	assert.equal(entries[1][0], 'вишива́ти');
	assert.deepEqual(forms.slice(1, 3), [['вишива́ю'], ['виши́ваний']]);
});

test('a superlative moves its stress past най-, and a verb stressed before -увати has it there in every form', () => {
	const [, entries, forms] = corrected(
		'[("хирявий", "adj", "хиря́вий", "хи́рявий"), ("звірствувати", "verb", "звірствува́ти", "зві́рствувати")]');
	assert.deepEqual(entries[4], ['хи́рявий', '[{"form": "хи́рявіший"}, {"form": "найхи́рявіший"}]', 'xýrjavyj']);
	assert.deepEqual(forms.slice(4), [['зві́рствую'], ['зві́рствував']]);
});

test('a twin with the other stress is left alone, and a row that names no entry is reported', () => {
	const [result, entries, forms, relations] = corrected(
		'[("кидати", "verb", "ки́дати", "кида́ти"), ("нема", "verb", "не́ма", "нема́")]');
	assert.deepEqual(result, [1, ['нема']]);
	assert.equal(entries[3][0], 'ки́дати');
	assert.deepEqual(forms[3], ['ки́даю']);
	assert.deepEqual(relations[1], ['ки́дати']);
});

test('a word gets the IPA of its own stress, and not a recording that stands with its twin', () => {
	const [town, garden] = [{ ipa: '[ˈɦɔrɔd]' }, { ipa: '[ɦɔˈrɔd]' }];
	const said = { ogg_url: 'o' };
	assert.deepEqual(
		each('own_sound', [
			['горо́д', [town, garden, said]], ['горо́д', [town, said, garden]], ['го́род', [town, said, garden]],
			['горо́д', [town, said]], ['сон', [{ ipa: '[sɔn]' }, said]], ['майда́н', [{ ipa: '[mɐi̯ˈdan]' }, said]],
			['за́три́мка', [{ ipa: '[zɐˈtrɪmkɐ]' }, { ipa: '[ˈzatremkɐ]' }]], ['сповна́', [{ ipa: '[ˈspɔu̯ˈna]' }]]
		]),
		[
			['[ɦɔˈrɔd]', 'o'], ['[ɦɔˈrɔd]', null], ['[ˈɦɔrɔd]', 'o'],
			[null, 'o'], ['[sɔn]', 'o'], ['[mɐi̯ˈdan]', 'o'],
			['[zɐˈtrɪmkɐ]', null], ['[ˈspɔu̯ˈna]', null]
		]
	);
});

test('a recording two stresses share stays with the word the IPA is of, then with the commoner', () => {
	assert.deepEqual(py(`
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE entries(id, word, headword, ipa, audio_url, freq_rank)")
db.executemany("INSERT INTO entries VALUES (?,?,?,?,?,?)", [
    (1, "город", "го́род", "i", "a", 900), (2, "город", "горо́д", "i", "a", 300), (3, "город", "горо́д", "i", "a", None),
    (4, "сад", "сад", "i", "b", 5), (5, "багор", "ба́гор", None, "c", 100), (6, "багор", "баго́р", "i", "c", 200)])
print(json.dumps([iw.share_recordings(db), [r[0] for r in db.execute("SELECT audio_url FROM entries ORDER BY id")]]))`),
	[2, [null, 'a', 'a', 'b', null, 'c']]);
});

test('a headword with no mark takes the stress its own IPA agrees on', () => {
	assert.deepEqual(
		each('marked_by_ipa', [
			['капкан', [{ ipa: '[kɐpˈkan]' }]], ['роботи', [{ ipa: '[rɔˈbɔte]' }, { ipa: '[ˈrɔbɔte]' }]],
			['Нью-Йорк', [{ ipa: '[nʲjuˈjɔrk]' }]], ['кіт', [{ ipa: '[kʲit]' }]]
		]),
		['капка́н', 'роботи', 'Нью-Йорк', 'кіт']
	);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('the dictionary has the corrected stresses', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const rows: [string, string, string, string][] = py('print(json.dumps(iw.stress_corrections()))');
	assert.ok(rows.length > 70);
	const wrong: string[] = [];
	for (const [word, pos, , right] of rows) {
		const found = await db.all<{ headword: string }>('SELECT headword FROM entries WHERE word = ? AND pos = ?', [word, pos]);
		if (found.length && !found.some((e) => e.headword === right)) wrong.push(word);
	}
	assert.deepEqual(wrong, []);
});
