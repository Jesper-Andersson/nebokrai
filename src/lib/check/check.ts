// The check at the end of a stage (/check/<stage>): eighteen questions on what
// that stage of the path (path.ts) teaches, in five parts. It asks a little of
// everything because the path asks for each thing by itself, and nothing told
// a learner that it all holds together.
//
//   grammar     six gaps, from the lessons the stage adds
//   words       four, from the decks the stage asks for
//   listening   three lines from the dialogues, heard and not seen
//   reading     three, on a text written for the check (texts.ts)
//   building    two sentences of the stage's set (build/sentences.ts)
//
// Why it says right or wrong at once, and does not wait for the end: being
// tested is itself practice, and in a review of fifty classroom experiments
// most tests helped what was learnt to stay (Agarwal, Nunes and Blunt 2021;
// only its summary was read). The numbers of questions and the four fifths that
// count as passed are the site's own guess.
//
// Nothing is locked by it: the path goes on as before, with or without it. A
// result is kept in the learner's progress (review/progress.ts), the best one
// for each stage.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import { SENTENCES, type BuildSentence } from '../build/sentences.ts';
import { DIALOGUES, type DialogueId, type Line } from '../dialogues.ts';
import { STAGE_NEEDS } from '../path.ts';
import { LESSONS } from '../practice/lessons.ts';
import type { Gap, Random } from '../practice/round.ts';
import type { CommonDeckId } from '../review/decks.ts';
import type { WordCard } from '../search/word.ts';
import { CHECK_IDS, type CheckId } from './ids.ts';
import { CHECK_TEXTS } from './texts.ts';

export const PARTS = ['grammar', 'words', 'listening', 'reading', 'building'] as const;
export type Part = (typeof PARTS)[number];

export const COUNT: Readonly<Record<Part, number>> = { grammar: 6, words: 4, listening: 3, reading: 3, building: 2 };
export const TOTAL = PARTS.reduce((sum, part) => sum + COUNT[part], 0);

/** The dialogues whose lines a stage listens to: short and everyday first, the office last. */
const HEARD: Readonly<Record<CheckId, readonly DialogueId[]>> = {
	'first-words': ['cafe', 'meeting'],
	everyday: ['shop', 'grandma'],
	'getting-around': ['directions', 'taxi'],
	conversations: ['doctor', 'flat'],
	reading: ['repair', 'office']
};

export function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/** The lessons a stage of the path asks for, by its numbers within a group. */
function lessonsAsked(id: string): string[] {
	const needs = STAGE_NEEDS[id as keyof typeof STAGE_NEEDS];
	return needs.flatMap((need) => {
		if (need.kind !== 'lessons') return [];
		const group = LESSONS.filter((lesson) => lesson.group === need.group);
		return (need.upTo === 'all' ? group : group.slice(0, need.upTo)).map((lesson) => lesson.id);
	});
}

/** The lessons that are new at a stage; the last stage adds none, so its check goes back over all of them. */
export function lessonsOf(id: CheckId): string[] {
	const at = CHECK_IDS.indexOf(id);
	const before = new Set(CHECK_IDS.slice(0, at).flatMap(lessonsAsked));
	const added = lessonsAsked(id).filter((lesson) => !before.has(lesson));
	return added.length ? added : [...before];
}

/** The rules to ask, each once while there are others, and of as many lessons as can be. */
export function pointsOf(id: CheckId, random: Random): string[] {
	const byLesson = shuffled(lessonsOf(id), random).map((lesson) => shuffled(LESSONS.find((each) => each.id === lesson)!.points, random));
	const out: string[] = [];
	for (let turn = 0; out.length < COUNT.grammar; turn++) {
		for (const points of byLesson) {
			// Every rule asked: begin again, each with another sentence
			const point = turn < points.length ? points[turn] : turn >= Math.max(...byLesson.map((each) => each.length)) ? points[turn % points.length] : null;
			if (point && out.length < COUNT.grammar) out.push(point);
		}
	}
	return out;
}

/** The decks of common words a stage asks for. */
export const decksOf = (id: CheckId): CommonDeckId[] =>
	STAGE_NEEDS[id].flatMap((need) => (need.kind === 'deck' || need.kind === 'deck-count' ? [need.deck] : []));

/** How many words are fetched: four to ask, and enough others for their wrong answers. */
export const WORDS_FETCHED = 24;

/** Words to fetch from the stage's decks. The first stage asks for a hundred, and they are met in order. */
export function wordsToFetch(id: CheckId, common: ReadonlyMap<string, readonly string[]>, random: Random): string[] {
	const all = decksOf(id).flatMap((deck) => common.get(deck) ?? []);
	return shuffled(id === 'first-words' ? all.slice(0, 100) : all, random).slice(0, WORDS_FETCHED);
}

export interface Option {
	text: string;
	lang: 'en' | 'uk' | 'ui';
	right: boolean;
}

interface Base {
	part: Part;
	/** Where to read on after a miss. */
	repeat: Repeat;
}

