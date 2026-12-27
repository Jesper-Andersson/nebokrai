// Note what each page for learners says, and since when, before a release.
//   npm run build && npm run note-pages -- <before.json> <after.json>
//
// On 24 December 2026 Google's copies of /learn, /alphabet and /grammar were
// from 17 to 23 November, and it had not heard of the newest pages. Its advice
// for many new or changed pages is a sitemap that says when each last changed,
// and it heeds the dates only where they prove right:
// https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
// So a page's date is moved when its text is another, and not at every release.
//
// It runs the built site here, asks it for every page in the first part of the
// sitemap (src/lib/seo.ts), and writes to <after.json> a hash of what each says
// and when that last changed, going by <before.json>, the release before. The
// dates alone are put among the built site's files as page-dates.json, for the
// sitemap to read (src/lib/server/page-dates.ts). A build published without
// them has a sitemap without dates. tell-bing.ts sends Bing the difference
// between the two lists.
//
// The word pages are not looked at. They change when a new dictionary is
// loaded, by hand, and the dictionary here is not the live one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { BEFORE_DATES, datedPages, pageText, readTexts, textHash } from './page-texts.ts';
import { startSite, stop } from './site.ts';

/** The built site's files, as Cloudflare serves them */
const FILES = '.svelte-kit/cloudflare/client';
const [beforeFile, afterFile] = process.argv.slice(2);
if (!beforeFile || !afterFile) stop('npm run note-pages -- <before.json> <after.json>');
if (!existsSync(FILES)) stop('The site is not built: npm run build');

const { base, site } = await startSite('.output/note-pages', 8798);

async function read(path: string): Promise<string> {
	const answer = await fetch(base + path, { redirect: 'manual' });
	// A page that fails here must not be told of as one that is gone
	if (answer.status !== 200) stop(`${path} answered ${answer.status}`);
	return answer.text();
}

const paths = [...(await read('/sitemap/1.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => new URL(address).pathname);
if (!paths.includes('/learn')) stop('The first part of the sitemap does not list the pages for learners');
const hashes = new Map<string, string>();
const waiting = [...paths];
await Promise.all(Array.from({ length: 4 }, async () => {
	for (let path = waiting.shift(); path; path = waiting.shift()) {
		try {
			hashes.set(path, textHash(pageText(await read(path))));
		} catch (error) {
			stop(`${path}: ${error}`);
		}
	}
}));
site.kill();

// Without a list to go by nothing is known to be new, and no page may claim it
const known = existsSync(beforeFile);
const before = known ? readTexts(readFileSync(beforeFile, 'utf8')) : {};
const now = known ? `${new Date().toISOString().slice(0, 19)}Z` : BEFORE_DATES;
// In the sitemap's order, whichever page answered first
const after = datedPages(before, Object.fromEntries(paths.map((path) => [path, hashes.get(path)!])), now);
writeFileSync(afterFile, JSON.stringify(after, null, '\t'));
writeFileSync(`${FILES}/page-dates.json`, JSON.stringify(Object.fromEntries(paths.map((path) => [path, after[path].changed]))));
console.log(`${paths.length} pages noted, ${paths.filter((path) => after[path].changed === now).length} of them new or changed.`);
process.exit(0);
