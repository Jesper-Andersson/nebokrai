// The words shown after a round of the letters, "You can now read" (the
// owner's pick, 2026-12-17): real words spelt with the letters just met and
// the ones before them. Picked by hand, short, everyday and with a meaning
// that one English word gives; the commonest words of the decks would be так,
// там, то and от. tests/first-words.test.ts checks each against the dictionary.
import type { Progress, Random } from './drill.ts';

export interface FirstWord {
	word: string;
	meaning: string;
}

/** How many are shown. */
const SHOWN = 5;

// In the order the groups of letters are met (GROUP_IDS)
const WORDS: readonly FirstWord[] = `
так yes, там there, тато dad, мама mum, кіт cat, око eye, тітка aunt, мак poppy, атом atom,
він he, вона she, син son, сестра sister, рис rice, сир cheese, рука hand, вино wine, море sea, ніс nose, вухо ear,
місто city, ранок morning, вітер wind, хмара cloud, метро metro, ресторан restaurant, три three, сім seven,
вода water, хліб bread, риба fish, дім house, книга book, зима winter, собака dog, фото photo, літо summer, суп soup,
парк park, друг friend, банан banana, лимон lemon, дерево tree, гора mountain, голова head,
школа school, час time, жінка woman, місце place, ручка pen, цукор sugar, борщ borscht, дощ rain, ніч night,
машина car, чоловік man,
чай tea, яблуко apple, їжа food, земля earth, пісня song, ключ key, музей museum, неділя Sunday, Україна Ukraine,
день day, сіль salt, п'ять five, м'ясо meat, сім'я family, батько father, осінь autumn, комп'ютер computer
`.trim().split(/,\s*/).map((entry) => {
	const [word, meaning] = entry.split(' ');
	return { word, meaning };
});

export const FIRST_WORDS = WORDS;

/**
 * Up to five words that can be read by someone who has met the letters of
 * `progress`, those with a letter of the round just ended (`practised`)
 * first. A letter last answered wrongly is left out while enough words remain.
 */
export function wordsToRead(progress: Progress, practised: readonly string[], random: Random): FirstWord[] {
	const spelt = (letters: (letter: string) => boolean) =>
		WORDS.filter(({ word }) => [...word.toLowerCase()].every(letters));
	const sure = spelt((letter) => (progress[letter]?.box ?? 0) > 0);
	const can = sure.length >= SHOWN ? sure : spelt((letter) => (progress[letter]?.seen ?? 0) > 0);
	const fresh = new Set(practised);
	return can
		.map((word) => ({ word, at: ([...word.word.toLowerCase()].some((letter) => fresh.has(letter)) ? 0 : 1) + random() }))
		.sort((a, b) => a.at - b.at)
		.slice(0, SHOWN)
		.map(({ word }) => word);
}
