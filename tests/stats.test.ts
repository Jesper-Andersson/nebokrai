// Visitor and search counting (src/lib/server/stats.ts), against an
// in-memory database. Needs no dictionary data.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';

import {
	DIRECT, MAX_KEYS_A_DAY, browserLanguage, recordFinished, OTHER, PAGE_DAYS, addDays, countedPath, countedQuery, countedReferrer, deviceOf, ownerIds,
	isSurge, people, recordEngaged, recordSearch, recordView, sectionOf, skipCounting, statsDay, statsReport, type Statement,
	type StatsDb, type Visit
} from '../src/lib/server/stats.ts';
import { NOT_FOUND, readablePath, shownCount, surgeSpans } from '../src/lib/stats-sections.ts';
import { openMemoryStats } from './local-db.ts';

const DAY = 24 * 60 * 60 * 1000;
// 2026-11-14 12:00 in Kyiv (UTC+2 in winter)
const T0 = Date.UTC(2026, 10, 14, 10);
const firefox = (ip: string, now = T0, signedIn = false): Visit =>
	({ ip, userAgent: 'Mozilla/5.0 Firefox/140.0', signedIn, now });

/**
 * A database as it was before engaged counting: the days before `day` lose
 * their engaged rows, which every count now makes.
 */
const engagedFrom = (db: StatsDb, day: number) => db.run('DELETE FROM engaged_daily WHERE day < ?', [statsDay(day)]);

test('a day is Kyiv’s date', () => {
	assert.equal(statsDay(T0), '2026-11-14');
	// 23:30 UTC is already the next day in Kyiv
	assert.equal(statsDay(Date.UTC(2026, 10, 14, 23, 30)), '2026-11-15');
});

test('a second page view is not a second visitor', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1'));
	await recordView(db, '/word/voda', firefox('1.1.1.1'));
	await recordView(db, '/word/voda', firefox('2.2.2.2'));
	const [today] = (await statsReport(db, T0, 1)).days;
	assert.equal(today.views, 3);
	assert.equal(today.visitors, 2);
	assert.equal(today.signed_in_visitors, 0);
	assert.deepEqual((await statsReport(db, T0)).pages, [{ key: '/word/voda', count: 2 }, { key: '/', count: 1 }]);
});

test('signing in during the day makes the same visitor a signed-in one', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1'));
	await recordView(db, '/saved', firefox('1.1.1.1', T0, true));
	await recordView(db, '/saved', firefox('1.1.1.1', T0, true));
	const [today] = (await statsReport(db, T0, 1)).days;
	assert.equal(today.visitors, 1);
	assert.equal(today.signed_in_visitors, 1);
});

test('the next day the salt and the visitors are gone, and the totals stay', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1'));
	const [{ hash: before }] = await db.all<{ hash: string }>('SELECT hash FROM visitors');
	await recordView(db, '/', firefox('1.1.1.1', T0 + DAY));
	const rows = await db.all<{ day: string; hash: string }>('SELECT day, hash FROM visitors');
	assert.deepEqual(rows.map((row) => row.day), ['2026-11-15']);
	assert.notEqual(rows[0].hash, before); // a new salt: the visitor cannot be followed across days
	assert.deepEqual(await db.all('SELECT day FROM salts'), [{ day: '2026-11-15' }]);
	const days = (await statsReport(db, T0 + DAY, 2)).days;
	assert.deepEqual(days.map((d) => [d.day, d.visitors]), [['2026-11-14', 1], ['2026-11-15', 1]]);
});

test('the report fills days without visits with zeros', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1'));
	const { days } = await statsReport(db, T0 + 2 * DAY, 3);
	assert.deepEqual(days.map((d) => [d.day, d.views]), [['2026-11-14', 1], ['2026-11-15', 0], ['2026-11-16', 0]]);
});

test('searches count once per visitor, and show only when two visitors made them', async () => {
	const db = openMemoryStats();
	await recordSearch(db, 'Вода́', 5, firefox('1.1.1.1'));
	await recordSearch(db, 'вода', 5, firefox('1.1.1.1'));
	await recordSearch(db, 'кава', 3, firefox('1.1.1.1'));
	await recordSearch(db, ' вода ', 5, firefox('2.2.2.2'));
	await recordSearch(db, 'ґудзик', 0, firefox('1.1.1.1'));
	await recordSearch(db, 'ґудзик', 0, firefox('3.3.3.3'));
	const report = await statsReport(db, T0);
	assert.deepEqual(report.searches, [
		{ key: 'вода', count: 3, visitors: 2 },
		{ key: 'ґудзик', count: 2, visitors: 2 }
	]);
	assert.deepEqual(report.missing, [{ key: 'ґудзик', count: 2, visitors: 2 }]);
	const today = report.days.at(-1)!;
	assert.equal(today.searches, 6);
	assert.equal(today.empty_searches, 2);
	assert.equal(today.visitors, 3);
});

