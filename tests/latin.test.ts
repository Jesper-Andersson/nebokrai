// Ukrainian in Latin letters as every page shows it (src/lib/latin.ts), and
// that a search takes it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { headwordLatin, latin } from '../src/lib/latin.ts';
import { looseLatin, nationalTranslit } from '../src/lib/search/normalize.ts';
import { search } from '../src/lib/search/search.ts';
import { openLocal } from './local-db.ts';

const SPELT: Record<string, string> = {
	'дя́кую': 'dyákuyu',
	'приві́т': 'pryvít',
	'до́брий де́нь': 'dóbryy dén’',
	'хай щасти́ть!': 'khay shchastýt’!',
	'сього́дні': 's’ohódni',
	'Украї́на': 'Ukrayína',
	'моє́': 'moyé',
	// The apostrophe goes, whichever way it is typed; quotation marks stay
	"п'ять": 'pyat’',
	'об’є́кт': 'obyékt',
	'«так»': '«tak»',
	"'так'": "'tak'",
	// зг is not ж
	'зго́да': 'zghóda',
	'розгада́ти': 'rozghadáty',
	'жо́да': 'zhóda',
	// Capitals
	'Ки́їв': 'Kýyiv',
	'Я з Ки́єва.': 'Ya z Kýyeva.',
	'Щастя': 'Shchastya',
	'США': 'SSHA',
	// A stressed vowel typed as a Latin letter, as a few headwords have it
	'Тóня': 'Tónya'
};

test('a word is spelt letter by letter as the alphabet page teaches', () => {
	for (const [uk, spelt] of Object.entries(SPELT)) assert.equal(latin(uk), spelt, uk);
	// The same however the accents are stored
	assert.equal(latin('Ки́їв'.normalize('NFD')), 'Kýyiv');
	assert.equal(headwordLatin('вода́'), 'vodá');
	assert.equal(headwordLatin('№'), null);
});

test('the dictionary script spells the same', (t) => {
	const script = [
		'import json, sys', 'sys.path.insert(0, "data")',
		'from import_wiktionary import beginner_latin, loose_latin, respell_quoted',
		'words = json.load(sys.stdin)',
		'print(json.dumps([[beginner_latin(w) for w in words], [loose_latin(beginner_latin(w)) for w in words],',
		'  [respell_quoted(g) for g in ["Kyiv: Ки́їв (Kýjiv, “x”)", "a hard н (n) sound", "дя́кувати (dative)", "ending in -ся (-sja)"]]]))'
	].join('\n');
	const run = spawnSync('python3', ['-c', script], {
		cwd: new URL('..', import.meta.url), input: JSON.stringify(Object.keys(SPELT)), encoding: 'utf8',
		env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
	});
	if (run.error) return t.skip('no python3 here');
	assert.equal(run.status, 0, run.stderr);
	const [spelt, loose, quoted] = JSON.parse(run.stdout);
	assert.deepEqual(spelt, Object.values(SPELT));
	assert.deepEqual(loose, Object.values(SPELT).map(looseLatin));
	assert.deepEqual(quoted, ['Kyiv: Ки́їв (Kýyiv, “x”)', 'a hard н (n) sound', 'дя́кувати (dative)', 'ending in -ся (-sya)']);
});

test('what is shown is found by the keys the dictionary has', () => {
	for (const uk of Object.keys(SPELT).filter((w) => /^[\p{L}\p{M}'’]+$/u.test(w) && w !== 'Тóня')) {
		assert.equal(looseLatin(latin(uk)), looseLatin(nationalTranslit(uk)), uk);
	}
});

const DB_PATH = new URL('../nebokrai.db', import.meta.url).pathname;
const db = existsSync(DB_PATH) ? openLocal(DB_PATH) : null;
test('a search takes the new spelling and both old ones', { skip: !db }, async () => {
	for (const [word, typed] of [
		['дякую', ['dyakuyu', 'dyákuyu', 'diakuiu', 'djákuju']],
		['сьогодні', ['s’ohodni', 'sohodni', 'sʹohódni']],
		['згода', ['zghoda', 'zhoda']],
		['добрий', ['dobryy', 'dobryi', 'dobryj']]
	] as const) {
		for (const q of typed) {
			const results = await search(db!, q);
			assert.equal(results[0]?.word, word, q);
		}
	}
});
