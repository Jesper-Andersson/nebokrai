// Drawing sentences for a round of grammar practice, and offering each with
// the forms to choose among. A preposition's sentences are in the `cloze`
// table (data/import_wiktionary.py, add_cloze); a number's are made from a
// list of nouns (numbers.ts) and the forms the dictionary has for them, and
// so are the "who does what to whom" sentences (roles.ts) and those of the
// verbs' endings (endings.ts). Those with a verb to choose are written whole
// (choice.ts), and so are those of the past tense (agreement.ts). Runs
// on D1 and on a local SQLite file alike (search/db.ts), so `npm test` checks
// it against the real sentences.
import type { Db } from '../search/db.ts';
import { plain } from '../search/normalize.ts';
import { withAdapted, withColumn } from '../search/word.ts';
import { byKey, easeKey, easeOf, type Ease } from './ease.ts';
import { choiceCount, drawChoice, isChoicePoint, type ChoiceAsked } from './choice.ts';
import { drawEndings, endingsCount, endingsGap, isEndingsPoint, type EndingsAsked, type EndingsDraw } from './endings.ts';
import { CANDIDATES, endingStart, examplesOf, type Example } from './intros.ts';
import { drawAgreement, posOf, type AgreementAsked } from './agreement.ts';
import { agreementRule, isAgreementPoint } from './agreement-rules.ts';
import { ABSENCE_POINT, absenceCount, absenceGap, drawAbsence, isAbsencePoint, type AbsenceDraw } from './absence.ts';
import { COUNTED, drawNumber, isNumberPoint, numberCount, numberGap, type NumberDraw } from './numbers.ts';
import { ownersEnglish } from './government.ts';
import { POINTS, type PointCase } from './points.ts';
import { agreementReadings, caseReadings, verbReadings } from './readings.ts';
import { seeded } from './homework.ts';
import { LONG, longOf, type LongSentence } from './long.ts';
import { LONG_MARK, type Gap, type Random } from './round.ts';
import { ROLES_POINT, drawRoles, isRolesPoint, rolesCount, rolesGap, type RolesDraw } from './roles.ts';
import { EASY_MARK } from './tips.ts';
import { WHERE, WHERE_MARK, isWherePoint, partnerOf } from './where.ts';

/** The most sentences one request may ask for: two rounds. */
export const MAX_GAPS = 20;
const CHOICES = 4;

const CASE_OF: Record<string, PointCase> = {
	gen: 'genitive', dat: 'dative', acc: 'accusative', ins: 'instrumental', loc: 'locative'
};

/**
 * The wrong cases most worth offering, the likeliest first: what a learner
 * puts instead. After a verb that asks for the dative, the accusative is the
 * usual slip (дякую маму), then the genitive and the dictionary form; after
 * на or у with the accusative, the locative (на столі for на стіл). A case not
 * named comes after these, in no order.
 */
const LIKELY: Record<string, readonly PointCase[]> = {
	dative: ['accusative', 'genitive', 'nominative'],
	genitive: ['accusative', 'nominative'],
	instrumental: ['nominative', 'accusative'],
	'na-accusative': ['locative'],
	'u-accusative': ['locative'],
	'z-instrumental': ['genitive']
};

/** The likely wrong cases of a point, by its id: на + accusative is na-acc, чекати на + кого? chekaty-na-acc. */
function likelyOf(point: string, wanted: PointCase): readonly PointCase[] {
	const parts = point.split('-');
	const prep = parts.length > 1 ? parts[parts.length - 2] : '';
	return LIKELY[`${prep}-${wanted}`] ?? LIKELY[wanted] ?? [];
}

/**
 * How many sentences each grammar point has. A database built before the
 * sentences were has only the numbers' points, which need none.
 */
export async function pointCounts(db: Db): Promise<Record<string, number>> {
	const counts = await clozeCounts(db);
	for (const point of ['one-nom', 'few-nom', 'many-gen']) counts[point] = numberCount(point);
	counts[ROLES_POINT] = rolesCount();
	for (const { id } of POINTS) if (isEndingsPoint(id)) counts[id] = endingsCount(id);
	for (const { id } of POINTS) if (isAgreementPoint(id)) counts[id] = agreementRule(id)!.sentences.length;
	for (const { id } of POINTS) if (isChoicePoint(id)) counts[id] = choiceCount(id);
	counts[ABSENCE_POINT] = absenceCount();
	return counts;
}

async function clozeCounts(db: Db): Promise<Record<string, number>> {
	const rows = await db.all<{ value: string }>("SELECT value FROM meta WHERE key = 'cloze_points'");
	const counts: Record<string, number> = {};
	try {
		for (const [point, count] of Object.entries(JSON.parse(rows[0]?.value ?? '{}') as Record<string, unknown>)) {
			if (Number.isInteger(count) && (count as number) > 0) counts[point] = count as number;
		}
	} catch {
		// Not JSON: as if there were no sentences
	}
	return counts;
}

