// The grammar points of the practice page (/practice). Most are a preposition
// with the case it asks for: без takes the genitive (без цукру); на takes the
// accusative for where to (на стіл) and the locative for where (на столі).
// Three are numbers with the form of the noun counted: 1 книга, 2 книги,
// 5 книг.
//
// The sentences of a preposition's point are found by
// data/import_wiktionary.py (PREPOSITIONS, add_cloze), which names the points
// the same way; a point listed here and not there has no sentences and is
// not offered. A number's sentences are made as they are asked for
// (numbers.ts). What each point says is interface text, in i18n.ts
// (`practice.meaning`).
//
// Three are the present tense's endings (endings.ts): the form a verb takes
// for its subject, я читаю, ти говориш. They ask for no case; `endings` stands
// where the others name one. Four more are the past tense's, where the ending
// goes by gender and number (past.ts): він читав, вона читала; four the future's (future.ts): я буду,
// я прочитаю; three the commands' (commands.ts): читай, читайте; and three the adjectives', which go by
// their noun (adjectives.ts): нова книга. The rules of nouns and pronouns are of the same kind
// (gender.ts, plurals.ts, objects.ts, pronouns.ts), and so are the verbs with a stem of their
// own (stems.ts).
//
// Some are a choice between verbs (choice.ts): читати or прочитати, йти or
// їхати, by a clue in the sentence. They ask for no case either; `verbs` names the verbs.
// The longer sentences are asked the same way (relative.ts, conditions.ts,
// participles.ts, verbal-adverbs.ts), and what is chosen there is mostly no
// verb: `words` says so, and the question is "Which one fits?".
//
// The last group is case government (government.ts): a verb with the case
// it asks of its noun, дякувати + кому? (дякую мамі). Its sentences are in
// the same table, found and made by add_government.
//
// Nothing here imports from Svelte, so `npm test` can run it.

import { GOVERNMENT_LESSONS, askOf, meaningOf, patternOf, type GovernmentCase } from './government.ts';

export type PointCase = 'nominative' | 'genitive' | 'dative' | 'accusative' | 'instrumental' | 'locative';

/**
 * What a point is about: the case after a preposition, the form a number
 * asks of its noun, which of two nouns does what (roles.ts), the case after
 * немає (absence.ts), the ending a verb takes for its subject (endings.ts, past.ts, future.ts, commands.ts)
 * or an adjective for its noun (adjectives.ts),
 * or which of two or more verbs fits (choice.ts).
 */
export type PointKind = 'preposition' | 'number' | 'roles' | 'absence' | 'endings' | 'choice' | 'government';

export interface Point {
	id: string;
	kind: PointKind;
	/** What is followed by the case, as it is printed: every spelling of the preposition, or the numbers. */
	cue: string;
	/** The case asked for; none for a verb's endings or a choice of verb. */
	case?: PointCase;
	/** For a verb's endings: the first few, as a list of rules prints them (-ю, -єш, -є…). */
	endings?: string;
	/** For a choice of verb: the verbs, as a lesson's row prints them (читати · прочитати). */
	verbs?: string;
	/** For a choice that is not between verbs (який, якби, a participle): asked as “Which one fits?”. */
	words?: true;
	/** For a number: whether it counts the noun as one or as many. A preposition takes either. */
	number?: 'singular' | 'plural';
	/** Where its sentences come from: found in Tatoeba (the cloze table), or made from frames (numbers.ts, roles.ts, absence.ts, endings.ts, choice.ts). */
	source: 'cloze' | 'frames';
	/** A short phrase that shows the rule at work, as /learn's table of a lesson prints it: без цукру. */
	example: string;
	/** For a verb's pattern: the question its noun answers, with the preposition (кому?, на кого? на що?). */
	ask?: string;
	/** For a verb's pattern: what it says in English (to thank someone); i18n.ts has no line for it. */
	en?: string;
}

const preposition = (id: string, cue: string, kase: PointCase, example: string): Point =>
	({ id, kind: 'preposition', cue, case: kase, source: 'cloze', example });
const number = (id: string, cue: string, kase: PointCase, counts: 'singular' | 'plural', example: string): Point =>
	({ id, kind: 'number', cue, case: kase, number: counts, source: 'frames', example });
const roles = (id: string, cue: string, kase: PointCase, example: string): Point =>
	({ id, kind: 'roles', cue, case: kase, source: 'frames', example });
const endings = (id: string, cue: string, list: string, example: string): Point =>
	({ id, kind: 'endings', cue, endings: list, source: 'frames', example });
