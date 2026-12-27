// The privacy page says that the site does not store a visitor's IP address.
// Cloudflare's record of each request can hold it, so that record stays off.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('Cloudflare keeps no record of each request to the site', () => {
	const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
	assert.match(config, /"observability":.*"invocation_logs": false/);
});