interface ClozeRow {
	point: string;
	n: number;
	entry_id: number;
	uk: string;
	en: string;
	start: number;
	length: number;
	form: string;
	number: 'singular' | 'plural';
	tatoeba_id: number;
	adapted: number;
	cue_start: number | null;
	cue_length: number | null;
	word: string;
	headword: string;
}

/**
 * With `cloze.cue_start` and `cue_length`, where the verb of a government
 * point stands; a table made before they were added (November 2026) has none.
 */
const withCue = <T>(query: (columns: string) => Promise<T>) =>
	withColumn('c.cue_start, c.cue_length', 'NULL AS cue_start, NULL AS cue_length', query);

interface FormRow {
	entry_id: number;
	form: string;
	plain: string;
	tags: string;
}

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

/**
 * The noun in the case of the other question, with stress: вершині beside
 * вершину. The first spelling the dictionary gives, where it has two (столі,
 * столу); none where it has no such form.
 */
function partnerForm(forms: FormRow[], point: string, number: 'singular' | 'plural'): string | undefined {
	const wanted = CASE_OF[point.slice(point.lastIndexOf('-') + 1)];
	return forms.find((form) => {
		const tags: string[] = JSON.parse(form.tags);
		return tags.includes(wanted) && tags.includes(number);
	})?.form;
}

/** A sentence picked for a where item: its point and its Tatoeba id (where.ts). */
interface WhereDraw {
	where: string;
	id: number;
}

/** A longer sentence written for a pattern (long.ts), its noun still to be looked up. */
interface LongDraw {
	long: LongSentence;
	point: string;
}

/**
 * The numbers of the longer sentences each point has in `cloze`: those of
 * LONG words or more, counted by the spaces between them. Reads the rows of
 * the points named, as a where item does.
 */
async function longNumbers(db: Db, points: readonly string[]): Promise<Map<string, number[]>> {
	const out = new Map<string, number[]>();
	if (!points.length) return out;
	const rows = await db.all<{ point: string; n: number }>(
		// A dash between spaces is no word
		`SELECT point, n FROM (
		   SELECT c.point, c.n, replace(replace(replace(c.uk, ' — ', ' '), ' – ', ' '), ' - ', ' ') AS said
		   FROM json_each(?) j CROSS JOIN cloze c ON c.point = j.value
		 ) WHERE length(said) - length(replace(said, ' ', '')) >= ? ORDER BY point, n`,
		[JSON.stringify([...new Set(points)]), LONG - 1]
	);
	for (const { point, n } of rows) out.set(point, [...(out.get(point) ?? []), n]);
	return out;
}

/** The longer sentence as a row of `cloze` would have it, or null where the dictionary lacks the noun in that case. */
function longRow({ long, point }: LongDraw, entry: { id: number; word: string; headword: string }, forms: FormRow[]): ClozeRow | null {
	const wanted = CASE_OF[point.slice(point.lastIndexOf('-') + 1)];
	const own = plain(long.form);
	for (const number of ['singular', 'plural'] as const) {
		const form = forms.find((each) => {
			const tags: string[] = JSON.parse(each.tags);
			return each.plain === own && tags.includes(wanted) && tags.includes(number);
		});
		if (!form) continue;
		return {
			point, n: -1, entry_id: entry.id, uk: long.uk, en: long.en, start: long.start, length: long.form.length,
			form: form.form, number, tatoeba_id: 0, adapted: 0, cue_start: long.cue_start, cue_length: long.cue_length,
			word: entry.word, headword: entry.headword
		};
	}
	return null;
}

/** One of a point's where sentences not yet taken this round, or none when all are. */
function drawWhere(point: string, random: Random, taken: Set<string>): WhereDraw | null {
	const ids = WHERE[point];
	let at = Math.floor(random() * ids.length);
	for (let tries = 0; tries < ids.length && taken.has(`${point} t${ids[at]}`); tries++) at = (at + 1) % ids.length;
	if (taken.has(`${point} t${ids[at]}`)) return null;
	taken.add(`${point} t${ids[at]}`);
	return { where: point, id: ids[at] };
}

/**
 * One sentence for each of `points`, in their order; a point named twice
 * gets two different sentences. A point with no sentences is passed over.
 *
 * A point named with `:where` (`u-acc:where`) is asked as де? or куди?: its
 * sentence is one of those picked by hand in where.ts, and comes back with
 * `kind: 'where'`. A point with no such sentences is drawn as if unmarked.
 *
 * A point named with `:long` (`diakuvaty-dat:long`) is asked in one of its
 * longer sentences: those of the table and those written for it (long.ts).
 * With none left this round, it is drawn as if unmarked.
 *
 * A sentence is found by its number within the point, drawn here, so a round
 * reads ten rows of `cloze` and not the thousand a point may have. `only`
 * gives the numbers to draw from for a point, where not all will do.
 */