test('a long search is counted but its text is not kept', async () => {
	const db = openMemoryStats();
	const sentence = 'Мене звати Олена, я живу в Києві на вулиці Хрещатик';
	await recordSearch(db, sentence, 0, firefox('1.1.1.1'));
	assert.equal((await statsReport(db, T0, 1)).days[0].searches, 1);
	assert.deepEqual(await db.all('SELECT * FROM searches'), []);
	assert.deepEqual(await db.all('SELECT * FROM search_visitors'), []);
});

test('search words are dropped after 90 days, day totals are kept', async () => {
	const db = openMemoryStats();
	await recordSearch(db, 'вода', 1, firefox('1.1.1.1'));
	await recordView(db, '/', firefox('1.1.1.1', T0 + 91 * DAY));
	assert.deepEqual(await db.all('SELECT * FROM searches'), []);
	assert.deepEqual((await db.all<{ day: string }>('SELECT day FROM daily ORDER BY day')).map((r) => r.day),
		['2026-11-14', '2027-02-13']);
});

test('paths are counted by the site’s own sections only', () => {
	assert.equal(countedPath('/'), '/');
	assert.equal(countedPath('/word/voda'), '/word/voda');
	assert.equal(countedPath('/word/voda/'), '/word/voda');
	assert.equal(countedPath('/word/%D0%B2'), '/word/%D0%B2');
	assert.equal(countedPath('/words/a?x=1'), '/words/a');
	assert.equal(countedPath('/learn'), '/learn');
	assert.equal(countedPath('/wp-admin'), OTHER);
	assert.equal(countedPath('/word/a/b'), OTHER);
	assert.equal(countedPath('/word/<script>'), OTHER);
	assert.equal(countedPath('http://x.example/'), OTHER);
	assert.equal(countedPath('/import'), '/import');
	assert.equal(countedPath('/placement'), '/placement');
	assert.equal(countedPath('/read/kazka'), '/read/kazka');
});

// /updates and /extension stood with the mistyped addresses until 2026-12-25
test('every page a visitor can open is counted by its name', () => {
	const PRIVATE = new Set(['dev', 'login', 'logout', 'stats', 'suggestions', 'word']);
	const pages = readdirSync('src/routes', { withFileTypes: true })
		.filter((entry) => entry.isDirectory() && !PRIVATE.has(entry.name)
			&& readdirSync(`src/routes/${entry.name}`, { recursive: true }).some((file) => String(file).endsWith('+page.svelte')))
		.map((entry) => entry.name);
	assert.ok(pages.includes('updates') && pages.length > 30);
	for (const page of pages) assert.equal(countedPath(`/${page}`), `/${page}`);
});

test('a page of a list is counted as its list', () => {
	assert.equal(countedPath('/words/%D0%B0/2'), '/words/%D0%B0');
	assert.equal(countedPath('/words/%D0%B0/x'), OTHER);
	assert.equal(countedPath('/common-words/7'), '/common-words');
	assert.equal(countedPath('/common-words'), '/common-words');
	assert.equal(countedPath('/about/2'), '/about/2');
});

test('an address that cannot be decoded is not kept, and never breaks the page that lists it', () => {
	assert.equal(countedPath('/word/%zz'), OTHER);
	assert.equal(countedPath('/word/%E0%A4%A'), OTHER);
	assert.equal(readablePath('/words/%D0%B0'), '/words/а');
	assert.equal(readablePath('/word/%zz'), '/word/%zz');
});

test('pages that do not exist are counted together', async () => {
	const db = openMemoryStats();
	assert.equal(countedPath(NOT_FOUND), NOT_FOUND);
	assert.equal(sectionOf(NOT_FOUND), 'other');
	await recordView(db, NOT_FOUND, firefox('1.1.1.1'));
	await recordView(db, NOT_FOUND, firefox('2.2.2.2'));
	assert.deepEqual((await statsReport(db, T0)).pages, [{ key: NOT_FOUND, count: 2 }]);
});

