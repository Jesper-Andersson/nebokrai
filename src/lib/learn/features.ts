// Every page there is to learn with, as the one list /learn and the pages
// under it show (FeatureList.svelte; the owner's pick, 2026-12-22). Until then
// a phone's visitor scrolled 3.5 screens of /learn to the first phrases and
// the stories, and a page such as the dialogues led to no other.
//
// A new page for learners is added here, with its name in both languages
// (i18n.ts, learn.features): that puts it in the list everywhere and under the
// header's Learn tab at once. tests/learn-features.test.ts holds the two together.

export const FEATURES = [
	{ id: 'words', mark: 'cards', links: [{ id: 'cards', href: '/review' }, { id: 'common', href: '/common-words' }, { id: 'topics', href: '/topics' }, { id: 'numbers', href: '/numbers' }, { id: 'which', href: '/in-ukrainian' }, { id: 'alike', href: '/look-alikes' }, { id: 'home', href: '/from-home' }] },
	{ id: 'speaking', mark: 'speaker', links: [{ id: 'phrases', href: '/phrases' }, { id: 'dialogues', href: '/dialogues' }, { id: 'moving', href: '/moving-to-ukraine' }, { id: 'name', href: '/your-name' }] },
	{ id: 'letters', mark: null, links: [{ id: 'alphabet', href: '/alphabet' }, { id: 'stress', href: '/stress' }, { id: 'spelling', href: '/spelling' }, { id: 'listening', href: '/listening' }] },
	{ id: 'grammar', mark: 'table', links: [{ id: 'practice', href: '/practice' }, { id: 'build', href: '/build' }, { id: 'check', href: '/check' }, { id: 'explained', href: '/grammar/points' }, { id: 'terms', href: '/grammar' }] },
	{ id: 'reading', mark: 'book', links: [{ id: 'stories', href: '/read' }, { id: 'modern', href: '/modern-texts' }, { id: 'poems', href: '/poems' }, { id: 'own', href: '/read/your-text' }] }
] as const;

export type FeatureGroup = (typeof FEATURES)[number]['id'];
export type Feature = (typeof FEATURES)[number]['links'][number]['id'];

/**
 * The pages under the header's Learn tab: the features, and the placement
 * test, which is taken once and offered where a learner starts, not in the list.
 */
export const LEARN_PAGES: readonly string[] = [
	...FEATURES.flatMap((group) => group.links.map((link) => link.href)),
	'/placement'
];
