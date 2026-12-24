// The pictures that shared links show (src/lib/picture/): every page has one of
// its own in both languages, they are whole PNG files, and nothing runs off them.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateSync } from 'node:zlib';
import { localPath, type Lang } from '../src/lib/address.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { SITE_PICTURE, picturePath, pictured } from '../src/lib/picture/address.ts';
import { Canvas } from '../src/lib/picture/canvas.ts';
import { HEIGHT, ICON_A, ICON_YI, WIDTH, drawPicture, type SharePicture } from '../src/lib/picture/draw.ts';
import { readFont } from '../src/lib/picture/font.ts';
import { pagePicture, wordPicture } from '../src/lib/picture/pages.ts';
import { wordDetails, wordDetailsBySlug } from '../src/lib/search/word.ts';
import { PAGES } from '../src/lib/seo.ts';
import { openLocal } from './local-db.ts';

const LANGS: Lang[] = ['en', 'uk'];
const font = (name: string) => readFont(new Uint8Array(readFileSync(`src/lib/assets/zakon/ttf/${name}.ttf`)).buffer);
const fonts = { bold: font('Zakon-Bold'), regular: font('Zakon-Regular') };
const hasDb = existsSync('nebokrai.db');

/** The picture's pixels, three bytes each, read back from the file. */
function pixels(png: Uint8Array): Uint8Array {
	const file = Buffer.from(png);
	const at = file.indexOf('IDAT');
	const rows = inflateSync(file.subarray(at + 4, at + 4 + file.readUInt32BE(at - 4)));
	const stride = WIDTH * 3 + 1;
	assert.equal(rows.length, stride * HEIGHT);
	return Uint8Array.from(rows.filter((_, i) => i % stride !== 0));
}

/** Whether a rectangle is the plain ground, whose colour is the first pixel's. */
function isEmpty(all: Uint8Array, x0: number, y0: number, x1: number, y1: number): boolean {
	for (let y = y0; y < y1; y++) {
		for (let x = x0; x < x1; x++) {
			for (let c = 0; c < 3; c++) if (all[(y * WIDTH + x) * 3 + c] !== all[c]) return false;
		}
	}
	return true;
}

test('every page has a picture of its own, in both languages', () => {
	for (const lang of LANGS) {
		const m = messagesFor(lang);
		const seen = new Map<string, string>();
		for (const path of [...PAGES, '/common-words', '/common-words/10', '/words/п', '/words/other', '/list', '/saved', '/review', '/review/hard', '/import', '/report']) {
			const picture = pagePicture(m, path);
			assert.ok(picture?.title, `${lang} ${path}`);
			const all = JSON.stringify(picture);
			assert.equal(seen.get(all), undefined, `${path} and ${seen.get(all)} look the same`);
			seen.set(all, path);
			for (const text of Object.values(picture).filter(Boolean)) {
				const lost = [...text.normalize('NFC')].filter((char) => char.trim() && !fonts.bold.glyph(char));
				assert.deepEqual(lost, [], `${path}: the font lacks these`);
			}
		}
	}
});

test('a picture’s address leads back to its page', () => {
	for (const path of ['/', '/learn', '/word/kava', '/words/%D0%BF/2']) {
		for (const lang of LANGS) {
			const address = picturePath(path, lang);
			if (path === '/' && lang === 'en') assert.equal(address, SITE_PICTURE);
			else assert.deepEqual(pictured(address.replace('/picture/', '')), { path, lang }, localPath(path, lang));
		}
	}
	assert.equal(picturePath('/stats', 'en'), SITE_PICTURE);
	assert.equal(pictured('word/kava'), null);
	const m = messagesFor('en');
	for (const path of ['/nothing', '/constructor', '/phrases/x', '/topics/cafe/x', '/words/q', '/common-words/1', '/common-words/11', '/grammar/cases/x']) {
		assert.equal(pagePicture(m, path), null, path);
	}
});

