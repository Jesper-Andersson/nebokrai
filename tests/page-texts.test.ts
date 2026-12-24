// Which pages Bing is told of after a release (scripts/page-texts.ts, scripts/tell-bing.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { changedPages, indexNowMessage, pageText } from '../scripts/page-texts.ts';

const page = (main: string, { title = 'Learn', header = 'Menu' } = {}) =>
	`<html><head><title>${title}</title><meta name="description" content="A path"></head><body><header>${header}</header><main class="a">${main}</main><script>1</script></body></html>`;

test('a page is its title, its description and its words, not how it is built', () => {
	const text = pageText(page('<!--[--><h1 class="x">First   words</h1><svg><title>star</title></svg><p>кава</p>'));
	assert.equal(text, 'Learn\nA path\nFirst words кава');
	assert.equal(pageText(page('<h1 class="y">First words</h1>\n<p>кава</p>', { header: 'New menu' })), text);
	assert.notEqual(pageText(page('<h1>First words</h1><p>чай</p>')), text);
	assert.notEqual(pageText(page('<h1>First words</h1><p>кава</p>', { title: 'Learn Ukrainian' })), text);
	assert.throws(() => pageText('<title>Error</title>'));
});

test('what changes by itself is not part of the page', () => {
	const withWord = (word: string) => pageText(page(`<h1>Search</h1><section class="b" data-by-itself=""><h2>Word of the day</h2><a href="/">${word}</a></section><p>After</p>`));
	assert.equal(withWord('кава'), withWord('чай'));
	assert.equal(withWord('кава'), 'Learn\nA path\nSearch After');
});

test('new, changed and removed pages are told of, and no others', () => {
	assert.deepEqual(changedPages({ '/': 'a', '/learn': 'b', '/old': 'c' }, { '/': 'a', '/learn': 'x', '/new': 'd' }), ['/learn', '/new', '/old']);
	assert.deepEqual(changedPages({ '/': 'a' }, { '/': 'a' }), []);
});

test('the message names the site, and the key that lies at its root', () => {
	const key = readFileSync(join(import.meta.dirname, '../static/indexnow.txt'), 'utf8');
	assert.match(key, /^[0-9a-zA-Z-]{8,128}$/);
	assert.deepEqual(indexNowMessage('https://nebokrai.app', key, ['/', '/uk/learn']), {
		host: 'nebokrai.app',
		key,
		keyLocation: 'https://nebokrai.app/indexnow.txt',
		urlList: ['https://nebokrai.app/', 'https://nebokrai.app/uk/learn']
	});
});
