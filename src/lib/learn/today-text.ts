// How a thing to do today (today.ts) is put into words: the same name and the
// same place to go on /learn, on the search page and at the end of a round.
import { dialoguePath } from '../dialogues.ts';
import type { Messages } from '../i18n.ts';
import { repliesPath } from '../moving.ts';
import { numberPath } from '../numbers/sets.ts';
import type { PathLesson } from '../path.ts';
import { groupPath } from '../phrases.ts';
import { lessonName } from '../practice/intros.ts';
import { ROUND } from '../review/cards.ts';
import { topicPath } from '../word-topics.ts';
import { MARKS, type Mark } from './features.ts';
import { FEW, type Task } from './today.ts';

/** A round of letters, a lesson or a group of phrases: each takes about this long. */
const MINUTES = 3;

const TURN_HREF = { listening: '/listening', build: '/build', stress: '/stress', reading: '/reading' } as const;

/** The sign before a task's name: that of its exercise in the list below it (features.ts). */
export function taskMark(task: Task): Mark {
	switch (task.kind) {
		// As the answer that leads to the test has it, where a newcomer starts (/learn)
		case 'placement': return 'list';
		case 'letters': return MARKS.alphabet;
		case 'words': return MARKS.cards;
		case 'grammar': return MARKS.practice;
		case 'replies': return MARKS.dialogues;
		case 'story': return MARKS.stories;
		case 'turn': return MARKS[task.turn.id];
		default: return MARKS[task.kind];
	}
}

export interface TaskText {
	name: string;
	/** The name on a button that says "Next: …", where the full one is too long for a phone. */
	short?: string;
	/** What it is made of, or how far along: the grey line under the name. Empty where the name says it. */
	about: string;
	/** Minutes it takes, or 0 where nobody can say: a story, a test half done. */
	minutes: number;
	href: string;
	/** The button. */
	go: string;
}

export interface Known {
	/** Letters met at least once and known, of all. */
	met: number;
	known: number;
	total: number;
	/** The letters are still being learnt: the words come a few at a time. */
	few: boolean;
	/** A word has a card already. */
	begun: boolean;
	lessons: readonly PathLesson[];
}

export function taskText(m: Messages, task: Task, { met, known, total, few, begun, lessons }: Known): TaskText {
	const t = m.learn.today;
	switch (task.kind) {
		case 'placement':
			return { name: t.placement, about: t.placementKept, minutes: 0, href: '/placement', go: m.placement.resume };
		case 'letters':
			return {
				name: t.letters, about: met < total ? t.met(met, total) : t.known(known, total), minutes: MINUTES,
				href: '/alphabet?next', go: t.go
			};
		case 'words': {
			if (task.done) return { name: t.cards, about: '', minutes: 0, href: '/review', go: t.see };
			if (task.due) {
				// Ten seconds an answer, as reviewEstimate has it. A long pile is done a round at a time, and only that is promised
				const minutes = Math.max(1, Math.round(Math.min(task.due, ROUND) / 6));
				return {
					name: m.learn.action.cardsDue(task.due), about: task.due > ROUND ? t.aRound(ROUND) : t.cards, minutes,
					href: '/review', go: m.learn.action.cardsGo
				};
			}
			return {
				name: begun ? t.newWords(task.fresh) : t.firstWords(task.fresh), about: t.cards,
				// Each is asked twice on its first day, and a round is all that is promised, as on /review
				minutes: Math.max(1, Math.round(Math.min(task.fresh * 2, ROUND) / 6)),
				href: few ? `/review?start=${FEW}` : '/review?start', go: t.go
			};
		}
		case 'grammar': {
			if (task.done) return { name: m.learn.grammar, about: '', minutes: 0, href: task.href, go: t.see };
			if (task.due) {
				return { name: m.learn.action.rulesDue(task.due), about: m.learn.grammar, minutes: MINUTES, href: task.href, go: m.learn.action.rulesGo };
			}
			const lesson = lessons.find(({ id }) => id === task.lesson);
			const name = lesson ? lessonName(lesson.id, m.meta.lang) : '';
			return {
				name: lesson ? m.path.lesson(name) : m.learn.grammar,
				about: m.learn.grammar, minutes: MINUTES, href: task.href, go: t.go
			};
		}
		case 'phrases': {
			const group = task.due[0] ?? task.next;
			return {
				name: task.due.length ? m.phrases.remind : m.home.start.phrases, short: m.home.start.phrases,
				about: task.done ? '' : task.due.length ? task.due.map((id) => m.phrases.group[id]).join(' · ') : group ? m.phrases.group[group] : '',
				minutes: MINUTES * Math.max(1, task.due.length), href: group ? groupPath(group) : '/phrases', go: t.go
			};
		}
		case 'dialogues':
			return {
				name: m.dialogues.remind, short: m.pageTitle.dialogues, about: task.due.map((id) => m.dialogues.name[id]).join(' · '), minutes: 0,
				href: dialoguePath(task.due[0]), go: t.go
			};
		case 'numbers':
			return {
				name: m.numbers.remind, about: task.due.map((id) => m.numbers.name[id]).join(' · '), minutes: 0,
				href: numberPath(task.due[0]), go: t.go
			};
		case 'replies':
			return {
				name: m.moving.repliesOf(m.dialogues.name[task.due[0]]), about: m.pageTitle['moving-to-ukraine'], minutes: 0,
				href: repliesPath(task.due[0]), go: t.go
			};
		case 'turn': {
			const { turn } = task;
			const { name, about } = m.learn.features;
			switch (turn.id) {
				case 'dialogues': return { name: name.dialogues, about: m.dialogues.name[turn.set], minutes: 0, href: dialoguePath(turn.set), go: t.go };
				case 'topics': return { name: name.topics, about: m.topics.name[turn.set], minutes: 0, href: topicPath(turn.set), go: t.go };
				case 'numbers': return { name: name.numbers, about: m.numbers.name[turn.set], minutes: 0, href: numberPath(turn.set), go: t.go };
				default: return { name: name[turn.id], about: about[turn.id], minutes: 0, href: TURN_HREF[turn.id], go: turn.id === 'reading' ? m.home.savedGo : t.go };
			}
		}
		case 'story':
			return {
				name: m.path.step('texts', String(task.level || 1), 1), about: task.level ? '' : t.storyOr, minutes: 0,
				href: task.level > 1 ? `/read?level=${task.level}` : '/read', go: m.home.savedGo
			};
	}
}
