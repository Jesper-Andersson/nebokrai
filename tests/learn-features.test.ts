import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { messagesFor } from '../src/lib/i18n.ts';
import { FEATURES, LEARN_PAGES } from '../src/lib/learn/features.ts';

const links = FEATURES.flatMap((group) => [...group.links]);

test('every feature listed has a page, and is listed once', () => {
	for (const { href } of links) {
		const page = ['', '/[[page]]'].some((rest) => existsSync(new URL(`../src/routes${href}${rest}/+page.svelte`, import.meta.url)));
		assert.ok(page, `no page at ${href}`);
	}
	assert.equal(new Set(links.map((link) => link.href)).size, links.length);
	assert.equal(new Set(links.map((link) => link.id)).size, links.length);
});

test('every feature and group is named in both languages, and nothing else is', () => {
	for (const lang of ['en', 'uk'] as const) {
		const { name, group } = messagesFor(lang).learn.features;
		assert.deepEqual(Object.keys(name).toSorted(), links.map((link) => link.id).toSorted(), lang);
		assert.deepEqual(Object.keys(group).toSorted(), FEATURES.map((each) => each.id).toSorted(), lang);
	}
});

test('the Learn tab covers every feature and the placement test', () => {
	for (const { href } of links) assert.ok(LEARN_PAGES.includes(href), href);
	assert.ok(LEARN_PAGES.includes('/placement'));
});
