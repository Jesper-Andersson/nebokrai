// What a visitor's settings are before they have chosen (src/lib/settings.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readSettings, settingsIn } from '../src/lib/settings.ts';

test('translations are blurred for a learner and plain for a Ukrainian reader, until either chooses', () => {
	const read = (cookies: Record<string, string>, lang: 'en' | 'uk' = 'en') => readSettings((name) => cookies[name], lang).blur;
	assert.equal(read({}), 'on');
	assert.equal(read({}, 'uk'), 'off');
	// A choice made in the settings holds in either language
	assert.equal(read({ blur: 'on' }, 'uk'), 'on');
	assert.equal(read({ blur: 'off' }), 'off');
	assert.equal(read({ blur: 'yes' }), 'on');
});

test('the settings are read from a page’s cookies as from a request’s', () => {
	const kept = settingsIn('theme=dark; other=a=b; kbd=phonetic', 'uk');
	assert.equal(kept.theme, 'dark');
	assert.equal(kept.layout, 'phonetic');
	assert.equal(kept.blur, 'off');
	assert.equal(settingsIn('', 'en').theme, 'system');
	assert.equal(settingsIn('', 'en').blur, 'on');
	assert.equal(settingsIn('blur=on', 'uk').blur, 'on');
});