const choice = (id: string, cue: string, verbs: string, example: string): Point =>
	({ id, kind: 'choice', cue, verbs, source: 'frames', example });
/** A choice of what holds a longer sentence together, which is not a verb (relative.ts, conditions.ts, participles.ts, verbal-adverbs.ts, because.ts), or of a pronoun or number (own.ts, nobody.ts, number-cases.ts). */
const joining = (id: string, cue: string, words: string, example: string): Point =>
	({ ...choice(id, cue, words, example), words: true });
const absence = (id: string, cue: string, kase: PointCase, example: string): Point =>
	({ id, kind: 'absence', cue, case: kase, source: 'frames', example });

const CASE_NAMES: Record<GovernmentCase, PointCase> = {
	gen: 'genitive', dat: 'dative', acc: 'accusative', ins: 'instrumental', loc: 'locative'
};

/** The practised patterns of government.ts as points, in the order of their lessons. */
const government = (): Point[] =>
	GOVERNMENT_LESSONS.flatMap((lesson) => lesson.points).map((id) => {
		const pattern = patternOf(id)!;
		return {
			id,
			kind: 'government',
			cue: pattern.lemmas[0],
			case: CASE_NAMES[pattern.case],
			source: 'cloze',
			example: pattern.example,
			ask: askOf(pattern),
			en: meaningOf(pattern)
		};
	});

/**
 * In the order they are best met, which is the order of the lessons
 * (lessons.ts; a test holds the two together): where something is and where
 * it goes first, as courses for beginners begin with them, the numbers early
 * (an age and a price are among the first things said), then the rest by
 * what they are used to say.
 *
 * An id is the name a learner's progress is kept under (cardKey): a point
 * may be moved, and its id is never changed.
 */
