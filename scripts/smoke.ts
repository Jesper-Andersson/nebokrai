// Open the built site in a browser and use it, before it is released.
//   npm run build && npm run smoke
//
// The other tests run the site's code without a page, so a page that failed to
// draw, or a script its own Content-Security-Policy refused, passed all of them.
// This opens each kind of page, asks for the picture its link shows in a chat, and does the four things most visits are made of:
// search, read a word's page, save the word, tap a word in a story. It goes back as a phone does. Then it holds
// back the scripts, as a slow connection does, and one, as happens in the seconds of a release, and last it stops the
// site and opens a dialogue without it. It fails on
// an answer that is not 200, on an error in the page's console and on a step
// that does not get where it should.
//
// How the site is run, and with which dictionary, is told in site.ts.
import { localPath } from '../src/lib/address.ts';
import { DIALOGUES } from '../src/lib/dialogues.ts';
import { SPOKEN } from '../src/lib/spoken.ts';
import { findBrowser, openBrowser } from './browser.ts';
import { startSite, stop } from './site.ts';

const PORT = 8799;
const BASE = `http://localhost:${PORT}`;

// One of each kind of page. Not /stats, /suggestions and /dev, which answer 404 to a visitor.
const PAGES = [
	'/', '/?q=кава', '/word/kava', '/words', '/words/%D0%BA', '/common-words', '/learn', '/alphabet', '/phrases',
	'/dialogues', '/dialogues/cafe', '/poems', '/poems/hope', '/poems/seamstress', '/poems/groves', '/modern-texts', '/modern-texts/two-summits', '/topics', '/topics/cafe', '/numbers', '/numbers/time', '/in-ukrainian', '/in-ukrainian/friend', '/grammar', '/grammar/points', '/grammar/cases', '/grammar/cases/genitive', '/practice', '/stress', '/look-alikes', '/from-home', '/spelling', '/listening', '/build', '/check', '/check/everyday', '/your-name', '/read', '/read/your-text', '/vocabulary', '/sound-and-spelling', '/reading', '/look-up',
	'/placement', '/review', '/review/offline', '/review/hard', '/saved', '/saved/offline', '/list', '/list#n=Lesson+1&c=2&w=kava.vodaX', '/import', '/resources', '/about', '/teachers', '/typing', '/is-ukrainian-hard', '/russian-or-ukrainian', '/sources', '/privacy', '/report',
	'/support', '/extension', '/updates',
	'/moving-to-ukraine', '/moving-to-ukraine/taxi', '/dialogues/taxi',
	'/phrases/offline', '/phrases/offline?at=/dialogues/cafe'
];

const browser = findBrowser(process.argv[2]) ?? stop('No Chrome, Edge or Chromium found. Give the path to one: npm run smoke -- <path>');
const { site } = await startSite('.output/smoke', PORT);

// ---- The visit ----

const page = await openBrowser(browser);
const problems: { at: string; what: string }[] = [];
let at = '';
// What a step brings about itself and the console rightly tells of. Asked as each
// message comes and not at the end of the step: the browser asks for the site's
// icon when it likes, and a release was held up when it was refused just after.
let expected: RegExp | null = null;
const problem = (what: string) => {
	if (!expected?.test(what)) problems.push({ at, what });
};

// Pictures of other sites (Wikimedia, GitHub) may not load; that says nothing about this one
const ours = (url: string | undefined) => !url || url.startsWith(BASE);
page.on('Runtime.exceptionThrown', ({ exceptionDetails: e }) => problem(e.exception?.description ?? e.text));
page.on('Runtime.consoleAPICalled', ({ type, args }) => {
	if (type === 'error') problem(args.map((a: { value?: unknown; description?: string }) => a.value ?? a.description).join(' '));
});
page.on('Log.entryAdded', ({ entry }) => {
	if (entry.level === 'error' && (entry.source === 'security' || ours(entry.url))) problem(`${entry.text} ${entry.url ?? ''}`);
});
page.on('Network.responseReceived', ({ type, response }) => {
	if (type === 'Document' && response.status !== 200 && ours(response.url)) problem(`answered ${response.status}`);
});
for (const part of ['Page', 'Runtime', 'Log', 'Network']) await page.send(`${part}.enable`);
await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

