// Names the code and the dictionary behind an answer kept in Cloudflare's
// cache (src/lib/server/cache.ts), so a kept answer is used for as long as
// asking again would give the same one, and no longer.
//
// A release used to end every kept answer, whatever it changed. On 22 December
// 2026 there were some thirty in a day, most of them of texts and pages, and nearly
// every visitor who looked up a word waited for the database again. In the 25
// releases before this was written, the code of the search changed in four.
//
// A file that keeps answers writes `__ANSWER_CODE__`, and the build puts a
// short hash in its place: of that file, of every file of ours it imports, and
// theirs, and of the databases named in wrangler.jsonc. Nobody has to remember
// to raise a number when an answer changes its shape. A change to a comment
// alters the hash too; that costs one round of database reads.
//
// What it cannot see is a row changed in the live database without a release:
// such an answer is renewed by its age (src/lib/server/kept.ts).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';

const TOKEN = '__ANSWER_CODE__';

// `import … from 'x'`, `export … from 'x'`, `import 'x'` and `import('x')`.
// A line that imports types alone leaves nothing in the build.
const FROM = /^[ \t]*(?:import|export)\b(?!\s+type\b)(?:[^;'"]*?\bfrom)?\s*['"]([^'"]+)['"]/gm;
const LATER = /\bimport\(\s*['"]([^'"]+)['"]/g;

/** The files of ours that `source`, the text of `file`, imports. Packages and SvelteKit's own modules are left out. */
function imported(root: string, file: string, source: string): string[] {
	const names = [...source.matchAll(FROM), ...source.matchAll(LATER)].map((match) => match[1]);
	return names.flatMap((name) => {
		const bare = name.replace(/\?.*$/, '');
		const path = bare.startsWith('#lib/') ? join(root, 'src/lib', bare.slice(5))
			: bare.startsWith('.') ? resolve(dirname(file), bare)
			: null;
		if (!path) return [];
		// Better no build than answers kept past a change nobody saw
		if (!existsSync(path)) throw new Error(`answer-code: ${relative(root, file)} imports ${name}, which was not found`);
		return [path];
	});
}

/** `file` and every file of ours it is built from, each once, by their paths from `root`. */
export function builtFrom(root: string, file: string): string[] {
	const found = new Set<string>();
	const follow = (path: string) => {
		if (found.has(path)) return;
		found.add(path);
		if (/\.[jt]s$/.test(path)) for (const next of imported(root, path, readFileSync(path, 'utf8'))) follow(next);
	};
	follow(resolve(root, file));
	return [...found].map((path) => relative(root, path).replaceAll('\\', '/')).sort();
}

/** The hash that stands for the answers `file` makes. */
export function answerCode(root: string, file: string): string {
	const hash = createHash('sha256');
	// The dictionary is replaced by naming another database (data/README.md)
	const ids = readFileSync(join(root, 'wrangler.jsonc'), 'utf8').match(/"database_id":\s*"[^"]+"/g);
	if (!ids) throw new Error('answer-code: wrangler.jsonc names no database');
	hash.update(ids.join('\n'));
	for (const path of builtFrom(root, file)) {
		// Git may write Windows line endings, and a build there is the same site
		hash.update(`\n${path}\n`).update(readFileSync(join(root, path), 'utf8').replaceAll('\r\n', '\n'));
	}
	return hash.digest('hex').slice(0, 12);
}

/** The Vite plugin that writes the hash into each file that asks for it. */
export function answerCodes(root = process.cwd()): Plugin {
	return {
		name: 'answer-codes',
		enforce: 'pre',
		transform(source, id) {
			const file = id.replace(/\?.*$/, '');
			if (!file.endsWith('.ts') || !source.includes(TOKEN)) return;
			return { code: source.replaceAll(TOKEN, JSON.stringify(answerCode(root, file))), map: null };
		}
	};
}
