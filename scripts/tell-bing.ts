// Tell Bing which pages for learners a release added, changed or took away.
//   npm run tell-bing -- <before.json> <after.json> [--send]
//
// On 24 December 2026 Bing knew 66 of the site's addresses, though it had read
// the sitemap, and had indexed 30. It finds pages slowly on a new site with few
// links to it, and asks to be told through IndexNow. Bing passes the addresses
// on to the other search engines that take part. Google is not one of them: it
// reads the dates in the sitemap.
//
// Both lists come from note-pages.ts: <before.json> from the release before and
// <after.json> from this one. The pages that differ are the message. Without a
// <before.json> nothing is sent: IndexNow is for what changes from the day a
// site begins with it, and what is older is left to the sitemap.
// Without --send it only shows what it would send.
import { existsSync, readFileSync } from 'node:fs';
import { changedPages, indexNowMessage, readTexts } from './page-texts.ts';
import { stop } from './site.ts';

const ORIGIN = 'https://nebokrai.app';
const [beforeFile, afterFile, send] = process.argv.slice(2);
if (!beforeFile || !afterFile || (send && send !== '--send')) stop('npm run tell-bing -- <before.json> <after.json> [--send]');

const after = readTexts(readFileSync(afterFile, 'utf8'));
if (!existsSync(beforeFile)) {
	console.log('Nothing sent: there is no earlier list to compare with.');
	process.exit(0);
}
const changed = changedPages(readTexts(readFileSync(beforeFile, 'utf8')), after);
console.log(`${changed.length} of ${Object.keys(after).length} pages are new, changed or gone.`);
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