export const POINTS: readonly Point[] = [
	preposition('u-loc', 'у / в', 'locative', 'у місті'),
	preposition('na-loc', 'на', 'locative', 'на столі'),
	preposition('u-acc', 'у / в', 'accusative', 'у місто'),
	preposition('na-acc', 'на', 'accusative', 'на стіл'),
	preposition('do-gen', 'до', 'genitive', 'до школи'),
	endings('present-aty', '-ати / -яти', '-ю, -єш, -є…', 'я читаю'),
	endings('present-uvaty', '-увати / -ювати', '-ю, -єш, -є…', 'я працюю'),
	endings('present-yty', '-ити', '-ю, -иш, -ить…', 'ти говориш'),
	endings('stem-pysaty', 'писати / могти', '-у, -еш, -е…', 'я пишу'),
	endings('stem-zhyty', 'жити / йти', '-у, -еш, -е…', 'я живу'),
	endings('past-who', '-ти', '-в, -ла, -ло, -ли', 'він читав'),
	endings('past-self', 'я / ти / ви', '-в, -ла; -ли', 'я читала'),
	endings('past-sia', '-тися', '-вся, -лася…', 'він дивився'),
	endings('past-ity', '-йти / піти', '-шов, -шла…', 'вона прийшла'),
	endings('gender-who', 'він / вона / воно', 'він, вона, воно, вони', 'ось вона'),
	endings('gender-this', 'цей / ця / це', '-ей, -я, -е, -і', 'ця сумка'),
	endings('gender-hidden', '-ь, -о, -я', 'він, вона, воно, вони', 'ця ніч'),
	endings('poss-my', 'мій / твій', '-ій, -оя, -оє, -ої', 'моя сестра'),
	endings('poss-our', 'наш / ваш', '-ш, -ша, -ше, -ші', 'наше місто'),
	endings('poss-his', 'його / її', 'його, її', 'його сестра'),
	endings('poss-their', 'їхній', '-ій, -я, -є, -і', 'їхні діти'),
	endings('call-a', '-а', '-о', 'привіт, Олено'),
	endings('call-ia', '-я', '-ю, -є', 'привіт, Маріє'),
	endings('call-man', 'Тарас / Марко', '-е, -у, -ю', 'привіт, Тарасе'),
	endings('call-title', 'пан / пані', '-е, -ю, -о, -є', 'пане Іване'),
	roles('who-acc', 'хто кого', 'accusative', 'собаку бачить кіт'),
	endings('plural-ending', 'книга / ключ', '-и, -і, -ї, -а, -я', 'ці книги'),
	endings('plural-change', 'стіл / день', '-и, -і', 'нові столи'),
	endings('plural-own', 'людина / друг', 'люди, діти, друзі, очі', 'мої друзі'),
	endings('object-thing', 'що?', '-у, -ю', 'читаю книгу'),
	endings('object-living', 'кого?', '-а, -я, -у, -ю', 'бачу брата'),
	endings('adj-hard', '-ий', '-ий, -а, -е, -і', 'нова книга'),
	endings('adj-soft', '-ій', '-ій, -я, -є, -і', 'синє небо'),
	endings('adj-acc', 'кого? що?', '-ий, -ого, -у, -е', 'читаю нову книгу'),
	endings('pronoun-whom', 'кого?', 'мене, тебе, його…', 'ти чуєш мене'),
	endings('pronoun-to', 'кому?', 'мені, тобі, йому…', 'подзвони мені'),
	endings('pronoun-u', 'у / до / для', 'мене, тебе, нього…', 'у нього є'),
	endings('pronoun-with', 'з / зі', 'мною, тобою, ним…', 'зі мною'),
	absence('nemaie-gen', 'немає', 'genitive', 'немає часу'),
	preposition('z-ins', 'з / із / зі', 'instrumental', 'з другом'),
	preposition('z-gen', 'з / із / зі', 'genitive', 'з міста'),
	preposition('vid-gen', 'від', 'genitive', 'від мами'),
	number('one-nom', '1, 21, 31…', 'nominative', 'singular', '1 книга'),
	number('few-nom', '2, 3, 4, 22…', 'nominative', 'plural', '2 книги'),
	number('many-gen', '5–20, 25…', 'genitive', 'plural', '5 книг'),
	endings('future-budu', 'буду', '-ду, -деш, -де…', 'я буду читати'),
	endings('future-done', '-ати / -яти', '-ю, -єш, -є…', 'я прочитаю'),
	endings('future-done-yty', '-ити', '-ю, -иш, -ить…', 'ти подзвониш'),
	endings('future-go', 'піти / поїхати', '-ду, -деш, -де…', 'я піду'),
	endings('command-ai', '-й', '-й, -йте', 'читай'),
	endings('command-y', '-и', '-и, -іть', 'скажіть'),
	endings('command-soft', '-ь', '-ь, -ьте', 'сядьте'),
	endings('comp-ish', '-іший', '-іший, -іша…', 'тепліша вода'),
	endings('comp-own', 'більший / кращий', '-ий, -а, -е, -і', 'більше місто'),
	endings('comp-most', 'най-', '-ий, -а, -е, -і', 'найкращий друг'),
	choice('aspect-habit', 'щодня / раптом', 'читати · прочитати', 'щодня читав'),
	choice('aspect-process', 'довго / нарешті', 'читати · прочитати', 'нарешті прочитав'),
	choice('aspect-future', 'цілий день / до кінця', 'читати · прочитати', 'завтра прочитаю'),
	choice('motion-way', 'пішки / поїздом', 'йти · їхати', 'їду трамваєм'),
	choice('motion-foot', 'завтра / часто', 'йти · ходити', 'часто ходжу'),
	choice('motion-ride', 'завтра / часто', 'їхати · їздити', 'часто їжджу'),
	choice('motion-four', 'пішки / часто', 'йти · ходити · їхати · їздити', 'завтра йду пішки'),
	preposition('dlia-gen', 'для', 'genitive', 'для тебе'),
	preposition('bez-gen', 'без', 'genitive', 'без цукру'),
	preposition('pro-acc', 'про', 'accusative', 'про книгу'),
	preposition('za-acc', 'за', 'accusative', 'за каву'),
	preposition('pislia-gen', 'після', 'genitive', 'після роботи'),
	preposition('pered-ins', 'перед', 'instrumental', 'перед домом'),
	preposition('cherez-acc', 'через', 'accusative', 'через міст'),
	preposition('bilia-gen', 'біля', 'genitive', 'біля дому'),
	preposition('za-ins', 'за', 'instrumental', 'за містом'),
	preposition('mizh-ins', 'між', 'instrumental', 'між нами'),
	preposition('sered-gen', 'серед', 'genitive', 'серед друзів'),
	preposition('po-loc', 'по', 'locative', 'по місту'),
	preposition('nad-ins', 'над', 'instrumental', 'над столом'),
	preposition('pid-ins', 'під', 'instrumental', 'під столом'),
	preposition('pid-acc', 'під', 'accusative', 'під стіл'),
	preposition('proty-gen', 'проти', 'genitive', 'проти вітру'),
	...government(),
	// Beyond the first verbs and cases (2026-12-22): last, so that a round brings them in after all the rest
	choice('prefix-arrive', 'до нас / звідси', 'прийти · піти', 'прийшов до нас'),
	choice('prefix-inside', 'у клас / з класу', 'зайти · вийти', 'вийшов з дому'),
	choice('prefix-way', 'до / від / через', 'підійти · відійти · перейти · дійти · обійти', 'перейти міст'),
	choice('prefix-often', 'щодня / раптом', 'прийти · приходити', 'щодня приходить'),
	joining('yakyi-gender', 'лікар / жінка / місто', 'який · яка · яке · які', 'друг, який допоміг'),
	joining('yakyi-case', 'хто? / кого? / кому?', 'яка · яку · якій', 'жінка, яку я бачу'),
	joining('yakyi-prep', 'у / з / до / про', 'якому · яким · якого', 'дім, у якому я живу'),
	joining('if-word', 'буде / був би', 'якщо · якби', 'якби я мав час'),
	joining('if-verb', 'якщо / якби', 'прийду · прийшов би', 'якби я знав'),
	joining('shchob-word', 'знаю / хочу', 'що · щоб', 'хочу, щоб він прийшов'),
	joining('shchob-verb', 'щоб / щоб ти', 'допомогти · допоміг', 'щоб ти допоміг'),
	joining('participle-ending', 'вікно / двері', 'написаний · написана · написане', 'відчинене вікно'),
	joining('participle-who', 'цим лікарем / цю книжку', 'написана · який написав', 'написана лікарем'),
	joining('participle-no', 'книжку / книжка', 'написано · написана', 'книжку написано'),
	joining('adverb-time', 'під час / потім', 'читаючи · прочитавши', 'читаючи, сміялася'),
	joining('adverb-who', 'я / інший', 'повертаючись · коли я повертався', 'коли я повертався'),
	joining('because-so', 'чому? / і що далі?', 'бо · тому що · тому', 'сплю, бо втомився'),
	joining('because-although', 'холодно, але / тому', 'хоча · бо', 'гуляю, хоча холодно'),
	joining('own-whose', 'Марія → Марія / я → Марія', 'свій · його · її', 'мама любить свою роботу'),
	joining('own-subject', 'син живе / любить сина', 'її · свій', 'її син живе тут'),
	joining('own-form', 'місто / у місті', 'свою · своєму · своїми', 'у своєму місті'),
	joining('nobody-word', 'не відповів / стукає', 'ніхто · хтось', 'ніхто не відповів'),
	joining('nobody-verb', 'ніхто / хтось', 'не знає · знає', 'ніхто не знає'),
	joining('nobody-form', 'бачу кого? / з ким?', 'нікого · ні з ким', 'ні з ким не говорю'),
	joining('number-two', 'біля / кому? / з', 'двох · двом · двома', 'з двома дітьми'),
	joining('number-five', 'після / з', 'п’яти · п’ятьма', 'після десяти уроків'),
	joining('number-noun', 'п’ять / з п’ятьма', 'друзів · друзями', 'з шістьма друзями')
];

