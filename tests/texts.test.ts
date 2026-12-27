// Stories to read (src/lib/texts.ts): how much of a text a learner knows, and
// the rows data/import_stories.py makes.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY, LEARNING, REVIEW, type CardState, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { tokens } from '../src/lib/sentence.ts';
import { readAloud } from '../src/lib/read-aloud.ts';
import { hasCard, isOwn, isReadAloud, knownShare, learningShare, listTexts, seriesOf, siteOf, sourceOf, SOURCES, aroundText, textBySlug, vocabOf, type Vocab } from '../src/lib/texts.ts';
import { openLocal } from './local-db.ts';

const NOW = Date.UTC(2026, 10, 17);

function card(word: string, stability: number, state: CardState = REVIEW): ReviewCard {
	return {
		word, due: NOW + stability * DAY, stability, difficulty: 5, state, step: 0, reps: 5, lapses: 0,
		added_at: NOW - 100 * DAY, last_review: NOW
	};
}

test('vocabOf counts the words of a text by what they may be', () => {
	const vocab = vocabOf([
		[['вода', 'водити'], ['бути'], []],
		[['вода', 'водити'], ['кіт']]
	]);
	assert.deepEqual(vocab, [[['вода', 'водити'], 2], [['бути'], 1], [['кіт'], 1]]);
});

test('knownShare counts a word as known when one of its entries is known', () => {
	const vocab: Vocab = [[['вода', 'водити'], 2], [['бути'], 1], [['кіт'], 1]];
	const cards = new Map([
		['водити', card('водити', 30)],
		['бути', card('бути', 5)], // still being learnt: not counted
		['кіт', card('кіт', 30, LEARNING)]
	]);
	assert.equal(knownShare(vocab, cards, NOW), 0.5);
	assert.equal(knownShare(vocab, new Map(), NOW), 0);
	assert.equal(knownShare([], cards, NOW), 0);
	// The other two are on cards, and are said beside it
	assert.equal(learningShare(vocab, cards, NOW), 0.5);
	assert.equal(learningShare(vocab, new Map(), NOW), 0);
	assert.equal(learningShare([], cards, NOW), 0);
	assert.deepEqual([hasCard(['пес', 'бути'], cards), hasCard(['пес'], cards)], [true, false]);
});

test('a story credits the site it is from', () => {
	assert.equal(siteOf('https://storybookscanada.ca/stories/uk/0001/'), 'Storybooks Canada');
	assert.equal(siteOf('https://uk.wikisource.org/wiki/X'), 'Ukrainian Wikisource');
});

test('a story names the book, writer or site it is from', () => {
	const wiki = (page: string) => sourceOf({ url: `https://uk.wikisource.org/wiki/${encodeURIComponent(page).replaceAll('%2F', '/')}` });
	assert.equal(wiki('Баю-баю/Рукавичка'), 'bayu');
	assert.equal(wiki('Твори_(Франко,_1956–1962)/7/Лисичка_і_Рак'), 'franko');
	assert.equal(wiki("П'ять_казочок"), 'kotsiubynsky');
	assert.equal(wiki('Дзвоник'), 'wikisource');
	assert.equal(sourceOf({ url: 'https://storybookscanada.ca/stories/uk/0001/' }), 'storybooks');
	assert.equal(sourceOf({ url: 'https://nebokrai.app/read/novyi-dim' }), 'own');
	assert.equal(SOURCES.length, 6);
});

// Wikisource's own copies mix Latin i and e into Ukrainian words, which the
// dictionary then does not find, so a tale is checked letter by letter.
for (const [name, count, keys] of [
	['folk-tales', 12, ['title', 'title_en', 'level', 'source']],
	['classics', 10, ['title', 'title_en', 'level', 'source', 'author']],
	['neighbours', 22, ['title', 'title_en', 'level']]
] as const) test(`every page of data/${name} has clean Ukrainian and its English`, () => {
	const folder = new URL(`../data/${name}/`, import.meta.url);
	const files = readdirSync(folder).filter((f) => f.endsWith('.txt'));
	assert.ok(files.length >= count);
	for (const file of files) {
		const [head, body] = readFileSync(new URL(file, folder), 'utf8').split('\n---\n');
		for (const key of keys) assert.match(head, new RegExp(`^${key}: \\S`, 'm'), `${file}: ${key}`);
		for (const page of body.trim().split('\n\n')) {
			const lines = page.split('\n');
			assert.equal(lines.length, 2, `${file}: ${lines[0]}`);
			assert.match(lines[0], /[а-яіїєґ]/i, file);
			assert.doesNotMatch(lines[0], /[a-zыэъё]/i, `${file}: ${lines[0]}`);
			assert.match(lines[1], /^= [^а-яіїєґ]+$/i, `${file}: ${lines[1]}`);
		}
	}
});

const path = 'nebokrai.db';
function hasTexts() {
	if (!existsSync(path)) return false;
	const sqlite = new DatabaseSync(path, { readOnly: true });
	const found = sqlite.prepare("SELECT 1 FROM sqlite_master WHERE name = 'texts'").all().length > 0;
	sqlite.close();
	return found;
}
const skip = hasTexts() ? false : 'nebokrai.db is missing, or has no texts (run data/import_stories.py)';