test('the longest texts stay on the picture and off the logo', async () => {
	const long: SharePicture[] = [
		{ kicker: 'абетка '.repeat(20), title: 'Ї́жа́к '.repeat(30), latin: 'yizhak '.repeat(30), sub: 'a hedgehog in the garden '.repeat(20) },
		{ kicker: 'noun', title: 'а'.repeat(90), latin: 'a'.repeat(90), sub: 'x'.repeat(300) }
	];
	for (const lang of LANGS) for (const path of PAGES) long.push(pagePicture(messagesFor(lang), path)!);
	for (const picture of long) {
		const png = await drawPicture(picture, fonts, 'en');
		assert.ok(png);
		// WhatsApp shows none larger than 600 KB
		assert.ok(png.length < 300_000, `${picture.title}: ${png.length} bytes`);
		const all = pixels(png);
		assert.ok(isEmpty(all, 0, 0, WIDTH, 14), `${picture.title}: at the top`);
		assert.ok(isEmpty(all, 0, 0, 60, HEIGHT - 30) && isEmpty(all, WIDTH - 60, 0, WIDTH, HEIGHT - 30), `${picture.title}: at the sides`);
		assert.ok(isEmpty(all, 60, 514, 440, HEIGHT - 30), `${picture.title}: beside the logo`);
	}
});

test('a title the font has no letter of gets no picture', async () => {
	assert.equal(await drawPicture({ title: '漢字' }, fonts, 'en'), null);
});

test('a shape covers the pixels it should', () => {
	const canvas = new Canvas(4, 3, [0, 0, 0]);
	// From the middle of the first pixel to the end of the third, one and a half rows high
	canvas.fill([['M', 0.5, 0], ['L', 3, 0], ['L', 3, 1.5], ['L', 0.5, 1.5]], [200, 200, 200]);
	const red = Array.from({ length: 12 }, (_, i) => canvas.pixels[i * 3]);
	assert.deepEqual(red, [100, 200, 200, 0, 50, 100, 100, 0, 0, 0, 0, 0]);
	// A slope across several pixels: half of the square is covered
	const slope = new Canvas(4, 4, [0, 0, 0]);
	slope.fill([['M', 0, 0], ['L', 4, 4], ['L', 0, 4]], [100, 100, 100]);
	assert.deepEqual(Array.from({ length: 4 }, (_, x) => slope.pixels[(3 * 4 + x) * 3]), [100, 100, 100, 50]);
	const flat = new Canvas(4, 1, [0, 0, 0]);
	flat.fill([['M', 0, 0], ['L', 4, 1], ['L', 0, 1]], [80, 80, 80]);
	assert.deepEqual(Array.from({ length: 4 }, (_, x) => flat.pixels[x * 3]), [70, 50, 30, 10]);
});

test('the logo’s letters are those of its file', () => {
	const file = readFileSync('src/lib/assets/logo-icon.svg', 'utf8');
	assert.ok(file.includes(`"${ICON_YI}"`) && file.includes(`"${ICON_A}"`));
});

test('static/og.png is the picture the site draws of itself', async () => {
	const drawn = await drawPicture(pagePicture(messagesFor('en'), '/')!, fonts, 'en');
	assert.deepEqual(pixels(readFileSync('static/og.png')), pixels(drawn!), 'run npm run og-image');
});

test('a word’s picture has its stress, kind and meaning', { skip: !hasDb }, async () => {
	const db = openLocal('nebokrai.db');
	const [kava] = await wordDetailsBySlug(db, 'kava');
	assert.deepEqual(wordPicture(messagesFor('en'), kava), { kicker: 'noun, feminine', title: 'ка́ва', latin: 'káva', sub: 'coffee (beverage)' });
	assert.equal(wordPicture(messagesFor('uk'), kava)?.latin, undefined);
	const slur = (await wordDetails(db, 'хохол')).find((entry) => entry.offensive);
	assert.ok(slur);
	assert.equal(wordPicture(messagesFor('en'), slur), null);
	for (const [text, word] of [['барабо́ля', 'бараболя'], ['цьо́ця', 'цьоця'], ['ро́вер', 'ровер'], ['за́мок', 'замок'], ['замо́к', 'замок']]) {
		assert.ok((await wordDetails(db, word)).some((entry) => entry.headword === text), text);
	}
});