test('the average is over whole days since counting began, not over the period', async () => {
	const db = openMemoryStats();
	assert.equal((await statsReport(db, T0)).visitorsADay, 0);
	// The first day: today is all there is, so it is the average
	await recordView(db, '/', firefox('1.1.1.1'));
	await recordView(db, '/', firefox('2.2.2.2'));
	assert.equal((await statsReport(db, T0)).visitorsADay, 2);
	// Two days later: 2 and 4 visitors on the whole days, today's 1 is left out
	for (const ip of ['1.1.1.1', '2.2.2.2', '3.3.3.3', '4.4.4.4']) await recordView(db, '/', firefox(ip, T0 + DAY));
	await recordView(db, '/', firefox('1.1.1.1', T0 + 2 * DAY));
	await engagedFrom(db, T0 + 3 * DAY); // plain counts: none of these pages was used
	const report = await statsReport(db, T0 + 2 * DAY, 30);
	assert.equal(report.days.length, 30);
	assert.equal(report.visitorsADay, 3);
	// A period shorter than the history averages its own whole days: yesterday's 4
	assert.equal((await statsReport(db, T0 + 2 * DAY, 2)).visitorsADay, 4);
});

test('old rows are cleared once a day, when the day’s salt is made', async () => {
	const db = openMemoryStats();
	const deletes: string[] = [];
	const counting: StatsDb = {
		all: db.all,
		async run(sql, params) {
			if (sql.startsWith('DELETE')) deletes.push(sql);
			await db.run(sql, params);
		}
	};
	await recordView(counting, '/', firefox('1.1.1.1'));
	const first = deletes.length;
	assert.ok(first > 0);
	await recordView(counting, '/', firefox('2.2.2.2'));
	await recordSearch(counting, 'вода', 1, firefox('2.2.2.2'));
	assert.equal(deletes.length, first);
	await recordView(counting, '/', firefox('1.1.1.1', T0 + DAY));
	assert.equal(deletes.length, 2 * first);
});

test('a database that takes several statements at once gets a view in three trips', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('9.9.9.9')); // the day's salt is made
	let trips = 0;
	const batching: StatsDb = {
		async all(sql, params) {
			trips += 1;
			return db.all(sql, params);
		},
		async run(sql, params) {
			trips += 1;
			await db.run(sql, params);
		},
		async batch(statements: Statement[]) {
			trips += 1;
			const out = [];
			for (const [sql, params] of statements) out.push(await db.all(sql, params));
			return out;
		}
	};
	await recordView(batching, '/saved', firefox('1.1.1.1'));
	await recordView(batching, '/saved', firefox('1.1.1.1', T0, true));
	// A person's view counts the engaged visitor in the same trips
	await recordView(batching, '/saved', firefox('1.1.1.1', T0, true), { referrer: DIRECT });
	assert.equal(trips, 9);
	const today = (await statsReport(db, T0, 1)).days[0];
	assert.deepEqual([today.views, today.visitors, today.signed_in_visitors], [4, 2, 1]);
});

test('the owner’s account ids are read from a comma-separated secret', () => {
	assert.deepEqual(ownerIds(' a1, b2 ,,'), ['a1', 'b2']);
	assert.deepEqual(ownerIds(undefined), []);
});

test('a search is counted as one word however it is typed', () => {
	assert.equal(countedQuery('  Во́да   ДЕНЬ '), 'вода день');
	assert.equal(countedQuery('Її'), 'її'); // ї survives, unlike a stress mark
});

test('programs and browsers that ask not to be followed are not counted', () => {
	const headers = (h: Record<string, string>) => ({ get: (name: string) => h[name] ?? null });
	const browser = 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0';
	assert.equal(skipCounting(headers({ 'user-agent': browser })), false);
	assert.equal(skipCounting(headers({})), true);
	assert.equal(skipCounting(headers({ 'user-agent': 'Googlebot/2.1' })), true);
	assert.equal(skipCounting(headers({ 'user-agent': 'Mozilla/5.0 HeadlessChrome/140' })), true);
	assert.equal(skipCounting(headers({ 'user-agent': browser, dnt: '1' })), true);
	assert.equal(skipCounting(headers({ 'user-agent': browser, 'sec-gpc': '1' })), true);
});