test('only CC BY, public-domain and own stories, each with its credits and link', { skip }, async () => {
	const texts = await listTexts(openLocal(path));
	assert.ok(texts.length >= 20, `${texts.length} texts`);
	for (const t of texts) {
		assert.match(t.licence, isOwn(t) ? /^CC BY-SA 4\.0$/ : /^(CC BY \d\.\d|Public domain)$/, t.slug);
		assert.match(t.licence_url, /^https:\/\/creativecommons\.org\/(licenses\/by(-sa)?\/\d\.\d|publicdomain\/mark\/1\.0)\/$/, t.slug);
		assert.ok(t.credits.length > 0 && t.credits.every((c) => c.role && c.name), t.slug);
		// A Storybooks story names who reads it; a tale has a computer voice or none, one of Nebokrai's own none
		assert.equal(isReadAloud(t), t.licence !== 'Public domain' && !isOwn(t), t.slug);
		assert.match(t.url, /^https:\/\//);
		assert.ok(t.vocab.length > 0, t.slug);
	}
	assert.equal(new Set(texts.map((t) => t.slug)).size, texts.length);
});

test('the stories people wrote come before Nebokrai’s own, easiest first, and every known word is in the vocabulary', { skip }, async () => {
	const texts = await listTexts(openLocal(path));
	const written = texts.filter((t) => !isOwn(t));
	assert.deepEqual(texts, [...written, ...texts.filter(isOwn)]);
	for (let i = 1; i < written.length; i++) {
		const [a, b] = [written[i - 1], written[i]];
		assert.ok((a.level ?? Infinity) < (b.level ?? Infinity) || (a.level === b.level && a.tokens <= b.tokens), `${a.slug} before ${b.slug}`);
	}
	for (const t of texts) {
		assert.equal(t.vocab.reduce((n, [, count]) => n + count, 0), t.tokens - t.unknown, t.slug);
	}
});

test('the stories about the neighbours come in the order they were written', { skip }, async () => {
	const texts = await listTexts(openLocal(path));
	const own = texts.filter(isOwn);
	assert.equal(own.length, 22);
	// A level's tab shows a run of them, so they must go up through the levels
	for (let i = 1; i < own.length; i++) assert.ok((own[i - 1].level ?? 0) <= (own[i].level ?? 0), own[i].slug);
	assert.equal(own[0].slug, 'novyi-dim');
	assert.equal(own[11].slug, 'dva-stiltsi');
	assert.equal(own[21].slug, 'shist-salativ');
	// Every word has a meaning to press for, but for the letter on the bicycle
	for (const t of own) assert.ok(t.unknown === 0 || ['synii-velosyped', 'stara-fotohrafiia'].includes(t.slug), `${t.slug}: ${t.unknown} unknown`);
	// The site's own address of each is where the site has it
	for (const t of own) assert.equal(t.url, `https://nebokrai.app/read/${t.slug}`);
});

test('only the stories about Olia are numbered as a series, from the first to the last', { skip }, async () => {
	const db = openLocal(path);
	const texts = await listTexts(db);
	const own = texts.filter(isOwn);
	for (const text of texts) {
		const place = seriesOf(texts, text.slug);
		assert.deepEqual(place && [place.n, place.total, place.first.slug], isOwn(text) ? [own.indexOf(text) + 1, own.length, 'novyi-dim'] : null, text.slug);
		assert.deepEqual((await aroundText(db, text.slug)).series, place, text.slug);
	}
});

test('each story leads to the next of its kind, and the last of those people wrote, or of Nebokrai’s own, to none', { skip }, async () => {
	const db = openLocal(path);
	const texts = await listTexts(db);
	for (const list of [texts.filter((t) => !isOwn(t)), texts.filter(isOwn)]) {
		for (const [i, text] of list.entries()) assert.equal((await aroundText(db, text.slug)).next?.slug, list[i + 1]?.slug, text.slug);
	}
	assert.deepEqual(await aroundText(db, 'no-such-story'), { next: null, series: null });
});

test('every text has its pages, recordings and a lemma list for every word', { skip }, async () => {
	const db = openLocal(path);
	for (const { slug } of await listTexts(db)) {
		const text = await textBySlug(db, slug);
		assert.ok(text, slug);
		assert.equal(text.contents.length, text.pages, slug);
		assert.equal(text.contents[0].page, 1, slug);
		let words = 0;
		for (const page of text.contents) {
			// A person's recording, or the computer voice's of a tale, whose title page has none
			const voice = readAloud(slug)[page.page - 2] ?? '';
			assert.equal(page.audio, isReadAloud(text) ? `/audio/texts/${slug}/${String(page.page).padStart(2, '0')}.mp3` : voice);
			assert.ok(page.sentences.length > 0, `${slug} page ${page.page}`);
			for (const s of page.sentences) {
				assert.equal(s.uk.normalize('NFC').replaceAll('́', ''), s.uk_source.normalize('NFC'));
				assert.equal(tokens(s.uk).filter((t) => t.word).length, s.lemmas.length, s.uk);
				words += s.lemmas.length;
			}
		}
		assert.equal(words, text.tokens, slug);
	}
	assert.equal(await textBySlug(db, 'no-such-story'), null);
	assert.equal(await textBySlug(db, '../texts'), null);
});
