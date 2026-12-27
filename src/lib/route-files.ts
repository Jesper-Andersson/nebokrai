// The sound files of the way through moving to Ukraine (moving.ts): its five
// conversations, and the questions and replies that go with them.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { DIALOGUES } from './dialogues.ts';
import { MOVING_IDS, REPLIES } from './moving.ts';
import { SPOKEN } from './spoken.ts';

/** All of them together, in MB. tests/keep-phrases.test.ts holds it to the files. */
export const ROUTE_SOUND_MB = 2.1;

export const routeFiles = (): string[] => {
	const texts = MOVING_IDS.flatMap((id) => [
		...DIALOGUES[id].map(({ text }) => text),
		...REPLIES[id].flatMap(({ question, replies }) => [question.text, ...replies.map(({ text }) => text)])
	]);
	return [...new Set(texts.flatMap((text) => SPOKEN[text] ?? []))];
};