test('the report sums pages into parts of the site, and its calendar starts on a Monday', async () => {
	const db = openMemoryStats();
	for (const path of ['/', '/word/voda', '/word/kava', '/words/a', '/learn', '/grammar', '/saved', '/wp-admin']) {
		await recordView(db, path, firefox('1.1.1.1'));
	}
	const report = await statsReport(db, T0, 7);
	assert.deepEqual(report.sections, { words: 3, search: 1, learn: 2, saved: 1, other: 1 });
	assert.equal(report.days.length, 7);
	// 2026-11-14 is a Saturday: 12 whole weeks and this one up to Saturday
	assert.equal(report.calendar.length, 12 * 7 + 6);
	assert.equal(report.calendar[0].day, '2026-08-17');
	assert.equal(new Date(`${report.calendar[0].day}T12:00:00Z`).getUTCDay(), 1);
	assert.equal(report.calendar.at(-1)!.visitors, 1);
});

test('days are counted by the calendar across a clock change', () => {
	assert.equal(addDays('2026-10-26', -1), '2026-10-25'); // Kyiv moved its clock on the 25th
	assert.equal(addDays('2026-03-01', -1), '2026-02-28');
	assert.equal(sectionOf('/word'), 'words');
	assert.equal(sectionOf('/practice'), 'learn');
});

const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const breakdowns = (db: StatsDb) =>
	db.all<{ kind: string; key: string; count: number }>('SELECT kind, key, count FROM breakdowns ORDER BY kind, key');

test('a visitor’s country, device and referring site are counted once a day, at their first engaged hit', async () => {
	const db = openMemoryStats();
	const reader = { ...firefox('1.1.1.1'), country: 'SE' };
	await recordView(db, '/', reader);
	assert.deepEqual(await breakdowns(db), []); // a page opened is not yet a person
	await recordEngaged(db, '/', reader, { referrer: 'google.com' });
	// A later page, a reload used again, and a search: none counts the visitor twice
	await recordView(db, '/word/voda', reader, { referrer: 'google.com' });
	await recordEngaged(db, '/', reader, { referrer: 'google.com' });
	await recordSearch(db, 'вода', 5, reader);
	const other = { ip: '2.2.2.2', userAgent: phone, signedIn: false, now: T0, country: 'UA' };
	await recordView(db, '/word/voda', other, { referrer: DIRECT });
	// A visitor who never shows themselves adds nothing here
	await recordView(db, '/', { ...firefox('3.3.3.3'), country: 'PK' });
	assert.deepEqual(await breakdowns(db), [
		{ kind: 'country', key: 'SE', count: 1 },
		{ kind: 'country', key: 'UA', count: 1 },
		{ kind: 'device', key: 'desktop', count: 1 },
		{ kind: 'device', key: 'phone', count: 1 },
		{ kind: 'referrer', key: DIRECT, count: 1 },
		{ kind: 'referrer', key: 'google.com', count: 1 }
	]);
});

test('without a country or a referring site only the device is counted', async () => {
	const db = openMemoryStats();
	await recordEngaged(db, '/', firefox('1.1.1.1'));
	await recordEngaged(db, '/', { ...firefox('2.2.2.2'), country: 'T1' }); // Cloudflare's code for Tor
	await recordEngaged(db, '/', { ...firefox('3.3.3.3'), country: 'XX' }, { referrer: null }); // and for "unknown"
	assert.deepEqual(await breakdowns(db), [{ kind: 'device', key: 'desktop', count: 3 }]);
});