const BY_ID = new Map(POINTS.map((point) => [point.id, point]));

export const pointOf = (id: string): Point | undefined => BY_ID.get(id);

/** The cases, in the order the page lists their prepositions. */
export const POINT_CASES: readonly PointCase[] = ['locative', 'accusative', 'genitive', 'instrumental', 'dative'];

/** Whether a point is a number's and not a preposition's. */
export const isNumber = (point: Point): boolean => point.kind === 'number';

/** Whether a point is a verb's pattern (government.ts) and not a preposition's. */
export const isGovernment = (point: Point): boolean => point.kind === 'government';

/** A rule as a lesson's table and the rule card print it: без; дякувати + кому? */
export const ruleOf = (point: Point): string => (point.ask ? `${point.cue} + ${point.ask}` : point.cue);

/**
 * What a point says, in the interface's language: i18n.ts's line, or for a
 * verb's pattern its English, which the Ukrainian interface leaves out
 * (the pattern is Ukrainian already).
 */
export const meaningOfPoint = (meanings: Record<string, string>, point: Point, lang: string): string =>
	meanings[point.id] ?? (lang === 'en' ? (point.en ?? '') : '');

// A point's schedule is kept with the flashcards' (review.svelte.ts), under a
// name no word has, so the account holds it and the weekly goal counts it with no
// table of its own. The flashcards leave alone a card whose word is in no deck.
const KEY_PREFIX = 'grammar:';

/** The name a point's schedule is kept under among the review cards. */
export const cardKey = (id: string): string => KEY_PREFIX + id;

/** Whether a review card is a grammar point's and not a word's: what POST /api/review/sync keeps beside dictionary words. */
export const isPointKey = (key: string): boolean => key.startsWith(KEY_PREFIX) && BY_ID.has(key.slice(KEY_PREFIX.length));
