// Today's list on /learn, on the search page and after a round of flashcards
// (src/lib/learn/today.ts). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { messagesFor } from '../src/lib/i18n.ts';
import { taskText } from '../src/lib/learn/today-text.ts';
import { nextTask, tasksOf, type Day, type Task } from '../src/lib/learn/today.ts';
import { nextStart } from '../src/lib/review/decks.ts';

/** Reads the letters, has cards, nothing due and nothing done today. */
const DAY: Day = {
	placementLeft: false, letters: { read: true, today: false }, words: { due: 0, fresh: 0, met: 0, answered: false },
	grammar: { due: 0, today: false, lesson: null }, phrases: { due: [], today: false, next: null, begun: false },
	dialogues: [], numbers: [], replies: [], turn: null, story: { level: null, today: false }
};
const NEW: Day = {
	...DAY, letters: { read: false, today: false }, words: { due: 0, fresh: 10, met: 0, answered: false },
	phrases: { due: [], today: false, next: 'hello', begun: false }, grammar: { due: 0, today: false, lesson: { id: 'where', href: '/x' } }
};
const kinds = (tasks: Task[]) => tasks.map(({ kind, done }) => (done ? `${kind} ✓` : kind));

test('at the letters: the letters, five words, the phrases, and no lesson yet', () => {
	const tasks = tasksOf(NEW);
	assert.deepEqual(kinds(tasks), ['letters', 'words', 'phrases']);
	assert.deepEqual(tasks[1], { kind: 'words', done: false, due: 0, fresh: 5 });
});

test('a round done passes the next step on to the one after it', () => {
	const letters = { ...NEW, letters: { read: false, today: true } };
	assert.equal(nextTask(tasksOf(letters))?.kind, 'words');
	const words = { ...letters, words: { due: 0, fresh: 5, met: 5, answered: true } };
	assert.deepEqual(kinds(tasksOf(words)), ['letters ✓', 'words ✓', 'phrases']);
	const all = { ...words, phrases: { ...NEW.phrases, today: true, begun: true } };
	assert.equal(nextTask(tasksOf(all)), undefined);
});

test('one who comes back to 150 cards is led to them first, whatever the path asks', () => {
	const back: Day = {
		...DAY, words: { due: 150, fresh: 10, met: 0, answered: false },
		grammar: { due: 2, today: false, lesson: { id: 'where', href: '/x' } }, phrases: { due: ['hello'], today: false, next: 'thanks', begun: true }
	};
	assert.deepEqual(kinds(tasksOf(back)), ['words', 'grammar', 'phrases']);
	assert.equal(nextTask(tasksOf(back))?.kind, 'words');
});

test('with the words done the next step is a lesson, and one a day', () => {
	const done = { ...DAY, words: { due: 0, fresh: 0, met: 10, answered: true }, grammar: { due: 0, today: false, lesson: { id: 'where', href: '/x' } } };
	assert.deepEqual(kinds(tasksOf(done)), ['words ✓', 'grammar']);
	assert.deepEqual(kinds(tasksOf({ ...done, grammar: { ...done.grammar, today: true } })), ['words ✓', 'grammar ✓']);
});

test('another exercise has its turn, unless something else than words and rules has come back', () => {
	const turn = { turn: { id: 'listening' as const }, done: false };
	const words = { ...DAY, words: { due: 5, fresh: 0, met: 0, answered: false }, turn };
	assert.deepEqual(kinds(tasksOf(words)), ['words', 'turn']);
	assert.deepEqual(kinds(tasksOf({ ...words, turn: { ...turn, done: true }, story: { level: 1, today: false } })), ['words', 'turn ✓', 'story']);
	assert.deepEqual(kinds(tasksOf({ ...words, replies: ['taxi'] })), ['words', 'replies']);
	assert.deepEqual(kinds(tasksOf({ ...words, phrases: { due: [], today: true, next: null, begun: true } })), ['words', 'phrases ✓']);
});

test('a learner with nothing left is led to reading, never to an empty list', () => {
	assert.deepEqual(kinds(tasksOf(DAY)), ['story']);
	assert.deepEqual(kinds(tasksOf({ ...DAY, story: { level: 3, today: true } })), ['story ✓']);
});

test('a placement test half done comes first', () => {
	assert.equal(tasksOf({ ...NEW, placementLeft: true })[0].kind, 'placement');
});

test('every task has a name, a button and an address in both languages, and a pile promises one round', () => {
	const known = { met: 7, known: 2, total: 33, few: false, begun: true, lessons: [] };
	const tasks: Task[] = [
		...tasksOf({ ...NEW, placementLeft: true, dialogues: ['cafe' as never], numbers: ['days'], story: { level: 1, today: false } }),
		{ kind: 'words', done: false, due: 150, fresh: 0 }, { kind: 'grammar', done: false, due: 2, lesson: null, href: '/practice?start' },
		{ kind: 'replies', done: false, due: ['taxi'] },
		...(['listening', 'build', 'stress', 'reading'] as const).map((id): Task => ({ kind: 'turn', done: false, turn: { id } })),
		{ kind: 'turn', done: false, turn: { id: 'dialogues', set: 'cafe' } }, { kind: 'turn', done: false, turn: { id: 'topics', set: 'cafe' } },
		{ kind: 'turn', done: false, turn: { id: 'numbers', set: 'days' } }
	];
	for (const m of [messagesFor('en'), messagesFor('uk')]) for (const task of tasks) {
		if (task.kind === 'dialogues') continue;
		const text = taskText(m, task, known);
		assert.ok(text.name && text.go && text.href.startsWith('/'), JSON.stringify(text));
	}
	assert.equal(taskText(messagesFor('en'), { kind: 'words', done: false, due: 150, fresh: 0 }, known).minutes, 3);
});

test('new words come from the first deck with one left', () => {
	const common = new Map([
		['common-500', ['а', 'б']], ['common-1000', ['в']], ['common-2000', ['г']]
	]);
	const has = (words: string) => (word: string) => words.includes(word);
	assert.equal(nextStart(common, has('')), 1);
	assert.equal(nextStart(common, has('аб')), 501);
	assert.equal(nextStart(common, has(''), 2), 2);
	assert.equal(nextStart(common, has('абвг')), 2001);
	assert.equal(nextStart(new Map([...common, ['common-3000', ['ґ', 'д']], ['common-5000', ['е']]]), has('абвгґде')), 5001);
	assert.equal(nextStart(new Map(), has('')), 1, 'a deck not fetched yet');
});