test('a phone is told from a desktop by its user agent', () => {
	assert.equal(deviceOf(phone), 'phone');
	assert.equal(deviceOf('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'), 'phone');
	assert.equal(deviceOf('Mozilla/5.0 (Android 15; Mobile; rv:140.0) Gecko/140.0 Firefox/140.0'), 'phone');
	assert.equal(deviceOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36'), 'desktop');
	// A tablet reads like a desktop: an iPad says it is a Mac
	assert.equal(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15'), 'desktop');
});

test('a referring site is kept as a host name, and the site itself is a direct visit', () => {
	assert.equal(countedReferrer('google.com', 'nebokrai.app'), 'google.com');
	assert.equal(countedReferrer('www.reddit.com', 'nebokrai.app'), 'reddit.com');
	assert.equal(countedReferrer('uk.wikipedia.org', 'nebokrai.app'), 'uk.wikipedia.org');
	assert.equal(countedReferrer('xn--80aaxitdbjk.xn--j1amh', 'nebokrai.app'), 'xn--80aaxitdbjk.xn--j1amh');
	assert.equal(countedReferrer('', 'nebokrai.app'), DIRECT);
	assert.equal(countedReferrer('nebokrai.app', 'nebokrai.app'), DIRECT);
	assert.equal(countedReferrer('www.nebokrai.app', 'nebokrai.app'), DIRECT);
	// Not a first page (nothing sent), or not a host name: nothing to count
	assert.equal(countedReferrer(undefined, 'nebokrai.app'), null);
	assert.equal(countedReferrer(5, 'nebokrai.app'), null);
	assert.equal(countedReferrer('https://google.com/search?q=вода', 'nebokrai.app'), null);
	assert.equal(countedReferrer('Google.com', 'nebokrai.app'), null);
	assert.equal(countedReferrer('localhost', 'nebokrai.app'), null);
	assert.equal(countedReferrer(`${'a'.repeat(100)}.com`, 'nebokrai.app'), null);
});

test('referring sites past the day’s limit are counted together', async () => {
	const db = openMemoryStats();
	for (let i = 0; i < MAX_KEYS_A_DAY + 3; i++) {
		await recordEngaged(db, '/', firefox(`10.0.${i >> 8}.${i & 255}`), { referrer: `site${i}.example` });
	}
	// One already in the table is still counted under its own name
	await recordEngaged(db, '/', firefox('9.9.9.9'), { referrer: 'site0.example' });
	const rows = await db.all<{ key: string; count: number }>(
		`SELECT key, count FROM breakdowns WHERE kind = 'referrer' AND (count > 1 OR key = ?) ORDER BY key`, [OTHER]);
	assert.deepEqual(rows, [{ key: OTHER, count: 3 }, { key: 'site0.example', count: 2 }]);
	const [{ n }] = await db.all<{ n: number }>(`SELECT count(*) AS n FROM breakdowns WHERE kind = 'referrer'`);
	assert.equal(n, MAX_KEYS_A_DAY + 1);
});

test('a search with no results but a guess is not a search that found nothing', async () => {
	const db = openMemoryStats();
	await recordSearch(db, 'вада', 0, firefox('1.1.1.1'), 3);
	await recordSearch(db, 'вада', 0, firefox('2.2.2.2'), 3);
	await recordSearch(db, 'ґудзик', 0, firefox('1.1.1.1'), 0);
	await recordSearch(db, 'ґудзик', 0, firefox('2.2.2.2'));
	await recordSearch(db, 'вода', 5, firefox('1.1.1.1'), 2); // results: the guesses beside them do not matter
	const report = await statsReport(db, T0);
	assert.deepEqual(report.missing, [{ key: 'ґудзик', count: 2, visitors: 2 }]);
	const today = report.days.at(-1)!;
	assert.equal(today.searches, 5);
	assert.equal(today.empty_searches, 2);
	assert.deepEqual(report.breakdowns.search, [{ key: 'guessed', count: 2 }]);
});

test('the report sums the breakdowns over its period, the largest first', async () => {
	const db = openMemoryStats();
	const from = (ip: string, country: string, now = T0): Visit => ({ ...firefox(ip, now), country });
	await recordEngaged(db, '/', from('1.1.1.1', 'UA', T0 - 40 * DAY), { referrer: 'old.example' }); // before the period
	await recordEngaged(db, '/', from('1.1.1.1', 'UA', T0 - DAY), { referrer: 'google.com' });
	await recordEngaged(db, '/', from('1.1.1.1', 'UA'), { referrer: 'google.com' });
	await recordEngaged(db, '/', from('2.2.2.2', 'SE'), { referrer: DIRECT });
	await recordView(db, '/', { ...from('3.3.3.3', 'UA'), userAgent: phone }, { referrer: 'google.com' });
	const report = await statsReport(db, T0, 30, 2);
	assert.deepEqual(report.breakdowns, {
		referrer: [{ key: 'google.com', count: 3 }, { key: DIRECT, count: 1 }],
		country: [{ key: 'UA', count: 3 }, { key: 'SE', count: 1 }],
		device: [{ key: 'desktop', count: 3 }, { key: 'phone', count: 1 }],
		search: []
	});
	// `top` keys of a kind, not of all kinds together
	assert.equal((await statsReport(db, T0, 30, 1)).breakdowns.country.length, 1);
});

test('breakdowns are kept as long as page counts', async () => {
	const db = openMemoryStats();
	await recordEngaged(db, '/', firefox('1.1.1.1'));
	await recordEngaged(db, '/', firefox('1.1.1.1', T0 + PAGE_DAYS * DAY));
	assert.equal((await db.all('SELECT DISTINCT day FROM breakdowns')).length, 2);
	const later = T0 + (2 * PAGE_DAYS + 2) * DAY;
	await recordEngaged(db, '/', firefox('1.1.1.1', later));
	assert.deepEqual(await db.all('SELECT DISTINCT day FROM breakdowns'), [{ day: statsDay(later) }]);
});

test('an engaged page counts its visitor once a day, and engaged counts begin the day after they began', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1', T0 - 2 * DAY));
	await engagedFrom(db, T0 - DAY);
	await recordView(db, '/', firefox('1.1.1.1', T0 - DAY)); // the day the site's script went out
	await recordView(db, '/', firefox('1.1.1.1'));
	await recordEngaged(db, '/', firefox('1.1.1.1'));
	await recordView(db, '/word/voda', firefox('1.1.1.1'), {}); // a later page: a person's at once
	await recordEngaged(db, '/word/voda', firefox('1.1.1.1')); // not the same page twice, but still one visitor
	await recordView(db, '/', firefox('2.2.2.2')); // opened and left
	const [before, began, today] = (await statsReport(db, T0, 3)).days;
	assert.equal(before.engaged_visitors, null);
	assert.equal(began.engaged_visitors, null); // it also holds visits from before the script
	assert.equal(today.visitors, 2);
	assert.equal(today.views, 3);
	assert.equal(today.engaged_visitors, 1);
	assert.equal(today.engaged_views, 3);
	assert.equal(today.engaged_searches, 0);
});

test('a day of only programs has no engaged visitors, not the plain count', async () => {
	const db = openMemoryStats();
	await recordEngaged(db, '/', firefox('1.1.1.1', T0 - 2 * DAY));
	for (let i = 0; i < 5; i++) await recordView(db, '/word/x', firefox(`9.9.9.${i}`, T0 - DAY));
	await recordView(db, '/', firefox('1.1.1.1'));
	const report = await statsReport(db, T0, 3);
	const [, bots, today] = report.days;
	assert.deepEqual([bots.visitors, bots.engaged_visitors, bots.engaged_views], [5, 0, 0]);
	assert.equal(shownCount(bots, 'visitors'), 0);
	// A day with no row at all, after engaged counting began, is nought too
	assert.equal((await statsReport(db, T0 + DAY, 1)).days[0].engaged_visitors, 0);
	assert.equal(today.engaged_visitors, 0);
});

test('the engaged visitors are cleared with the day’s salt', async () => {
	const db = openMemoryStats();
	await recordEngaged(db, '/', firefox('1.1.1.1'));
	await recordEngaged(db, '/', firefox('1.1.1.1', T0 + DAY));
	assert.deepEqual(await db.all('SELECT day FROM engaged_hashes'), [{ day: statsDay(T0 + DAY) }]);
	const [, day] = (await statsReport(db, T0 + DAY, 2)).days;
	assert.equal(day.engaged_visitors, 1);
});

test('an engaged visitor who signs in later in the day is an engaged signed-in visitor, once', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('1.1.1.1', T0 - DAY)); // engaged counting begins
	await recordEngaged(db, '/', firefox('1.1.1.1'));
	await recordView(db, '/saved', firefox('1.1.1.1', T0, true), {});
	await recordView(db, '/saved', firefox('1.1.1.1', T0, true), {});
	// Signed in first and engaged after, signed out by then: still a signed-in visitor
	await recordView(db, '/', firefox('2.2.2.2', T0, true));
	await recordEngaged(db, '/', firefox('2.2.2.2'));
	// Signed in, never engaged: counted among all visitors only
	await recordView(db, '/', firefox('3.3.3.3', T0, true));
	const today = (await statsReport(db, T0, 1)).days[0];
	assert.deepEqual([today.signed_in_visitors, today.engaged_signed_in_visitors], [3, 2]);
	assert.deepEqual([today.visitors, today.engaged_visitors], [3, 2]);
});