export type Repeat =
	| { kind: 'rule'; point: string }
	| { kind: 'word'; word: string; headword: string }
	| { kind: 'dialogue'; id: DialogueId }
	| { kind: 'text' }
	| { kind: 'build' };

export type Question =
	| (Base & { part: 'grammar'; gap: Gap; options: Option[] })
	| (Base & { part: 'words'; headword: string; options: Option[] })
	| (Base & { part: 'listening'; line: Line; options: Option[] })
	| (Base & { part: 'reading'; text: string; ask: { en: string; uk: string }; options: { en: string; uk: string; right: boolean }[] })
	| (Base & { part: 'building'; sentence: BuildSentence });

/** Six gaps with their forms to choose from. "Who sees whom" comes without any (roles.ts): there the noun as the one who does it stands beside the one it is done to. */
export const grammarQuestions = (gaps: readonly Gap[], random: Random): Question[] =>
	gaps.slice(0, COUNT.grammar).map((gap) => ({
		part: 'grammar', gap, repeat: { kind: 'rule', point: gap.point },
		options: (gap.choices.length ? gap.choices : shuffled([gap.answer, gap.headword], random)).map((text) => ({ text, lang: 'uk', right: text === gap.answer }))
	}));

/** The words of a meaning that say something, to keep two that mean nearly the same apart. */
const said = (gloss: string): Set<string> =>
	new Set(gloss.toLowerCase().match(/[a-z]{2,}/g)?.filter((word) => !['to', 'the', 'an', 'of', 'in', 'be', 'or', 'and', 'for', 'on', 'at', 'with', 'by', 'from'].includes(word)) ?? []);

/** Four words to give the meaning of, each beside three meanings of other words, of its own part of speech where there are enough. */
export function wordQuestions(cards: readonly WordCard[], glossOf: (gloss: string) => string, random: Random): Question[] {
	const all = cards.flatMap((card) => {
		const gloss = glossOf(card.glosses[0] ?? '');
		// Every meaning of the word: until, a second one of до, is no wrong answer to it
		return gloss ? [{ card, gloss, words: said(card.glosses.join(' ')) }] : [];
	});
	const out: Question[] = [];
	for (const each of all) {
		if (out.length === COUNT.words) break;
		const wrong: string[] = [];
		const ranked = [...all.filter(({ card }) => card.pos === each.card.pos), ...all.filter(({ card }) => card.pos !== each.card.pos)];
		for (const other of ranked) {
			if (wrong.length === 3) break;
			if (other === each || wrong.includes(other.gloss) || [...other.words].some((word) => each.words.has(word))) continue;
			// One with no word of its own ("I", "a") cannot be told apart so
			if (!other.words.size || !each.words.size) continue;
			wrong.push(other.gloss);
		}
		if (wrong.length < 3) continue;
		out.push({
			part: 'words', headword: each.card.headword, repeat: { kind: 'word', word: each.card.word, headword: each.card.headword },
			options: shuffled([{ text: each.gloss, lang: 'en' as const, right: true }, ...wrong.map((text) => ({ text, lang: 'en' as const, right: false }))], random)
		});
	}
	return out;
}

/** Three lines to hear, each beside what three other lines of the same dialogues mean. */
export function listeningQuestions(id: CheckId, random: Random): Question[] {
	const lines = HEARD[id].flatMap((dialogue) => DIALOGUES[dialogue].map((line) => ({ dialogue, line })))
		// "Thank you!" is known from the first day, and tells nothing
		.filter(({ line }) => line.text.split(' ').length >= 3);
	return shuffled(lines, random).slice(0, COUNT.listening).map(({ dialogue, line }) => ({
		part: 'listening', line, repeat: { kind: 'dialogue', id: dialogue },
		options: shuffled([
			{ text: line.meaning, lang: 'en' as const, right: true },
			...[...new Set(shuffled(lines, random).map((each) => each.line.meaning))].filter((text) => text !== line.meaning).slice(0, 2)
				.map((text) => ({ text, lang: 'en' as const, right: false }))
		], random)
	}));
}

export const readingQuestions = (id: CheckId, random: Random): Question[] =>
	CHECK_TEXTS[id].questions.map(({ ask, answers }) => ({
		part: 'reading', text: CHECK_TEXTS[id].uk, ask, repeat: { kind: 'text' },
		options: shuffled(answers.map((answer, i) => ({ ...answer, right: i === 0 })), random)
	}));

export const buildingQuestions = (id: CheckId, random: Random): Question[] =>
	shuffled(SENTENCES[id], random).slice(0, COUNT.building).map((sentence) => ({ part: 'building', sentence, repeat: { kind: 'build' } }));

/** Right and asked, for each part that was asked. */
export function scoreOf(answers: readonly { part: Part; right: boolean }[]): { part: Part; right: number; total: number }[] {
	return PARTS.map((part) => {
		const mine = answers.filter((each) => each.part === part);
		return { part, right: mine.filter((each) => each.right).length, total: mine.length };
	}).filter(({ total }) => total);
}

