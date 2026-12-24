// Tell Bing which pages for learners a release added, changed or took away.
//   npm run build && npm run tell-bing -- <before.json> <after.json> [--send]
//
// On 24 December 2026 Bing knew 66 of the site's addresses, though it had read
// the sitemap, and had indexed 30. It finds pages slowly on a new site with few
// links to it, and asks to be told through IndexNow. Bing passes the addresses
// on to the other search engines that take part. Google is not one of them.
//
// It runs the built site here, asks it for every page in the first part of the
// sitemap (src/lib/seo.ts), and writes a hash of what each says to <after.json>.
// The pages that differ from <before.json>, kept by the release before, are the
// message. Without a <before.json> nothing is sent: IndexNow is for what changes
// from the day a site begins with it, and what is older is left to the sitemap.
// Without --send it only shows what it would send.
//
// The word pages are not looked at. They change when a new dictionary is
// loaded, by hand, and the dictionary here is not the live one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { changedPages, indexNowMessage, pageText, textHash, type PageTexts } from './page-texts.ts';
import { startSite, stop } from './site.ts';

const ORIGIN = 'https://nebokrai.app';
const [beforeFile, afterFile, send] = process.argv.slice(2);
if (!beforeFile || !afterFile || (send && send !== '--send')) stop('npm run tell-bing -- <before.json> <after.json> [--send]');

const { base, site } = await startSite('.output/tell-bing', 8798);

async function read(path: string): Promise<string> {
	const answer = await fetch(base + path, { redirect: 'manual' });
	// A page that fails here must not be told of as one that is gone
	if (answer.status !== 200) stop(`${path} answered ${answer.status}`);
	return answer.text();
}

const paths = [...(await read('/sitemap/1.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => new URL(address).pathname);
if (!paths.includes('/learn')) stop('The first part of the sitemap does not list the pages for learners');
const after: PageTexts = {};
const waiting = [...paths];
await Promise.all(Array.from({ length: 4 }, async () => {
	for (let path = waiting.shift(); path; path = waiting.shift()) {
		try {
			after[path] = textHash(pageText(await read(path)));
		} catch (error) {
			stop(`${path}: ${error}`);
		}
	}
}));
site.kill();
// In the sitemap's order, whichever page answered first
writeFileSync(afterFile, JSON.stringify(Object.fromEntries(paths.map((path) => [path, after[path]])), null, '\t'));

if (!existsSync(beforeFile)) {
	console.log(`${paths.length} pages noted, and nothing sent: there is no earlier list to compare with.`);
	process.exit(0);
}
const changed = changedPages(JSON.parse(readFileSync(beforeFile, 'utf8')), after);
console.log(`${changed.length} of ${paths.length} pages are new, changed or gone.`);
for (const path of changed) console.log(`  ${path}`);
if (changed.length && send) {
	const key = readFileSync('static/indexnow.txt', 'utf8').trim();
	const answer = await fetch('https://www.bing.com/indexnow', {
		method: 'POST',
		headers: { 'content-type': 'application/json; charset=utf-8' },
		body: JSON.stringify(indexNowMessage(ORIGIN, key, changed)),
		signal: AbortSignal.timeout(30_000)
	});
	// 202: taken, and the key is looked at later
	if (answer.status !== 200 && answer.status !== 202) stop(`Bing answered ${answer.status}: ${(await answer.text()).slice(0, 300)}`);
	console.log(`Bing took them (${answer.status}).`);
}
process.exit(0);
