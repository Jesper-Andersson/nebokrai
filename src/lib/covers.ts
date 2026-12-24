// The cover of each story, by slug: one symbol from the story on the colour of
// its level, in src/lib/assets/covers/<slug>.svg. Until December 2026 the 29
// Storybooks stories had the first picture of their book, by many hands and in
// as many styles, and the owner found them ugly; one set of symbols makes the
// list one thing. The colour only repeats the level that stands under each
// title. How to draw one more: data/README.md, "Covers". A story without a
// file gets a plain tile.
const files = import.meta.glob('./assets/covers/*.svg', {
	eager: true,
	query: '?url',
	import: 'default'
}) as Record<string, string>;

const bySlug = new Map(
	Object.entries(files).map(([path, url]) => [path.replace(/^.*\//, '').replace(/\.\w+$/, ''), url])
);

export function coverOf(slug: string): string | null {
	return bySlug.get(slug) ?? null;
}
