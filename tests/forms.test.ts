// What a search result says about the form that found it (groupMatched in src/lib/forms.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cellKey, coverable, formTables, groupMatched } from '../src/lib/forms.ts';
import { messagesFor, tagLabel } from '../src/lib/i18n.ts';

test('the forms a query spells, grouped for reading', () => {
	// руки: one spelling, two stresses. The rows come in the order of the table.
	assert.deepEqual(groupMatched([
		{ form: 'ру́ки', tags: ['nominative', 'plural'] },
		{ form: 'руки́', tags: ['genitive', 'singular'] },
		{ form: 'ру́ки', tags: ['accusative', 'plural'] },
		{ form: 'ру́ки', tags: ['plural', 'vocative'] }
	]), {
		groups: [
			{ form: 'ру́ки', labels: ['nominative, accusative, vocative plural'] },
			{ form: 'руки́', labels: ['genitive singular'] }
		],
		more: 0
	});

	// A verb form has no case; the aspect is said beside the headword already
	assert.deepEqual(groupMatched([
		{ form: 'чита́ю', tags: ['first-person', 'imperfective', 'present', 'singular'] }
	]), { groups: [{ form: 'чита́ю', labels: ['1st person singular present'] }], more: 0 });

	// One cell of an adjective's table can stand for two genders
	assert.deepEqual(groupMatched([
		{ form: 'до́брого', tags: ['genitive', 'masculine', 'neuter', 'singular'] },
		{ form: 'до́брого', tags: ['accusative', 'animate', 'masculine', 'singular'] }
	]), {
		groups: [{
			form: 'до́брого', labels: ['genitive masculine/neuter singular', 'accusative animate masculine singular']
		}],
		more: 0
	});

	assert.deepEqual(groupMatched([]), { groups: [], more: 0 });
});

test('a found form is named in the interface language, term by term', () => {
	const m = messagesFor('uk');
	const name = (tag: string) => tagLabel(m, 'uk', tag);
	assert.deepEqual(groupMatched([
		{ form: 'ру́ки', tags: ['nominative', 'plural'] },
		{ form: 'ру́ки', tags: ['accusative', 'plural'] }
	], 4, name).groups, [{ form: 'ру́ки', labels: ['називний відмінок, знахідний відмінок, множина'] }]);
	assert.deepEqual(groupMatched([
		{ form: 'чита́в', tags: ['imperfective', 'masculine', 'past', 'singular'] }
	], 4, name).groups, [{ form: 'чита́в', labels: ['чоловічий рід, однина, минулий час'] }]);
	assert.deepEqual(groupMatched([
		{ form: 'до́брого', tags: ['genitive', 'masculine', 'neuter', 'singular'] }
	], 4, name).groups, [{ form: 'до́брого', labels: ['родовий відмінок, чоловічий рід/середній рід, однина'] }]);
});

test('a long list is cut short and says how much is left', () => {
	const forms = ['masculine', 'feminine', 'neuter'].flatMap((gender) =>
		['singular', 'plural'].map((number) => ({ form: 'х', tags: ['genitive', gender, number] })));
	const { groups, more } = groupMatched(forms, 4);
	assert.equal(groups[0].labels.length, 4);
	assert.equal(more, 2);
	assert.deepEqual(groupMatched(forms, 6).more, 0);
});

test('covering a table leaves the dictionary form in sight, once', () => {
	// стіл: the accusative is spelt as the dictionary form is, and is still one to recall
	const stil = formTables('noun', [
		{ form: 'стіл', tags: ['nominative', 'singular'] },
		{ form: 'стола́', tags: ['genitive', 'singular'] },
		{ form: 'сто́лу', tags: ['genitive', 'singular'] },
		{ form: 'стіл', tags: ['accusative', 'singular'] },
		{ form: 'столи́', tags: ['nominative', 'plural'] }
	], 'стіл').tables;
	const title = stil[0].title;
	const { cells, given } = coverable(stil, 'стіл');
	assert.equal(given, cellKey(title, 'Nominative', 0));
	// One cell for the two genitives, and none for the cells that hold no form
	assert.deepEqual(cells, [
		cellKey(title, 'Nominative', 1), cellKey(title, 'Genitive', 0), cellKey(title, 'Accusative', 0)
	]);

	// No headword to compare with (a pronoun), or a table without it (a verb): every form is covered
	assert.equal(coverable(stil, '').given, null);
	assert.equal(coverable(stil, '').cells.length, 4);
	const verb = formTables('verb', [
		{ form: 'чита́ю', tags: ['first-person', 'present', 'singular'] },
		{ form: 'чита́єш', tags: ['second-person', 'present', 'singular'] }
	], 'читати').tables;
	assert.deepEqual(coverable(verb, 'чита́ти'), {
		cells: [cellKey('Present', '1st person', 0), cellKey('Present', '2nd person', 0)], given: null
	});
	assert.deepEqual(coverable([], 'стіл'), { cells: [], given: null });
});