export const drawGaps = (
	db: Db, points: readonly string[], random: Random, only?: ReadonlyMap<string, readonly number[]>
): Promise<Gap[]> => drawAll(db, points.slice(0, MAX_GAPS), random, only);

/**
 * drawGaps without its limit, for the site's own use: a page draws a hundred
 * at once. The database is in one place in Europe, and every question to it
 * that waits for the one before costs the visitor another trip there, a tenth
 * of a second from America. So whatever can be asked together is, in three
 * steps however many sentences are drawn: what there is to draw from, the
 * sentences, their nouns' forms.
 */
export async function drawAll(
	db: Db, asked: readonly string[], random: Random, only?: ReadonlyMap<string, readonly number[]>
): Promise<Gap[]> {
	// The meta row is read only where a preposition is asked for: a round of numbers needs no sentences
	const made = (point: string) =>
		isNumberPoint(point) || isRolesPoint(point) || isAbsencePoint(point) || isEndingsPoint(point) || isChoicePoint(point)
		|| isAgreementPoint(point);
	const drawn: ([point: string, n: number] | NumberDraw | WhereDraw | LongDraw | RolesDraw | AbsenceDraw | EndingsDraw | Gap)[] = [];
	const isLong = (named: string) => named.endsWith(LONG_MARK);
	const [counts, longs] = await Promise.all([
		asked.some((point) => !made(point)) ? clozeCounts(db) : ({} as Record<string, number>),
		longNumbers(db, asked.filter(isLong).map((named) => named.slice(0, -LONG_MARK.length)))
	]);
	const absent = new Set<number>();
	const taken = new Set<string>();
	const counted = new Set<number>();
	const beings = new Set<string>();
	const verbs: EndingsAsked = new Map();
	const chosen: ChoiceAsked = new Map();
	const agreed: AgreementAsked = new Map();
	for (const named of asked) {
		const where = named.endsWith(WHERE_MARK) ? named.slice(0, -WHERE_MARK.length) : null;
		if (where !== null && isWherePoint(where)) {
			const draw = drawWhere(where, random, taken);
			if (draw) drawn.push(draw);
			continue;
		}
		const point = where ?? (isLong(named) ? named.slice(0, -LONG_MARK.length) : named);
		if (isLong(named)) {
			const written = longOf(point);
			const free = [...(longs.get(point) ?? []), ...written].filter(
				(each) => !taken.has(`${point} ${typeof each === 'number' ? each : each.uk}`)
			);
			if (free.length) {
				const each = free[Math.floor(random() * free.length)];
				taken.add(`${point} ${typeof each === 'number' ? each : each.uk}`);
				drawn.push(typeof each === 'number' ? [point, each] : { long: each, point });
				continue;
			}
		}
		if (isRolesPoint(point)) {
			drawn.push(drawRoles(random, beings));
			continue;
		}
		if (isEndingsPoint(point)) {
			const draw = drawEndings(point, random, verbs);
			if (draw) drawn.push(draw);
			continue;
		}
		if (isChoicePoint(point)) {
			// Written whole (choice.ts): the dictionary is not asked
			const gap = drawChoice(point, random, chosen);
			if (gap) drawn.push(gap);
			continue;
		}
		const agrees = agreementRule(point);
		if (agrees) {
			drawn.push(drawAgreement(point, agrees, random, agreed));
			continue;
		}
		if (isAbsencePoint(point)) {
			drawn.push(drawAbsence(random, absent));
			continue;
		}
		if (isNumberPoint(point)) {
			const draw = drawNumber(point, random, counted);
			if (draw) drawn.push(draw);
			continue;
		}
		const from = only?.get(point);
		const count = from?.length || counts[point];
		if (!count) continue;
		let n = Math.floor(random() * count);
		// Taken already in this round: the next free one, round the end if need be
		for (let tries = 0; tries < count && taken.has(`${point} ${n}`); tries++) n = (n + 1) % count;
		taken.add(`${point} ${n}`);
		drawn.push([point, from?.length ? from[n] : n]);
	}
	if (!drawn.length) return [];

	const sentences = drawn.filter((draw) => Array.isArray(draw));
	const askRows = sentences.length
		? withAdapted('c', (column) => withCue((cue) => db.all<ClozeRow>(
				`SELECT c.point, c.n, c.entry_id, c.uk, c.en, c.start, c.length, c.form, c.number, c.tatoeba_id, ${column},
				        ${cue}, e.word, e.headword
				 FROM json_each(?) j
				 CROSS JOIN cloze c ON c.point = json_extract(j.value, '$[0]') AND c.n = json_extract(j.value, '$[1]')
				 JOIN entries e ON e.id = c.entry_id`,
				[JSON.stringify(sentences)]
			)))
		: [];

	// A where item's sentence is named by its Tatoeba id (where.ts). The index
	// on (point, n) narrows the search to the point's rows, so this reads up to
	// a point's thousand or so, not the whole table; an index on tatoeba_id
	// would make it one, at the next rebuild of the dictionary.
	const wheres = drawn.filter((draw): draw is WhereDraw => 'where' in draw);
	const askWheres = wheres.length
		? withAdapted('c', (column) => withCue((cue) => db.all<ClozeRow>(
				`SELECT c.point, c.n, c.entry_id, c.uk, c.en, c.start, c.length, c.form, c.number, c.tatoeba_id, ${column},
				        ${cue}, e.word, e.headword
				 FROM json_each(?) j
				 CROSS JOIN cloze c
				   ON c.point = json_extract(j.value, '$[0]') AND c.tatoeba_id = json_extract(j.value, '$[1]')
				 JOIN entries e ON e.id = c.entry_id`,
				[JSON.stringify(wheres.map((draw) => [draw.where, draw.id]))]
			)))
		: [];

	// The nouns counted or missing, and those of a who item: a word can have two entries
	// (стіл, собака), tried in the dictionary's order
	const words = [
		...new Set(
			drawn.flatMap((draw) =>
				'noun' in draw ? [draw.noun.word] : 'long' in draw ? [plain(draw.long.word)] : 'verb' in draw ? [draw.doer.word, draw.done.word] : []
			)
		)
	];
	const askNouns = words.length
		? db.all<{ id: number; word: string; headword: string }>(
				`SELECT id, word, headword FROM entries
				 WHERE pos = 'noun' AND word IN (SELECT value FROM json_each(?)) ORDER BY id`,
				[JSON.stringify(words)]
			)
		: [];

	const conjugated = [...new Set(drawn.flatMap((draw) => ('phrase' in draw ? [draw.phrase.verb] : [])))];
	const askVerbs = conjugated.length
		? db.all<{ id: number; word: string; headword: string }>(
				`SELECT id, word, headword FROM entries
				 WHERE pos = 'verb' AND word IN (SELECT value FROM json_each(?)) ORDER BY id`,
				[JSON.stringify(conjugated)]
			)
		: [];

	const [rows, whereRows, nouns, verbEntries] = await Promise.all([askRows, askWheres, askNouns, askVerbs]);
	const found = new Map(rows.map((row) => [`${row.point} ${row.n}`, row]));
	const foundWhere = new Map(whereRows.map((row) => [`${row.point} ${row.tatoeba_id}`, row]));

	// The other forms of the words that agree (agreement.ts), so that a typed
	// читаю is a form of читати and not a word of its own
	const agreeing = drawn.filter((draw): draw is Gap => 'uk' in draw && isAgreementPoint(draw.point));
	const askOthers = agreeing.length
		? db.all<{ word: string; pos: string; form: string; plain: string; tags: string }>(
				`SELECT DISTINCT e.word, e.pos, f.form, f.plain, f.tags FROM entries e JOIN forms f ON f.entry_id = e.id
				 WHERE e.pos IN ('verb', 'adj', 'pron', 'det', 'noun', 'name') AND e.word IN (SELECT value FROM json_each(?))`,
				[JSON.stringify([...new Set(agreeing.map((gap) => gap.word))])]
			)
		: [];

	const ids = [...new Set([...rows, ...whereRows].map((row) => row.entry_id).concat([...nouns, ...verbEntries].map((entry) => entry.id)))];
	const askForms = ids.length
		? db.all<FormRow>(
				'SELECT entry_id, form, plain, tags FROM forms WHERE entry_id IN (SELECT value FROM json_each(?))',
				[JSON.stringify(ids)]
			)
		: [];
	const [ownForms, otherForms] = await Promise.all([askForms, askOthers]);
	const forms = new Map<number, FormRow[]>();
	for (const form of ownForms) {
		const list = forms.get(form.entry_id) ?? [];
		list.push(form);
		forms.set(form.entry_id, list);
	}
	for (const gap of agreeing) {
		const rule = agreementRule(gap.point)!;
		const rows = otherForms.filter((form) => form.word === gap.word && posOf(rule).includes(form.pos));
		const own = rows.map((form) => form.plain);
		gap.forms = [...new Set([...gap.forms, ...own])];
		gap.mistaken = gap.mistaken?.filter((form) => !own.includes(form));
		gap.readings = agreementReadings(gap, rule, rows);
	}

	const gaps: Gap[] = [];
	for (const draw of drawn) {
		if (Array.isArray(draw)) {
			const row = found.get(`${draw[0]} ${draw[1]}`);
			if (row) gaps.push(gapOf(row, forms.get(row.entry_id) ?? [], random));
			continue;
		}
		if ('uk' in draw) {
			gaps.push(draw);
			continue;
		}
		if ('where' in draw) {
			const row = foundWhere.get(`${draw.where} ${draw.id}`);
			if (row) {
				const own = forms.get(row.entry_id) ?? [];
				const partner = partnerForm(own, partnerOf(row.point), row.number);
				// Answered де? or куди?, so there is no wrong form to name
				const { readings: _, ...gap } = gapOf(row, own, random);
				gaps.push({ ...gap, kind: 'where', ...(partner ? { partner } : {}) });
			}
			continue;
		}
		if ('long' in draw) {
			for (const noun of nouns.filter((entry) => entry.word === plain(draw.long.word))) {
				const own = forms.get(noun.id) ?? [];
				const row = longRow(draw, noun, own);
				if (!row) continue;
				gaps.push(gapOf(row, own, random));
				break;
			}
			continue;
		}
		if ('verb' in draw) {
			const entries = (word: string) =>
				nouns.filter((entry) => entry.word === word).map((entry) => ({ ...entry, forms: forms.get(entry.id) ?? [] }));
			const gap = entries(draw.doer.word)
				.flatMap((doer) => entries(draw.done.word).map((done) => rolesGap(draw, doer, done)))
				.find((made) => made !== null);
			if (gap) gaps.push(gap);
			continue;
		}
		if ('phrase' in draw) {
			const gap = verbEntries
				.filter((entry) => entry.word === draw.phrase.verb)
				.map((entry) => {
					const own = forms.get(entry.id) ?? [];
					const made = endingsGap(draw, entry, own, random);
					return made && { ...made, readings: verbReadings(made, own) };
				})
				.find((made) => made !== null);
			if (gap) gaps.push(gap);
			continue;
		}
		for (const noun of nouns.filter((entry) => entry.word === draw.noun.word)) {
			const own = forms.get(noun.id) ?? [];
			const gap = 'absent' in draw ? absenceGap(draw, noun, own, random) : numberGap(draw, noun, own, random);
			if (gap) {
				gaps.push({ ...gap, readings: caseReadings(gap, own) });
				break;
			}
		}
	}
	return gaps;
}

