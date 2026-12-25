// Changes to the saved words that the account has not had yet (src/lib/unsent.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
	KEEPALIVE_MAX, UNSENT_BODY_MAX, UNSENT_KEY, UNSENT_MAX, UNSENT_MS, dropChange, dropOwner, keepChange, markChange, mayOutlive, settles, waitingFor, type Change
} from '../src/lib/unsent.ts';

const NOW = Date.UTC(2026, 11, 22);

function browser(stored?: string) {
	const kept = new Map<string, string>(stored === undefined ? [] : [[UNSENT_KEY, stored]]);
	const storage = {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => void kept.set(key, value),
		removeItem: (key: string) => void kept.delete(key)
	};
	return { kept, store: () => storage };
}

const change = (id: string, more: Partial<Change> = {}): Change => ({ id, owner: 'ann', at: NOW, method: 'PUT', url: `/api/saved/${id}`, ...more });
const ids = (changes: Change[]) => changes.map(({ id }) => id);

test('changes that waited come back in order, those answered do not', () => {
	const { kept, store } = browser();
	keepChange(store, change('a'));
	keepChange(store, change('b'));
	keepChange(store, change('c'));
	dropChange(store, 'b');
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['a', 'c']);
	dropChange(store, 'a');
	dropChange(store, 'c');
	assert.equal(kept.size, 0);
});

test('a change that had left is not sent twice: it may have arrived, and been undone elsewhere since', () => {
	const { store } = browser();
	keepChange(store, change('a'));
	keepChange(store, change('b'));
	markChange(store, 'a', true);
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['b']);
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['b']);
});

test('one refused because the login had expired waits again, in its old place', () => {
	const { store } = browser();
	keepChange(store, change('word'));
	keepChange(store, change('list', { method: 'POST', url: '/api/lists/1/words', body: '{"add":["word"]}' }));
	markChange(store, 'word', true);
	markChange(store, 'word', false);
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['word', 'list']);
});

test('saving or removing a word again replaces what waited for it', () => {
	const { store } = browser();
	keepChange(store, change('save', { url: '/api/saved/voda' }));
	keepChange(store, change('other'));
	keepChange(store, change('remove', { method: 'DELETE', url: '/api/saved/voda' }));
	// The save, still in line on the page, is answered: it must not come back after the removal
	markChange(store, 'save', false);
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['other', 'remove']);
	// Changes to one list add up
	for (const id of ['x', 'y']) keepChange(store, change(id, { method: 'POST', url: '/api/lists/1/words' }));
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['other', 'remove', 'x', 'y']);
});

test('a change does not wait for ever', () => {
	const { store } = browser();
	keepChange(store, change('a'));
	assert.equal(waitingFor(store, 'ann', NOW + UNSENT_MS).length, 1);
	assert.equal(waitingFor(store, 'ann', NOW + UNSENT_MS + 1).length, 0);
});

test('nothing is sent to another account, and it waits for its own', () => {
	const { kept, store } = browser();
	keepChange(store, change('a'));
	assert.deepEqual(waitingFor(store, 'bob', NOW), []);
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['a']);
	dropOwner(store, 'bob');
	assert.deepEqual(ids(waitingFor(store, 'ann', NOW)), ['a']);
	dropOwner(store, 'ann');
	assert.equal(kept.size, 0);
});

test('what cannot be read, or is no change of ours, is left out', () => {
	assert.deepEqual(waitingFor(browser('not json').store, 'ann', NOW), []);
	assert.deepEqual(waitingFor(browser('{}').store, 'ann', NOW), []);
	const odd = [null, change('a', { url: 'https://example.com/api/saved/x' }), change('b', { url: '/api/account' }), change('c')];
	assert.deepEqual(ids(waitingFor(browser(JSON.stringify(odd)).store, 'ann', NOW)), ['c']);
	const blocked = () => {
		throw new Error('blocked');
	};
	keepChange(blocked, change('a'));
	assert.deepEqual(waitingFor(blocked, 'ann', NOW), []);
});

test('there is an end to what is kept', () => {
	const { store } = browser();
	keepChange(store, change('long', { body: 'x'.repeat(UNSENT_BODY_MAX + 1) }));
	assert.deepEqual(waitingFor(store, 'ann', NOW), []);
	for (let i = 0; i <= UNSENT_MAX; i += 1) keepChange(store, change(String(i)));
	const left = ids(waitingFor(store, 'ann', NOW));
	assert.equal(left.length, UNSENT_MAX);
	assert.equal(left[0], '1');
});

test('only an answer about the change itself settles it', () => {
	assert.deepEqual([200, 400, 404, 409].map(settles), [true, true, true, true]);
	assert.deepEqual([401, 429, 500, 503].map(settles), [false, false, false, false]);
});

test('a small request may outlive its page, measured in bytes', () => {
	assert.ok(mayOutlive(undefined));
	assert.ok(mayOutlive('x'.repeat(KEEPALIVE_MAX)));
	assert.ok(!mayOutlive('я'.repeat(KEEPALIVE_MAX / 2 + 1)));
});