test('a numeral is laid out as its own forms decline, not as an adjective', () => {
	const cells = (table: { rows: { cells: { form: string }[][] }[] }) =>
		table.rows.map((row) => row.cells.map((cell) => cell.map((item) => item.form).join(', ')));

	// три: no genders, so one column with no name over it. The vocative that
	// repeats the nominative is left out, here and among the other forms.
	const try3 = formTables('num', [
		{ form: 'три', tags: ['nominative', 'plural'] },
		{ form: 'трьох', tags: ['genitive', 'plural'] },
		{ form: 'трьом', tags: ['dative', 'plural'] },
		{ form: 'трьох', tags: ['accusative', 'animate', 'plural'] },
		{ form: 'три', tags: ['accusative', 'inanimate', 'plural'] },
		{ form: 'трьома́', tags: ['instrumental', 'plural'] },
		{ form: 'трьох', tags: ['locative', 'plural'] },
		{ form: 'три', tags: ['plural', 'vocative'] }
	], 'три');
	assert.deepEqual(try3.other, []);
	assert.deepEqual(try3.tables[0].columns, ['']);
	assert.deepEqual(try3.tables[0].rows.map((row) => row.label),
		['Nominative', 'Genitive', 'Dative', 'Accusative', 'Instrumental', 'Locative']);
	assert.deepEqual(cells(try3.tables[0]), [['три'], ['трьох'], ['трьом'], ['трьох, три'], ['трьома́'], ['трьох']]);
	assert.equal(try3.tables[0].asks?.Genitive, 'скількох?');
	assert.deepEqual(coverable(try3.tables, 'три'), {
		cells: ['Genitive', 'Dative', 'Accusative', 'Instrumental', 'Locative'].map((row) => cellKey('Declension', row, 0)),
		given: cellKey('Declension', 'Nominative', 0)
	});

	// два: genders in the nominative and the accusative alone. The one form of
	// the other cases stands under each gender, where a dash read as "no such form".
	const dva = formTables('num', [
		{ form: 'два', tags: ['masculine', 'neuter', 'nominative', 'plural'] },
		{ form: 'дві', tags: ['feminine', 'nominative', 'plural'] },
		{ form: 'двох', tags: ['genitive', 'plural'] },
		{ form: 'двом', tags: ['dative', 'plural'] },
		{ form: 'двох', tags: ['accusative', 'animate', 'plural'] },
		{ form: 'два', tags: ['accusative', 'inanimate', 'masculine', 'neuter', 'plural'] },
		{ form: 'дві', tags: ['accusative', 'feminine', 'inanimate', 'plural'] },
		{ form: 'двома́', tags: ['instrumental', 'plural'] },
		{ form: 'двох', tags: ['locative', 'plural'] },
		{ form: 'два', tags: ['masculine', 'neuter', 'plural', 'vocative'] },
		{ form: 'дві', tags: ['feminine', 'plural', 'vocative'] }
	], 'два');
	assert.deepEqual(dva.other, []);
	assert.deepEqual(dva.tables[0].columns, ['Masculine', 'Neuter', 'Feminine']);
	assert.deepEqual(cells(dva.tables[0]), [
		['два', 'два', 'дві'],
		['двох', 'двох', 'двох'],
		['двом', 'двом', 'двом'],
		['двох, два', 'двох, два', 'двох, дві'],
		['двома́', 'двома́', 'двома́'],
		['двох', 'двох', 'двох']
	]);
	// A correction is still suggested for the form as the dictionary names it
	assert.deepEqual(dva.tables[0].rows[1].cells[2][0].tags, ['genitive', 'plural']);

	// один has its genders in the singular, as an adjective has: its table stays
	const odyn = formTables('num', [
		{ form: 'оди́н', tags: ['masculine', 'nominative', 'singular'] },
		{ form: 'одне́', tags: ['neuter', 'nominative', 'singular'] },
		{ form: 'одна́', tags: ['feminine', 'nominative', 'singular'] },
		{ form: 'одні́', tags: ['nominative', 'plural'] },
		{ form: 'одного́', tags: ['genitive', 'masculine', 'neuter', 'singular'] },
		{ form: 'одніє́ї', tags: ['feminine', 'genitive', 'singular'] },
		{ form: 'одни́х', tags: ['genitive', 'plural'] },
		{ form: 'оди́н', tags: ['masculine', 'singular', 'vocative'] },
		{ form: 'одне́', tags: ['neuter', 'singular', 'vocative'] },
		{ form: 'одна́', tags: ['feminine', 'singular', 'vocative'] },
		{ form: 'одні́', tags: ['plural', 'vocative'] }
	], 'один').tables[0];
	assert.deepEqual(odyn.columns, ['Masculine', 'Neuter', 'Feminine', 'Plural']);
	assert.deepEqual(cells(odyn), [['оди́н', 'одне́', 'одна́', 'одні́'], ['одного́', 'одного́', 'одніє́ї', 'одни́х']]);

	// нуль has a singular, and a vocative of its own: a noun's table, with that row
	const nul = formTables('num', [
		{ form: 'нуль', tags: ['nominative', 'singular'] },
		{ form: 'нулі́', tags: ['nominative', 'plural'] },
		{ form: 'ну́лю', tags: ['singular', 'vocative'] }
	], 'нуль').tables[0];
	assert.deepEqual(nul.columns, ['Singular', 'Plural']);
	// and a noun's question, що?, not скільки?
	assert.equal(nul.asks, undefined);
	assert.deepEqual(nul.rows.map((row) => row.label), ['Nominative', 'Vocative']);

	// сто: a singular, and сот alone in the plural, which is named below the table
	const sto = formTables('num', [
		{ form: 'сто', tags: ['nominative', 'singular'] },
		{ form: 'ста', tags: ['genitive', 'singular'] },
		{ form: 'сот', tags: ['genitive', 'plural'] }
	], 'сто');
	assert.deepEqual(sto.tables[0].columns, ['']);
	assert.deepEqual(cells(sto.tables[0]), [['сто'], ['ста']]);
	assert.deepEqual(sto.other, [{ tags: ['genitive', 'plural'], forms: ['сот'] }]);

	// An adjective's table is not asked a numeral's questions
	assert.equal(formTables('adj', [{ form: 'до́брий', tags: ['masculine', 'nominative', 'singular'] }]).tables[0].asks, undefined);
});
