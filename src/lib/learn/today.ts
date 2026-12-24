// What there is to do today, as one short list in one order: the letters, the
// flashcards, the grammar, the phrases or another exercise, then a story.
// /learn shows it (TodayCard.svelte), the search page names what is left of it (PickUp.svelte)
// and a round of flashcards ends with the next of it, so that the three never
// say different things (LearnDay in today.svelte.ts reads the stores).
//
// Until 2026-12-22 only a learner at the letters had such a list. After it the
// one blue button on /learn was the path's next step, which looked at no card:
// with 150 due it said "Next: the 500 most common words", and with the day's
// words done it led to "Nothing left to review today". One round of grammar
// took the list away from a beginner.
//
// A clear next step is there for ease of use. In 18 studies of teaching
// software, letting learners choose made no difference to what they learnt
// (Karich and others, 2014), so nothing here is locked, and everything else
// stays a press away. The order is a judgement.
//
// Pure: no Svelte, no storage, so `npm test` runs it (tests/learn-today.test.ts).
import type { DialogueId } from '../dialogues.ts';
import type { MovingId } from '../moving.ts';
import type { NumberSetId } from '../numbers/sets.ts';
import type { GroupId } from '../phrases.ts';
import type { Turn } from './turns.ts';

/** New words in a sitting while the letters are being learnt; /review?start=5 keeps to it. */
export const FEW = 5;

export type Task =
	/** A placement test begun and not finished. */
	| { kind: 'placement'; done: false }
	| { kind: 'letters'; done: boolean }
	/** `due` cards to review, or with none due, `fresh` new words. */
	| { kind: 'words'; done: boolean; due: number; fresh: number }
	/** `due` rules to practise, or with none due, the path's next `lesson` and where it opens. */
	| { kind: 'grammar'; done: boolean; due: number; lesson: string | null; href: string }
	/** `due` groups to practise again, or with none due, the `next` one. */
	| { kind: 'phrases'; done: boolean; due: readonly GroupId[]; next: GroupId | null }
	| { kind: 'dialogues'; done: false; due: readonly DialogueId[] }
	| { kind: 'numbers'; done: false; due: readonly NumberSetId[] }
	/** The replies of a situation (moving.ts) to practise again. */
	| { kind: 'replies'; done: false; due: readonly MovingId[] }
	/** One exercise of another kind, by turns (turns.ts). */
	| { kind: 'turn'; done: boolean; turn: Turn }
	/** A story of this level or above; 0 when there is nothing else at all to do. */
	| { kind: 'story'; done: boolean; level: number };

export interface Day {
	/** A placement test waits to be gone on with (placement-kept.ts). */
	placementLeft: boolean;
	/** The letters are behind the learner (start.ts readsLetters), and whether a round of them was finished today. */
	letters: { read: boolean; today: boolean };
	/** Cards due now, new words left today, new words met today, and whether any card was answered today. */
	words: { due: number; fresh: number; met: number; answered: boolean };
	/** Rules due now, whether one was practised today, and the path's next lesson that can be had today. */
	grammar: { due: number; today: boolean; lesson: { id: string; href: string } | null };
	phrases: { due: readonly GroupId[]; today: boolean; next: GroupId | null; begun: boolean };
	dialogues: readonly DialogueId[];
	/** The sets of numbers, dates, times and prices to practise again. */
	numbers: readonly NumberSetId[];
	/** The replies to practise again. */
	replies: readonly MovingId[];
	/** The exercise whose turn it is, and whether it was done; null for one who is not offered any. */
	turn: { turn: Turn; done: boolean } | null;
	/** The level the path asks a story of, or null, and whether one was read today. */
	story: { level: number | null; today: boolean };
}

export function tasksOf(day: Day): Task[] {
	const { letters, words, grammar, phrases, story } = day;
	const tasks: Task[] = [];
	if (day.placementLeft) tasks.push({ kind: 'placement', done: false });
	if (!letters.read) tasks.push({ kind: 'letters', done: letters.today });

	// At the letters a few new words are a day's worth; later the learner's own number is
	const fresh = letters.read ? words.fresh : words.met ? 0 : Math.min(FEW, words.fresh);
	if (words.due || fresh) tasks.push({ kind: 'words', done: false, due: words.due, fresh });
	else if (words.answered) tasks.push({ kind: 'words', done: true, due: 0, fresh: 0 });

	// One new lesson a day, and none before the letters are read
	const lesson = letters.read ? grammar.lesson : null;
	if (grammar.due) tasks.push({ kind: 'grammar', done: false, due: grammar.due, lesson: null, href: '/practice?start' });
	else if (grammar.today) tasks.push({ kind: 'grammar', done: true, due: 0, lesson: null, href: '/practice' });
	else if (lesson) tasks.push({ kind: 'grammar', done: false, due: 0, lesson: lesson.id, href: lesson.href });

	// Offered to one who began them, and to everyone at the letters
	if (phrases.due.length) tasks.push({ kind: 'phrases', done: false, due: phrases.due, next: null });
	else if (phrases.today) tasks.push({ kind: 'phrases', done: true, due: [], next: phrases.next });
	else if (phrases.next && (phrases.begun || !letters.read)) tasks.push({ kind: 'phrases', done: false, due: [], next: phrases.next });
	if (day.dialogues.length) tasks.push({ kind: 'dialogues', done: false, due: day.dialogues });
	if (day.numbers.length) tasks.push({ kind: 'numbers', done: false, due: day.numbers });
	if (day.replies.length) tasks.push({ kind: 'replies', done: false, due: day.replies });

	// Something else than words and rules, once: whatever has come back is that already
	const other = tasks.some(({ kind }) => kind === 'phrases' || kind === 'dialogues' || kind === 'numbers' || kind === 'replies');
	if (day.turn && !other) tasks.push({ kind: 'turn', ...day.turn });

	if (story.level !== null) tasks.push({ kind: 'story', done: story.today, level: story.level });
	else if (!tasks.length) tasks.push({ kind: 'story', done: story.today, level: 0 });
	return tasks;
}

/** The one to do now: the first not done, or undefined when the day's list is done. */
export const nextTask = (tasks: readonly Task[]): Task | undefined => tasks.find((task) => !task.done);
