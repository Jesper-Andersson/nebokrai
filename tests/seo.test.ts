// What search engines are told (src/lib/seo.ts, src/lib/word-seo.ts): titles, descriptions, the sitemap.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { wordPath, wordSlug } from '../src/lib/search/slug.ts';
import { formAtSlug, wordDetails, wordDetailsBySlug, wordsSpelledLike } from '../src/lib/search/word.ts';
import { SITEMAP_COMMON, SITEMAP_PART, sitemapIndex, sitemapPart } from '../src/lib/seo.ts';
import { answerTitle, trailData, wordDescription, wordTitle, wordTrail } from '../src/lib/word-seo.ts';
import type { WordEntry } from '../src/lib/search/word.ts';
import { openLocal, wholeDictionary } from './local-db.ts';

const hasDb = existsSync('nebokrai.db');
const en = messagesFor('en');
const uk = messagesFor('uk');

test('a word page says what it has, and no more', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	const [knyha] = await wordDetails(db, 'книга');
	assert.equal(wordTitle(en, knyha), 'книга (knyha): book · stress and declension · Nebokrai');
	assert.equal(wordTitle(uk, knyha), 'книга (knyha): book · наголос і відмінювання · Небокрай');
	assert.match(wordDescription(en, knyha), /^кни́га \(noun\): book/);
	assert.match(wordDescription(en, knyha), /a full declension table/);

	const [chytaty] = await wordDetails(db, 'читати');
	assert.match(wordTitle(en, chytaty), /stress and conjugation · Nebokrai$/);
	assert.match(wordTitle(uk, chytaty), /наголос і дієвідмінювання · Небокрай$/);

	// A word that does not inflect promises no table: і ("and") is a conjunction.
	const [i] = await wordDetails(db, 'і');
	assert.doesNotMatch(wordTitle(en, i), /declension|conjugation/);
	assert.doesNotMatch(wordDescription(en, i), /table/);
});

/** An entry with only what a title reads. */
const entryOf = (word: string, gloss: string, more: Partial<WordEntry> = {}) =>
	({ word, headword: word, pos: 'noun', senses: [{ n: 1, gloss, tags: [], examples: [] }], forms: [], examples: [], audio_url: null, ...more }) as unknown as WordEntry;

test('a word title has the spelling and the meaning people search for', () => {
	const title = (word: string, gloss: string, more?: Partial<WordEntry>) => wordTitle(en, entryOf(word, gloss, more));
	assert.equal(title('дякую', 'thank you', { headword: 'дя́кую' }), 'дякую (dyakuyu): thank you · stress · Nebokrai');
	// Notes for the page itself stay there, in brackets of either kind or after a semicolon
	assert.equal(title('в', 'in, at [with locative] (used to express static position/location)'), 'в (v): in, at · Nebokrai');
	assert.equal(title('Україна', 'Ukraine (a country in Eastern Europe; capital and largest city: Kyiv)'), 'Україна (Ukrayina): Ukraine · Nebokrai');
	// but not where they are the meaning
	assert.equal(title('км', 'abbreviation of кіломе́тр (“kilometre”)'), 'км (km): abbreviation of кілометр (“kilometre”) · Nebokrai');
	assert.equal(title('округ', 'synonym of навко́ло (navkólo, “around, about”)'), 'округ (okruh): synonym of навколо · Nebokrai');
	// No Latin spelling for what has one already, or has no letters
	assert.equal(title('QR-код', 'QR code'), 'QR-код: QR code · Nebokrai');
	assert.equal(title('№', 'No., number'), '№: No., number · Nebokrai');
	// A long meaning is cut at a whole word
	assert.equal(title('слово', 'one two three four five six seven eight nine ten eleven'), 'слово (slovo): one two three four five six seven eight… · Nebokrai');
});

