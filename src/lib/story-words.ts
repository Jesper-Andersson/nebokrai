// Which entry a word of a story is, where it may be several: любі is written as
// a form of Лю́ба, a name, as well as of лю́бий, "dear". The database has the
// commonest first (data/import_stories.py), and "Add the new words" saves that
// one, while the card over the word opens on the meaning chosen by hand for the
// story (story-meanings.ts). So the fox who says «ву́шка мої́ любі» gave the
// learner a flashcard for a woman's name (found 2026-12-27). The entry chosen
// goes first here, before the page has the words.
import type { Chosen } from './chosen-meanings.ts';
import { plain } from './search/normalize.ts';
import { tokens } from './sentence.ts';
import { vocabOf, type Text } from './texts.ts';

/** They have one form: як, "as", is not what яка́ is a form of. */
const ONE_FORM = new Set(['adv', 'conj', 'intj', 'particle', 'prep']);
/** Chosen for the card over that form alone, to say "him" over його́: the word to learn is він. */
const NAMES_A_FORM = /^(genitive|accusative|dative|instrumental|locative)\b.* of /;

/**
 * сам, "oneself", shares most forms with са́мий, "the very same": м'я́со само́
 * прийшло́ came by itself. Of what the stories write, only са́му is the other's.
 */
const isSam = (lemmas: readonly string[], form: string) => lemmas[0] === 'сам' && form.toLocaleLowerCase('uk') !== 'са\u0301му';

/** `lemmas` of the word written `form`, with the one chosen for the story first. */
export function chosenFirst(lemmas: readonly string[], form: string, chosen: Chosen): string[] {
	if (isSam(lemmas, form)) return [...lemmas];
	const at = lemmas.findIndex((word) => {
		if (!Object.hasOwn(chosen, word)) return false;
		const [pos, headword, meaning] = chosen[word].split('|');
		// ту is chosen as той, "that": a form again, not a word of its own
		return plain(headword) === plain(word) && !NAMES_A_FORM.test(meaning) && (!ONE_FORM.has(pos) || plain(form) === plain(word));
	});
	return at > 0 ? [lemmas[at], ...lemmas.filter((_, i) => i !== at)] : [...lemmas];
}

/** The story with every word's chosen entry first, and its words counted by that. */
export function withChosenWords(text: Text, chosen: Chosen | undefined): Text {
	if (!chosen) return text;
	const contents = text.contents.map((page) => ({
		...page,
		sentences: page.sentences.map((sentence) => {
			const spelt = tokens(sentence.uk).filter((token) => token.word);
			return { ...sentence, lemmas: sentence.lemmas.map((lemmas, i) => chosenFirst(lemmas, spelt[i]?.text ?? '', chosen)) };
		})
	}));
	return { ...text, contents, vocab: vocabOf(contents.flatMap((page) => page.sentences.map(({ lemmas }) => lemmas))) };
}
