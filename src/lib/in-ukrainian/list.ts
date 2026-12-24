// Which English words have a page that says what they are in Ukrainian
// (/in-ukrainian/friend). The words themselves are in answers.ts, which only
// the server reads: this list is all a browser needs.
//
// Until December 2026 no page here answered someone who asks a search engine
// for "friend in Ukrainian": every word page is headed by its Ukrainian word,
// and the answers of the site's own search are pages no search engine lists.
//
// A page is written only where one word is not the whole answer: a man friend
// and a woman friend, a blue sky and a blue shirt. "Bread" is хліб and the
// word's own page says so. Never made in bulk from the dictionary: a page a
// word with nothing to add is what Google calls scaled content abuse
// (https://developers.google.com/search/docs/essentials/spam-policies) and
// Bing content without editorial review, and it would help nobody. The first 48
// were a guess from beginners' lists. Six more came from what people type into
// Google and DuckDuckGo (2026-12-23): two about names, two feasts, "I miss you"
// and wormwood, which people ask for because of Chornobyl. Another 22 came the
// same way on 2026-12-24, from what Google offers after "… in ukrainian" and
// "ukrainian word for …". Sunflower, sausage and the colours are asked for as
// often, and have no page because one word answers them.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

export const ANSWERS_PATH = '/in-ukrainian';

/** By group, in the order /in-ukrainian lists them. */
export const GROUPS = {
	sayings: [
		'hello', 'good-morning', 'good-evening', 'good-night', 'goodbye', 'have-a-good-day', 'how-are-you', 'yes', 'no', 'please', 'thank-you', 'sorry', 'welcome',
		'i-am', 'my-name-is', 'what-is-your-name', 'nice-to-meet-you', 'come-here', 'congratulations', 'happy-birthday', 'merry-christmas', 'happy-new-year', 'happy-easter', 'cheers',
		'good-luck', 'bless-you', 'condolences', 'glory-to-ukraine', 'i-love-you', 'i-miss-you'
	],
	people: [
		'you', 'friend', 'family', 'mother', 'father', 'daughter', 'sister', 'brother', 'grandmother', 'grandfather', 'aunt', 'uncle', 'husband', 'wife', 'man', 'woman', 'boy', 'girl', 'baby',
		'darling', 'pet-names'
	],
	things: ['home', 'dog', 'cat', 'love', 'peace', 'freedom', 'language', 'ukraine', 'food', 'pierogi', 'cabbage', 'money', 'time', 'wormwood'],
	describing: ['good', 'beautiful', 'happy', 'delicious', 'cold', 'blue'],
	doing: ['go', 'know', 'learn', 'ask', 'marry']
} as const;

export type AnswerGroup = keyof typeof GROUPS;
export type AnswerId = (typeof GROUPS)[AnswerGroup][number];

export const ANSWER_IDS: readonly AnswerId[] = Object.values(GROUPS).flat();

/** Other English for the same page, as the search box may be asked it. */
const ALSO: Partial<Record<AnswerId, readonly string[]>> = {
	hello: ['hi'],
	goodbye: ['bye'],
	'thank-you': ['thanks'],
	sorry: ['excuse me'],
	welcome: ["you're welcome"],
	'have-a-good-day': ['have a nice day'],
	'nice-to-meet-you': ['pleased to meet you'],
	'bless-you': ['god bless you'],
	condolences: ['my condolences', 'rest in peace'],
	'i-am': ["i'm"],
	'come-here': ['come to me'],
	'my-name-is': ['my name'],
	'what-is-your-name': ["what's your name", 'your name'],
	'merry-christmas': ['happy christmas'],
	'i-miss-you': ['miss you'],
	wormwood: ['mugwort'],
	mother: ['mom', 'mum'],
	father: ['dad'],
	grandmother: ['grandma', 'granny'],
	grandfather: ['grandpa'],
	baby: ['child'],
	darling: ['sweetheart', 'my love'],
	'pet-names': ['terms of endearment', 'terms of affection', 'nicknames'],
	aunt: ['auntie'],
	pierogi: ['perogy', 'perogies', 'pierogies', 'pyrohy', 'dumplings', 'dumpling'],
	cabbage: ['cabbage rolls', 'stuffed cabbage'],
	home: ['house'],
	beautiful: ['pretty'],
	delicious: ['tasty'],
	learn: ['study'],
	marry: ['married', 'get married']
};

const CAPITALS: Partial<Record<AnswerId, string>> = {
	'i-love-you': 'I love you', 'i-miss-you': 'I miss you', 'merry-christmas': 'merry Christmas',
	'happy-new-year': 'happy New Year', 'happy-easter': 'happy Easter',
	'i-am': 'I am', 'glory-to-ukraine': 'glory to Ukraine', ukraine: 'Ukraine'
};

/** good-morning is "good morning". */
export const termOf = (id: AnswerId): string => CAPITALS[id] ?? id.replaceAll('-', ' ');

/** The same where it stands alone, at the start of a row: "Good morning". */
export const headingOf = (id: AnswerId): string => termOf(id).replace(/^./, (first) => first.toUpperCase());

export const isAnswer = (id: string): id is AnswerId => (ANSWER_IDS as readonly string[]).includes(id);

export const answerPath = (id: AnswerId): string => `${ANSWERS_PATH}/${id}`;

const BY_TERM = new Map(ANSWER_IDS.flatMap((id) =>
	[termOf(id), ...(ALSO[id] ?? [])].map((term): [string, AnswerId] => [term.toLowerCase(), id])));

/** The page for what was typed in the search box, if there is one: "Friend", "to learn", "thank you!". */
export function answerFor(query: string): AnswerId | undefined {
	const term = query.toLowerCase().replaceAll('’', "'").replace(/[^a-z\s'-]+/g, ' ').replace(/[\s-]+/g, ' ').trim();
	return BY_TERM.get(term) ?? BY_TERM.get(term.replace(/^(to|a|an|the) /, ''));
}
