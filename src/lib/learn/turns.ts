// The one exercise of another kind in today's list (today.ts): listening today,
// a dialogue tomorrow, building sentences the day after.
//
// After the first weeks the list was flashcards and now and then a lesson.
// Worked through with a made-up learner, about three days in seven had no
// grammar, and it never named the listening, the sentences to build, the stress
// or the topics (2026-12-24). A course wants its share of listening, reading
// and speaking beside the study of words and rules: Nation's "four strands",
// which is advice from a teacher's experience and not the result of a trial.
//
// By the day and not by what was done least: that would put the one exercise a
// learner does not care for in the list every day until they gave in. The order
// and one a day are a judgement.
//
// Pure, so `npm test` runs it (tests/learn-turns.test.ts).
import { DIALOGUE_IDS, type DialogueId } from '../dialogues.ts';
import { NUMBER_SET_IDS, type NumberSetId } from '../numbers/sets.ts';
import { dayNumber } from '../review/fsrs.ts';
import type { ProgressRecords } from '../review/progress.ts';
import { WORD_TOPIC_IDS, type WordTopicId } from '../word-topics.ts';

export type Turn =
	| { id: 'listening' | 'build' | 'stress' | 'reading' }
	/** `set` is the next one not practised, or the one practised today. */
	| { id: 'dialogues'; set: DialogueId }
	| { id: 'topics'; set: WordTopicId }
	| { id: 'numbers'; set: NumberSetId };

/** From this many word cards on: before, the letters, the phrases and the first words are enough. A guess. */
export const TURNS_FROM = 30;

/** `today` as review/fsrs.ts dayNumber has it. `reading` is left out while the path asks for a story anyway. */
export function turnOf(records: ProgressRecords, today: number, reading: boolean): { turn: Turn; done: boolean } {
	/** The set practised today, or the first never practised; none once all have been. */
	const setOf = <Id extends string>(kind: 'dialogues' | 'topics' | 'numbers', ids: readonly Id[]): { set: Id; done: boolean }[] => {
		const sets = records[kind]?.sets ?? {};
		const now = ids.find((id) => sets[id]?.day === today);
		const set = now ?? ids.find((id) => !sets[id]);
		return set ? [{ set, done: now !== undefined }] : [];
	};
	const plain = (id: 'listening' | 'build' | 'stress') => ({ turn: { id }, done: records.lately?.sets[id]?.day === today });
	const read = Object.values(records.reading?.texts ?? {}).some((mark) => mark.read && dayNumber(mark.at) === today);

	const all: { turn: Turn; done: boolean }[] = [
		plain('listening'),
		...setOf('dialogues', DIALOGUE_IDS).map(({ set, done }) => ({ turn: { id: 'dialogues' as const, set }, done })),
		plain('build'),
		...setOf('topics', WORD_TOPIC_IDS).map(({ set, done }) => ({ turn: { id: 'topics' as const, set }, done })),
		...(reading ? [{ turn: { id: 'reading' as const }, done: read }] : []),
		...setOf('numbers', NUMBER_SET_IDS).map(({ set, done }) => ({ turn: { id: 'numbers' as const, set }, done })),
		plain('stress')
	];
	return all.find(({ done }) => done) ?? all[today % all.length];
}