/**
 * The sentence with what is offered beside it. The wrong choices are other
 * forms of the same noun, of the same number where there are enough: what is
 * practised is the case, and a singular beside three plurals would give
 * itself away. A second spelling of the case wanted (стіл has both столі
 * and столу for the locative) is never offered as wrong, and is taken as
 * right when typed. Of the wrong ones, the likeliest slips come first
 * (likelyOf): ма́му and ма́ми beside ма́мі.
 *
 * Nor is a form that would be right in good Ukrainian, though the sentence has
 * another (standing, below): дощі for через дощ, дахові for на даху.
 *
 * A personal pronoun's page holds the table of every pronoun (мені is under
 * ти too), so only the row of the one in the sentence is used: тобі is
 * offered beside тебе and тобою, never beside мені.
 */
function gapOf(row: ClozeRow, forms: FormRow[], random: Random): Gap {
	const wanted = CASE_OF[row.point.slice(row.point.lastIndexOf('-') + 1)];
	const own = plain(row.form);
	forms = ownRow(forms, own, wanted);
	const likely = likelyOf(row.point, wanted);

	const spellings = new Map<string, { form: string; right: boolean; open: boolean; near: boolean; rank: number }>();
	for (const form of forms) {
		const tags: string[] = JSON.parse(form.tags);
		const sameNumber = tags.includes(row.number);
		const stands = standing(row, wanted, form.plain, tags, sameNumber);
		const right = stands === 'right';
		// A spelling that is only the vocative (краватко) stands back with the
		// other number's forms: it follows no preposition, so it is no temptation.
		const near = sameNumber && !tags.includes('vocative');
		const at = likely.findIndex((kase) => tags.includes(kase));
		const rank = at < 0 ? likely.length : at;
		const had = spellings.get(form.plain);
		spellings.set(form.plain, {
			form: had?.form ?? form.form,
			right: right || (had?.right ?? false),
			open: stands === 'open' || (had?.open ?? false),
			near: near || (had?.near ?? false),
			rank: Math.min(rank, had?.rank ?? rank)
		});
	}

	const wrong = [...spellings.values()].filter((s) => !s.right && !s.open);
	// Shuffled first, so that the sort, which keeps ties in place, leaves them in no order
	const byRank = (list: typeof wrong) => shuffled(list, random).sort((a, b) => a.rank - b.rank);
	const near = byRank(wrong.filter((s) => s.near));
	const far = byRank(wrong.filter((s) => !s.near));
	const offered = [...near, ...far].slice(0, CHOICES - 1).map((s) => s.form);

	const gap: Gap = {
		point: row.point,
		uk: row.uk,
		// The longer sentences (n: -1) were written one by one, and say whose they mean
		en: row.tatoeba_id || row.n < 0 ? row.en : ownersEnglish(row.uk, row.en),
		start: row.start,
		length: row.length,
		answer: row.form,
		also: [...spellings].filter(([key, s]) => s.right && key !== own).map(([key]) => key),
		number: row.number,
		word: row.word,
		headword: row.headword,
		choices: shuffled([row.form, ...offered], random),
		forms: [...spellings.keys()],
		tatoeba_id: row.tatoeba_id,
		adapted: Boolean(row.adapted),
		...(row.cue_start !== null && row.cue_length !== null ? { cue_start: row.cue_start, cue_length: row.cue_length } : {})
	};
	return { ...gap, readings: caseReadings(gap, forms) };
}

