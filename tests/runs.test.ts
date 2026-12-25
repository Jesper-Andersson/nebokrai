import assert from 'node:assert/strict';
import test from 'node:test';
import { endings, runs } from '../src/lib/runs.ts';

const uk = (text: string) => runs(text).filter((run) => run.uk).map((run) => run.text);

test('Ukrainian words are found inside an English text', () => {
	assert.deepEqual(runs('Where something is: у and на'), [
		{ text: 'Where something is: ', uk: false },
		{ text: 'у', uk: true },
		{ text: ' and ', uk: false },
		{ text: 'на', uk: true }
	]);
	assert.deepEqual(runs('In plain English.'), [{ text: 'In plain English.', uk: false }]);
	assert.deepEqual(runs('нема'), [{ text: 'нема', uk: true }]);
	assert.deepEqual(runs(''), []);
});

test('words side by side are one piece, with the marks between them', () => {
	assert.deepEqual(uk('Going on foot or by transport: йти, ходити, їхати, їздити'), ['йти, ходити, їхати, їздити']);
	assert.deepEqual(uk('verb + на що? на кого?'), ['на що? на кого?']);
	assert.deepEqual(uk('у / на + accusative; до + genitive'), ['у / на', 'до']);
	assert.deepEqual(uk('«Мені каву» is literally “coffee for me”'), ['Мені каву']);
});

test('endings, stress marks and apostrophes stay with their letters', () => {
	assert.deepEqual(uk('stem + -ю, -єш / -иш…'), ['-ю, -єш / -иш']);
	assert.deepEqual(uk('It adds най- to the comparative.'), ['най-']);
	assert.deepEqual(uk('Here -ва- drops out'), ['-ва-']);
	assert.deepEqual(uk('for example кни́га or м’яч.'), ['кни́га', 'м’яч']);
	assert.deepEqual(uk('for a verb with -ся.'), ['-ся']);
});

test('nothing of the text is lost', () => {
	for (const text of ['з (із, зі) with the', 'у or в?', ' до takes the ', 'Подорожі.UA', 'Ukraїner', 'a - б - c']) {
		assert.equal(runs(text).map((run) => run.text).join(''), text);
	}
});

test('the endings a rule names are cut out, to be kept on one line, and words with a hyphen are not', () => {
	assert.deepEqual(endings('-ю, -єш / -иш'), ['', '-ю', ', ', '-єш', ' / ', '-иш', '']);
	assert.deepEqual(endings('Година має закінчення «-ій»: о сьомій.'), ['Година має закінчення «', '-ій', '»: о сьомій.']);
	assert.deepEqual(endings('по-перше, будь-який'), ['по-перше, будь-який']);
});
