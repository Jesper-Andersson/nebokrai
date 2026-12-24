// Every page there is to learn with, and the eleven ways in to them that /learn
// and the pages under it show (FeatureList.svelte).
//
// The one list was the owner's pick of 2026-12-22, in five rows. It had grown to
// 23 names that looked alike, and a day later the owner asked for a way to
// "pinpoint exactly what you're looking for", with pages that belong together
// behind one link: hence the four hubs, /vocabulary, /sound-and-spelling,
// /reading and /look-up. No deeper: in a trial of 512 pages, two levels were
// searched faster than three (Larson and Czerwinski, 1998). A filter over the
// list finds the pages behind the hubs too.
//
// A new page for learners is added to FEATURES, with its name, a line about it
// and the words it is looked for by in both languages (i18n, learn.features),
// and then either to a hub or to WAYS. That puts it under the header's Learn
// tab at once. tests/learn-features.test.ts holds all of it together.
import type { IconName } from '../Icon.svelte';

export const FEATURES = {
	cards: '/review', common: '/common-words', topics: '/topics', numbers: '/numbers', which: '/in-ukrainian', alike: '/look-alikes', home: '/from-home',
	phrases: '/phrases', dialogues: '/dialogues', moving: '/moving-to-ukraine', name: '/your-name',
	alphabet: '/alphabet', stress: '/stress', spelling: '/spelling', typing: '/typing', listening: '/listening',
	practice: '/practice', build: '/build', check: '/check', explained: '/grammar/points', cases: '/grammar/cases', terms: '/grammar',
	stories: '/read', modern: '/modern-texts', poems: '/poems', own: '/read/your-text'
} as const;
export type Feature = keyof typeof FEATURES;

/** The pages that lead on to several others. */
export const HUBS = {
	vocabulary: { href: '/vocabulary', inside: ['topics', 'numbers', 'alike'] },
	sound: { href: '/sound-and-spelling', inside: ['listening', 'stress', 'spelling', 'typing', 'home'] },
	reading: { href: '/reading', inside: ['stories', 'modern', 'poems', 'own'] },
	lookup: { href: '/look-up', inside: ['explained', 'cases', 'terms', 'common', 'which', 'name'] }
} as const satisfies Record<string, { href: string; inside: readonly Feature[] }>;
export type Hub = keyof typeof HUBS;

export type Way = Feature | Hub;
export const isHub = (id: Way): id is Hub => id in HUBS;
export const wayHref = (id: Way): string => (isHub(id) ? HUBS[id].href : FEATURES[id]);

/**
 * The list, and the icon of each; the letters are drawn as АБВ. The first six
 * stand two to a row on a phone, so what needs its line said comes after them.
 */
export const WAYS: readonly { id: Way; mark: IconName | null }[] = [
	{ id: 'phrases', mark: 'speaker' }, { id: 'alphabet', mark: null },
	{ id: 'cards', mark: 'cards' }, { id: 'dialogues', mark: 'message' },
	{ id: 'practice', mark: 'table' }, { id: 'build', mark: 'pencil' },
	{ id: 'check', mark: 'target' }, { id: 'vocabulary', mark: 'list' },
	{ id: 'sound', mark: 'mic' }, { id: 'reading', mark: 'book' },
	{ id: 'lookup', mark: 'search' }
];
/** How many of them say no more than their name on a phone. */
export const NAMED_ALONE = 6;

/** The way in that leads to a page: itself, or its hub. Moving to Ukraine is five of the dialogues, and is found from them. */
export const wayTo = (id: Feature): Way =>
	id === 'moving' ? 'dialogues' : ((Object.keys(HUBS) as Hub[]).find((hub) => (HUBS[hub].inside as readonly Feature[]).includes(id)) ?? id);

/** All that the filter looks through, the hubs first: "reading" asks for Reading before the poems in it. */
export const ALL_WAYS: readonly Way[] = [...(Object.keys(HUBS) as Hub[]), ...(Object.keys(FEATURES) as Feature[])];

/**
 * The pages under the header's Learn tab: all of these, and the placement
 * test, which is taken once and offered where a learner starts, not in the list.
 */
export const LEARN_PAGES: readonly string[] = [...ALL_WAYS.map(wayHref), '/placement'];
