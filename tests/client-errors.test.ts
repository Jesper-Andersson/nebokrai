// What is counted of an error in a visitor's browser (src/lib/client-errors.ts),
// and that nothing else about them gets through, in the page or on the server.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_SENT, countedError, errorCounter, type CountedError } from '../src/lib/client-errors.ts';
import { errorKey, recordError, statsReport } from '../src/lib/server/stats.ts';
import { openMemoryStats } from './local-db.ts';

const AT = 'https://nebokrai.app/_app/immutable/chunks/BJuSivRJ.js:2:1782';

function failing(error: Error, stack: string): Error {
	error.stack = stack;
	return error;
}

test('an error is its kind, its place and the part of the site, without its message or the word', () => {
	const message = 'мій секрет is not valid';
	const chrome = failing(new TypeError(message), `TypeError: ${message}\n    at fu (${AT})\n    at x (https://nebokrai.app/_app/immutable/nodes/3.abc.js:1:2)`);
	const expected = { name: 'TypeError', place: 'chunks/BJuSivRJ.js:2:1782', section: '/word' };
	assert.deepEqual(countedError(chrome, '/word/voda'), expected);
	// Firefox and Safari write a stack without the message, and as fu@address
	assert.deepEqual(countedError(failing(new TypeError(message), `fu@${AT}\n@https://nebokrai.app/x:1:1`), '/word/voda'), expected);
	const own = failing(new Error(message), `at ${AT}`);
	own.name = message;
	assert.equal(countedError(own, '/')?.name, 'Error');
	assert.equal(countedError(own, '/')?.section, '/');
});

test('what is not the site’s own script is not counted', () => {
	assert.equal(countedError(failing(new Error('x'), 'at f (chrome-extension://abc/content.js:1:1)'), '/'), null);
	assert.equal(countedError(failing(new Error('x'), 'at f (https://nebokrai.app/word/voda:1:1)'), '/'), null);
	for (const thrown of [null, undefined, 'мій секрет', 7, {}]) assert.equal(countedError(thrown, '/'), null);
});

test('one document sends each error once, and only so many', () => {
	const sent: CountedError[] = [];
	const count = errorCounter((error) => sent.push(error));
	const error = (line: number) => failing(new Error('x'), `at ${AT.replace(':2:', `:${line}:`)}`);
	for (let i = 0; i < 20; i++) count(error(1), '/');
	assert.equal(sent.length, 1);
	for (let i = 2; i < 20; i++) count(error(i), '/');
	assert.equal(sent.length, MAX_SENT);
});

test('the server keeps an error only in the shape the page sends', async () => {
	const place = 'chunks/BJuSivRJ.js:2:1782';
	assert.equal(errorKey('TypeError', '/read', place), `TypeError /read ${place}`);
	assert.equal(errorKey('TypeError', '/', place), `TypeError / ${place}`);
	assert.equal(errorKey('TypeError', '/word/voda', place), `TypeError (other) ${place}`);
	assert.equal(errorKey('TypeError', '/secret', place), `TypeError (other) ${place}`);
	assert.equal(errorKey('мій секрет', '/read', place), null);
	assert.equal(errorKey('TypeError', '/read', 'https://example.com/a.js:1:1'), null);
	assert.equal(errorKey('TypeError', '/read', undefined), null);

	const db = openMemoryStats();
	const now = Date.UTC(2026, 11, 22, 12);
	for (let i = 0; i < 3; i++) await recordError(db, errorKey('TypeError', '/read', place)!, now);
	await recordError(db, errorKey('Error', '/word', place)!, now);
	const report = await statsReport(db, now);
	assert.deepEqual(report.errors, [
		{ key: `TypeError /read ${place}`, count: 3 },
		{ key: `Error /word ${place}`, count: 1 }
	]);
	// No visitor is counted with an error
	assert.equal(report.days.at(-1)!.visitors, 0);
});