test('a word leads back to the lists it stands in', () => {
	assert.deepEqual(wordTrail(en, 'Київ'), [{ name: 'All words', path: '/words' }, { name: 'К', path: '/words/к' }]);
	assert.equal(wordTrail(en, 'QR-код')[1].path, '/words/other');
	const html = trailData('https://nebokrai.app', wordTrail(en, 'книга'), 'книга', 'en');
	const data = JSON.parse(html.replace(/^<script type="application\/ld\+json">|<\/script>$/g, ''));
	assert.deepEqual(data.itemListElement.map((step: { item: string }) => step.item),
		['https://nebokrai.app/words', 'https://nebokrai.app/words/%D0%BA', 'https://nebokrai.app/word/knyha']);
	assert.match(trailData('https://nebokrai.app', wordTrail(uk, 'книга'), 'книга', 'uk'), /nebokrai\.app\/uk\/word\/knyha"/);
	// An entry cannot close the element it is written in
	assert.equal(trailData('https://nebokrai.app', [], '</script>', 'en').match(/<\/script>/g)?.length, 1);
});

test('an address in another Latin spelling finds its word', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	for (const [asked, word] of [['dyakuyu', 'дякую'], ['kokhannya', 'кохання'], ['lyubov', 'Любов'], ['babusya', 'бабуся']]) {
		assert.deepEqual(await wordsSpelledLike(db, asked), { words: [word], english: false }, asked);
	}
	// год is spelled "hod", but whoever types "good" means the English word
	assert.equal((await wordsSpelledLike(db, 'good'))?.english, true);
	for (const nothing of ['zzzz', '123', 'qqqxyz']) assert.equal(await wordsSpelledLike(db, nothing), null, nothing);
});

test('descriptions fit in a search result', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	// стан has five entries and іти dozens of meanings: long ones must be cut at a word.
	for (const word of ['стан', 'іти', 'на', 'калина', 'Київ', 'небокрай']) {
		for (const entry of await wordDetails(db, word)) {
			for (const m of [en, uk]) {
				const text = wordDescription(m, entry);
				assert.ok(text.length <= 165, `${word}: ${text.length} characters: ${text}`);
				assert.doesNotMatch(text, /\s…|\.\./, `${word}: ${text}`);
			}
		}
	}
});

