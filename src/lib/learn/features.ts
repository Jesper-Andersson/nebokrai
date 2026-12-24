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

/** Letters that stand for an exercise better than a drawing would. */
export const TEXT_MARKS = { letters: 'АБВ', digits: '123', stress: 'а\u0301' } as const;
export type Mark = IconName | keyof typeof TEXT_MARKS;

/**
 * The sign before a name on /learn (Mark.svelte): in the list, in the picks over
 * it and in today's list, which had none until 2026-12-24 and were asked for
 * them by the owner. An exercise has the same sign in all three, as one sign
 * with several meanings is what confuses (nngroup.com/articles/icon-usability).
 */
export const MARKS = {
	phrases: 'speaker', alphabet: 'letters', cards: 'cards', dialogues: 'message', practice: 'table', build: 'pencil',
	check: 'target', vocabulary: 'list', sound: 'mic', reading: 'book', lookup: 'search',
	topics: 'tag', numbers: 'digits', listening: 'headphones', stress: 'stress', stories: 'book'
} as const satisfies Partial<Record<Way, Mark>>;
export type Marked = keyof typeof MARKS;

/**
 * The list. The first six stand two to a row on a phone, so what needs its
 * line said comes after them.
 */
export const WAYS: readonly (Way & Marked)[] = [
	'phrases', 'alphabet', 'cards', 'dialogues', 'practice', 'build', 'check', 'vocabulary', 'sound', 'reading', 'lookup'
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
