// Reads the letters' outlines out of a TrueType font, for the pictures that
// shared links show (draw.ts). A Worker has no browser to set type with, and the
// libraries that do it are megabytes; a font without its layout rules is a
// few tables of numbers, and Ukrainian needs none of the rules.
//
// What it does not do: kerning, ligatures, hints, and curves of the PostScript
// kind (.otf). Zakon's files (assets/zakon/ttf) need none of them at these sizes.
// The format: https://learn.microsoft.com/en-us/typography/opentype/spec/

/** Commands with their coordinates, as in an SVG path: M x y, L x y, Q x y x y. A closing line is understood. */
export type Path = (['M' | 'L', number, number] | ['Q', number, number, number, number])[];

export interface Glyph {
	/** How far the next letter stands, in ems. */
	advance: number;
	/** In ems, the line of writing at 0 and up being negative, as on a page. */
	path: Path;
	/** The ink's edges, in ems; all 0 for a space. */
	left: number;
	right: number;
	top: number;
}

export interface Font {
	/** Null for a character the font lacks. */
	glyph(char: string): Glyph | null;
}

export function readFont(file: ArrayBuffer): Font {
	const d = new DataView(file);
	const tables = new Map<string, number>();
	for (let i = 0; i < d.getUint16(4); i++) {
		const at = 12 + 16 * i;
		tables.set(String.fromCharCode(d.getUint8(at), d.getUint8(at + 1), d.getUint8(at + 2), d.getUint8(at + 3)), d.getUint32(at + 8));
	}
	const table = (name: string): number => {
		const at = tables.get(name);
		if (at === undefined) throw new Error(`The font has no ${name} table`);
		return at;
	};
	const [head, hmtx, loca, glyf, cmap] = ['head', 'hmtx', 'loca', 'glyf', 'cmap'].map(table);
	const em = d.getUint16(head + 18);
	const longLoca = d.getInt16(head + 50) === 1;
	const widths = d.getUint16(table('hhea') + 34);

	// The table for Windows' Unicode characters, which every font has (format 4)
	let chars = 0;
	for (let i = 0; i < d.getUint16(cmap + 2); i++) {
		const at = cmap + d.getUint32(cmap + 8 + 8 * i);
		if (d.getUint16(cmap + 4 + 8 * i) === 3 && d.getUint16(at) === 4) chars = at;
	}
	if (!chars) throw new Error('The font has no character table of format 4');
	const segments = d.getUint16(chars + 6);

	/** The number of a character's glyph; 0 is "none". */
	function indexOf(code: number): number {
		for (let i = 0; i < segments; i += 2) {
			const end = d.getUint16(chars + 14 + i);
			if (code > end) continue;
			const start = d.getUint16(chars + 16 + segments + i);
			if (code < start) return 0;
			const delta = d.getUint16(chars + 16 + 2 * segments + i);
			const at = chars + 16 + 3 * segments + i;
			const offset = d.getUint16(at);
			if (!offset) return (code + delta) & 0xffff;
			const index = d.getUint16(at + offset + 2 * (code - start));
			return index && (index + delta) & 0xffff;
		}
		return 0;
	}

	/** A glyph's outline in the font's own units, up being positive. */
	function outline(index: number): Path {
		const offset = (i: number) => (longLoca ? d.getUint32(loca + 4 * i) : 2 * d.getUint16(loca + 2 * i));
		if (offset(index) === offset(index + 1)) return [];
		let at = glyf + offset(index);
		const contours = d.getInt16(at);
		at += 10;
		if (contours < 0) return composite(at);

		const ends = Array.from({ length: contours }, (_, i) => d.getUint16(at + 2 * i));
		at += 2 * contours;
		at += 2 + d.getUint16(at); // the hints
		const count = ends[contours - 1] + 1;
		const flags: number[] = [];
		while (flags.length < count) {
			const flag = d.getUint8(at++);
			flags.push(flag);
			if (flag & 8) for (let n = d.getUint8(at++); n > 0; n--) flags.push(flag);
		}
		// Each coordinate is the step from the one before: a byte with its sign in the flags, two bytes, or no step
		const steps = (short: number, same: number) => {
			let value = 0;
			return flags.map((flag) => {
				if (flag & short) value += flag & same ? d.getUint8(at++) : -d.getUint8(at++);
				else if (!(flag & same)) {
					value += d.getInt16(at);
					at += 2;
				}
				return value;
			});
		};
		const xs = steps(2, 16);
		const ys = steps(4, 32);

		const path: Path = [];
		for (let c = 0, first = 0; c < contours; first = ends[c++] + 1) {
			const points = xs.slice(first, ends[c] + 1).map((x, i) => ({ x, y: ys[first + i], on: (flags[first + i] & 1) === 1 }));
			const middle = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
			// Between two points that are off the curve stands one on it that the font leaves out
			const full = points.flatMap((p, i) => {
				const before = points.at(i - 1)!;
				return p.on || before.on ? [p] : [middle(before, p), p];
			});
			const start = full.findIndex((p) => p.on);
			if (start < 0) continue;
			const round = [...full.slice(start), ...full.slice(0, start), full[start]];
			path.push(['M', round[0].x, round[0].y]);
			for (let i = 1; i < round.length; i++) {
				if (round[i].on) path.push(['L', round[i].x, round[i].y]);
				else path.push(['Q', round[i].x, round[i].y, round[i + 1].x, round[++i].y]);
			}
		}
		return path;
	}

	/** A letter made of others: ї is ı and two dots. */
	function composite(at: number): Path {
		const path: Path = [];
		for (let more = true; more; ) {
			const flags = d.getUint16(at);
			const part = d.getUint16(at + 2);
			at += 4;
			const wide = (flags & 1) === 1;
			const dx = wide ? d.getInt16(at) : d.getInt8(at);
			const dy = wide ? d.getInt16(at + 2) : d.getInt8(at + 1);
			at += wide ? 4 : 2;
			const scale = () => {
				at += 2;
				return d.getInt16(at - 2) / 16384;
			};
			let [a, b, c, e] = [1, 0, 0, 1];
			if (flags & 8) a = e = scale();
			else if (flags & 0x40) [a, e] = [scale(), scale()];
			else if (flags & 0x80) [a, b, c, e] = [scale(), scale(), scale(), scale()];
			path.push(...mapPath(outline(part), (x, y) => [a * x + c * y + dx, b * x + e * y + dy]));
			more = (flags & 0x20) !== 0;
		}
		return path;
	}

	const read = new Map<string, Glyph | null>();
	return {
		glyph(char) {
			const known = read.get(char);
			if (known !== undefined) return known;
			const index = indexOf(char.codePointAt(0)!);
			let glyph: Glyph | null = null;
			if (index) {
				const path = mapPath(outline(index), (x, y) => [x / em, -y / em]);
				const xs = path.flatMap((step) => (step[0] === 'Q' ? [step[1], step[3]] : [step[1]]));
				const ys = path.flatMap((step) => (step[0] === 'Q' ? [step[2], step[4]] : [step[2]]));
				glyph = {
					advance: d.getUint16(hmtx + 4 * Math.min(index, widths - 1)) / em,
					path,
					left: xs.length ? Math.min(...xs) : 0,
					right: xs.length ? Math.max(...xs) : 0,
					top: ys.length ? Math.min(...ys) : 0
				};
			}
			read.set(char, glyph);
			return glyph;
		}
	};
}

/** The path with every point moved by `to`. */
export function mapPath(path: Path, to: (x: number, y: number) => [number, number]): Path {
	return path.map((step) => (step[0] === 'Q' ? ['Q', ...to(step[1], step[2]), ...to(step[3], step[4])] : [step[0], ...to(step[1], step[2])]));
}
