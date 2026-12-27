// Which pages changed in a release, for the sitemap's dates and for Bing
// (scripts/page-texts.ts, scripts/note-pages.ts, scripts/tell-bing.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { changedPages, datedPages, indexNowMessage, pageText, readTexts, textHash } from '../scripts/page-texts.ts';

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

test('a list that ends most pages is not part of each', () => {
	const withList = (name: string) => pageText(page(`<h1>Poems</h1><nav class="c" aria-labelledby="x" data-on-every-page=""><h2 id="x">Ways to practise</h2><ul><li>${name}</li></ul></nav>`));
	assert.equal(withList('Grammar lessons'), withList('Grammar practice'));
	assert.equal(withList('Grammar lessons'), 'Learn\nA path\nPoems');
	assert.match(readFileSync(join(import.meta.dirname, '../src/lib/learn/FeatureList.svelte'), 'utf8'), /<nav [^>]*data-on-every-page=/);
});

test('a new rule for reading a page is no news of the page', () => {
	const old = readTexts('{ "/": { "text": "0123456789abcdef", "changed": "2026-12-24T18:37:35Z" }, "/old": "fedcba9876543210" }');
	const now = datedPages(old, { '/': textHash('a'), '/new': textHash('b') }, '2026-12-25T10:00:00Z');
	assert.deepEqual(Object.values(now).map((entry) => entry.changed), ['2026-12-24T18:37:35Z', '2026-12-25T10:00:00Z']);
	assert.deepEqual(changedPages(old, now), ['/new', '/old']);
	const next = datedPages(now, { '/': textHash('c'), '/new': textHash('b') }, '2026-12-26T10:00:00Z');
	assert.deepEqual(changedPages(now, next), ['/'], 'compared again from the next release');
});

test('new, changed and removed pages are told of, and no others', () => {
	const list = (hashes: Record<string, string>, changed: string) => datedPages({}, hashes, changed);
	assert.deepEqual(changedPages(list({ '/': 'a', '/learn': 'b', '/old': 'c' }, '1'), list({ '/': 'a', '/learn': 'x', '/new': 'd' }, '2')), ['/learn', '/new', '/old']);
	assert.deepEqual(changedPages(list({ '/': 'a' }, '1'), list({ '/': 'a' }, '2')), [], 'a date alone is no change');
});

test('a page keeps its date until it says something else', () => {
	// The first list was written before there were dates
	const first = readTexts('{ "/": "a", "/learn": "b", "/old": "c" }');
	const second = datedPages(first, { '/': 'a', '/learn': 'x', '/new': 'd' }, '2026-12-25T10:00:00Z');
	assert.deepEqual(second, {
		'/': { text: 'a', changed: '2026-12-21' },
		'/learn': { text: 'x', changed: '2026-12-25T10:00:00Z' },
		'/new': { text: 'd', changed: '2026-12-25T10:00:00Z' }
	});
	const third = datedPages(readTexts(JSON.stringify(second)), { '/': 'z', '/learn': 'x' }, '2026-12-26T10:00:00Z');
	assert.deepEqual(Object.values(third).map((page) => page.changed), ['2026-12-26T10:00:00Z', '2026-12-25T10:00:00Z']);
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
