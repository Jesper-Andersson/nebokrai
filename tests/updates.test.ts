// The entries on /updates (src/lib/updates/, one file each). Needs no database, so it
// also runs in CI.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { BODY_MAX, KINDS, TITLE_MAX, byMonth, fromFiles, hasUnseen, latestId } from '../src/lib/updates.ts';

const folder = new URL('../src/lib/updates/', import.meta.url);
const names = readdirSync(folder);
const files = Object.fromEntries(names.map((name) => [name, JSON.parse(readFileSync(new URL(name, folder), 'utf8'))]));
// What updates-list.ts gives the site, read here without Vite
const UPDATES = fromFiles(files);

const entry = (id: string, kind: 'new' | 'fixes' = 'new') => ({ id, date: id.slice(0, 10), time: '10:00', kind, body: { en: '.', uk: '.' } });

test('the folder holds entries and nothing else', () => {
	for (const name of names) {
		// A name without a date or .json would be left out or sorted wrongly without a word
		assert.match(name, /^\d{4}-\d{2}-\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.json$/, `${name}: a date, a short name and .json`);
		const known = ['time', 'kind', 'title', 'body', 'href'];
		assert.deepEqual(Object.keys(files[name]).filter((key) => !known.includes(key)), [], `${name}: unknown keys`);
	}
});

test('every update is complete', () => {
	// A day of slack: an entry dated today here may be read by CI in an earlier time zone
	const latestDay = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

	for (const u of UPDATES) {
		assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/, `${u.id}: date is a day`);
		assert.ok(!Number.isNaN(Date.parse(u.date)), `${u.id}: date is a real day`);
		assert.ok(u.date <= latestDay, `${u.id}: dated in the future`);

		assert.match(u.time, /^([01]\d|2[0-3]):[0-5]\d$/, `${u.id}: time is HH:MM`);

		assert.ok(KINDS.includes(u.kind), `${u.id}: kind ${u.kind}`);
		// Small fixes take their heading from the interface strings; everything else names itself
		assert.equal(Boolean(u.title), u.kind !== 'fixes', `${u.id}: a title unless it is a small fix`);

		if (u.title) {
			for (const text of [u.title.en, u.title.uk]) {
				assert.ok(text.trim(), `${u.id}: a title in both languages`);
				assert.ok(text.length <= TITLE_MAX, `${u.id}: a title of ${text.length} characters, over ${TITLE_MAX}`);
				assert.doesNotMatch(text, /\.$/, `${u.id}: a title has no full stop`);
				assert.doesNotMatch(text, /#\d+/, `${u.id}: no pull request numbers`);
			}
			assert.match(u.title.uk, /[а-яіїєґ]/i, `${u.id}: the Ukrainian title is in Ukrainian`);
		}

		for (const text of [u.body.en, u.body.uk]) {
			assert.ok(text.trim(), `${u.id}: a body in both languages`);
			assert.ok(text.length <= BODY_MAX, `${u.id}: a body of ${text.length} characters, over ${BODY_MAX}`);
			assert.match(text, /\.$/, `${u.id}: the body ends with a full stop`);
			assert.doesNotMatch(text, /#\d+/, `${u.id}: no pull request numbers`);
		}
		assert.match(u.body.uk, /[а-яіїєґ]/i, `${u.id}: the Ukrainian body is in Ukrainian`);

		if (u.href !== undefined) {
			assert.match(u.href, /^\/[a-z0-9/-]*$/, `${u.id}: href is a path on this site`);
			const route = new URL(`../src/routes${u.href}/+page.svelte`, import.meta.url);
			assert.ok(existsSync(route), `${u.id}: no page at ${u.href}`);
			// The link is named after its page (routes/updates/+page.svelte)
			for (const lang of ['en', 'uk'] as const) {
				const titles: Record<string, string> = messagesFor(lang).pageTitle;
				assert.ok(titles[u.href.slice(1)], `${u.id}: ${lang} has no page title for ${u.href}`);
			}
		}
	}
});

test('newest first: by day, then by time', () => {
	const at = (time: string) => ({ time, kind: 'new' as const, body: { en: '.', uk: '.' } });
	const list = fromFiles({
		'./updates/2026-12-01-z.json': at('23:00'),
		'./updates/2026-12-02-a.json': at('09:30'),
		'./updates/2026-12-02-c.json': at('08:00'),
		'./updates/2026-12-02-b.json': at('14:05')
	});
	assert.deepEqual(list.map((u) => u.id), ['2026-12-02-b', '2026-12-02-a', '2026-12-02-c', '2026-12-01-z']);
	assert.equal(list[0].date, '2026-12-02');
});

test('grouping by month, with the small fixes together', () => {
	const list = [
		entry('2026-12-02-b'),
		entry('2026-12-02-small', 'fixes'),
		entry('2026-12-01-a'),
		entry('2026-12-01-smaller', 'fixes'),
		entry('2026-11-30-z')
	];
	assert.deepEqual(
		byMonth(list).map((g) => [g.month, g.items.length, g.fixes.length]),
		[['2026-12', 2, 2], ['2026-11', 1, 0]]
	);
	assert.equal(byMonth(UPDATES).reduce((n, g) => n + g.items.length + g.fixes.length, 0), names.length);
});

test('what counts as unseen', () => {
	const list = [entry('2026-12-02-b'), entry('2026-12-02-z'), entry('2026-11-30-a')];
	assert.equal(latestId(list), '2026-12-02-b');
	// A first visit: nothing to catch up on
	assert.equal(hasUnseen('', list), false);
	assert.equal(hasUnseen('2026-12-02-b', list), false);
	// Same day, and later in the alphabet, yet older: position decides
	assert.equal(hasUnseen('2026-12-02-z', list), true);
	assert.equal(hasUnseen('2026-11-30-a', list), true);
	// An id that has left the list falls back to its date
	assert.equal(hasUnseen('2026-11-01-gone', list), true);
	assert.equal(hasUnseen('2026-12-02-gone', list), false);
	assert.equal(hasUnseen('nonsense', list), false);
	assert.equal(hasUnseen('2026-12-02-b', []), false);
	// A small fix is not news
	const fixed = [entry('2026-12-03-small', 'fixes'), ...list];
	assert.equal(latestId(fixed), '2026-12-02-b');
	assert.equal(hasUnseen('2026-12-02-b', fixed), false);
});