test('a search made where no person showed themselves is counted, but its words are not kept', async () => {
	const db = openMemoryStats();
	await recordView(db, '/', firefox('9.9.9.9', T0 - 40 * DAY)); // engaged counting begins
	for (const ip of ['1.1.1.1', '2.2.2.2']) await recordSearch(db, 'вода', 5, firefox(ip), 0, false);
	for (const ip of ['1.1.1.1', '2.2.2.2']) await recordSearch(db, 'кава', 5, firefox(ip), 0, true);
	await recordSearch(db, 'ґудзик', 0, firefox('1.1.1.1'), 0, true);
	await recordSearch(db, 'вада', 0, firefox('1.1.1.1'), 2, true);
	await recordSearch(db, 'вада', 0, firefox('3.3.3.3'), 2, false);
	const report = await statsReport(db, T0);
	assert.deepEqual(report.searches.map((row) => row.key), ['кава']);
	const today = report.days.at(-1)!;
	assert.deepEqual([today.searches, today.empty_searches, today.guessed_searches], [7, 1, 2]);
	assert.deepEqual(
		[today.engaged_searches, today.engaged_empty_searches, today.engaged_guessed_searches], [4, 1, 1]);
	assert.equal(shownCount(today, 'guessed_searches'), 1);
});

test('bot surge days are left out of the averages, the calendar and the lists, and keep their counts', async () => {
	const db = openMemoryStats();
	assert.ok(isSurge('2026-11-27'));
	assert.ok(!isSurge('2026-11-29'));
	const surge = Date.UTC(2026, 10, 27, 10);
	const after = surge + 3 * DAY;
	await recordEngaged(db, '/', firefox('1.1.1.1', surge - 2 * DAY));
	for (let i = 0; i < 20; i++) {
		await recordView(db, '/word/x', firefox(`9.9.9.${i}`, surge), {});
		await recordEngaged(db, '/word/x', firefox(`9.9.9.${i}`, surge), { referrer: 'bot.example' });
		await recordSearch(db, 'бот', 1, firefox(`9.9.9.${i}`, surge));
	}
	await recordView(db, '/', firefox('1.1.1.1', after - DAY));
	// Engaged counting began on the 29th, after the surge
	await engagedFrom(db, after - DAY);
	await recordEngaged(db, '/', firefox('1.1.1.1', after - DAY));
	await recordView(db, '/', firefox('1.1.1.1', after));
	const report = await statsReport(db, after, 7);
	const day = report.days.find((d) => d.day === '2026-11-27')!;
	assert.equal(day.surge, true);
	assert.equal(day.visitors, 20);
	// The 25th (1 visitor) and the 29th (1, the day engaged counts began); not the surge, nor today
	assert.equal(report.visitorsADay, 1);
	assert.equal(report.calendar.find((d) => d.day === '2026-11-27')!.visitors, 0);
	assert.deepEqual(report.pages.map((row) => row.key), ['/']);
	assert.deepEqual(report.searches, []);
	assert.deepEqual(report.breakdowns.referrer, []);
});

