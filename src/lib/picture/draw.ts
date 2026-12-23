// Draws the picture a chat or a social network shows beside a link to a page:
//
//              First phrases
//               Дя́кую
//               dyákuyu
//              thank you
//              [А ї] Nebokrai
//     ▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰
//
// Until December 2026 every link showed one picture, of the entry небокрай, so
// a word sent to a friend looked the same as the privacy page.
//
// It is drawn when it is first asked for (routes/picture) and not beforehand:
// the dictionary has some 48,000 words, each in two languages.
//
// The look is the owner's choice for the site's pictures elsewhere (the Chrome
// store, 2026-12-22): cream ground, Zakon in dark ink, a thin ribbon. It stands
// in the middle because some chats show a link small, as a square cut from the
// picture's middle. The size is the one the networks ask for, and nothing is set
// under 34 pixels, because they show it at a third of its width or less.
//
// No Svelte and no SvelteKit, so `npm test` and scripts/og-image.ts run this file.
import { LOGO_BOX, WORDMARK } from '../logo-paths.ts';
import type { Lang } from '../settings.ts';
import { Canvas, type Colour } from './canvas.ts';
import { mapPath, type Font, type Path } from './font.ts';

/** What stands on a picture, from top to bottom. A stressed vowel is red, as on the site. */
export interface SharePicture {
	/** What kind of page it is, small. */
	kicker?: string;
	title: string;
	/** The title in Latin letters. */
	latin?: string;
	/** What it means, or a taste of what the page holds. */
	sub?: string;
}

export interface Fonts {
	bold: Font;
	regular: Font;
}

export const WIDTH = 1200;
export const HEIGHT = 630;

const GROUND: Colour = [241, 235, 220];
const INK: Colour = [22, 24, 29];
const MUTED: Colour = [91, 90, 86];
const STRESS: Colour = [196, 52, 38];
const BLUE: Colour = [0, 91, 187];
const YELLOW: Colour = [255, 213, 0];
const WHITE: Colour = [255, 255, 255];

const ACUTE = '\u0301';
/** The widest a line may be */
const ROOM = WIDTH - 2 * 80;
const RIBBON = 22;
/** The empty space above the first line */
const TOP = 28;

interface Letter {
	char: string;
	stressed: boolean;
}

/** The letters a font has, each knowing whether it is stressed. */
function letters(font: Font, text: string): Letter[] {
	const out: Letter[] = [];
	for (const char of text.normalize('NFC').replaceAll('\u00a0', ' ')) {
		if (char === ACUTE) {
			if (out.length) out[out.length - 1].stressed = true;
		} else if (font.glyph(char)) out.push({ char, stressed: false });
	}
	return out;
}

const widthOf = (font: Font, line: readonly Letter[], size: number): number =>
	size * line.reduce((sum, { char }) => sum + font.glyph(char)!.advance, 0);

/** The text in lines no wider than there is room for; null when a word alone is wider. */
function linesOf(font: Font, text: string, size: number): Letter[][] | null {
	const lines: Letter[][] = [];
	for (const word of text.split(/\s+/).map((part) => letters(font, part))) {
		if (!word.length) continue;
		if (widthOf(font, word, size) > ROOM) return null;
		const longer = lines.length ? [...lines.at(-1)!, { char: ' ', stressed: false }, ...word] : word;
		if (lines.length && widthOf(font, longer, size) <= ROOM) lines[lines.length - 1] = longer;
		else lines.push(word);
	}
	return lines;
}

/** As large as lets it stand in `most` lines, between the two sizes. */
function fitted(font: Font, text: string, sizes: { from: number; to: number }, most: number): { size: number; lines: Letter[][] } {
	for (let size = sizes.from; size > sizes.to; size -= 4) {
		const lines = linesOf(font, text, size);
		if (lines && lines.length <= most) return { size, lines };
	}
	// Too long even at the smallest: cut at a word, or within the only one
	const words = text.split(/\s+/);
	for (let count = words.length; count > 0; count--) {
		const kept = words.slice(0, count).join(' ');
		const lines = linesOf(font, count < words.length ? `${kept.replace(/[\s,;:(–-]+$/, '')}…` : kept, sizes.to);
		if (lines && lines.length <= most) return { size: sizes.to, lines };
	}
	const line = letters(font, words[0]);
	while (widthOf(font, line, sizes.to) > ROOM) line.pop();
	return { size: sizes.to, lines: [line] };
}