test('the sitemap lists the pages and the words put forward, each once', { skip: !wholeDictionary() && 'needs the whole nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const locs = (text: string) => [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
	const index = await sitemapIndex(db, 'https://nebokrai.app');
	assert.ok(index.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex '));
	const parts = locs(index);
	const urls: string[] = [];
	for (const [i, address] of parts.entries()) {
		assert.equal(address, `https://nebokrai.app/sitemap/${i + 1}.xml`);
		const text = await sitemapPart(db, 'https://nebokrai.app', i + 1);
		assert.ok(text !== null);
		assert.ok(text.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset '));
		const part = locs(text);
		assert.ok(part.length > 0 && part.length <= SITEMAP_PART, `part ${i + 1}: ${part.length} addresses`);
		urls.push(...part);
	}
	assert.equal(await sitemapPart(db, 'https://nebokrai.app', parts.length + 1), null, 'no part after the last');
	assert.equal(new Set(urls).size, urls.length, 'no address twice');
	assert.ok(urls.length > 15_000, `${urls.length} addresses`);
	for (const page of ['/', '/about', '/learn', '/privacy', '/resources', '/grammar', '/alphabet', '/practice', '/support', '/sources', '/word/voda', '/word/knyha', '/word/kyiv', '/uk', '/uk/learn', '/uk/grammar/cases/genitive']) {
		assert.ok(urls.includes(`https://nebokrai.app${page}`), page);
	}
	// The pages that list the words: the common ones, and each letter's, as
	// many as it has (п fills twelve, ь one). A letter is written as a browser sends it.
	for (const page of [
		'/common-words', '/common-words/10', '/words', '/words/other',
		'/words/%D0%BF', '/words/%D0%BF/12', '/words/%D1%8C'
	]) {
		assert.ok(urls.includes(`https://nebokrai.app${page}`), page);
	}
	for (const page of ['/common-words/1', '/common-words/11', '/words/%D0%BF/1', '/words/%D0%BF/13', '/words/%D1%8C/2']) {
		assert.ok(!urls.includes(`https://nebokrai.app${page}`), page);
	}
	for (const page of ['/saved', '/report', '/uk/saved', '/uk/word/knyha']) assert.ok(!urls.includes(`https://nebokrai.app${page}`), page);
	// Nothing that would break the XML or need escaping in an address. The
	// brackets are for the one entry spelled ")))", the smiley.
	assert.ok(urls.every((url) => /^https:\/\/nebokrai\.app\/[A-Za-z0-9\-/%._~()]*$/.test(url)));

	// Every word, listed or not, has an address its page answers at: one with no
	// slug is found by its own spelling (routes/word/[word]/+page.server.ts).
	for (const { word } of await db.all<{ word: string }>('SELECT DISTINCT word FROM entries')) {
		if (!wordSlug(word)) assert.ok((await wordDetails(db, word)).length > 0, `${word} has no entry`);
	}
	// A sample of addresses really leads to entries: the most common, and every 500th after.
	const slugs = urls.filter((url) => /\/word\/[a-z0-9-]+$/.test(url)).map((url) => url.split('/word/')[1]);
	for (let n = 0; n < slugs.length; n += 500) {
		assert.ok((await wordDetailsBySlug(db, slugs[n])).length > 0, `/word/${slugs[n]} has no entry`);
	}
});

test('a word is in the sitemap for an example sentence or for being common', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	const [pages, words] = await Promise.all([1, 2].map(async (part) => {
		const text = await sitemapPart(db, 'https://nebokrai.app', part);
		return new Set([...text!.matchAll(/<loc>https:\/\/nebokrai\.app([^<]*)<\/loc>/g)].map((match) => match[1]));
	}));
	// Two files, so that Search Console counts the pages for learners by themselves
	assert.ok(pages.has('/learn') && pages.has('/uk/learn'));
	assert.ok(![...pages].some((path) => /^\/(word|words|common-words)(\/|$)/.test(path) && path !== '/words'));
	assert.ok(words.has('/common-words') && ![...words].some((path) => !/^\/(word|words|common-words)(\/|$)/.test(path)));

	const rows = await db.all<{ word: string; freq_rank: number | null; example: number }>(
		`SELECT word, freq_rank, (id IN (SELECT entry_id FROM examples)
		   OR id IN (SELECT entry_id FROM senses WHERE examples <> '[]')) AS example FROM entries`);
	const earned = new Set(rows
		.filter((row) => row.example || (row.freq_rank !== null && row.freq_rank <= SITEMAP_COMMON))
		.map((row) => wordPath(row.word)));
	assert.deepEqual([...words].filter((path) => path.startsWith('/word/')).sort(), [...earned].sort());
	assert.ok(rows.some((row) => !earned.has(wordPath(row.word))), 'some words are left out');
});

test('the sitemap says when a page last changed, where that is known', { skip: !hasDb }, async () => {
	const text = await sitemapPart(openLocal('nebokrai.db'), 'https://nebokrai.app', 1, { '/learn': '2026-12-24T13:15:00Z' });
	assert.ok(text!.includes('<url><loc>https://nebokrai.app/learn</loc><lastmod>2026-12-24T13:15:00Z</lastmod></url>'));
	assert.equal(text!.match(/<lastmod>/g)!.length, 1, 'no date is made up for the others');
});

test('robots.txt points at the sitemap and keeps crawlers off the API', () => {
	const robots = readFileSync('static/robots.txt', 'utf8');
	assert.match(robots, /^Sitemap: https:\/\/nebokrai\.app\/sitemap\.xml$/m);
	assert.match(robots, /^Disallow: \/api\/$/m);
	assert.doesNotMatch(robots, /^Disallow: \/(word)?$/m);
});

test('an address that is a form of a word, not a word', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	// /word/kotom, typed as котом, goes on to кіт
	assert.deepEqual(await formAtSlug(db, 'kotom'), { form: 'котом', words: ['кіт'] });
	// води is a form of вода́ and of води́ти: the search shows both
	const vody = await formAtSlug(db, 'vody');
	assert.equal(vody?.form, 'води');
	assert.deepEqual([...(vody?.words ?? [])].sort(), ['вода', 'водити']);
	assert.equal(await formAtSlug(db, 'zzzz'), null);
});

test('the title of a page that says what an English word is in Ukrainian', () => {
	const m = messagesFor('en');
	assert.equal(answerTitle(m, 'friend', ['друг', 'по́друга', 'при́ятель']), '“Friend” in Ukrainian: друг (druh), подруга (podruha)');
	// The first word always, however long
	assert.equal(answerTitle(m, 'happy birthday', ['з днем наро́дження']), '“Happy birthday” in Ukrainian: з днем народження (z dnem narodzhennya)');
});
