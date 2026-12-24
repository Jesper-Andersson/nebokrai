// The few ways to practise picked out over the whole list on /learn: the next of
// something begun, and what was never tried. They are copies and the list under
// them never changes: people liked a menu that copied its suggestions better
// than one that moved its items (Gajos and others, 2006, two small studies). What
// to pick is a judgement.
//
// What today's list names already is left out, or the page says it twice. A
// page that keeps no record (the look-alikes, the spelling, the listening) cannot be known to
// be untried, and is not picked.
//
// Pure, so `npm test` runs it (tests/learn-picks.test.ts).
import type { ProgressRecords } from '../review/progress.ts';
import type { Feature } from './features.ts';
import type { Task } from './today.ts';

/** Practised in sets, each with a page of its own. */
export type SetKind = 'topics' | 'dialogues' | 'numbers';

export type Pick =
	/** The next `set` of something begun. */
	| { why: 'next'; id: SetKind; set: string }
	| { why: 'untried'; id: Feature };

/** What is offered to one who has not tried it, in this order. */
const UNTRIED = ['phrases', 'topics', 'dialogues', 'stories', 'numbers', 'stress', 'build', 'check'] as const;
export const PICKS = 3;

const some = (record: object | undefined): boolean => Object.keys(record ?? {}).length > 0;

export function picksOf(records: ProgressRecords, today: readonly Task[], sets: Readonly<Record<SetKind, readonly string[]>>, stories: boolean): Pick[] {
	const named = new Set<string>(today.map((task) => {
		const kind = task.kind === 'turn' ? task.turn.id : task.kind;
		return kind === 'story' || kind === 'reading' ? 'stories' : kind;
	}));

	const latest = (kind: SetKind): number => Math.max(0, ...Object.values(records[kind]?.sets ?? {}).map((mark) => mark.day));
	const next = (Object.keys(sets) as SetKind[])
		.filter((kind) => !named.has(kind) && latest(kind))
		.sort((a, b) => latest(b) - latest(a))
		.flatMap((kind): Pick[] => {
			const set = sets[kind].find((id) => !records[kind]?.sets[id]);
			return set ? [{ why: 'next', id: kind, set }] : [];
		})
		.slice(0, 1);

	const tried: Record<(typeof UNTRIED)[number], boolean> = {
		phrases: some(records.phrases?.sets), topics: some(records.topics?.sets), dialogues: some(records.dialogues?.sets),
		stories: !stories || some(records.reading?.texts), numbers: some(records.numbers?.sets), stress: some(records.stress?.asked),
		build: some(records.build?.sets), check: some(records.checks?.stages)
	};
	const untried = UNTRIED.filter((id) => !named.has(id) && !tried[id]).map((id): Pick => ({ why: 'untried', id }));
	return [...next, ...untried].slice(0, PICKS);
}
