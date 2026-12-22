// A first name in Ukrainian and the form for calling someone (src/lib/name/).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { call, type Gender } from '../src/lib/name/calling.ts';
import { lookUp } from '../src/lib/name/lookup.ts';
import { NAMES, nameKey } from '../src/lib/name/names.ts';

const VOWELS = /[аеєиіїоуюя]/gi;

test('a name is called by the rules of its ending', () => {
	const cases: [string, Gender, string][] = [
		['Окса́на', 'f', 'Окса́но'], ['Марі́я', 'f', 'Марі́є'], ['О́ля', 'f', 'О́лю'], ['Любо́в', 'f', 'Любо́ве'],
		['Джон', 'm', 'Джо́не'], ['Андрі́й', 'm', 'Андрі́ю'], ['Марк', 'm', 'Ма́рку'], ['Петро́', 'm', 'Пе́тре'],
		['Марко́', 'm', 'Марку́'], ['Михайло', 'm', 'Михайле'], ['Мико́ла', 'm', 'Мико́ло'], ['Я́ків', 'm', 'Я́кове'],
		['Ма́теуш', 'm', 'Ма́теушу'], ['Ва́ня', 'm', 'Ва́ню'], ['Дар’я', 'f', 'Дар’є'], ['Анна-Марія', 'f', 'Анно-Маріє']
	];
	for (const [name, gender, form] of cases) assert.equal(call(name, gender)[0], form, name);
});

test('foreign names that do not change stay as they are', () => {
	for (const name of ['Га́ррі', 'Анто́ніо', 'Пе́дро', 'Ма́рко', 'Джо́шуа', 'Е́ндрю', 'Ніколя́']) assert.deepEqual(call(name, 'm'), [name]);
	for (const name of ['Карме́н', 'Елі́забет', 'Е́мілі', 'Беатрі́че']) assert.deepEqual(call(name, 'f'), [name]);
});

test('two right forms are both given', () => {
	assert.deepEqual(call('Оле́г', 'm'), ['Оле́же', 'Оле́гу']);
	assert.deepEqual(call('Ізабе́ль', 'f'), ['Ізабе́ле', 'Ізабе́ль']);
});

test('every name in the list is Ukrainian, with its stress marked where it has more than one vowel', () => {
	for (const { latin, uk, kin, of } of NAMES) {
		assert.match(of, /^(m|f|mf)$/, latin[0]);
		for (const each of kin ? [...uk, kin] : uk) {
			for (const form of [each, ...[...of].flatMap((gender) => call(each, gender as Gender))]) {
				assert.match(form, /^[А-ЯҐЄІЇ][а-яґєії’\u0301]*$/, `${latin[0]}: ${form}`);
				const marks = form.split('\u0301').length - 1;
				const vowels = form.match(VOWELS)?.length ?? 0;
				assert.ok(vowels > 1 ? marks === 1 : marks <= 1, `${latin[0]}: ${form}`);
			}
		}
		assert.equal(new Set(uk).size, uk.length, latin[0]);
		assert.ok(!kin || !uk.includes(kin), `${latin[0]} has its own relative`);
	}
});

test('a Latin spelling is listed once for a man and once for a woman at most', () => {
	const seen = new Set<string>();
	for (const { latin, of } of NAMES) {
		for (const each of latin) {
			for (const gender of of) {
				const key = `${nameKey(each)} ${gender}`;
				assert.ok(!seen.has(key), key);
				seen.add(key);
			}
		}
	}
});

test('a name is found however it is typed', () => {
	const first = (typed: string) => {
		const answer = lookUp(typed);
		return answer.kind === 'listed' ? answer.found[0].spellings[0].uk : answer.kind;
	};
	assert.equal(first('john'), 'Джон');
	assert.equal(first(' John Smith '), 'Джон');
	assert.equal(first('José'), 'Хосе́');
	assert.equal(first('BJÖRN'), first('bjorn'));
	assert.equal(first('Michał'), 'Мі́хал');
	assert.equal(first('оксана'), 'Окса́на');
	assert.equal(first("Дар'я"), first('Daria'));
	assert.equal(first('Андрій'), 'Андрі́й');
	assert.equal(first('Xqzt'), 'unknown');
	assert.equal(first('Элла'), 'unknown');
	assert.equal(first(' - '), 'empty');
});

test('Jean is two names, and Chris is called in two ways', () => {
	const jean = lookUp('Jean');
	assert.ok(jean.kind === 'listed');
	assert.deepEqual(jean.found.map((each) => each.of).toSorted(), ['f', 'm']);
	const chris = lookUp('Chris');
	assert.ok(chris.kind === 'listed');
	assert.deepEqual(chris.found[0].spellings[0].calls.map((each) => [each.of, each.forms[0], each.same]), [['m', 'Крі́се', false], ['f', 'Кріс', true]]);
});

test('a name in Ukrainian letters that is not in the list goes by the rules', () => {
	const answer = lookUp('зореслава');
	assert.ok(answer.kind === 'rule');
	assert.deepEqual(answer.name, { uk: 'Зореслава', calls: [{ of: null, forms: ['Зореславо'], same: false }] });
});
