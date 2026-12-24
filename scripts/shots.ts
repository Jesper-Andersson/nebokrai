// Photograph the site's pages before and after a change to its design, and
// lay the pairs side by side on one sheet.
//   npm run shots -- before                 with `npm run dev` running
//   (change the design)
//   npm run shots -- after
//   then open .output/shots/index.html: the pairs that differ come first
//
//   npm run shots -- after --base http://localhost:5191 --pages /learn,/saved
//
// Every page is taken at two widths (a laptop and a phone), in the three
// themes and in both languages: a change that is right in light English is
// often wrong in dark Ukrainian on a phone. The pictures are whole pages, not
// only what fits a window.
//
// It drives an installed Chrome or Edge without a window (browser.ts). The
// theme is the site's own cookie (src/lib/settings.ts), the language is in the address.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { localPath } from '../src/lib/address.ts';
import type { Lang } from '../src/lib/settings.ts';
import { findBrowser, openBrowser } from './browser.ts';

// One of each kind of page: the search, a search's results, a word, the
// dashboards, a list, a page of text, and the style guide.
const PAGES = [
	'/',
	'/?q=кава',
	'/word/kava',
	'/learn',
	'/saved',
	'/review',
	'/review/hard',
	'/alphabet',
	'/phrases',
	'/stress',
	'/look-alikes',
	'/your-name',
	'/from-home',
	'/spelling',
	'/typing',
	'/listening',
	'/build',
	'/check',
	'/check/everyday',
	'/teachers',
	'/is-ukrainian-hard',
	'/russian-or-ukrainian',
	'/dialogues',
	'/dialogues/cafe',
	'/moving-to-ukraine',
	'/moving-to-ukraine/taxi',
	'/poems',
	'/poems/hope',
	'/poems/groves',
	'/modern-texts',
	'/modern-texts/a-programmers-diary',
	'/in-ukrainian',
	'/in-ukrainian/friend',
	'/vocabulary',
	'/sound-and-spelling',
	'/reading',
	'/look-up',
	'/topics',
	'/topics/cafe',
	'/numbers',
	'/numbers/time',
	'/grammar',
	'/grammar/cases',
	'/grammar/cases/genitive',
	'/common-words',
	'/about',
	'/dev/styleguide'
];
const WIDTHS = [1280, 390];
const THEMES = ['light', 'dark', 'sepia'];
const LANGS = ['en', 'uk'];
const OUT = '.output/shots';

const args = process.argv.slice(2);
const option = (name: string) => {
	const at = args.indexOf(`--${name}`);
	return at === -1 ? undefined : args[at + 1];
};
const label = args[0];
if (label !== 'before' && label !== 'after') {
	console.error('Say which set this is: npm run shots -- before   or   npm run shots -- after');
	process.exit(1);
}
const base = (option('base') ?? 'http://localhost:5173').replace(/\/$/, '');
const pages = option('pages')?.split(',') ?? PAGES;
const browser = findBrowser(option('browser'));
if (!browser) {
	console.error('No Chrome, Edge or Chromium found. Give the path to one: --browser <path>');
	process.exit(1);
}

try {
	await fetch(base, { signal: AbortSignal.timeout(5000) });
} catch {
	console.error(`Nothing answers at ${base}. Start \`npm run dev\`, or name the address: --base http://localhost:<port>`);
	process.exit(1);
}

// /word/kava → word-kava; / → home; /?q=кава → q-кава
const fileName = (page: string) =>
	page
		.replace(/[^\p{L}\p{N}]+/gu, '-')
		.replace(/^-|-$/g, '') || 'home';

// ---- The browser ----

const { send, on, close } = await openBrowser(browser);

/** Resolves when the page has loaded and has asked for nothing for half a second. */
function settled(): Promise<void> {
	return new Promise((resolve) => {
		const giveUp = setTimeout(resolve, 20_000);
		on('Page.lifecycleEvent', ({ name }) => {
			if (name !== 'networkIdle') return;
			clearTimeout(giveUp);
			resolve();
		});
	});
}

