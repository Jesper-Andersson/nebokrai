// How a step of the levelled path (src/lib/path.ts) is put into words, for the
// path card on /learn and its stage list: "300 of the commonest 500 words",
// "Lesson 4: For & About · one more round", and the card's button, "Next: lesson 4 · For & About".
import type { Messages } from '../i18n.ts';
import { TEST_WORDS, sizeRange } from '../placement.ts';
import { lessonName } from '../practice/intros.ts';
import type { Criterion, PathLesson } from '../path.ts';

/** The first lesson a lessons step still waits on, with its number and short name. */
function lessonOf(m: Messages, criterion: Criterion, lessons: readonly PathLesson[]) {
	const lesson = criterion.lesson ? lessons.find((l) => l.id === criterion.lesson) : undefined;
	if (!lesson) return null;
	return { n: lesson.n, name: lessonName(lesson.id, m.meta.lang), verb: lesson.group === 'government' };
}

/** What a step asks for, as the stage list says it. */
export const stepText = (m: Messages, criterion: Criterion): string =>
	m.path.step(criterion.kind, criterion.key, criterion.need);

/** A step not yet done, as a link: the next lesson by name, or else what the step asks for. */
export function openText(m: Messages, criterion: Criterion, lessons: readonly PathLesson[]): string {
	const lesson = criterion.kind === 'lessons' ? lessonOf(m, criterion, lessons) : null;
	if (!lesson) return stepText(m, criterion);
	const name = lesson.verb ? m.path.verbLesson(lesson.n, lesson.name) : m.path.lesson(lesson.n, lesson.name);
	return criterion.again ? m.path.again(name, criterion.again === 'tomorrow') : name;
}

/** The path card's button: "Next: lesson 4 · For & About". */
export function goText(m: Messages, criterion: Criterion, lessons: readonly PathLesson[]): string {
	const lesson = criterion.kind === 'lessons' ? lessonOf(m, criterion, lessons) : null;
	if (lesson) return m.path.go(lesson.verb ? m.path.goVerbLesson(lesson.n, lesson.name) : m.path.goLesson(lesson.n, lesson.name));
	return m.path.go(m.path.goWhat(criterion.kind, criterion.key));
}

/**
 * The size of a vocabulary as the placement test puts it, on its result and on
 * /learn. As words, not a band's two ends: "1–500" read as an exact count, and
 * the last band's "3,001–5,000" told a fluent reader they know no more, where
 * the test reads no further.
 */
export function sizeText(m: Messages, size: number): string {
	const number = (n: number) => (m.meta.lang === 'uk' ? String(n) : n.toLocaleString('en'));
	const range = sizeRange(size);
	if (!range) return m.placement.knowFew;
	if (range.from === 1) return m.placement.knowUnder(number(range.to));
	if (range.to === TEST_WORDS) return m.placement.knowOver(number(range.from - 1));
	return m.placement.knowRange(number(range.from - 1), number(range.to));
}