function drawLine(canvas: Canvas, font: Font, line: readonly Letter[], size: number, base: number, colour: Colour): void {
	let x = (WIDTH - widthOf(font, line, size)) / 2;
	const place = (path: Path, dx = 0, dy = 0) => mapPath(path, (px, py) => [x + (px + dx) * size, base + (py + dy) * size]);
	const plain: Path = [];
	const red: Path = [];
	const acute = font.glyph(ACUTE);
	const low = font.glyph('а')?.top ?? 0;
	for (const { char, stressed } of line) {
		const glyph = font.glyph(char)!;
		(stressed ? red : plain).push(...place(glyph.path));
		if (stressed && acute) {
			// Over the middle of the letter, and as far above a tall one as above а
			const dx = (glyph.left + glyph.right - acute.left - acute.right) / 2;
			red.push(...place(acute.path, dx, Math.min(0, glyph.top - low)));
		}
		x += glyph.advance * size;
	}
	canvas.fill(plain, colour);
	canvas.fill(red, STRESS);
}

/** An outline written as in an SVG file, of M, L, Q and Z alone. */
function svgPath(d: string): Path {
	return [...d.matchAll(/([MLQ])([^MLQZ]*)/g)].map(([, command, numbers]) =>
		[command, ...(numbers.match(/-?[\d.]+/g) ?? []).map(Number)] as Path[number]);
}

function roundedBox(x: number, y: number, w: number, h: number, r: number): Path {
	const [right, foot] = [x + w, y + h];
	// A quarter circle as two curves: one alone is visibly too flat
	const k = r * Math.tan(Math.PI / 8);
	const s = r * (1 - Math.SQRT1_2);
	return [
		['M', x + r, y], ['L', right - r, y], ['Q', right - r + k, y, right - s, y + s], ['Q', right, y + r - k, right, y + r],
		['L', right, foot - r], ['Q', right, foot - r + k, right - s, foot - s], ['Q', right - r + k, foot, right - r, foot],
		['L', x + r, foot], ['Q', x + r - k, foot, x + s, foot - s], ['Q', x, foot - r + k, x, foot - r],
		['L', x, y + r], ['Q', x, y + r - k, x + s, y + s], ['Q', x + r - k, y, x + r, y]
	];
}

const turned = (path: Path, degrees: number, cx: number, cy: number): Path => {
	const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
	return mapPath(path, (x, y) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]);
};
const moved = (path: Path, dx: number, dy: number, scale: number): Path => mapPath(path, (x, y) => [dx + x * scale, dy + y * scale]);

// The pair of flashcards, drawn as assets/logo-icon.svg has it: its numbers and
// its two letters. tests/picture.test.ts holds the letters to the file.
export const ICON_YI = 'M25.10 0L6.10 0L6.10-54.20L25.10-54.20L25.10 0ZM24.40-60.60L24.40-60.60Q21.30-60.60 19.15-62.75Q17-64.90 17-68.40L17-68.40Q17-71.90 19.15-74.05Q21.30-76.20 24.40-76.20L24.40-76.20Q27.50-76.20 29.60-74.05Q31.70-71.90 31.70-68.40L31.70-68.40Q31.70-64.90 29.60-62.75Q27.50-60.60 24.40-60.60ZM6.90-60.60L6.90-60.60Q3.80-60.60 1.65-62.75Q-0.50-64.90-0.50-68.40L-0.50-68.40Q-0.50-71.90 1.65-74.05Q3.80-76.20 6.90-76.20L6.90-76.20Q10-76.20 12.10-74.05Q14.20-71.90 14.20-68.40L14.20-68.40Q14.20-64.90 12.10-62.75Q10-60.60 6.90-60.60Z';
export const ICON_A = 'M18.80 0L-1.40 0L29.50-70L49-70L80 0L59.40 0L35.20-60.30L43-60.30L18.80 0ZM59.90-13.60L15.50-13.60L20.60-28.20L54.80-28.20L59.90-13.60Z';
const ICON: readonly [Path, Colour][] = [
	[turned(roundedBox(23, 19, 38, 40, 9), 8, 40, 38), YELLOW],
	[turned(moved(svgPath(ICON_YI), 45.38, 54, 0.36), 8, 40, 38), BLUE],
	// The gap between the cards, which the file cuts out: on one ground it can be painted
	[turned(roundedBox(2.5, 2.5, 43, 45, 11.5), -6, 24, 26), GROUND],
	[turned(roundedBox(5, 5, 38, 40, 9), -6, 24, 26), BLUE],
	[turned(moved(svgPath(ICON_A), 10.64, 37, 0.34), -6, 24, 26), WHITE]
];

