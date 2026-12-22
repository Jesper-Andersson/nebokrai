// The rules by which an answer is kept (src/lib/server/kept.ts), on a cache
// made here: what a visitor waits for, and what they can be shown.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRESH, KEPT, kept, type EdgeCache } from '../src/lib/server/kept.ts';

const CONTROL = 'public, max-age=300, s-maxage=3600';

/** A site with a clock that is moved by hand, and answers numbered as they are made. */
function site() {
	const store = new Map<string, Response>();
	const work: Promise<unknown>[] = [];
	const cache: EdgeCache = {
		match: async (key) => store.get(key)?.clone(),
		put: async (key, response) => void store.set(key, response)
	};
	const state = { made: 0, seconds: 1_000_000, code: 'one', fail: false, status: 200, store };
	const ask = async (key: string) => {
		const response = await kept(
			{ cache, code: state.code, later: (w) => void work.push(w), now: () => state.seconds * 1000 },
			key,
			async () => {
				state.made += 1;
				if (state.fail) throw new Error('no database');
				return Response.json(state.made, { status: state.status });
			},
			CONTROL
		);
		return { body: await response.json(), headers: response.headers };
	};
	/** Everything left for after the answers. Renewing leaves the storing behind it. */
	const settle = async () => { while (work.length) await work.shift(); };
	return { state, ask, settle, cache };
}

test('within the hour a kept answer is used and nothing is made', async () => {
	const { state, ask, settle } = site();
	assert.equal((await ask('a')).body, 1);
	await settle();
	state.seconds += FRESH - 1;
	assert.equal((await ask('a')).body, 1);
	await settle();
	assert.equal(state.made, 1);
});

test('after the hour the old answer goes out at once and the next visitor gets a new one', async () => {
	const { state, ask, settle } = site();
	await ask('b');
	await settle();
	state.seconds += FRESH + 1;
	assert.equal((await ask('b')).body, 1);
	await settle();
	assert.equal((await ask('b')).body, 2);
	assert.equal(state.made, 2);
});

test('visitors who arrive together after the hour cause one renewal', async () => {
	const { state, ask, settle } = site();
	await ask('c');
	await settle();
	state.seconds += FRESH + 1;
	await Promise.all([ask('c'), ask('c'), ask('c')]);
	await settle();
	assert.equal(state.made, 2);
});

test('an answer older than a day is not used', async () => {
	const { state, ask, settle } = site();
	await ask('d');
	await settle();
	state.seconds += KEPT + 1;
	assert.equal((await ask('d')).body, 2);
});

test('an answer made by other code or from another dictionary is made again at once', async () => {
	const { state, ask, settle } = site();
	await ask('e');
	await settle();
	state.code = 'two';
	assert.equal((await ask('e')).body, 2);
	await settle();
	assert.equal((await ask('e')).body, 2);
});

test('a correction to the live database shows within a day, however rarely the word is asked for', async () => {
	for (const hours of [2, 12, 23.9]) {
		const { state, ask, settle } = site();
		const key = `correction ${hours}`;
		await ask(key);
		await settle();
		state.seconds += hours * 3600;
		await ask(key);
		await settle();
		assert.equal((await ask(key)).body, 2, `second visitor after ${hours} hours`);
	}
	const { state, ask, settle } = site();
	await ask('correction');
	await settle();
	state.seconds += 24 * 3600;
	assert.equal((await ask('correction')).body, 2, 'first visitor after a day');
});

test('when renewing fails the old answer stays, and the next visitor tries again', async () => {
	const { state, ask, settle } = site();
	await ask('f');
	await settle();
	state.seconds += FRESH + 1;
	state.fail = true;
	assert.equal((await ask('f')).body, 1);
	await settle();
	state.fail = false;
	assert.equal((await ask('f')).body, 1);
	await settle();
	assert.equal((await ask('f')).body, 3);
});

test('only a 200 is kept', async () => {
	const { state, ask, settle } = site();
	state.status = 404;
	await ask('g');
	await settle();
	assert.equal(state.store.size, 0);
});

test('every visitor gets the same headers, and none of the cache’s own', async () => {
	const { ask, settle } = site();
	const first = await ask('h');
	await settle();
	const second = await ask('h');
	for (const { headers } of [first, second]) {
		assert.equal(headers.get('cache-control'), CONTROL);
		assert.equal(headers.get('content-type'), 'application/json');
		assert.deepEqual([...headers.keys()].filter((name) => name.startsWith('x-kept')), []);
	}
});

test('a cache that breaks does not break the page', async () => {
	const { ask, cache } = site();
	cache.match = async () => { throw new Error('cache down'); };
	assert.equal((await ask('i')).body, 1);
});