async function evaluate(expression: string): Promise<unknown> {
	const { result, exceptionDetails } = await page.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
	// The page can be on its way to the next one
	return exceptionDetails ? undefined : result.value;
}

/** Wait until `expression` holds in the page; without it within ten seconds, `what` is a problem. */
async function until(expression: string, what: string): Promise<boolean> {
	for (const end = Date.now() + 10_000; Date.now() < end; ) {
		if (await evaluate(expression).catch(() => false)) return true;
		await new Promise((done) => setTimeout(done, 50));
	}
	problem(what);
	return false;
}

async function open(path: string) {
	await page.send('Page.navigate', { url: BASE + encodeURI(decodeURI(path)) });
	await until(`location.href.startsWith(${JSON.stringify(BASE)}) && document.readyState === 'complete' && document.querySelector('main h1')`, 'no heading in the page');
	// Nothing in the page says that its script has taken over from the server's
	// markup. 300 ms after the load it has, and has drawn what it draws by itself.
	await new Promise((done) => setTimeout(done, 300));
}

/** Press what the selector finds, with a mouse at its middle, as a visitor does. */
async function press(selector: string, what: string): Promise<boolean> {
	const find = `document.querySelector(${JSON.stringify(selector)})`;
	if (!(await until(find, `${what} is not there`))) return false;
	// Once it stands still: a page just come to is still being laid out and
	// scrolled, and one press in three on a story's word landed beside it.
	type Box = { x: number; y: number };
	const measure = async () => (await evaluate(
		`(() => { const e = ${find}; e?.scrollIntoView({ block: 'center' }); const b = e?.getBoundingClientRect(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`
	)) as Box | undefined;
	let box = await measure();
	for (let still = 0, tries = 0; still < 4 && tries < 100; tries++) {
		await new Promise((done) => setTimeout(done, 50));
		const now = await measure();
		still = now && box && now.x === box.x && now.y === box.y ? still + 1 : 0;
		box = now;
	}
	if (!box) {
		problem(`${what} went away`);
		return false;
	}
	const mouse = { ...box, button: 'left', clickCount: 1 };
	await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse });
	await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse });
	return true;
}

// Every page, on a phone in English and on a laptop in Ukrainian
for (const [lang, width] of [['en', 390], ['uk', 1280]] as const) {
	await page.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
	// No cookie: the address alone has to say it, as it does for a search engine
	for (const path of PAGES) {
		const address = localPath(path, lang);
		at = `${address} (${width}px)`;
		await open(address);
		if ((await evaluate('document.documentElement.lang')) !== lang) problem(`not in ${lang}`);
		// Every link to a page of the site stays in the language, but for the two that change it: in the header and in the footer
		const strays = await evaluate(`[...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')).filter((href) => !/^\\/(login|_app)\\//.test(href) && /^\\/uk(?=[/?#]|$)/.test(href) !== ${lang === 'uk'})`) as string[];
		if (strays.length !== 2) problem(`links into the other language: ${strays.join(' ') || 'none, and there should be two'}`);
		// The picture a chat shows beside a link to it: 16 to 23 are where a PNG says its size
		const picture = String(await evaluate(`document.querySelector('meta[property="og:image"]')?.content`));
		const shown = await fetch(picture).catch(() => null);
		const bytes = Buffer.from((await shown?.arrayBuffer()) ?? new ArrayBuffer());
		if (shown?.status !== 200 || shown.headers.get('content-type') !== 'image/png' || bytes.length < 24 || bytes.readUInt32BE(16) !== 1200 || bytes.readUInt32BE(20) !== 630) {
			problem(`no picture for a shared link: ${picture} answered ${shown?.status}`);
		}
	}
}

