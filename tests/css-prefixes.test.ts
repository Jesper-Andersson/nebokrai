// The build adds the prefixes older browsers need. Where a file wrote
// `backdrop-filter` and then its -webkit- twin, the build kept only the twin,
// which Chrome and Firefox do not know: the page's words showed sharp through
// the bar at the top, while `npm run dev` looked right.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

test('backdrop-filter is written without its prefix, which the build adds', () => {
	const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => /\.(css|svelte)$/.test(name));
	assert.ok(files.includes('app.css'));
	const prefixed = files.filter((name) => readFileSync(join('src', name), 'utf8').includes('-webkit-backdrop-filter'));
	assert.deepEqual(prefixed, []);
});