/** Reads a sentence for a verb that begins with one of `stems`. */
const verb = (stems: string) => new RegExp(`(^|[^а-яіїєґ'])(${stems})`, 'i');

/**
 * Verbs after which Ukrainian says both where to and where of the same thing:
 * сховався під ліжко and під ліжком, повісив на стіну and на стіні. In December 2026
 * a student who wrote за дерево for "hid behind the tree" was told the ending
 * was wrong. An agent went through forty such sentences; no person has.
 *
 * Only what is done once: "was hiding" (ховався) and "is hidden" (схований) say where alone.
 */
const HID = verb('(с|за|при|пере)хова(в|ла|ло|ли|ти|й|ймо|йте|ю|єш|є|ємо|єте|ють)(ся|сь)?(?![а-яіїєґ])');
const SAT = verb('(сі|присі)(в|ла|ло|ли|сти|да|дай|даю)|сяд|присяд');
const HUNG = verb('повіс|віша');
const PUT_UP = verb('прикріпи|приклеї|приземли(в|ла|ло|ли|ти)|виклав|викла(ла|ли|сти)');
/** To turn up for something: на гру, на грі. Not на горизонті or на телебаченні, which are only where. */
const TURNED_UP = verb('з[\u2019\u02bc\']яви(в|ла|ло|ли|ти)(ся|сь)? на (вечір[кц]|гр|зустріч|робот)');
/**
 * Said in one case only, though сів на диван is said in two: на дієту, за кермо,
 * and what is boarded, на корабель. A lap is only a place: Сідай мені на колінах.
 */
