// Which releases end a kept answer (scripts/answer-code.ts).
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { answerCode, builtFrom } from '../scripts/answer-code.ts';

const ROOT = join(import.meta.dirname, '..');
const SEARCH = 'src/routes/api/search/+server.ts';
const WORD = 'src/routes/word/[word]/+page.server.ts';

test('a search depends on the search, its word list and the way it is kept, not on the texts of the site', () => {
	const files = builtFrom(ROOT, SEARCH);
	for (const file of [SEARCH, 'src/lib/search/search.ts', 'src/lib/search/normalize.ts', 'src/lib/search/english.json', 'src/lib/server/kept.ts']) {
		assert.ok(files.includes(file), file);
	}
	assert.ok(builtFrom(ROOT, WORD).includes('src/lib/search/word.ts'));
	// Texts change in nearly every release. Were they in here, the answers would not outlive one.
	for (const root of [SEARCH, WORD]) assert.deepEqual(builtFrom(ROOT, root).filter((file) => file.startsWith('src/lib/i18n')), [], root);
});

test('every file that keeps answers names its code, and no key is kept by two files', () => {
	const keys = new Map<string, string>();
	for (const file of readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })) {
		if (!file.endsWith('.ts') || file.endsWith('cache.ts')) continue;
		const source = readFileSync(join(ROOT, 'src', file), 'utf8');
		for (const [, key, code] of source.matchAll(/\bcached(?:Json)?\(\s*(`[^`]*`|\w+),\s*(\w+)/g)) {
			assert.equal(code, '__ANSWER_CODE__', file);
			const name = key.replace(/\$\{(?:url\.)?origin\}/, '');
			assert.ok(!keys.has(name) || keys.get(name) === file, `${name} in ${file} and ${keys.get(name)}`);
			keys.set(name, file);
		}
	}
	assert.ok(keys.size > 15, `${keys.size} keys found`);
});

test('the hash changes with the code, a file it imports or the dictionary, and with nothing else', () => {
	const root = mkdtempSync(join(tmpdir(), 'answer-code-'));
	try {
		mkdirSync(join(root, 'src/lib'), { recursive: true });
		const write = (file: string, text: string) => writeFileSync(join(root, file), text);
		cpSync(join(ROOT, 'wrangler.jsonc'), join(root, 'wrangler.jsonc'));
		write('src/page.ts', "import {\n\ta,\n\tb\n} from '#lib/a.ts';\nimport type { T } from './gone.ts';\nimport { error } from '@sveltejs/kit';\n");
		write('src/lib/a.ts', "export { b } from './b.ts';\nexport const a = 1;\n");
		write('src/lib/b.ts', "import words from './words.json' with { type: 'json' };\nexport const b = words;\n");
		write('src/lib/words.json', '["a"]');
		write('src/lib/other.ts', 'export const other = 1;\n');
		const code = () => answerCode(root, 'src/page.ts');
		assert.deepEqual(builtFrom(root, 'src/page.ts'), ['src/lib/a.ts', 'src/lib/b.ts', 'src/lib/words.json', 'src/page.ts']);

		const first = code();
		write('src/lib/other.ts', 'export const other = 2;\n');
		write('src/lib/a.ts', "export { b } from './b.ts';\r\nexport const a = 1;\r\n");
		assert.equal(code(), first, 'another file, or Windows line endings');
		write('src/lib/words.json', '["b"]');
		const second = code();
		assert.notEqual(second, first, 'a file two imports away');
		const config = readFileSync(join(root, 'wrangler.jsonc'), 'utf8');
		write('wrangler.jsonc', config.replace(/"database_id": "\w/, '"database_id": "X'));
		assert.notEqual(code(), second, 'another dictionary');

		write('src/lib/b.ts', "import x from './missing.ts';\n");
		assert.throws(code, /missing\.ts/);
	} finally {
		rmSync(root, { recursive: true });
	}
});

test('a word\'s page brings no poems, texts or dialogues with it', () => {
	// word-seo.ts is all of it that the page asks of what search engines are told
	const files = builtFrom(ROOT, 'src/lib/word-seo.ts').map((file) => file.replace('src/lib/', ''));
	for (const heavy of ['poems.ts', 'modern-texts.ts', 'dialogues.ts', 'practice/intros.ts', 'seo.ts']) assert.ok(!files.includes(heavy), heavy);
	const page = readFileSync(join(ROOT, 'src/routes/word/[word]/+page.svelte'), 'utf8');
	assert.doesNotMatch(page, /from '#lib\/(seo|poems|modern-texts)\.ts'/);
});

test('a page that shows what a rule of choosing says does not bring the sentences written for it', () => {
	assert.deepEqual(builtFrom(ROOT, 'src/lib/practice/choice-rules.ts'), ['src/lib/practice/choice-rules.ts']);
	for (const page of ['src/lib/RuleCard.svelte', 'src/routes/grammar/[lesson]/+page.svelte']) {
		assert.doesNotMatch(readFileSync(join(ROOT, page), 'utf8'), /practice\/choice\.ts'/, page);
	}
});