at = 'Change the language and go back';
await open('/word/kava');
await press('footer a[hreflang="uk"]', 'the link to the Ukrainian page');
await until(`location.pathname === '/uk/word/kava' && document.documentElement.lang === 'uk'`, 'the page did not change to Ukrainian');
await press('header nav a[href="/uk/learn"]', 'the Ukrainian link to Learn');
await until(`location.pathname === '/uk/learn' && document.querySelector('main h1')`, 'Learn did not open in Ukrainian');
await evaluate('history.back()');
await until(`location.pathname === '/uk/word/kava' && document.documentElement.lang === 'uk'`, 'Back did not return to the Ukrainian page');
// Two pages in English, the language changed on the second: Back shows the first in Ukrainian
await evaluate(`document.cookie = 'lang=en; path=/'`);
await open('/learn');
await press('header nav a[href="/resources"]', 'the link to Resources');
await until(`location.pathname === '/resources'`, 'Resources did not open');
await press('footer a[hreflang="uk"]', 'the link to the Ukrainian page');
await until(`location.pathname === '/uk/resources'`, 'Resources did not change to Ukrainian');
await evaluate('history.back()');
await until(`location.pathname === '/uk/learn' && document.documentElement.lang === 'uk'`, 'Back left the chosen language');
// The choice holds at an address without the language
await page.send('Page.navigate', { url: `${BASE}/word/kava` });
await until(`location.pathname === '/uk/word/kava' && document.readyState === 'complete'`, 'a bare address did not go on to the Ukrainian page');
await new Promise((done) => setTimeout(done, 300));
await press('header a[hreflang="en"]', 'the link to the English page');
await until(`location.pathname === '/word/kava' && document.documentElement.lang === 'en'`, 'the page did not change to English');
await open('/word/kava');
if ((await evaluate('location.pathname')) !== '/word/kava') problem('English was not remembered');

// The link switches a deck on as it is pressed; its address alone led a beginner to a page of settings
at = 'First words, by the address alone';
await open('/review?start');
await until(`document.querySelector('main .answers .ui-btn-primary')`, 'no first card came up');
at = 'Flashcards, for one who has none';
await evaluate('sessionStorage.clear(); localStorage.clear()');
await open('/review');
await press('main .begin .ui-btn-primary', 'the button that starts the first words');
await until(`document.querySelector('main .answers .ui-btn-primary')`, 'the first words did not start');
await evaluate('sessionStorage.clear(); localStorage.clear()');

at = 'Search for кава, open the word and save it';
await open('/');
await press('.searchbox input', 'the search box');
await page.send('Input.insertText', { text: 'кава' });
await press('main a[href="/word/kava"]', 'the word among the results');
await until(`location.pathname === '/word/kava' && document.querySelector('main h1')?.textContent.normalize('NFD').replace(/\\u0301/g, '').includes('кава')`, 'the word’s page did not open');
await press('main .save button[aria-pressed]', 'the button that saves the word');
await until(`document.querySelector('main .save button[aria-pressed="true"]')`, 'the word was not saved');
await open('/saved');
await until(`document.querySelector('main a[href="/word/kava"]')`, 'the word is not on the Saved page');

at = 'Tap a word in a story';
await open('/read');
await press('main a[href^="/read/"]:not([href="/read/your-text"])', 'a story');
await press('main .ui-gloss-word', 'a word in the story');
await until(`document.querySelector('.ui-gloss .ui-gloss-meaning')`, 'the card has no meaning');