await send('Page.enable');
await send('Page.setLifecycleEventsEnabled', { enabled: true });
// Nothing caught halfway through opening
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

// ---- The pictures ----

const folder = join(OUT, label);
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });

let taken = 0;
const total = pages.length * WIDTHS.length * THEMES.length * LANGS.length;
for (const page of pages) {
	for (const width of WIDTHS) {
		await send('Emulation.setDeviceMetricsOverride', {
			width,
			height: 900,
			deviceScaleFactor: 1,
			mobile: width < 600
		});
		for (const theme of THEMES) {
			for (const lang of LANGS) {
				await send('Network.setCookie', { name: 'theme', value: theme, url: base });
				const idle = settled();
				await send('Page.navigate', { url: base + encodeURI(localPath(page, lang as Lang)) });
				await idle;
				// The fonts are in, and what a page draws once it runs (the saved
				// words, the style guide) has had its turn.
				await send('Runtime.evaluate', {
					expression: 'document.fonts.ready.then(() => new Promise((done) => setTimeout(done, 300)))',
					awaitPromise: true
				});
				const { cssContentSize } = await send('Page.getLayoutMetrics');
				const { data } = await send('Page.captureScreenshot', {
					format: 'png',
					captureBeyondViewport: true,
					clip: { x: 0, y: 0, width, height: Math.min(Math.ceil(cssContentSize.height), 12_000), scale: 1 }
				});
				writeFileSync(join(folder, `${fileName(page)}.${width}.${theme}.${lang}.png`), Buffer.from(data, 'base64'));
				process.stdout.write(`\r${++taken} of ${total}`);
			}
		}
	}
}
process.stdout.write('\n');

await close();

// ---- The sheet ----

const list = (set: string) => (existsSync(join(OUT, set)) ? readdirSync(join(OUT, set)).filter((f) => f.endsWith('.png')) : []);
const before = new Set(list('before'));
const after = new Set(list('after'));
const names = [...new Set([...before, ...after])].sort();
const same = (name: string) =>
	before.has(name) &&
	after.has(name) &&
	readFileSync(join(OUT, 'before', name)).equals(readFileSync(join(OUT, 'after', name)));

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const picture = (set: string, name: string, has: boolean) =>
	has
		? `<a href="${set}/${escape(name)}"><img loading="lazy" src="${set}/${escape(name)}" alt="${set}"></a>`
		: `<p class="none">No picture in "${set}"</p>`;
const pair = (name: string) => `
<section>
	<h2>${escape(name.replace(/\.png$/, '').split('.').join(' · '))}</h2>
	<div class="pair">${picture('before', name, before.has(name))}${picture('after', name, after.has(name))}</div>
</section>`;

const compared = before.size > 0 && after.size > 0;
const changed = compared ? names.filter((name) => !same(name)) : [];
const unchanged = compared ? names.filter((name) => same(name)) : names;

writeFileSync(
	join(OUT, 'index.html'),
	`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Before and after</title>
<style>
	body { margin: 2rem; background: #e9e7e1; color: #16181d; font: 15px/1.4 system-ui, sans-serif; }
	h1 { margin: 2rem 0 0.25rem; font-size: 1.4rem; }
	h2 { margin: 2rem 0 0.5rem; font-size: 1rem; }
	.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: start; }
	img { display: block; max-width: 100%; border: 1px solid #b9b5a8; }
	.none, .count { color: #646a76; }
</style>
<p class="count">Left: before. Right: after. A picture opens at full size.</p>
${
	compared
		? `<h1>Changed (${changed.length})</h1>${changed.map(pair).join('') || '<p class="none">Nothing differs.</p>'}
<h1>The same (${unchanged.length})</h1>${unchanged.map(pair).join('')}`
		: `<h1>Only one set so far (${names.length})</h1>${names.map(pair).join('')}`
}
</html>
`
);

console.log(`${taken} pictures in ${folder}`);
if (compared) console.log(`${changed.length} differ, ${unchanged.length} are the same`);
console.log(`Sheet: ${join(OUT, 'index.html')}`);
