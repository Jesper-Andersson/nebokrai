// Typing the forms of a word's table (src/lib/form-drill.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { asksOf, formsIn, LESSON_OF, mark, pickRound, ROUND, type Ask } from '../src/lib/form-drill.ts';
import { coverable, formTables, type Form } from '../src/lib/forms.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';

const noun = (rows: string): Form[] => rows.trim().split('\n').map((row) => {
	const [form, ...tags] = row.trim().split(/\s+/);
	return { form, tags };
});

const KNYHA = formTables('noun', noun(`
	кни́га nominative singular
	кни́ги genitive singular
	кни́зі dative singular
	кни́гу accusative singular
	кни́гою instrumental singular
	кни́зі locative singular
	кни́го vocative singular
	книжки́ nominative plural
	книг genitive plural
	книжо́к genitive plural`), 'книга').tables;

const CHYTATY = formTables('verb', noun(`
	чита́ю first-person present singular
	чита́єш second-person present singular
	чита́є third-person present singular
	чита́тиму first-person future singular
	чита́тиме third-person future singular
	чита́в masculine past singular
	чита́й second-person imperative singular`), 'читати').tables;

const table = (title: string) => CHYTATY.find((t) => t.title === title)!;
const only = (asks: Ask[], ...labels: string[]) => asks.find((ask) => ask.labels.join() === labels.join())!;

test('every filled cell is asked but the dictionary form’s own, by the names and cues of the table', () => {
	const asks = asksOf(KNYHA[0], coverable(KNYHA, 'кни́га').given);
	assert.equal(asks.length, 8);
	assert.equal(only(asks, 'Nominative', 'Singular'), undefined);
	const { hint, lead, items } = only(asks, 'Genitive', 'Plural');
	assert.deepEqual([hint, lead, items.map((item) => item.form)], ['кого? чого?', undefined, ['книг', 'книжо́к']]);
	assert.equal(only(asks, 'Vocative', 'Singular').hint, undefined);

	// A verb's cue is its pronoun
	const present = only(asksOf(table('Present'), null), '2nd person', 'Singular');
	assert.deepEqual([present.lead, present.hint], ['ти', undefined]);
	// A column with no name is not said
	assert.deepEqual(asksOf(table('Past'), null).map((ask) => [ask.labels, ask.lead]), [[['Masculine'], 'він']]);

	// An adjective's column has its pronoun, after the question
	const adj = formTables('adj', noun('ново́ї genitive feminine singular'), 'новий').tables;
	assert.equal(asksOf(adj[0], null)[0].hint, 'кого? чого? · вона');
});

test('a round is ten at most, and no spelling twice while another is unasked', () => {
	const ask = (key: number, form: string): Ask => ({ key: `${key}`, labels: [], items: [{ form, tags: [] }] });
	const asks = [...'ааааааабвгдежзик'].map((form, i) => ask(i, form));
	for (let seed = 0; seed < 50; seed++) {
		const round = pickRound(asks, Math.random);
		assert.equal(round.length, ROUND);
		assert.equal(new Set(round.map((a) => a.items[0].form)).size, ROUND);
	}
	// Too few spellings: the rest is filled up with others of their cells, none asked twice
	const few = pickRound(asks.slice(0, 9), Math.random);
	assert.equal(new Set(few.map((a) => a.key)).size, 9);
});

test('a typed form is marked right, near, another form, or wrong', () => {
	const forms = formsIn(KNYHA, 'кни́га');
	const asks = asksOf(KNYHA[0], coverable(KNYHA, 'кни́га').given);
	const typed = (ask: Ask, given: string) => mark(ask, forms, 'кни́га', given);

	const many = only(asks, 'Genitive', 'Plural');
	for (const given of ['книг', 'Книжок', ' книжо́к ', 'knyh']) assert.equal(typed(many, given).as, 'right', given);

	const accusative = only(asks, 'Accusative', 'Singular');
	assert.equal(typed(accusative, 'клигу').as, 'close');
	assert.equal(typed(accusative, 'стіл').as, 'wrong');
	// Another form is named by what it is, both of them where it is two, also from Latin letters
	assert.deepEqual(typed(accusative, 'книзі'), {
		as: 'form',
		found: [{ form: 'кни́зі', tags: ['dative', 'singular'] }, { form: 'кни́зі', tags: ['locative', 'singular'] }]
	});
	assert.equal(typed(accusative, 'knyhoiu').found[0].form, 'кни́гою');

	// The locative is never said without its preposition, so на книзі is right there, and nowhere else
	assert.equal(typed(only(asks, 'Locative', 'Singular'), 'на книзі').as, 'right');
	assert.notEqual(typed(only(asks, 'Dative', 'Singular'), 'на книзі').as, 'right');
});

test('a verb: the pronoun may be typed along, and the two-word future is right as well', () => {
	const forms = formsIn(CHYTATY, 'чита́ти');
	const typed = (ask: Ask, given: string) => mark(ask, forms, 'чита́ти', given);
	const present = asksOf(table('Present'), null);
	assert.equal(typed(only(present, '1st person', 'Singular'), 'я читаю').as, 'right');
	assert.equal(typed(only(present, '3rd person', 'Singular'), 'вона читає').as, 'right');
	assert.notEqual(typed(only(present, '2nd person', 'Singular'), 'я читаєш').as, 'right');
	assert.equal(typed(asksOf(table('Imperative'), null)[0], 'ти читай').as, 'right');

	const will = only(asksOf(table('Future'), null), '1st person', 'Singular');
	assert.equal(typed(will, 'читатиму').as, 'right');
	assert.equal(typed(will, 'буду читати').as, 'two');
	assert.equal(typed(will, 'Я буду читати').as, 'two');
	assert.equal(typed(will, 'будеш читати').as, 'wrong');
	// A form of another tense, and the infinitive, are forms of the verb
	assert.deepEqual(typed(will, 'читаю').found, [{ form: 'чита́ю', tags: ['first-person', 'present', 'singular'] }]);
	assert.deepEqual(typed(will, 'читати').found, [{ form: 'чита́ти', tags: ['infinitive'] }]);
});

test('the lessons a verb’s tables lead to exist', () => {
	for (const id of Object.values(LESSON_OF)) assert.ok(LESSONS.some((lesson) => lesson.id === id), id);
});
