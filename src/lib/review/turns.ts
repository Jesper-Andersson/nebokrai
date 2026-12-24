// Which of a word's sentences its flashcard shows. The dictionary keeps up to
// three for a word, and the card always showed the first, so after a few weeks
// a learner could give the word by knowing the sentence.
//
// What the research says is mixed. Seeing a word in new sentences each time
// did not beat one repeated sentence in small studies with learners of English
// (Mizugaki 2024, 37 people; Serrano & Pellicer-Sánchez 2025), so this is not
// done to make a word stick better, and a word that is new or shaky keeps the
// sentence it was first met in. It is there so that the word is recalled and
// not the sentence. That gain is our reasoning, not a finding.
import type { WordCard } from '../search/word.ts';
import { typable } from './recall.ts';
import { HEAR_AFTER_DAYS } from './sound.ts';
import type { ReviewCard } from './fsrs.ts';

/**
 * The card's content with the sentence of this turn. It goes by the reviews
 * counted on the card itself, as the turns asked by ear do (sound.ts): Undo
 * then brings back the same sentence, and every device shows the same one.
 */
export function inTurn(info: WordCard, card: ReviewCard | null | undefined): WordCard {
	if (!info.more?.length || !info.recall || !card || !typable(card)) return info;
	// A word known well is heard every other time (sound.ts). Counted singly, a word
	// with two sentences then had one for hearing and the other for typing, always
	const count = card.stability >= HEAR_AFTER_DAYS ? Math.floor(card.reps / 2) : card.reps;
	const turn = count % (info.more.length + 1);
	if (!turn) return info;
	const { example, gap } = info.more[turn - 1];
	return { ...info, example, recall: { ...info.recall, gap } };
}
