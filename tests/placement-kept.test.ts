// A placement test kept to go on with later (src/lib/placement-kept.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { KEPT_MS, parseKept, readKept, writeKept, type KeptTest } from '../src/lib/placement-kept.ts';
import { GRAMMAR_ITEMS, PLACEMENT_LESSONS, WORD_ITEMS, nextItemAfter } from '../src/lib/placement.ts';
import type { Gap } from '../src/lib/practice/round.ts';

const NOW = Date.UTC(2026, 11, 22);
const [first] = PLACEMENT_LESSONS;
const gap = { point: first.points[0], uk: 'Без води не можна.' } as unknown as Gap;
const kept = (more: Partial<KeptTest> = {}): KeptTest => ({
	at: NOW, owner: null, words: ['вода', 'хліб'], items: [{ lesson: first.id, gap }], answers: [{ word: 'вода', yes: true }],
	results: [], next: 0, score: null, ...more
});

function browser() {
	const map = new Map<string, string>();
	const storage = {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => void map.set(key, value),
		removeItem: (key: string) => void map.delete(key)
	};
	return () => storage;
}

test('a test is read back as it was written, until it is forgotten', () => {
	const store = browser();
	assert.equal(readKept(store, null, NOW), null);
	const score = { bands: [], pseudo: { asked: 20, yes: 0 }, size: 500, start: 501, reliable: true };
	const test_ = kept({ results: [{ lesson: first.id, right: [true] }], next: 1, score });
	writeKept(store, test_);
	assert.deepEqual(readKept(store, null, NOW), test_);
	writeKept(store, null);
	assert.equal(readKept(store, null, NOW), null);
});

test("one person's test is not offered to the next", () => {
	const store = browser();
	writeKept(store, kept({ owner: 'ann' }));
	assert.ok(readKept(store, 'ann', NOW));
	assert.equal(readKept(store, 'bob', NOW), null);
	assert.equal(readKept(store, null, NOW), null);
	// Begun before logging in, it goes on after
	writeKept(store, kept());
	assert.ok(readKept(store, 'ann', NOW));
});

test('a test that is old, or that could not be shown, is left alone', () => {
	const v = 1;
	assert.ok(parseKept({ v, ...kept() }, NOW));
	assert.equal(parseKept({ v, ...kept() }, NOW + KEPT_MS + 1), null);
	assert.equal(parseKept({ v: 0, ...kept() }, NOW), null);
	assert.equal(parseKept({ v, ...kept({ answers: [] }) }, NOW), null);
	assert.equal(parseKept({ v, ...kept({ next: -1 }) }, NOW), null);
	const gone = { lesson: first.id, gap: { ...gap, point: 'no-such-rule' } };
	assert.equal(parseKept({ v, ...kept({ items: [gone] }) }, NOW), null);
	for (const odd of [null, [], 'x', {}]) assert.equal(parseKept(odd, NOW), null);
});

test('after two failed lessons the rest of their group is passed over', () => {
	const lessons = PLACEMENT_LESSONS.flatMap(({ id, group }) => (group === 'preposition' ? [id, id] : [id]));
	const verbs = PLACEMENT_LESSONS.findIndex(({ group }) => group === 'government');
	assert.equal(nextItemAfter(lessons, 0, [{ lesson: lessons[0], right: [true] }]), 1);
	const failed = [lessons[0], lessons[2]].map((lesson) => ({ lesson, right: [false, false] }));
	assert.equal(nextItemAfter(lessons, 3, failed), verbs * 2);
	assert.equal(nextItemAfter(lessons, lessons.length - 1, []), lessons.length);
});

test('the start screen tells how many questions there are', () => {
	for (const lang of ['en', 'uk'] as const) {
		const m = messagesFor(lang);
		for (const text of [m.placement.lead, m.meta.placement]) {
			assert.match(text, new RegExp(`\\b${WORD_ITEMS}\\b`));
			assert.match(text, new RegExp(`\\b${GRAMMAR_ITEMS}\\b`));
		}
	}
});
