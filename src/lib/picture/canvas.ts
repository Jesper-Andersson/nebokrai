// A sheet to fill shapes on, and the PNG file made of it: all that the pictures
// of shared links need of a drawing library (draw.ts).
//
// A PNG, because the chats and networks all take it and none is sure to take
// SVG. The compression is the Worker's own (CompressionStream).
// The format: https://www.w3.org/TR/png-3/
import type { Path } from './font.ts';

export type Colour = readonly [red: number, green: number, blue: number];

export class Canvas {
	readonly width: number;
	readonly height: number;
	/** Three bytes a pixel, row by row. */
	readonly pixels: Uint8Array;

	constructor(width: number, height: number, ground: Colour) {
		this.width = width;
		this.height = height;
		this.pixels = new Uint8Array(width * height * 3);
		for (let i = 0; i < this.pixels.length; i++) this.pixels[i] = ground[i % 3];
	}

	/**
	 * Fill a path, its edges smoothed by how much of each pixel they cover. Each
	 * line leaves in the pixels it crosses the change in cover that it makes, and
	 * the running sum along a row is then the cover itself: one pass over
	 * the lines and one over the pixels, however many letters there are.
	 */
	fill(path: Path, colour: Colour): void {
		const lines = flatten(path);
		if (!lines.length) return;
		let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
		for (const [ax, ay, bx, by] of lines) {
			x0 = Math.min(x0, ax, bx);
			x1 = Math.max(x1, ax, bx);
			y0 = Math.min(y0, ay, by);
			y1 = Math.max(y1, ay, by);
		}
		const left = Math.max(0, Math.floor(x0));
		const top = Math.max(0, Math.floor(y0));
		const width = Math.min(this.width, Math.ceil(x1)) - left;
		const height = Math.min(this.height, Math.ceil(y1)) - top;
		if (width <= 0 || height <= 0) return;

		// Two spare columns: a line at the right edge writes one pixel past it
		const row = width + 2;
		const change = new Float32Array(row * height);
		const inside = (x: number) => Math.min(Math.max(x - left, 0), width);
		for (const [ax, ay, bx, by] of lines) {
			if (ay === by) continue;
			const way = ay < by ? 1 : -1;
			const [tx, ty, ux, uy] = ay < by ? [ax, ay - top, bx, by - top] : [bx, by - top, ax, ay - top];
			const slope = (ux - tx) / (uy - ty);
			for (let y = Math.max(0, Math.floor(ty)); y < Math.min(height, Math.ceil(uy)); y++) {
				const from = Math.max(ty, y);
				const to = Math.min(uy, y + 1);
				if (to <= from) continue;
				const cover = way * (to - from);
				const p = inside(tx + (from - ty) * slope);
				const q = inside(tx + (to - ty) * slope);
				const [a, b] = p < q ? [p, q] : [q, p];
				const first = Math.floor(a);
				const last = Math.ceil(b);
				const at = y * row + first;
				if (last <= first + 1) {
					// Within one pixel: what is right of the line's middle is covered
					const beyond = (a + b) / 2 - first;
					change[at] += cover * (1 - beyond);
					change[at + 1] += cover * beyond;
					continue;
				}
				// Across several: the cover grows by what is right of the line in each
				const each = 1 / (b - a);
				let before = 0;
				for (let x = first; x < last; x++) {
					const l = Math.max(a, x);
					const r = Math.min(b, x + 1);
					// The part of the line's height passed by the pixel's left edge counts in full, the part within it by half
					const passed = (l - a) * each;
					const within = (r - l) * each;
					const covered = passed + within * (x + 1 - (l + r) / 2);
					change[y * row + x] += cover * (covered - before);
					before = covered;
				}
				change[y * row + last] += cover * (1 - before);
			}
		}

		for (let y = 0; y < height; y++) {
			let sum = 0;
			for (let x = 0; x < width; x++) {
				sum += change[y * row + x];
				// Where two shapes of one letter lie over each other the sum is 2
				const cover = Math.min(1, Math.abs(sum));
				if (cover < 0.004) continue;
				const at = ((y + top) * this.width + x + left) * 3;
				for (let c = 0; c < 3; c++) this.pixels[at + c] += Math.round((colour[c] - this.pixels[at + c]) * cover);
			}
		}
	}

	async png(): Promise<Uint8Array<ArrayBuffer>> {
		// Before each row stands the way it was written: 0, as it is
		const stride = this.width * 3;
		const rows = new Uint8Array((stride + 1) * this.height);
		for (let y = 0; y < this.height; y++) rows.set(this.pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
		const packed = new Uint8Array(await new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

		const size = new Uint8Array(13);
		const view = new DataView(size.buffer);
		view.setUint32(0, this.width);
		view.setUint32(4, this.height);
		size.set([8, 2], 8); // eight bits a colour, red, green and blue
		const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), chunk('IHDR', size), chunk('IDAT', packed), chunk('IEND', new Uint8Array())];
		const file = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
		let at = 0;
		for (const part of parts) {
			file.set(part, at);
			at += part.length;
		}
		return file;
	}
}

/** The path as straight lines, each contour closed; a curve in steps too short to see. */
function flatten(path: Path): [number, number, number, number][] {
	const lines: [number, number, number, number][] = [];
	let [x, y, startX, startY] = [0, 0, 0, 0];
	const to = (nx: number, ny: number) => {
		lines.push([x, y, nx, ny]);
		[x, y] = [nx, ny];
	};
	for (const step of path) {
		if (step[0] === 'M') {
			if (x !== startX || y !== startY) to(startX, startY);
			[x, y] = [startX, startY] = [step[1], step[2]];
		} else if (step[0] === 'L') to(step[1], step[2]);
		else {
			const [, cx, cy, ex, ey] = step as ['Q', number, number, number, number];
			const [sx, sy] = [x, y];
			// How far the curve strays from a straight line decides the number of steps
			const steps = Math.max(1, Math.ceil(Math.sqrt(Math.hypot(sx - 2 * cx + ex, sy - 2 * cy + ey) * 2)));
			for (let i = 1; i <= steps; i++) {
				const t = i / steps;
				const u = 1 - t;
				to(u * u * sx + 2 * u * t * cx + t * t * ex, u * u * sy + 2 * u * t * cy + t * t * ey);
			}
		}
	}
	if (x !== startX || y !== startY) to(startX, startY);
	return lines;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
	for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
	return n;
});

/** A part of a PNG file: its length, its name, what it holds and a checksum. */
function chunk(name: string, data: Uint8Array): Uint8Array {
	const out = new Uint8Array(data.length + 12);
	const view = new DataView(out.buffer);
	view.setUint32(0, data.length);
	for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i);
	out.set(data, 8);
	let crc = 0xffffffff;
	for (let i = 4; i < data.length + 8; i++) crc = CRC[(crc ^ out[i]) & 0xff] ^ (crc >>> 8);
	view.setUint32(data.length + 8, ~crc >>> 0);
	return out;
}