const SET_PHRASE = /^(дієт|керм|кон|коліна|колінах|кораб|потяг|поїзд|літак|автобус|трамва|чов[ен]|велосипед)/;
/** "Got on a bus for Boston", сів у автобус на Бостон: the sitting is in the bus, and на says something else. */
const SAT_IN = verb('(сі|сяд|присі|присяд)[а-яіїєґ]* [ув] ');
/** Where to is the rule after these; where is met in print, and rarer. */
const LAID = verb('ліг(?![а-яіїєґ])|ляг|постави|покла(?!да[тєюлв])|полож');

/** The part of a sentence the gap is in, between its commas and stops: another part's verb says nothing of it. */
function clauseOf({ uk, start, length }: Pick<ClozeRow, 'uk' | 'start' | 'length'>): string {
	const from = Math.max(...[...',.;:!?—'].map((mark) => uk.lastIndexOf(mark, start - 1))) + 1;
	const rest = uk.slice(start + length);
	const end = rest.search(/[,.;:!?—]/);
	return uk.slice(from, end < 0 ? uk.length : start + length + end);
}

/** Whether where to in place of where, or the other way round, is as good in this sentence, or nothing to call wrong. */
function eitherCase(row: Pick<ClozeRow, 'point' | 'uk' | 'form' | 'start' | 'length'>, tags: readonly string[]): 'right' | 'open' | null {
	const [prep, kase, more] = row.point.split('-');
	const twin = { acc: prep === 'za' || prep === 'pid' ? 'instrumental' : 'locative', ins: 'accusative', loc: 'accusative' }[kase];
	if (more || !twin || !['na', 'za', 'pid'].includes(prep) || !tags.includes(twin)) return null;
	const clause = clauseOf(row);
	if (HID.test(clause)) return 'right';
	if (SAT.test(clause)) return SAT_IN.test(clause) || SET_PHRASE.test(plain(row.form)) ? 'open' : 'right';
	if (prep === 'na' && (HUNG.test(clause) || PUT_UP.test(clause) || TURNED_UP.test(clause))) return 'right';
	return prep !== 'za' && LAID.test(clause) ? 'open' : null;
}

/**
 * How a form of the noun would stand in the gap: right, the case asked for;
 * open, wrong for this sentence or this rule but nothing to call wrong when
 * someone picks it, so it is never offered; or wrong.
 *
 * Read as a teacher in December 2026, one accusative sentence in three offered
 * a right answer as a wrong one: подорож скасована через ___ with дощ and
 * дощі, where not even the English tells which. Open, then, is the case asked
 * for in the other number, and:
 *
 * - the genitive of a thing for its accusative, with -а or -я: за торта and
 *   за торт (goroh.pp.ua has both, as for літак, конверт and ніж);
 * - where something is for where it goes, after "lay down" and "put" (eitherCase).
 *
 * Right besides the dictionary's locative are the forms in -ові and -еві (на
 * дахові, у паркові), which our tables mostly lack; after по, those in -у too
 * (по небі, по небу); and the accusative after вимагати (вимагати правду);
 * and either case after a verb of hiding, sitting down or hanging up (eitherCase).
 * Горох gives -ові for most of these nouns and not for all (магазин), and a
 * learner who writes it knows the case, which is what is asked.
 */
