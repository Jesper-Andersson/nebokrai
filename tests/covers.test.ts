// The covers of the stories (src/lib/covers.ts): each story has one, on the
// colour of its level, and says who drew it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { coverMaker } from '../src/lib/cover-makers.ts';
import { openLocal } from './local-db.ts';

const FOLDER = new URL('../src/lib/assets/covers/', import.meta.url);
const files = readdirSync(FOLDER);
const slugs = files.map((name) => name.replace(/\.svg$/, ''));

/** By level: the ground, and the symbol on it. */
const COLOURS: Record<number, [string, string]> = {
	1: ['#efbd48', '#2b2116'],
	2: ['#cf5f3a', '#fbf3e0'],
	3: ['#2c6b60', '#fbf3e0'],
	4: ['#1f5fbf', '#fbf3e0'],
	5: ['#4a2f56', '#fbf3e0']
};

function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5]
		.map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
		.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test('a symbol stands out from its ground', () => {
	for (const [level, pair] of Object.entries(COLOURS)) {
		const [dark, light] = pair.map(luminance).sort((a, b) => a - b);
		assert.ok((light + 0.05) / (dark + 0.05) >= 3, `level ${level}`);
	}
});

test('every cover names its maker, in the file and on the page', () => {
	assert.ok(files.length);
	for (const slug of slugs) {
		const symbol = coverMaker(slug);
		assert.ok(symbol, `${slug} is not in cover-makers.ts`);
		const svg = readFileSync(new URL(`${slug}.svg`, FOLDER), 'utf8');
		assert.ok(svg.includes(symbol.maker) && svg.includes(symbol.licence), slug);
	}
});

test('every story has a cover on the colour of its level', { skip: !existsSync('nebokrai.db') }, async () => {
	const stories = await openLocal('nebokrai.db').all<{ slug: string; level: number }>('SELECT slug, level FROM texts');
	assert.deepEqual(stories.map((t) => t.slug).sort(), [...slugs].sort());
	for (const { slug, level } of stories) {
		const svg = readFileSync(new URL(`${slug}.svg`, FOLDER), 'utf8');
		const colours = [...new Set(svg.match(/#[0-9a-f]{6}/g))];
		assert.deepEqual(colours, COLOURS[level], `${slug}, level ${level}`);
	}
});
