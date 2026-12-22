// What a homework is on, in words: its lesson's name, or its rule's.
import type { Lang } from '../address.ts';
import type { Homework } from './homework.ts';
import { lessonName, lessonOfPoint } from './intros.ts';
import { pointOf, ruleOf } from './points.ts';

export function homeworkName({ lesson, rule }: Pick<Homework, 'lesson' | 'rule'>, lang: Lang): string {
	const point = rule ? pointOf(rule) : undefined;
	if (!point) return lesson ? lessonName(lesson, lang) : '';
	const of = lessonOfPoint(point.id);
	return of ? `${lessonName(of, lang)}: ${ruleOf(point)}` : ruleOf(point);
}