function standing(
	row: Pick<ClozeRow, 'point' | 'uk' | 'form' | 'start' | 'length'>, wanted: PointCase, spelling: string, tags: readonly string[], sameNumber: boolean
): 'right' | 'open' | 'wrong' {
	if (tags.includes(wanted)) return sameNumber ? 'right' : 'open';
	const either = sameNumber ? eitherCase(row, tags) : null;
	if (either) return either;
	if (!sameNumber || !tags.includes('singular')) return row.point === 'vymahaty-gen' && tags.includes('accusative') ? 'open' : 'wrong';
	if (wanted === 'locative' && tags.includes('dative') && (/[оеє]ві$/.test(spelling) || row.point === 'po-loc')) return 'right';
	if (row.point === 'vymahaty-gen' && tags.includes('accusative')) return 'right';
	const thing = wanted === 'accusative' && /[^аеиіоуюяєї]$/.test(plain(row.form));
	if (thing && tags.includes('genitive') && /[ая]$/.test(spelling)) return 'open';
	return 'wrong';
}

/** The case names among a form's tags, taken away to leave which pronoun's row it is in. */
const CASE_TAGS = new Set(['nominative', 'genitive', 'dative', 'accusative', 'instrumental', 'locative', 'vocative']);

/**
 * A personal pronoun's forms in the row of the one asked (ти: ти, тебе, тобі,
 * тобою), found by the tags the answer has besides its case; any other
 * word's forms as they are.
 */
function ownRow(forms: FormRow[], own: string, wanted: PointCase): FormRow[] {
	const parsed = forms.map((form) => ({ form, tags: JSON.parse(form.tags) as string[] }));
	const answer = parsed.find(({ form, tags }) => form.plain === own && tags.includes(wanted));
	if (!answer || !answer.tags.includes('personal')) return forms;
	const row = (tags: string[]) => tags.filter((tag) => !CASE_TAGS.has(tag)).sort().join(' ');
	const wantedRow = row(answer.tags);
	return parsed.filter(({ tags }) => row(tags) === wantedRow).map(({ form }) => form);
}

/** The most rules of one round drawn easy: a lesson's, at most. Each costs EASY_DRAWN sentences read. */
const MAX_EASY = 6;
const EASY_DRAWN = 2 * MAX_GAPS;

/**
 * The sentences of a round, one for each of `points` in their order, as
 * drawGaps draws them, but for a point named with `:easy` (`u-loc:easy`): a
 * rule just met with a tip (tips.ts), whose sentences are the easiest of
 * EASY_DRAWN, the easiest first. After "Мама в магазині" a beginner was asked
 * of malnutrition in Niger. They are about nouns in the singular whose ending
 * changes, as the tip says it does: not їм (вони), nor про фільм.
 *
 * `atOnce` is how many are drawn with one set of questions to the database. All
 * of them, but for a homework (drawSet).
 */
export async function drawRound(db: Db, points: readonly string[], random: Random, atOnce = Infinity): Promise<Gap[]> {
	const asked = points.slice(0, MAX_GAPS);
	const bare = (point: string) => (point.endsWith(EASY_MARK) ? point.slice(0, -EASY_MARK.length) : point);
	const easy = [...new Set(asked.filter((point) => point !== bare(point)).map(bare))].slice(0, MAX_EASY);
	const wanted = (point: string) => point !== bare(point) && easy.includes(bare(point));
	// The other rules' sentences are drawn meanwhile. The two took turns until
	// 2026-12-24, and a beginner's round 1.5 seconds to begin from America.
	const [pools, plainly] = await Promise.all([
		easiest(db, easy, random, atOnce),
		drawGaps(db, asked.filter((point) => !wanted(point)).map(bare), random)
	]);

	// Should an easy rule run out of sentences, the rest are drawn as any other's
	const left = new Map([...pools].map(([point, pool]) => [point, pool.length]));
	const picked = asked.map((point) => {
		const n = wanted(point) ? (left.get(bare(point)) ?? 0) : 0;
		if (!n) return null;
		left.set(bare(point), n - 1);
		return pools.get(bare(point))!.shift()!;
	});
	const short = asked.filter((point, i) => wanted(point) && !picked[i]).map(bare);
	const others = [...plainly, ...(await drawGaps(db, short, random))];
	const out: Gap[] = [];
	for (const [i, point] of asked.entries()) {
		const name = bare(point).replace(WHERE_MARK, '').replace(LONG_MARK, '');
		const at = others.findIndex((gap) => gap.point === name);
		const gap = picked[i] ?? (at < 0 ? undefined : others.splice(at, 1)[0]);
		if (gap) out.push(gap);
	}
	return out;
}

