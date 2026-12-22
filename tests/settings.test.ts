// What a visitor's settings are before they have chosen (src/lib/settings.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readSettings } from '../src/lib/settings.ts';

test('translations are blurred for a learner and plain for a Ukrainian reader, until either chooses', () => {
	const read = (cookies: Record<string, string>, lang: 'en' | 'uk' = 'en') => readSettings((name) => cookies[name], lang).blur;
	assert.equal(read({}), 'on');
	assert.equal(read({}, 'uk'), 'off');
	// A choice made in the settings holds in either language
	assert.equal(read({ blur: 'on' }, 'uk'), 'on');
	assert.equal(read({ blur: 'off' }), 'off');
	assert.equal(read({ blur: 'yes' }), 'on');
});
