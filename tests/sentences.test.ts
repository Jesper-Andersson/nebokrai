// Sentences near a whole one that was searched for (src/lib/search/sentences.ts)
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { SAYINGS } from '../src/lib/search/sayings.ts';
import { alike, otherWays, sentencesFor, taughtInLatin, withSentences } from '../src/lib/search/sentences.ts';
import { shownMeanings } from '../src/lib/search/meanings.ts';
import { lookup } from '../src/lib/search/suggest.ts';
import { openLocal } from './local-db.ts';

test('every saying has its stress marks and its English', () => {
	for (const { uk, en } of SAYINGS) {
		assert.ok(uk && en, `${uk} = ${en}`);
		// A word of two or more syllables has one stress mark
		for (const word of uk.match(/[\p{L}\u0301’'-]+/gu) ?? []) {
			const syllables = word.match(/[аеиіоуяюєї]/gi)?.length ?? 0;
			assert.equal(word.split('\u0301').length - 1, syllables > 1 ? 1 : 0, word);
		}
	}
});

test('how alike two sentences are', () => {
	const words = (text: string) => text.split(' ');
	assert.equal(alike(words('where is toilet'), words('where is toilet'), false), 1);
	// A plural and a past form are the same word
	assert.ok(alike(words('two dogs barked'), words('two dog bark'), false) > 0.95);
	// Small words alone are not much
	assert.ok(alike(words('where is toilet'), words('where is station'), false) < 0.5);
});

test('the meaning that matched has a place on the card', () => {
	const at = (count: number, matched: number[] | undefined) =>
		shownMeanings(count, matched, 2).map((m) => `${m.at}${m.sought ? '!' : ''}`);
	assert.deepEqual(at(5, undefined), ['0', '1']);
	assert.deepEqual(at(5, [3]), ['0', '3!']);
	assert.deepEqual(at(5, [1]), ['0', '1!']);
	assert.deepEqual(at(5, [0, 3]), ['0', '1']);
	assert.deepEqual(at(1, [0]), ['0']);
	assert.deepEqual(at(0, undefined), []);
});

const skip = existsSync('nebokrai.db') ? false : 'nebokrai.db is missing';

test('a whole sentence finds one like it', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const first = async (query: string) =>
		(await withSentences(db, await lookup(db, query))).sentences?.[0]?.uk.replaceAll('\u0301', '');
	assert.equal(await first('what is your name'), 'Як вас звати?');
	assert.equal(await first('What’s your name?'), 'Як вас звати?');
	assert.equal(await first('where is the toilet'), 'Де туалет?');
	assert.equal(await first('скільки коштує'), 'Скільки це коштує?');
	assert.equal(await first('where are you from'), 'Звідки ви?');
	assert.equal(await first('where is the shelter'), 'Де тут укриття?');
	assert.equal(await first('rent a flat'), 'Я хочу зняти квартиру.');
	assert.equal(await first('карткою чи готівкою'), 'Карткою чи готівкою?');
	assert.equal(await first('НЕМАЄ ГАРЯЧОЇ ВОДИ'), 'Немає гарячої води.');
	// An entry that means just that needs none, nor does one word
	assert.equal(await first('I love you'), undefined);
	assert.equal(await first('kava'), undefined);
	// Nothing near is nothing, not a guess
	assert.equal(await first('colourful green ideas sleep'), undefined);
	assert.deepEqual(await sentencesFor(db, 'to the of'), []);
	const examples = await sentencesFor(db, 'I learned to live without her');
	assert.ok(examples[0].tatoeba_id);
});

test('an everyday phrase is the answer, before words that only mention it', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const answer = async (query: string) => withSentences(db, await lookup(db, query));
	for (const [query, uk] of [
		['happy name day', 'З Днем ангела!'], ['black tea', 'чорний чай'], ['at school', 'у школі'], ['im busy', 'Я зайнятий. / Я зайнята.'],
		['goldfish', 'золота рибка'], ['where are you', 'Де ви? / Де ти?'], ['do homework', 'робити домашнє завдання'], ['що це', 'Що це?']
	]) {
		const { taught, sentences } = await answer(query);
		assert.equal(taught, true, query);
		assert.equal(sentences![0].uk.replaceAll('\u0301', ''), uk);
	}
	// Until 2026-12-24 "I understand" was answered with «Я не розумію»
	for (const query of ['I understand', 'я розумію', 'мені не подобається', "I don't know him"]) {
		const no = / не |not|n’t|n't/.test(` ${query}`);
		for (const { uk } of (await answer(query)).sentences ?? []) assert.equal(/(^| )не /i.test(uk), no, `${query}: ${uk}`);
	}
});

test('a phrase written another way than the dictionary writes it', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const first = async (query: string) => (await withSentences(db, await lookup(db, query))).results[0]?.word;
	assert.equal(await first('happy christmas'), 'з Різдвом');
	assert.equal(await first('i am cold'), 'мені холодно');
	assert.equal(await first('im cold'), 'мені холодно');
	assert.equal(await first('я втомилась'), 'я втомилася');
	assert.equal(await first('twenty one'), 'двадцять один');
	assert.deepEqual(otherWays('в мене є'), ['у мене є']);
	assert.ok(otherWays("I'm cold").includes('i am cold'));
});

test('a phrase typed by ear in Latin letters is found as the same in Cyrillic is', { skip }, async () => {
	for (const [query, uk] of [
		['ya tebe lyublyu', 'я тебе люблю'], ['Ya tebe kohayu', 'я тебе кохаю'], ['yak tebe zvaty', 'Як тебе звати?'],
		['ya hochoo dodomoo', 'Я хочу додому.'], ['na zdorovya', "На здоров'я!"]
	]) {
		assert.ok(taughtInLatin(query), query);
		const { results, sentences } = await withSentences(openLocal('nebokrai.db'), await lookup(openLocal('nebokrai.db'), query));
		assert.equal(sentences?.[0]?.uk.replaceAll('\u0301', '') ?? results[0]?.word, uk, query);
	}
	const db = openLocal('nebokrai.db');
	// The other half of this line says «не», which left the answer empty
	assert.ok(!(await withSentences(db, await lookup(db, 'z vas devyanosto hryven'))).taught);
	// Thanks in general is answered in general
	const general = await withSentences(db, await lookup(db, 'you are welcome'));
	assert.ok(!general.sentences?.[0]?.uk.startsWith('На'));
	// One word has its keys in the dictionary, and English is no Ukrainian
	for (const query of ['kava', 'thank you', 'to be', 'a wee', 'я тебе люблю']) assert.equal(taughtInLatin(query), null, query);
});

test('a sign is answered with itself, and with no word one letter away', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const [sign, uk] of [['ВІД СЕБЕ', 'Від себе'], ['ДО СЕБЕ', 'До себе'], ['без вихідних', 'Без вихідних'], ['та ні', 'Та ні.']]) {
		const answer = await withSentences(db, await lookup(db, sign));
		assert.equal(answer.sentences?.[0]?.uk.replaceAll('\u0301', ''), uk);
		assert.deepEqual(answer.suggestions, [], sign);
	}
	// Two words that are both Ukrainian: only a guess that shares one of them
	assert.deepEqual((await lookup(db, 'як справа')).suggestions.map((g) => g.word), ['як справи']);
	// An order carries its mark
	const [order] = (await lookup(db, 'Стій!')).results;
	assert.equal(order.word, 'стояти');
	assert.equal(order.matched_forms?.[0]?.form, 'стій');
	assert.equal((await lookup(db, 'вул.')).results[0]?.word, 'вул.');
});