/**
 * The sentences of a homework's set: drawRound's, but the same for whoever
 * asks for the same points and the same set. Each rule is drawn by itself, from
 * numbers of its own: rules that share theirs take them in whatever order the
 * database answers. Its easy sentences are drawn MAX_GAPS at a time, as they
 * were when the first sets were given out: any other way gives a class other
 * sentences halfway through its homework.
 */
export async function drawSet(db: Db, points: readonly string[], set: string): Promise<Gap[]> {
	const asked = points.slice(0, MAX_GAPS);
	const drawn = new Map(await Promise.all([...new Set(asked)].map(async (point): Promise<[string, Gap[]]> => {
		const times = asked.filter((each) => each === point);
		return [point, await drawRound(db, times, seeded(`${set} ${point}`), MAX_GAPS)];
	})));
	return asked.map((point) => drawn.get(point)!.shift()).filter((gap): gap is Gap => gap !== undefined);
}

/** Not for the first sentences of a rule: Він винен у вбивстві (he is guilty of murder). */
const GRIM = /вби[втйл]|убив|смерт|помер|труп|кров|війн|зброї|зґвалт|самогуб|тюрм|в'язниц|наркот/i;

/**
 * The numbers of the sentences picked by hand for де? (where.ts), for a rule
 * of where something is: short sentences are often idioms (Мері в темі, "in
 * the know"), and no count of words tells them from Кіт на даху.
 */
async function placesOf(db: Db, point: string): Promise<ReadonlyMap<string, readonly number[]>> {
	if (!point.endsWith('-loc') || !isWherePoint(point)) return new Map();
	const rows = await db.all<{ n: number }>(
		'SELECT n FROM cloze WHERE point = ? AND tatoeba_id IN (SELECT value FROM json_each(?)) ORDER BY n',
		[point, JSON.stringify(WHERE[point])]
	);
	return new Map([[point, rows.map((row) => row.n)]]);
}

/**
 * For each point its sentences of EASY_DRAWN drawn, the easiest first: those about
 * nouns in the singular whose ending changes, each about another noun, then
 * whatever else was drawn, for a pattern that has few of them. `atOnce`: see drawRound.
 */
async function easiest(db: Db, points: readonly string[], random: Random, atOnce: number): Promise<Map<string, Gap[]>> {
	const only = new Map((await Promise.all(points.map((point) => placesOf(db, point)))).flatMap((places) => [...places]));
	const names = points.flatMap((point) => Array<string>(EASY_DRAWN).fill(point));
	const drawn = new Map(points.map((point) => [point, new Map<string, Gap>()]));
	for (let at = 0; at < names.length; at += atOnce) {
		for (const gap of await drawAll(db, names.slice(at, at + atOnce), random, only)) {
			if (!GRIM.test(gap.uk)) drawn.get(gap.point)!.set(gap.uk, gap);
		}
	}
	const ease = await easeOf(db, [...drawn.values()].flatMap((gaps) => [...gaps.values()]));
	return new Map([...drawn].map(([point, gaps]) => [point, easiestFirst([...gaps.values()], ease)]));
}

function easiestFirst(gaps: readonly Gap[], ease: ReadonlyMap<string, Ease>): Gap[] {
	const sorted = gaps
		.map((gap) => ({ gap, key: easeKey(ease.get(gap.uk)!, gap.tatoeba_id === 0) }))
		.sort((a, b) => byKey(a.key, b.key))
		.map(({ gap }) => gap);
	const nouns = new Set<string>();
	const first = sorted.filter((gap) => {
		const cut = endingStart(gap.answer, gap.word);
		if (gap.number !== 'singular' || cut < 2 || cut >= gap.answer.length || nouns.has(gap.word)) return false;
		return nouns.add(gap.word);
	});
	return [...first, ...sorted.filter((gap) => !first.includes(gap))];
}

/**
 * The examples of a lesson's page (/grammar/<lesson>): CANDIDATES sentences
 * drawn for each of its points, of which examplesOf keeps the easiest by
 * what the dictionary says of their words (ease.ts). All drawn together: a
 * lesson of six rules made 19 trips to the database, one after another, and
 * whoever opened it first in their part of the world waited two to four
 * seconds (measured from America, 2026-12-24). It makes four now.
 */
export async function drawExamples(db: Db, points: readonly string[], random: Random): Promise<Example[]> {
	const asked = points.flatMap((point) => Array<string>(CANDIDATES).fill(point));
	const drawn = await drawAll(db, asked, random);
	return examplesOf(drawn, await easeOf(db, drawn));
}
