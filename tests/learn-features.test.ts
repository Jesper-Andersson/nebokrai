import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { finds } from '../src/lib/find.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { ALL_WAYS, FEATURES, HUBS, LEARN_PAGES, MARKS, NAMED_ALONE, WAYS, isHub, wayHref, wayTo, type Feature, type Way } from '../src/lib/learn/features.ts';

const features = Object.keys(FEATURES) as Feature[];

test('every feature and hub has a page, and none is there twice', () => {
	for (const href of ALL_WAYS.map(wayHref)) {
		const page = ['', '/[[page]]'].some((rest) => existsSync(new URL(`../src/routes${href}${rest}/+page.svelte`, import.meta.url)));
		assert.ok(page, `no page at ${href}`);
	}
	assert.equal(new Set(ALL_WAYS.map(wayHref)).size, ALL_WAYS.length);
});

test('every feature is reached from the list: by itself, or from one hub', () => {
	const listed: readonly Way[] = WAYS;
	assert.equal(new Set(listed).size, listed.length);
	for (const id of features) assert.ok(listed.includes(wayTo(id)), id);
	for (const hub of Object.keys(HUBS)) assert.ok(listed.some((id) => id === hub), hub);
	const inside = Object.values(HUBS).flatMap((hub): Feature[] => [...hub.inside]);
	assert.equal(new Set(inside).size, inside.length);
});

test('a hub is never among those that a phone shows without their line', () => {
	for (const id of WAYS.slice(0, NAMED_ALONE)) assert.ok(!isHub(id), id);
	assert.equal(NAMED_ALONE % 2, 0, 'they stand two to a row');
});

test('every feature and hub is named and described in both languages, and nothing else is', () => {
	for (const lang of ['en', 'uk'] as const) {
		const { name, about, keys } = messagesFor(lang).learn.features;
		assert.deepEqual(Object.keys(name).toSorted(), ALL_WAYS.toSorted(), lang);
		assert.deepEqual(Object.keys(about).toSorted(), ALL_WAYS.toSorted(), lang);
		assert.deepEqual(Object.keys(keys).toSorted(), features.toSorted(), lang);
	}
});

test('a page is found by what it is for, in either language', () => {
	const found = (lang: 'en' | 'uk', query: string) => {
		const { name, about, keys } = messagesFor(lang).learn.features;
		return features.filter((id) => finds(query, [name[id], about[id], keys[id]]));
	};
	assert.deepEqual(found('en', 'cases'), ['practice', 'explained', 'cases', 'terms']);
	assert.deepEqual(found('uk', 'відмінки'), ['practice', 'explained', 'cases', 'terms']);
	assert.ok(found('en', 'listening').includes('dialogues'));
	assert.ok(found('uk', 'слухання').includes('spelling'));
});

test('the Learn tab covers every feature, the hubs and the placement test', () => {
	for (const href of ALL_WAYS.map(wayHref)) assert.ok(LEARN_PAGES.includes(href), href);
	assert.ok(LEARN_PAGES.includes('/placement'));
});

test('a sign stands for one way to practise only', () => {
	const signs = WAYS.map((id) => MARKS[id]);
	assert.equal(new Set(signs).size, signs.length);
	// Practised by themselves, but named beside those of the list
	for (const id of ['topics', 'numbers', 'listening', 'stress'] as const) assert.ok(!signs.some((sign) => sign === MARKS[id]), id);
});