/** The icon and the name in the logo's hand, in the middle, the icon's top at `top`. */
function drawLogo(canvas: Canvas, lang: Lang, top: number): void {
	const mark = WORDMARK[lang];
	const [icon, scale, gap] = [58 / 64, 0.96, 6];
	const left = (WIDTH - 58 - gap - mark.width * scale) / 2;
	for (const [path, colour] of ICON) canvas.fill(moved(path, left, top, icon), colour);
	const name = moved(svgPath(mark.d), left + 58 + gap, top + 29 - (LOGO_BOX.top + LOGO_BOX.height / 2) * scale, scale);
	// The logo thickens each letter by a line around it: here, the letters again a little to each side
	const line = (LOGO_BOX.stroke / 2) * scale;
	for (let i = 0; i < 8; i++) canvas.fill(moved(name, line * Math.cos((i * Math.PI) / 4), line * Math.sin((i * Math.PI) / 4), 1), INK);
}

function drawRibbon(canvas: Canvas): void {
	const top = HEIGHT - RIBBON;
	canvas.fill([['M', 0, top], ['L', WIDTH, top], ['L', WIDTH, HEIGHT], ['L', 0, HEIGHT]], BLUE);
	for (let x = 38; x < WIDTH + 100; x += 100) {
		canvas.fill([['M', x + 10, top], ['L', x + 60, top], ['L', x + 50, HEIGHT], ['L', x, HEIGHT]], YELLOW);
	}
}

/** The PNG file, or null when the font has none of the title's letters. */
export async function drawPicture(picture: SharePicture, fonts: Fonts, lang: Lang): Promise<Uint8Array<ArrayBuffer> | null> {
	if (!letters(fonts.bold, picture.title).some(({ char }) => char.trim())) return null;
	const canvas = new Canvas(WIDTH, HEIGHT, GROUND);

	// The parts under one another, each with its lines, the height of one, and the space above the part
	const small = (text: string | undefined, sizes: { from: number; to: number }, most: number, colour: Colour, above: number) =>
		text && { font: fonts.regular, colour, ...fitted(fonts.regular, text, sizes, most), leading: 1.22, above };
	const fits = (text: string | undefined, size: number) => text !== undefined && widthOf(fonts.regular, letters(fonts.regular, text), size) <= ROOM;
	const kicker = small(picture.kicker, { from: 38, to: 34 }, 1, MUTED, 0);
	// Clear of the tails of друг, and whole or not at all: it is there to be read beside the title
	const latin = small(fits(picture.latin, 34) ? picture.latin : undefined, { from: 44, to: 34 }, 1, MUTED, 20);
	// A little smaller on one line sooner than one word alone on a second
	const sub = small(picture.sub, { from: 54, to: 42 }, fits(picture.sub, 46) ? 1 : 2, INK, 22);

	const logo = 522;
	const partsWith = (title: ReturnType<typeof fitted>) => [
		...(kicker ? [kicker] : []),
		{ font: fonts.bold, colour: INK, ...title, leading: 1.08, above: kicker ? 22 : 0 },
		...(latin ? [latin] : []),
		...(sub ? [sub] : [])
	];
	const heightOf = (parts: ReturnType<typeof partsWith>) =>
		parts.reduce((sum, part) => sum + part.above + part.lines.length * part.size * part.leading, 0);
	// A title that is not large enough on one line stands on two, as large as the rest leaves room for
	const oneLine = fitted(fonts.bold, picture.title, { from: 180, to: 108 }, 1);
	const whole = oneLine.lines[0].length === letters(fonts.bold, picture.title.trim()).length;
	const [most, to] = whole ? [1, 100] : [2, 60];
	let parts = partsWith(oneLine);
	for (let from = whole ? oneLine.size : 124; from >= to; from -= 4) {
		parts = partsWith(fitted(fonts.bold, picture.title, { from, to }, most));
		if (heightOf(parts) <= logo - TOP - 22) break;
	}
	const height = heightOf(parts);
	let y = TOP + (logo - 22 - TOP - height) / 2;
	for (const { font, colour, lines, size, leading, above } of parts) {
		y += above;
		for (const line of lines) {
			drawLine(canvas, font, line, size, y + size * (leading / 2 + 0.33), colour);
			y += size * leading;
		}
	}
	drawLogo(canvas, lang, logo);
	drawRibbon(canvas);
	return canvas.png();
}
