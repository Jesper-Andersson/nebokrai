// Asking the server with a time limit (src/lib/ask.ts).
import assert from 'node:assert/strict';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { ACCOUNT_HEADER, Refused, accountHeader, askJson, isForAccount, posting } from '../src/lib/ask.ts';

async function serving(listener: RequestListener, ask: (url: string) => Promise<void>) {
	const server = createServer(listener);
	await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
	try {
		await ask(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
	} finally {
		server.closeAllConnections();
		server.close();
	}
}

test('a good answer is read, and what was posted arrives', () =>
	serving((req, res) => {
		let body = '';
		req.on('data', (part) => (body += part));
		req.on('end', () => res.end(JSON.stringify({ method: req.method, type: req.headers['content-type'], body })));
	}, async (url) => {
		assert.deepEqual(await askJson(url, posting({ w: 'вода' })), {
			method: 'POST', type: 'application/json', body: '{"w":"вода"}'
		});
	}));

test('a refusal says its status', () =>
	serving((_, res) => void res.writeHead(503).end(), async (url) => {
		await assert.rejects(askJson(url), (error) => error instanceof Refused && error.status === 503);
	}));

test('a server that never answers is given up on', () =>
	serving(() => {}, async (url) => {
		await assert.rejects(askJson(url, {}, 50), { name: 'TimeoutError' });
	}));

test('so is an answer that stops half way', () =>
	serving((_, res) => void res.writeHead(200).write('{"gaps": ['), async (url) => {
		await assert.rejects(askJson(url, {}, 100), { name: 'TimeoutError' });
	}));

test('the caller can stop it, before or while it is on its way', () =>
	serving(() => {}, async (url) => {
		await assert.rejects(askJson(url, { signal: AbortSignal.abort() }), { name: 'AbortError' });
		const controller = new AbortController();
		const asked = askJson(url, { signal: controller.signal });
		controller.abort();
		await assert.rejects(asked, { name: 'AbortError' });
	}));

test('a page still open for one account does not write to another', () => {
	assert.deepEqual(accountHeader('olena'), { [ACCOUNT_HEADER]: 'olena' });
	assert.deepEqual(accountHeader(null), {});
	assert.ok(isForAccount('olena', 'olena'));
	assert.ok(!isForAccount('olena', 'taras'));
	assert.ok(isForAccount(null, 'taras')); // the extension names no account
});
