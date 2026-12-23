// Tells the server which built file holds the interface text of each language,
// so that a page names its own (`__TEXT_FILES__` in src/hooks.server.ts). The
// browser would otherwise learn of it only once the first scripts ran, and the
// service worker, which keeps the files a page names, would keep a page for use
// without a connection and not its words.
//
// SvelteKit builds the server first and the browser's files after it, so the
// names are written into the finished server. Without any, as in `npm run dev`,
// the page names no file and only starts a moment later.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const TOKEN = '__TEXT_FILES__';
const LANGS = ['en', 'uk'];

export function textFiles(root = process.cwd()): Plugin {
	return {
		name: 'text-files',
		apply: 'build',
		applyToEnvironment: (environment) => environment.name === 'client',
		writeBundle(_options, bundle) {
			const files: Record<string, string> = {};
			for (const chunk of Object.values(bundle)) {
				if (chunk.type !== 'chunk') continue;
				const lang = LANGS.find((each) => chunk.facadeModuleId?.replaceAll('\\', '/').endsWith(`/src/lib/i18n/${each}.ts`));
				if (lang) files[lang] = `/${chunk.fileName}`;
			}
			// Better no build than one where each page waits for its words
			for (const lang of LANGS) if (!files[lang]) throw new Error(`text-files: no built file holds i18n/${lang}.ts alone`);
			const server = join(root, '.svelte-kit/output/server');
			let written = 0;
			for (const name of readdirSync(server, { recursive: true, encoding: 'utf8' })) {
				if (!name.endsWith('.js')) continue;
				const source = readFileSync(join(server, name), 'utf8');
				if (!source.includes(TOKEN)) continue;
				writeFileSync(join(server, name), source.replaceAll(TOKEN, JSON.stringify(files)));
				written++;
			}
			if (!written) throw new Error(`text-files: ${TOKEN} was not found in ${server}`);
		}
	};
}
