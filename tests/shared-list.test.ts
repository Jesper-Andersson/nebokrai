// A word list as a link (src/lib/shared-list.ts): what goes in comes out, and
// what arrives broken is noticed.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { MAX_LIST_NAME } from '../src/lib/saved.ts';
import { SHARE_MAX, readSharedList, sharedListPath } from '../src/lib/shared-list.ts';

const hashOf = (path: string) => new URL(path, 'https://nebokrai.app').hash;
const sent = (name: string, words: string[]) => readSharedList(hashOf(sharedListPath(name, words)));

test('a list comes out of its link as it went in', () => {
	const words = ['кава', 'об\'єкт', 'будь ласка', 'по-українськи', 'Київ', 'Європа', 'ґанок', 'і т. д.', 'IP-адреса', 'щастя', '№'];
	assert.deepEqual(sent('Урок 3: їжа & напої #1 + 50% «так»', words), { name: 'Урок 3: їжа & напої #1 + 50% «так»', words, lost: 0 });
});

test('a link is short, has only plain characters and ends in a letter', () => {
	const path = sharedListPath('Lesson 3', ['кава', 'вода', 'не-']);
	assert.equal(path, '/list#n=Lesson+3&c=3&w=kava.voda.ne-X');
	const long = sharedListPath('Ї'.repeat(MAX_LIST_NAME), Array.from({ length: SHARE_MAX }, () => 'людина'));
	assert.ok(long.length < 2000, String(long.length));
});

test('a link cut short says so, wherever it was cut, and gives no half word', () => {
	const words = ['кава', 'вода', 'хліб'];
	const hash = hashOf(sharedListPath('Їжа', words));
	const start = hash.indexOf('&w=') + 3;
	for (let end = 0; end < hash.length; end++) {
		const read = readSharedList(hash.slice(0, end));
		if (!read) continue;
		assert.ok(end > start);
		assert.deepEqual(read.words, words.slice(0, read.words.length), hash.slice(0, end));
		assert.equal(read.lost, words.length - read.words.length, hash.slice(0, end));
		assert.ok(read.lost > 0);
	}
});

test('a mark of the sentence around a link takes no word with it', () => {
	const words = ['мама', 'тато'];
	const hash = hashOf(sharedListPath('Урок 1', words));
	for (const mark of ['.', ',', ')', ').', '!', '»', '*', '>', '…', '"', "'."]) {
		assert.deepEqual(readSharedList(hash + mark), { name: 'Урок 1', words, lost: 0 }, mark);
	}
	assert.equal(readSharedList(hashOf('/list#n=a&c=3&w=mama.tato.'))?.lost, 1);
	// Cut in the middle of a capital: that X is not the end mark
	for (const mark of ['', '…']) {
		assert.deepEqual(readSharedList(`#n=a&c=4&w=mama.tato.X${mark}`), { name: 'a', words: ['мама', 'тато'], lost: 2 });
		assert.deepEqual(readSharedList(`#n=a&c=3&w=mama.tato.X${mark}`), { name: 'a', words: ['мама', 'тато'], lost: 1 });
	}
});

test('a link written anew by a chat or a mail program is still read', () => {
	const list = { name: 'Їжа & напої = 1', words: ['мама', 'тато'], lost: 0 };
	const part = hashOf(sharedListPath(list.name, list.words)).slice(1);
	assert.deepEqual(readSharedList(`#${encodeURIComponent(part)}`), list);
	assert.deepEqual(readSharedList(`#${encodeURIComponent(part)}&fbclid=abc`), list);
	const only = { ...list, name: 'Урок' };
	const amps = hashOf(sharedListPath(only.name, only.words)).replaceAll('&', '%26');
	assert.deepEqual(readSharedList(amps), only);
	assert.deepEqual(readSharedList(`#${part.replaceAll('&', '&amp;')}`), list);
});

test('what is not a list is none, and what was made up is dropped', () => {
	for (const hash of ['', '#', '#n=a', '#w=kavaX', '#n=&w=kavaX', '#n=a&w=X', `#n=${'a'.repeat(MAX_LIST_NAME + 1)}&w=kavaX`, '#n=a&w=%3Cb%3EX', '#%zz']) {
		assert.equal(readSharedList(hash), null, hash);
	}
	assert.deepEqual(readSharedList('#n=a&w=kava.OffffffO.O.XX.k5.kava.vodaX'), { name: 'a', words: ['кава', 'вода'], lost: 0 });
	const many = Array.from({ length: SHARE_MAX + 50 }, (_, i) => `а${'б'.repeat(i % 50)}${'в'.repeat(Math.floor(i / 50))}`);
	assert.equal(sent('a', many)?.words.length, SHARE_MAX);
	assert.equal(readSharedList(`#n=a&w=${'a'.repeat(101)}X`), null);
});

test('every word of the dictionary survives the trip', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, () => {
	const db = new DatabaseSync('nebokrai.db', { readOnly: true });
	const words = (db.prepare('SELECT DISTINCT word FROM entries WHERE length(word) <= 100').all() as { word: string }[]).map((row) => row.word);
	for (let i = 0; i < words.length; i += SHARE_MAX) {
		const part = words.slice(i, i + SHARE_MAX);
		assert.deepEqual(sent('a', part)?.words, part);
	}
});
