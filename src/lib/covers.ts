// The cover of each story, by slug: one symbol from the story on the colour of
// its level, in src/lib/assets/covers/<slug>.svg. Until December 2026 the 29
// Storybooks stories had the first picture of their book, by many hands and in
// as many styles, and the owner found them ugly; one set of symbols makes the
// list one thing. The colour only repeats the level that stands under each
// title. How to draw one more: data/README.md, "Covers". A story without a
// file gets a plain tile.
//
// `no-inline`: each cover is a file of its own. Vite writes pictures under 4 KB
// into the script instead, and nearly all of these are: with 51 of them every
// reader of /read got all the covers twice, in the page and in its script,
// 60 KB before the first story was chosen (2026-12-24).
const files = import.meta.glob('./assets/covers/*.svg', {
	eager: true,
	query: '?url&no-inline',
	import: 'default'
}) as Record<string, string>;

// The covers written out, for the server alone: the build leaves this branch,
// and the pictures with it, out of the browser's copy. Not in `npm run dev`,
// where Svelte would warn that the two sides differ.
const written = import.meta.env.SSR && !import.meta.env.DEV
	? (import.meta.glob('./assets/covers/*.svg', { eager: true, query: '?url&inline', import: 'default' }) as Record<string, string>)
	: files;

const bySlug = (all: Record<string, string>) =>
	new Map(Object.entries(all).map(([path, url]) => [path.replace(/^.*\//, '').replace(/\.\w+$/, ''), url]));

const covers = bySlug(files);
const first = bySlug(written);

export function coverOf(slug: string): string | null {
	return covers.get(slug) ?? null;
}

/**
 * A cover that is on the screen as the page opens. As a file it waited behind
 * the page's scripts, and on a slow phone came at 3.8 seconds instead of 1.4.
 * So the server writes it into the page, and the browser, whose copy of this
 * gives the file's address, keeps what the server wrote: Svelte never changes
 * the `src` of a picture it finds there.
 */
export function coverAtOnce(slug: string): string | null {
	return first.get(slug) ?? null;
}