test('a surge on the day engaged counting began is left out, and the next day shows its engaged visitors', async () => {
	const db = openMemoryStats();
	const surge = Date.UTC(2026, 11, 17, 10);
	await recordView(db, '/', firefox('1.1.1.1', surge - DAY));
	await engagedFrom(db, surge);
	for (const now of [surge, surge + DAY]) {
		for (let i = 0; i < 20; i++) await recordView(db, '/report', firefox(`9.9.9.${i}`, now));
		await recordEngaged(db, '/', firefox('1.1.1.1', now));
	}
	await recordView(db, '/', firefox('1.1.1.1', surge + 2 * DAY));
	const report = await statsReport(db, surge + 2 * DAY, 4);
	assert.deepEqual(report.days.map((d) => [d.day, d.visitors, people(d)]), [
		['2026-12-16', 1, 1], ['2026-12-17', 21, 0], ['2026-12-18', 21, 1], ['2026-12-19', 1, 0]
	]);
	assert.equal(report.visitorsADay, 1);
	assert.deepEqual(report.pages.map(({ key, count }) => [key, count]), [['/', 2]]);
});

test('surges apart from each other are told apart, and days in a row are one', async () => {
	const db = openMemoryStats();
	const { days } = await statsReport(db, Date.UTC(2026, 11, 20, 10), 30);
	assert.deepEqual(surgeSpans(days), [
		{ from: '2026-11-26', to: '2026-11-28' },
		{ from: '2026-12-17', to: '2026-12-17' }
	]);
	assert.deepEqual(surgeSpans(days.slice(-3)), []);
});

test('a surge after engaged counting began is not left out by date: it shows by not being engaged', async () => {
	const db = openMemoryStats();
	const surge = Date.UTC(2026, 10, 27, 10);
	await recordEngaged(db, '/', firefox('1.1.1.1', surge - 3 * DAY)); // engaged counting began on the 24th
	await recordEngaged(db, '/', firefox('1.1.1.1', surge));
	for (let i = 0; i < 20; i++) await recordView(db, '/word/x', firefox(`9.9.9.${i}`, surge));
	const report = await statsReport(db, surge + DAY, 7);
	const day = report.days.find((d) => d.day === '2026-11-27')!;
	assert.deepEqual([day.surge, day.visitors, day.engaged_visitors], [false, 21, 1]);
	assert.equal(people(day), 1);
	// Nor do the surge's pages fill the list of pages, or the parts of the site
	assert.deepEqual(report.pages.map(({ key, count }) => [key, count]), [['/', 1]]);
	assert.deepEqual(report.sections, { words: 0, search: 1, learn: 0, saved: 0, other: 0 });
});

