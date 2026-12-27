// The card over a word in a sentence (src/lib/gloss.ts), on the local
// databases. Every example is from "Дайте, будь ласка, склянку води."
//
// Needs nebokrai.db and vesum.db in the repo root; see data/README.md to build them.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { glossFor } from '../src/lib/gloss.ts';
import { meaningsAround } from '../src/lib/text-meanings.ts';
import { openLocal } from './local-db.ts';

const haveData = existsSync('nebokrai.db') && existsSync('vesum.db');
const skip = haveData ? false : 'nebokrai.db or vesum.db is missing';

test('glosses for words in a sentence', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const vesum = openLocal('vesum.db');

	// An inflected form names its word, the form and the first meaning
	const glass = await glossFor(db, vesum, 'склянку', 'ласка', 'води');
	assert.equal(glass.phrase, null);
	assert.equal(glass.readings[0].headword, 'скля́нка');
	assert.deepEqual(glass.readings[0].forms, [{ form: 'скля́нку', labels: ['accusative singular'] }]);
	assert.equal(glass.readings[0].meaning, 'glass (drinking vessel)');

	// A capital inside a sentence is a name's; at the start of one, or in a
	// headline all in capitals, it may be any word's
	const first = async (word: string, before?: string) => (await glossFor(db, vesum, word, before)).readings[0].word;
	assert.equal(await first('Києві', 'у'), 'Київ');
	assert.equal(await first('Рівному', 'у'), 'Рівне');
	assert.equal(await first('рівному', 'у'), 'рівний');
	assert.equal(await first('Рівному'), 'рівний');
	assert.equal(await first('РІВНОМУ', 'У'), 'рівний');
	assert.equal(await first('Того', 'від'), 'той');

	// After будь, ласка is the phrase first, and the word's own readings after it
	const please = await glossFor(db, vesum, 'ласка', 'будь', 'склянку');
	assert.equal(please.phrase?.headword, 'будь ла́ска');
	assert.equal(please.phrase?.meaning, 'please');
	assert.ok(please.readings.every((r) => r.word === 'ласка'));
	assert.equal(please.readings.length, 2);

	// Alone, the same word has no phrase
	assert.equal((await glossFor(db, vesum, 'ласка')).phrase, null);

	// One spelling, two words; a word only starting with it is left out
	const water = await glossFor(db, vesum, 'води');
	assert.deepEqual(water.readings.map((r) => r.word), ['вода', 'водити']);
	// Each says how common it is; a phrase too rare to be ranked says null
	assert.ok(water.readings.every((r) => typeof r.freq_rank === 'number' && r.freq_rank > 0));
	assert.ok(water.readings[0].freq_rank! < water.readings[1].freq_rank!);
	assert.equal(please.phrase?.freq_rank, null);

	// у in a sentence is the preposition, never the letter
	const at = await glossFor(db, vesum, 'У', undefined, 'склянці');
	assert.ok(at.readings.length > 0 && at.readings.every((r) => r.pos === 'prep'));

	// An entry that only names a form (вихідних: "genitive/locative plural of
	// вихідний") gives way to the words it points to
	const weekend = await glossFor(db, vesum, 'вихідних', 'На', 'у');
	assert.equal(weekend.readings[0].word, 'вихідні');
	assert.equal(weekend.readings[0].meaning, 'weekend');
	assert.ok(weekend.readings.every((r) => !/ of /.test(r.meaning ?? '')));

	// A capital at the start of a sentence finds the word all the same
	assert.equal((await glossFor(db, vesum, 'Дайте')).readings[0]?.word, 'дати');

	// Nothing to look up
	assert.deepEqual(await glossFor(db, vesum, '  '), { phrase: null, readings: [] });
	assert.deepEqual((await glossFor(db, vesum, 'Tatoeba')).readings, []);
});

test('a text of the site is known by its name, or a poem by the words either side', () => {
	const poem = meaningsAround('cherry-orchard', 'садок');
	assert.ok(poem?.коло);
	// What the extension sends for the title and for «коло хати» in the first line
	assert.equal(meaningsAround(undefined, 'садок', undefined, 'вишневий'), poem);
	assert.equal(meaningsAround(undefined, 'Коло', 'вишневий', 'хати'), poem);
	assert.equal(meaningsAround(undefined, 'коло', 'садок вишневий', 'хати хрущі'), poem);
	// Both neighbours, or it is another text; and a word alone says nothing
	assert.equal(meaningsAround(undefined, 'садок', 'дитячий', 'вишневий'), undefined);
	assert.equal(meaningsAround(undefined, 'садок', undefined, 'зачинено'), undefined);
	assert.equal(meaningsAround(undefined, 'геть'), undefined);
	assert.ok(meaningsAround('telesyk', 'мати')?.мати);
	assert.ok(meaningsAround('frozen-thames', 'тане')?.танути);
	assert.equal(meaningsAround('constructor', 'мати'), undefined);
});

test('a word pressed in a sentence: the likely word, all its meanings, and the phrase it is in', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const vesum = openLocal('vesum.db');
	const card = (word: string, before?: string, after?: string, stop = false) => glossFor(db, vesum, word, before, after, { stop });

	// того opened as Togo; with a capital it may be either
	const that = await card('того');
	assert.equal(that.readings[0].word, 'той');

	// через said "across" and no more
	const [through] = (await card('через')).readings;
	assert.ok(through.more!.some((meaning) => /because/.test(meaning)), String(through.more));
	assert.ok(through.more!.length <= 4 && through.more!.every((meaning) => !meaning.startsWith('[')));

	// The verb of a phrase in any form, and three words together
	assert.equal((await card('рацію', 'має')).phrase?.word, 'мати рацію');
	assert.equal((await card('увазі', 'мав на')).phrase?.word, 'мати на увазі');
	assert.equal((await card('на', 'мати', 'увазі')).phrase?.word, 'мати на увазі');
	assert.equal((await card('участь', 'взяла')).phrase?.word, 'взяти участь');

	assert.equal((await card('тис', '5', undefined, true)).readings[0].word, 'тис.');

	// A participle says what it means; one without a meaning says it by its verb
	assert.equal((await card('створений')).readings[0].meaning, 'created, made');
	assert.equal((await card('бажаний')).readings[0].word, 'бажаний');
});

test('the meaning that fits the text goes first', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const vesum = openLocal('vesum.db');
	const ask = (word: string, before?: string, after?: string, text?: string) =>
		glossFor(db, vesum, word, before, after, { meant: meaningsAround(text, word, before, after) });

	assert.equal((await ask('коло')).readings[0].meaning, 'circle');
	const around = await ask('коло', 'вишневий', 'хати');
	assert.equal(around.readings[0].meaning, 'around (near)');
	assert.ok(around.readings.some((r) => r.meaning === 'circle'));

	assert.equal((await ask('мати', 'а', 'йому', 'telesyk')).readings[0].meaning, 'mother');
	// A form that only the verb has stays the verb
	const has = await ask('має', 'що', 'робити', 'dytyna-visliuk');
	assert.deepEqual(has.readings.map((r) => r.pos), (await ask('має')).readings.map((r) => r.pos));
	assert.equal(has.readings[0].pos, 'verb');
});
