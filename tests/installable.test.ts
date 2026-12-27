// What a phone needs to install the site as an app: the manifest, its icons,
// the offline page and the service worker's rule about pages. Needs no
// database, so it also runs in CI. Whether a real browser offers "Install" is
// seen in the browser: Chrome's Application panel reads the same manifest.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { KEPT_PAGES } from '../src/lib/offline.ts';
import { BAR, barColours } from '../src/lib/settings.ts';

interface Icon {
	src: string;
	sizes: string;
	type: string;
	purpose: string;
}

const manifest = JSON.parse(readFileSync('static/manifest.webmanifest', 'utf8'));
const icons: Icon[] = manifest.icons;

test('the page names the manifest, and the manifest opens the site as an app', () => {
	assert.match(readFileSync('src/app.html', 'utf8'), /<link rel="manifest" href="\/manifest\.webmanifest" \/>/);
	assert.ok(manifest.name.includes('Nebokrai'));
	// Under a home-screen icon there is room for about 12 letters
	assert.ok(manifest.short_name.length <= 12, `short_name is ${manifest.short_name.length} letters`);
	// No address bar: the thing that makes it an app, and what a Trusted Web Activity asks for
	assert.equal(manifest.display, 'standalone');
	assert.equal(manifest.scope, '/');
	assert.ok(manifest.start_url.startsWith(manifest.scope), 'the app opens inside its own scope');
	// The splash screen and the app's bar take the page's colour (--bg in src/app.css, light)
	assert.equal(manifest.theme_color, BAR.light);
	assert.equal(manifest.background_color, BAR.light);
});

test('the phone’s bar has the colour of the page in every theme', () => {
	const css = readFileSync('src/app.css', 'utf8');
	const page = (theme: string) => new RegExp(`:root\\[data-theme='${theme}'\\] \\{\\s+--bg: (#[0-9a-f]{6});`).exec(css)?.[1];
	assert.equal(BAR.dark, page('dark'));
	assert.equal(BAR.sepia, page('sepia'));
	assert.equal(BAR.light, /:root \{[^}]*?--bg: (#[0-9a-f]{6});/.exec(css)?.[1]);
	// Until a theme is chosen the phone's own decides; a chosen one is the same on every phone
	assert.deepEqual(barColours('system'), { light: BAR.light, dark: BAR.dark });
	assert.deepEqual(barColours('dark'), { light: BAR.dark, dark: BAR.dark });
	const html = readFileSync('src/app.html', 'utf8');
	for (const phone of ['light', 'dark']) {
		assert.ok(html.includes(`<meta name="theme-color" content="%app.bar.${phone}%" media="(prefers-color-scheme: ${phone})" />`));
	}
});

test('every icon is a PNG of the size the manifest says', () => {
	for (const icon of icons) {
		const path = 'static' + icon.src;
		assert.ok(existsSync(path), `${icon.src} is in static/`);
		const png = readFileSync(path);
		assert.equal(png.subarray(1, 4).toString('latin1'), 'PNG', `${icon.src} is a PNG`);
		assert.equal(icon.type, 'image/png');
		// A PNG states its width and height in bytes 16 to 23
		assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes, icon.src);
	}
});

test('the icons are the ones Chrome and Android ask for', () => {
	const has = (sizes: string, purpose: string) => icons.some((icon) => icon.sizes === sizes && icon.purpose === purpose);
	// Chrome offers to install only with both of these
	assert.ok(has('192x192', 'any'), 'a 192 pixel icon');
	assert.ok(has('512x512', 'any'), 'a 512 pixel icon');
	// Android cuts the home-screen icon to its own shape: without a maskable one it shrinks the plain icon onto a white disc
	assert.ok(has('512x512', 'maskable'), 'a maskable icon');
	// One purpose to an icon: "any maskable" shows the padded icon where the plain one was wanted
	for (const icon of icons) assert.match(icon.purpose, /^(any|maskable)$/, icon.src);
});

test('the shortcuts lead to pages of the site', () => {
	for (const shortcut of manifest.shortcuts) {
		assert.ok(shortcut.name && shortcut.url.startsWith(manifest.scope), shortcut.url);
		assert.ok(existsSync(`src/routes${shortcut.url}/+page.svelte`), `${shortcut.url} is a page`);
	}
});

test('the offline page stands alone and stays out of search engines', () => {
	const page = readFileSync('static/offline.html', 'utf8');
	// Nothing it would have to fetch: with no connection, it could not
	assert.doesNotMatch(page, /<script|<link rel="stylesheet"|@import|url\(/);
	assert.match(page, /<meta name="robots" content="noindex" \/>/);
	// Both languages: the page cannot know which one the visitor chose
	assert.match(page, /You are offline/);
	assert.match(page, /<section lang="uk">/);
	// Cloudflare serves the file at /offline as well; the one line covers both
	assert.match(readFileSync('static/robots.txt', 'utf8'), /^Disallow: \/offline$/m);
});

test('the service worker keeps no page that is anyone’s', () => {
	const worker = readFileSync('src/service-worker/index.ts', 'utf8');
	assert.match(worker, /const OFFLINE = '\/offline\.html';/);
	// Three things are put in a cache: the offline page, the pages kept for use
	// without a connection in each language, and those pages' files. Any other page would show one visitor's settings
	// or saved words to the next, and so would those asked for with cookies.
	const puts = worker.match(/\.(put|addAll)\([^,]*|cache\.add\([^,]*/g) ?? [];
	assert.deepEqual(puts.sort(), ['.put(OFFLINE', '.put(address', '.put(page']);
	assert.ok(worker.includes('cache.put(OFFLINE, page)'));
	assert.deepEqual(Object.values(KEPT_PAGES), ['/review/offline', '/phrases/offline', '/saved/offline']);
	assert.ok(worker.includes('Object.values(KEPT_PAGES)) if (page === wanted ||'));
	assert.ok(worker.includes('for (const page of addresses) {'));
	assert.ok(worker.includes("fetch(page, { credentials: 'omit', cache: 'reload' })"));
	// The way to each is in the offline page, hidden until it is kept
	const offline = readFileSync('static/offline.html', 'utf8');
	for (const page of Object.values(KEPT_PAGES)) assert.ok(offline.includes(` data-kept="${page}" hidden>`), page);
	assert.ok(worker.includes('replace(`data-kept="${each}" hidden`, `data-kept="${each}"`)'));
	// Not the answer as it came: one that arrived by a redirect cannot answer a visit
	assert.ok(worker.includes('new Response(await response.blob(),'));
	// And only a visit to a page, a file of the build or the sound of a line is answered by the worker at all
	assert.ok(worker.includes("if (request.mode !== 'navigate') return;"));
});