// Android's Back (src/lib/back.ts). A browser without a window has no such button,
// so the newest CloseWatcher is asked to close, which is what the button does.
at = 'Back on a phone, with the settings open and in a round';
await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
const { identifier } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `{
	const watchers = [];
	window.CloseWatcher = class extends CloseWatcher {
		constructor() { super(); watchers.push(this); }
		destroy() { watchers.splice(watchers.indexOf(this), 1); super.destroy(); }
	};
	window.goBack = () => watchers.length ? watchers.pop().requestClose() : history.back();
}` });
await open('/learn');
await press('header nav a[href="/resources"]', 'the link to Resources');
await until(`location.pathname === '/resources'`, 'Resources did not open');
await press('header [aria-label="Settings"]', 'the settings button');
await until(`document.querySelector('.ui-settings')`, 'the settings did not open');
await evaluate('goBack()');
await until(`!document.querySelector('.ui-settings') && location.pathname === '/resources'`, 'Back did not shut the settings and stay');
await evaluate('goBack()');
await until(`location.pathname === '/learn'`, 'the next Back did not leave the page');
await open('/numbers/time');
await press('main .ui-btn-primary', 'the button that starts the practice');
await until(`document.querySelector('.ui-round-bar')`, 'the round did not start');
await evaluate('goBack()');
await until(`!document.querySelector('.ui-round-bar') && location.pathname === '/numbers/time'`, 'Back did not end the round and stay');
await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });

// On a slow phone the buttons are there seconds before the scripts are (src/app.html)
at = 'Pressed before the scripts have come';
await page.send('Network.setBypassServiceWorker', { bypass: true });
let held: string[] | null = [];
page.on('Fetch.requestPaused', ({ requestId }) => {
	if (held) held.push(requestId);
	else void page.send('Fetch.continueRequest', { requestId });
});
/** Open the page with its scripts held back, press, and let them come. */
async function pressEarly(path: string, selector: string, what: string) {
	held = [];
	await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/_app/*.js' }] });
	await page.send('Page.navigate', { url: BASE + path });
	await until(`location.pathname === '${path}' && document.readyState !== 'loading'`, `${path} was not drawn`);
	await press(selector, what);
	const waiting = held;
	held = null;
	for (const requestId of waiting) void page.send('Fetch.continueRequest', { requestId });
}
await pressEarly('/practice', 'main .go .ui-btn-primary', 'the button that starts a round');
await until(`document.querySelector('main .bar .ui-badge')`, 'the round did not start by itself');
await page.send('Fetch.disable');
// кава was saved above, which the page drawn by the server does not know
await pressEarly('/word/kava', 'main .save button[aria-pressed]', 'the button that saves the word');
await until(`document.querySelector('main .save button[aria-pressed="true"]')`, 'the word saved was not shown as saved');
await new Promise((done) => setTimeout(done, 300));
if (!(await evaluate(`localStorage.getItem('saved')?.includes('кава')`))) problem('a press on Save took the word out');
await page.send('Fetch.disable');

// Right after a release Cloudflare can have a page and not yet its script
// (src/app.html). The page has to come back by itself.
for (const [what, missing] of [['A page’s own script', 'nodes/'], ['The first script', 'entry/start.']] as const) {
	at = `${what} missing for a moment`;
	const html = await (await fetch(`${BASE}/about`)).text();
	const file = [...html.matchAll(/\/_app\/immutable\/[\w./-]+\.js/g)].map(([path]) => path).findLast((path) => path.includes(missing)) ?? stop(`/about names no ${missing}`);
	await page.send('Network.setCacheDisabled', { cacheDisabled: true });
	// What the service worker asks for does not pass through here
	await page.send('Network.setBypassServiceWorker', { bypass: true });
	// The browser asks twice, first ahead of need and then in earnest
	let refusals = 2;
	page.on('Fetch.requestPaused', ({ requestId }) => {
		if (refusals-- > 0) void page.send('Fetch.fulfillRequest', { requestId, responseCode: 404 });
		else void page.send('Fetch.continueRequest', { requestId });
	});
	await page.send('Fetch.enable', { patterns: [{ urlPattern: `*${file}` }] });
	// The missing file itself
	expected = /404|dynamically imported module/;
	await evaluate('sessionStorage.clear()');
	let loads = 0;
	page.on('Page.loadEventFired', () => void loads++);
	await open('/about');
	for (const end = Date.now() + 10_000; loads < 2 && Date.now() < end; ) await new Promise((done) => setTimeout(done, 50));
	if (loads < 2) problem('the page did not load again');
	await until('window.pageRuns && document.readyState === "complete"', 'the script did not start');
	await until(`document.querySelector('main h1')?.textContent.trim() !== 'Something went wrong' && document.querySelector('main h1')?.textContent.trim() !== 'Щось пішло не так'`, 'the error page is shown');
	await page.send('Fetch.disable');
	expected = null;
}

// Last, as the site is stopped for it: cutting the browser's connection leaves the service worker its own
at = 'The kept pages without a connection';
await page.send('Network.setCacheDisabled', { cacheDisabled: false });
await page.send('Network.setBypassServiceWorker', { bypass: false });
await open('/dialogues/cafe');
const isKept = `Promise.all([caches.open('flashcards-page').then((cache) => cache.match('/uk/phrases/offline')), caches.open('spoken').then((cache) => cache.keys())]).then(([page, sounds]) => !!page && sounds.length >= 10)`;
const phrasesKept = await until(isKept, 'the phrases or the dialogue’s sound were not kept');
// A saved word, and what it means
await evaluate(`localStorage.setItem('saved', JSON.stringify([{ word: 'кава', saved_at: Date.now() }]))`);
await open('/saved');
const savedKept = `Promise.all([caches.open('flashcards-page').then((cache) => cache.match('/uk/saved/offline')), caches.open('flashcards').then((cache) => cache.match('/kept/saved'))]).then((kept) => kept.every(Boolean))`;
if (phrasesKept && await until(savedKept, 'the saved words were not kept')) {
	// That nothing answers, until the browser is closed
	expected = /net::ERR_|Failed to load resource/;
	const stopped = new Promise((done) => site.on('exit', done));
	site.kill();
	await stopped;
	await page.send('Page.navigate', { url: `${BASE}/dialogues/cafe` });
	await until(`location.pathname === '/phrases/offline' && document.querySelectorAll('main .line').length === 10`, 'the kept dialogue did not open');
	await until(`fetch('/audio/spoken/' + ${JSON.stringify(SPOKEN[DIALOGUES.cafe[0].text].split('/').pop())}, { headers: { range: 'bytes=0-99' } }).then((answer) => answer.status === 206)`, 'the kept sound did not play');
	await page.send('Page.navigate', { url: `${BASE}/moving-to-ukraine/taxi` });
	await until(`location.search === '?at=/moving-to-ukraine/taxi' && document.querySelector('main h1')?.textContent.includes('taxi')`, 'the kept replies did not open');
	await page.send('Page.navigate', { url: `${BASE}/numbers/prices` });
	await until(`location.search === '?at=/numbers/prices' && document.querySelectorAll('main li .headword').length > 10`, 'the kept prices did not open');
	await page.send('Page.navigate', { url: `${BASE}/topics/cafe` });
	await until(`location.search === '?at=/topics/cafe' && document.querySelectorAll('main li .headword').length === 10`, 'the kept topic did not open');
	await page.send('Page.navigate', { url: `${BASE}/saved` });
	await until(`location.pathname === '/saved/offline' && document.querySelector('main .list')?.textContent.includes('coffee')`, 'the kept saved words did not open');
}

await page.close();
site.kill();

// One fault can show on every page: each once, with the first place it was seen
const kinds = Map.groupBy(problems, (p) => p.what);
if (problems.length) {
	stop(`${problems.length} problems:\n${[...kinds].map(([what, seen]) => `- ${seen[0].at}${seen.length > 1 ? ` and ${seen.length - 1} more` : ''}: ${what}`).join('\n')}`);
}
console.log(`${PAGES.length} pages opened twice, and a word found, saved and read about in a story, a page come back from a missing script, and the kept pages opened without a connection. Nothing went wrong.`);
process.exit(0);
