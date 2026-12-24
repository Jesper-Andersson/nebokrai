// Splitting an example sentence into words (src/lib/sentence.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { held, tokens, wordTo } from '../src/lib/sentence.ts';

const words = (text: string) => tokens(text).filter((t) => t.word).map((t) => t.text);

test('words of a sentence', () => {
	assert.deepEqual(words('У молодості треба багато читати.'), ['У', 'молодості', 'треба', 'багато', 'читати']);
	// An apostrophe or a hyphen inside a word belongs to it, in whichever style
	assert.deepEqual(words("П'ять, п’ять і пʼять."), ["П'ять", 'п’ять', 'і', 'пʼять']);
	assert.deepEqual(words('Будь ласка, по-українськи!'), ['Будь', 'ласка', 'по-українськи']);
	// A dash between words does not join them
	assert.deepEqual(words('Київ - столиця.'), ['Київ', 'столиця']);
	// Quotes from Wiktionary carry stress marks
	assert.deepEqual(words('Вона́ чита́є кни́гу.'), ['Вона́', 'чита́є', 'кни́гу']);
	// Numbers and Latin text are not words to look up
	assert.deepEqual(words('У 2024 році Wi-Fi є всюди.'), ['У', 'році', 'є', 'всюди']);
	assert.deepEqual(words(''), []);
});

test('nothing of the sentence is lost', () => {
	for (const text of ['«Привіт!» — сказав він.', '  Так…', 'OK', "м'яти"]) {
		assert.equal(tokens(text).map((t) => t.text).join(''), text);
	}
	assert.deepEqual(tokens('Так, ні.'), [
		{ text: 'Так', word: true }, { text: ', ', word: false },
		{ text: 'ні', word: true }, { text: '.', word: false }
	]);
});

test('a word keeps the marks that touch it, and the text stays the same', () => {
	const text = '«Ми хочемо», — сказав він (у Києві)… Так!';
	const parts = held(tokens(text));
	assert.equal(parts.map((t) => t.open + t.text + t.close).join(''), text);
	const marks = parts.filter((t) => t.word).map((t) => t.open + '|' + t.close);
	assert.deepEqual(marks, ['«|', '|»,', '|', '|', '(|', '|)…', '|!']);
	assert.deepEqual(held(tokens('')), []);
	// What is held cannot break, so it is kept short
	assert.equal(held(tokens('Ура' + '!'.repeat(60)))[0].close.length, 4);
	assert.equal(held(tokens('а'.repeat(60) + '.'))[0].close, '');
});

test('the arrow keys go from word to word and stop at the ends', () => {
	assert.equal(wordTo('ArrowRight', 0, 3), 1);
	assert.equal(wordTo('ArrowLeft', 2, 3), 1);
	assert.equal(wordTo('ArrowLeft', 0, 3), undefined);
	assert.equal(wordTo('ArrowRight', 2, 3), undefined);
	assert.equal(wordTo('Home', 2, 3), 0);
	assert.equal(wordTo('End', 0, 3), 2);
	// At the end already, End is the page's own again; and up and down scroll it always
	assert.equal(wordTo('End', 2, 3), undefined);
	for (const key of ['ArrowUp', 'ArrowDown', 'Tab', 'Enter', ' ', 'constructor']) assert.equal(wordTo(key, 1, 3), undefined, key);
});