test('pages are listed by every view up to the day engaged counting began, and by engaged views after it', async () => {
	const db = openMemoryStats();
	for (const n of [0, 1, 2]) {
		const now = T0 + n * DAY;
		await recordView(db, '/word/voda', firefox('9.9.9.9', now)); // opened and left
		await recordView(db, '/read/kazka', firefox('1.1.1.1', now), {}); // a later page of a visit
		await recordEngaged(db, '/', firefox('1.1.1.1', now));
	}
	await engagedFrom(db, T0 + DAY); // day 0 is from before, counting began on day 1
	const report = await statsReport(db, T0 + 2 * DAY, 3);
	// Days 0 and 1: both plain views. Day 2: the engaged ones only
	assert.deepEqual(report.pages.map(({ key, count }) => [key, count]), [['/read/kazka', 3], ['/word/voda', 2], ['/', 1]]);
	assert.deepEqual(report.sections, { words: 2, search: 1, learn: 3, saved: 0, other: 0 });
});

test('a browser’s first language is kept only when it is Polish or Swedish', () => {
	assert.equal(browserLanguage('pl-PL,pl;q=0.9,en-US;q=0.8'), 'pl');
	assert.equal(browserLanguage('sv'), 'sv');
	assert.equal(browserLanguage('SV-se;q=1'), 'sv');
	assert.equal(browserLanguage('en-GB,pl;q=0.9'), undefined); // Polish, but not first
	assert.equal(browserLanguage('uk-UA,uk'), undefined);
	assert.equal(browserLanguage(''), undefined);
	assert.equal(browserLanguage(null), undefined);
});

test('rounds finished and Polish or Swedish visitors are day totals, a language once per engaged visitor', async () => {
	const db = openMemoryStats();
	const pole = { ...firefox('1.1.1.1'), language: 'pl' as const };
	await recordView(db, '/', pole);
	await recordEngaged(db, '/', pole);
	await recordView(db, '/alphabet', pole, {});
	await recordEngaged(db, '/', { ...firefox('2.2.2.2'), language: 'sv' as const });
	await recordView(db, '/', { ...firefox('3.3.3.3'), language: 'sv' as const }); // never engaged
	await recordEngaged(db, '/', firefox('4.4.4.4')); // any other language: nothing kept
	await recordFinished(db, 'alphabet', T0);
	await recordFinished(db, 'alphabet', T0);
	await recordFinished(db, 'review', T0 - DAY);
	const { tallies } = await statsReport(db, T0, 2);
	assert.deepEqual(tallies, [
		{ day: '2026-11-13', finished: { alphabet: 0, practice: 0, review: 1, stress: 0, 'look-alikes': 0, spelling: 0, listening: 0, build: 0, check: 0 }, languages: { pl: 0, sv: 0 } },
		{ day: '2026-11-14', finished: { alphabet: 2, practice: 0, review: 0, stress: 0, 'look-alikes': 0, spelling: 0, listening: 0, build: 0, check: 0 }, languages: { pl: 1, sv: 1 } }
	]);
	// Neither is a breakdown the page lists, nor a visitor
	const report = await statsReport(db, T0, 2);
	assert.equal(report.days[1].visitors, 4);
	assert.deepEqual(report.breakdowns.device, [{ key: 'desktop', count: 3 }]);
});

test('word pages without a meaning are counted per word, only when a person opened them', async () => {
	const db = openMemoryStats();
	const word = '/word/%D0%BA%D0%BD%D0%B8%D0%B6%D0%B5%D1%87%D0%BA%D0%B0';
	await recordView(db, word, firefox('1.1.1.1')); // opened and left: not counted
	await recordView(db, word, firefox('2.2.2.2'), { noMeaning: true });
	await recordView(db, word, firefox('2.2.2.2'), { noMeaning: true });
	await recordView(db, '/word/x', firefox('3.3.3.3'));
	await recordEngaged(db, '/word/x', firefox('3.3.3.3'), { noMeaning: true });
	await recordEngaged(db, '/saved', firefox('3.3.3.3'), { noMeaning: true }); // not a word's page
	assert.deepEqual((await statsReport(db, T0)).noMeaning, [{ key: word, count: 2 }, { key: '/word/x', count: 1 }]);
});
