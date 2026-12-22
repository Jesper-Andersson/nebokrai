// Numbers, days, months, dates, the time and prices (src/lib/numbers/): how
// they are said, what a round asks and which answers it takes. The last test
// needs nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { cardinal, date, price } from '../src/lib/numbers/say.ts';
import {
	NUMBER_LINES, NUMBER_SETS, NUMBER_SET_IDS, ROUND, isNumberSet, likeDays, newNumberRound, numberChoices, numberReturns,
	numbersAfter, typedRight, type Item
} from '../src/lib/numbers/sets.ts';
import { openLocal } from './local-db.ts';

const bare = (text: string) => text.replaceAll('\u0301', '');
const find = (id: 'time' | 'prices' | 'to-1000' | 'dates', meaning: string): Item =>
	NUMBER_SETS[id].pool.find((item) => item.meaning.replace('\u00a0', ' ') === meaning)!;

test('numbers are said in words', () => {
	for (const [n, words] of [
		[0, 'нуль'], [11, 'одинадцять'], [20, 'двадцять'], [21, 'двадцять один'], [40, 'сорок'], [90, "дев'яносто"],
		[100, 'сто'], [101, 'сто один'], [112, 'сто дванадцять'], [352, "триста п'ятдесят два"], [1000, 'тисяча']
	] as const) assert.equal(bare(cardinal(n)), words);
});

test('the number decides the form of гривня, and гривня the gender of the number', () => {
	for (const [n, words] of [
		[1, 'одна гривня'], [2, 'дві гривні'], [4, 'чотири гривні'], [5, "п'ять гривень"], [11, 'одинадцять гривень'],
		[12, 'дванадцять гривень'], [21, 'двадцять одна гривня'], [22, 'двадцять дві гривні'], [111, 'сто одинадцять гривень'],
		[1000, 'тисяча гривень']
	] as const) assert.equal(bare(price(n)), words);
});

test('dates and times', () => {
	assert.equal(bare(date(3, 6)), 'третє червня');
	assert.equal(bare(date(23, 3, true)), 'двадцять третього березня');
	assert.equal(bare(date(31, 5, true)), 'тридцять першого травня');
	for (const [meaning, words] of [
		['12:30', 'пів на першу'], ['2:30', 'пів на третю'], ['12:45', 'за чверть перша'], ['7:15', 'чверть на восьму'],
		['8:40', "за двадцять дев'ята"], ['3:40', 'третя сорок']
	]) assert.equal(find('time', meaning).word, words);
});

test('no line twice in a pool, and one stress to a word of two syllables or more', () => {
	for (const id of NUMBER_SET_IDS) {
		const { pool, parts } = NUMBER_SETS[id];
		assert.ok(pool.length > ROUND, id);
		assert.equal(new Set(pool.map(({ word }) => word)).size, pool.length, id);
		for (const { items } of parts) assert.equal(new Set(items.map(({ word }) => word)).size, items.length, id);
		for (const { text, word, meaning } of [...pool, ...parts.flatMap((part) => part.items)]) {
			assert.ok(meaning, text);
			assert.equal(word, bare(text).replace(/\?$/, ''));
			for (const part of text.replace('?', '').split(' ')) {
				const vowels = bare(part).match(/[аеєиіїоуюя]/g)?.length ?? 0;
				assert.equal(part.split('\u0301').length - 1, vowels > 1 ? 1 : 0, text);
			}
		}
	}
});

