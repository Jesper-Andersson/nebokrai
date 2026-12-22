// An address in each language (src/lib/address.ts), and that no link forgets it.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { barePath, isPagePath, langOf, leavesUkrainian, localPath, requestLang } from '../src/lib/address.ts';
import { countedError } from '../src/lib/client-errors.ts';
import { isCounted } from '../src/lib/server/crawler.ts';
import { returnPath } from '../src/lib/server/request.ts';

test('an address in Ukrainian and back', () => {
	for (const [bare, uk] of [
		['/', '/uk'], ['/word/knyha', '/uk/word/knyha'], ['/?q=kava', '/uk?q=kava'], ['/#main', '/uk#main'],
		['/grammar#cases', '/uk/grammar#cases'], ['/words/%D0%BA/2', '/uk/words/%D0%BA/2']
	]) {
		assert.equal(localPath(bare, 'uk'), uk);
		assert.equal(localPath(bare, 'en'), bare);
	}
	for (const [uk, bare] of [['/uk', '/'], ['/uk/', '/'], ['/uk/word/knyha', '/word/knyha'], ['/word/uk', '/word/uk'], ['/ukraine', '/ukraine'], ['/uk//evil.com', '/evil.com']]) {
		assert.equal(barePath(uk), bare);
	}
	assert.equal(langOf('/uk/learn'), 'uk');
	assert.equal(langOf('/ukraine'), 'en');
});

test('what is not a page has one address', () => {
	for (const path of ['/api/search', '/login/google', '/auth/callback/google', '/logout', '/sitemap.xml', '/sitemap/1.xml', '/_app/version.json']) {
		assert.equal(isPagePath(path), false, path);
	}
	for (const path of ['/', '/learn', '/logins', '/word/api']) assert.equal(isPagePath(path), true, path);
});

test('a page takes its language from its address, and the rest from the page that asks', () => {
	const lang = (path: string, referer: string | null, cookie?: string) => requestLang(new URL(path, 'https://nebokrai.app'), referer, cookie);
	assert.equal(lang('/uk/learn', null, 'en'), 'uk');
	assert.equal(lang('/learn', 'https://nebokrai.app/uk/word/knyha'), 'en');
	assert.equal(lang('/api/report', 'https://nebokrai.app/uk/report', 'en'), 'uk');
	assert.equal(lang('/logout', 'https://nebokrai.app/learn', 'uk'), 'en');
	assert.equal(lang('/auth/callback/google', 'https://accounts.google.com/uk/', 'uk'), 'uk');
	assert.equal(lang('/api/report', null), 'en');
});

test('the English link of a Ukrainian page is not sent back to it', () => {
	const from = (referer: string | null) => leavesUkrainian(new URL('https://nebokrai.app/learn'), referer);
	assert.equal(from('https://nebokrai.app/uk/learn?x=1'), true);
	for (const other of [null, 'https://nebokrai.app/uk', 'https://nebokrai.app/learn', 'https://example.com/uk/learn']) assert.equal(from(other), false);
});

test('a Ukrainian address counts and returns as its page does', () => {
	const at = (path: string) => new URL(path, 'https://nebokrai.app');
	assert.ok(isCounted(at('/uk/word/knyha')));
	assert.ok(isCounted(at('/uk?q=kava')));
	assert.ok(!isCounted(at('/uk')));
	assert.equal(returnPath('https://nebokrai.app/uk/review/offline?list=a', 'https://nebokrai.app'), '/uk/review?list=a');
	assert.equal(returnPath('https://nebokrai.app/uk/word/knyha', 'https://nebokrai.app'), '/uk/word/knyha');
	const error = Object.assign(new TypeError('x'), { stack: 'at https://nebokrai.app/_app/immutable/chunks/a.js:1:2' });
	assert.equal(countedError(error, '/uk/read/korzhyk')?.section, '/read');
});

test('every link to a page of the site keeps the language', () => {
	const forgotten: string[] = [];
	for (const file of globSync('src/**/*.svelte')) {
		// The style guide shows how things look, in English
		if (file.includes('dev')) continue;
		const text = readFileSync(file, 'utf8').replace(/<!--.*?-->/gs, (comment) => comment.replace(/[^\n]/g, ' '));
		const line = (at: number) => `${file}:${text.slice(0, at).split('\n').length}`;
		// <a href="/learn">, <a {href}> and <a href={wordPath(word)}>, which name a bare path
		for (const { 0: tag, index } of text.matchAll(/<a\b(?:[^>{]|=>|\{(?:[^{}]|\{[^{}]*\})*\})*>/g)) {
			if (/\shref="\/(?!login\/)|\s\{href\}|\shref=\{(?!linkTo\()[^}]*(?:Path\(|_PATH\b|['"`]\/)/.test(tag)) forgotten.push(`${line(index)} ${tag}`);
		}
		for (const { 0: call, index } of text.matchAll(/\bgoto\((?:['"`]\/|\w+Path\()/g)) forgotten.push(`${line(index)} ${call}`);
	}
	assert.deepEqual(forgotten, [], 'wrap these in linkTo (src/lib/link.ts)');
});
