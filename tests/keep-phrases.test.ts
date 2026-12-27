// What the phrases and numbers keep in the browser (src/lib/keep-phrases.ts),
// with a cache made of a Map in the browser's place, and that a new service
// worker is asked again (src/lib/keep-page.ts).
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { test } from 'node:test';

import { askToKeep } from '../src/lib/keep-page.ts';
import { keepFiles, keepPhrases, keptSpoken, notKept, phrasesKept } from '../src/lib/keep-phrases.ts';
import { NUMBERS_SPOKEN } from '../src/lib/numbers/spoken.ts';
import { KEEP_PHRASES, KEPT_BUILD, SOUNDS } from '../src/lib/offline.ts';
import { ROUTE_SOUND_MB, routeFiles } from '../src/lib/route-files.ts';
import { SPOKEN } from '../src/lib/spoken.ts';

const SITE = 'https://nebokrai.app';
const kept = new Map<string, Response>();
const cache = {
	keys: async () => [...kept.keys()].map((path) => ({ url: SITE + path })),
	match: async (path: string) => kept.get(path),
	put: async (path: string, answer: Response) => void kept.set(path, answer),
	delete: async ({ url }: { url: string }) => kept.delete(new URL(url).pathname)
};
const page = { answer: undefined as Response | undefined };
const told: string[] = [];
const worker = Object.assign(new EventTarget(), { ready: Promise.resolve({ active: { postMessage: (message: string) => told.push(message) } }) });
const define = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true });
define('caches', { open: async () => cache, match: async () => page.answer });
define('navigator', { serviceWorker: worker });
define('fetch', async () => new Response('sound'));

const [line, lineFile] = Object.entries(SPOKEN)[0];
const [number, numberFile] = Object.entries(NUMBERS_SPOKEN)[0];

test('a page of phrases leaves the sound of the numbers, and clears away what no list names', async () => {
	kept.set(numberFile, new Response('')).set(`${SOUNDS}gone.mp3`, new Response(''));
	await keepPhrases([line, 'a line with no file']);
	assert.deepEqual([...kept.keys()].sort(), [lineFile, numberFile].sort());
	assert.deepEqual(await keptSpoken(), { [line]: lineFile, [number]: numberFile });
});

test('the numbers keep their own files', async () => {
	kept.clear();
	await keepPhrases([number], NUMBERS_SPOKEN);
	assert.deepEqual([...kept.keys()], [numberFile]);
});

test('only this build’s page counts as kept', async () => {
	assert.equal(await phrasesKept('new'), false);
	page.answer = new Response('', { headers: { [KEPT_BUILD]: 'old' } });
	assert.equal(await phrasesKept('new'), false);
	assert.equal(await phrasesKept('old'), true);
});

test('the service worker of a new release is asked again', async () => {
	await askToKeep(KEEP_PHRASES);
	told.length = 0;
	worker.dispatchEvent(new Event('controllerchange'));
	await new Promise((done) => setTimeout(done));
	assert.deepEqual(told, [KEEP_PHRASES]);
});

test('the sound of the whole move is fetched at once, and what came stays when the line fails', async () => {
	const files = routeFiles();
	kept.clear();
	kept.set(files[0], new Response(''));
	let left = await notKept(files);
	assert.equal(left.length, files.length - 1);
	let answers = 10;
	define('fetch', async () => {
		if (answers-- > 0) return new Response('sound');
		throw new TypeError('Failed to fetch');
	});
	let came = 0;
	assert.equal(await keepFiles(left, () => came++), false);
	assert.equal(came, 10);
	left = await notKept(files);
	assert.equal(left.length, files.length - 11);
	define('fetch', async () => new Response('sound'));
	assert.equal(await keepFiles(left, () => came++), true);
	assert.deepEqual(await notKept(files), []);
	// An error page is not a sound
	define('fetch', async () => new Response('', { status: 503 }));
	kept.clear();
	assert.equal(await keepFiles(files, () => came++), false);
	assert.equal(kept.size, 0);
});

test('the size on the button is the size of the files', () => {
	const bytes = routeFiles().reduce((sum, file) => sum + statSync(`static${file}`).size, 0);
	assert.equal((bytes / 1e6).toFixed(1), ROUTE_SOUND_MB.toFixed(1));
});