test('an answer in figures is taken however it is written', () => {
	const half = find('time', '7:30');
	for (const typed of ['7:30', '7.30', '730', '0730', '07:30', ' 7 30 ', '19:30']) assert.equal(typedRight('time', typed, half), true, typed);
	for (const typed of ['8:30', '7:03', '7']) assert.equal(typedRight('time', typed, half), false, typed);
	for (const typed of ['', 'пів', '7:75', '99', '7:3']) assert.equal(typedRight('time', typed, half), null, typed);
	assert.equal(typedRight('time', '7', find('time', '7:00')), true);
	for (const typed of ['12:30', '0:30', '00:30', '1230']) assert.equal(typedRight('time', typed, find('time', '12:30')), true, typed);

	const thousand = find('to-1000', '1,000');
	for (const typed of ['1000', '1,000', '1 000', '1.000']) assert.equal(typedRight('number', typed, thousand), true, typed);
	const cost = find('prices', '52 ₴');
	for (const typed of ['52', '52 ₴', '₴52', '52 грн', '52.00', '52,00 грн']) assert.equal(typedRight('price', typed, cost), true, typed);
	assert.equal(typedRight('price', '5200', cost), false);
	assert.equal(typedRight('price', 'багато', cost), null);
});

test('four answers are offered, the right one among them, and every date is a real one', () => {
	const length: Record<string, number> = { February: 28, April: 30, June: 30, September: 30, November: 30 };
	for (const id of ['days', 'months', 'dates'] as const) {
		for (const asked of NUMBER_SETS[id].pool) {
			for (const random of [() => 0, () => 0.5, () => 0.999]) {
				const four = numberChoices(id, asked, random);
				assert.equal(new Set(four).size, 4, asked.meaning);
				assert.ok(four.includes(asked.meaning));
				// "on" would tell it apart
				assert.equal(new Set(four.map((meaning) => /^(on|in) /.test(meaning))).size, 1, String(four));
				if (id !== 'dates') continue;
				for (const each of four) {
					const [day, month] = each.replace('on ', '').split(' ');
					assert.ok(+day >= 1 && +day <= (length[month] ?? 31), each);
					assert.notEqual(each, '24 February');
				}
			}
		}
	}
	assert.deepEqual(likeDays(5), [15, 25]);
});

test('a round is ten, those not asked yet first', () => {
	const asked = new Set<string>();
	const first = newNumberRound('to-20', asked, Math.random).queue.map(({ word }) => word);
	assert.equal(new Set(first).size, ROUND);
	first.forEach((word) => asked.add(word));
	const second = newNumberRound('to-20', asked, Math.random).queue;
	assert.ok(second.every(({ word }) => !asked.has(word)));
});

test('the pages follow one another, and come back on later days', () => {
	assert.equal(numbersAfter('to-20'), 'to-1000');
	assert.equal(numbersAfter('prices'), null);
	assert.ok(isNumberSet('time') && !isNumberSet('toString'));
	assert.deepEqual(numberReturns.due(numberReturns.practised({}, 'time', 20_000), 20_001), ['time']);
});

test('the dictionary stresses every word the same way', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	// The numbers it has no entry for. Looked up at goroh.pp.ua instead, 2026-12-22: чоти́риста, шістсо́т,
	// чотирна́дцять, одина́дцятий and двадця́тий, by whose pattern the rest are stressed
	const lacks = (word: string) => /(на́дцять|со́т)$|^чоти́риста$|(на́дцят|двадця́т|тридця́т)(а|у|ій|е|ого)$/.test(word);
	const texts = NUMBER_SET_IDS.flatMap((id) => [...NUMBER_SETS[id].pool, ...NUMBER_SETS[id].parts.flatMap((part) => part.items)].map(({ text }) => text));
	const words = new Set(texts.flatMap((text) => text.replace('?', '').split(' ')));
	const wrong: string[] = [];
	for (const word of words) {
		const rows = await db.all<{ text: string }>(
			`SELECT headword AS text FROM entries WHERE word = ?1 UNION SELECT form FROM forms WHERE plain = ?1`, [bare(word)]);
		if (rows.length ? !rows.some(({ text }) => text.normalize('NFC') === word.normalize('NFC')) : !lacks(word)) {
			wrong.push(`${word}: ${rows.map(({ text }) => text).join(', ') || 'not there'}`);
		}
	}
	assert.deepEqual(wrong, []);
	assert.ok(NUMBER_LINES.length < 400, 'each may be given a recording');
});
