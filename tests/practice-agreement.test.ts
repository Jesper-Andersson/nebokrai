// The rules where a word takes its ending from another, the past tense's,
// the future's, the commands', the possessives', the adjectives' and the
// comparisons' and those of calling someone (src/lib/practice/agreement.ts and the files of its rules): the sentences, what
// is offered and how a typed ending is marked. The forms are held to the
// dictionary's where nebokrai.db is in the repo root.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { messagesFor } from '../src/lib/i18n.ts';
import { agreementExamples, agreementGap, agreementTables, drawAgreement, posOf, readMarked, rowAsked, wordOf, type AgreementAsked } from '../src/lib/practice/agreement.ts';
import { agreementRule, isAgreementPoint } from '../src/lib/practice/agreement-rules.ts';
import { MAX_GAPS, drawGaps } from '../src/lib/practice/gaps.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { POINTS, pointOf } from '../src/lib/practice/points.ts';
import { ROUND, checkAnswer, endingOf, isMistaken, type Gap } from '../src/lib/practice/round.ts';
import { TIPS } from '../src/lib/practice/tips.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';
const ids = POINTS.map((point) => point.id).filter(isAgreementPoint);
const rules = ids.map((id) => ({ id, rule: agreementRule(id)! }));

/** The question of the sentence that begins so. */
function asked(id: string, begins: string): Gap {
	const rule = agreementRule(id)!;
	const sentence = rule.sentences.find(([uk]) => readMarked(uk).text.startsWith(begins))!;
	return agreementGap(id, rule, sentence, seededRandom(begins));
}

test('the past, the future, commands and the adjectives are a lesson each, and their rules are named in both languages', () => {
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'past-tense')?.points, ['past-who', 'past-self', 'past-sia', 'past-ity']);
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'future-tense')?.points, ['future-budu', 'future-done', 'future-done-yty', 'future-go']);
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'commands')?.points, ['command-ai', 'command-y', 'command-soft']);
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'adjectives')?.points, ['adj-hard', 'adj-soft', 'adj-acc']);
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'possessives')?.points, ['poss-my', 'poss-our', 'poss-his', 'poss-their']);
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'comparisons')?.points, ['comp-ish', 'comp-own', 'comp-most']);
	for (const lang of ['en', 'uk'] as const) {
		const { meaning, mistaken } = messagesFor(lang).practice;
		for (const id of ids) assert.ok(meaning[id] && mistaken[id], `${lang}: ${id}`);
	}
});

test('every sentence marks one word that decides and one to fill in, which is a form its rule makes', () => {
	for (const { id, rule } of rules) {
		assert.ok(rule.sentences.length >= MAX_GAPS, id);
		assert.equal(new Set(rule.sentences.map(([uk]) => readMarked(uk).text)).size, rule.sentences.length, id);
		const rows = new Map<number, number>();
		for (const sentence of rule.sentences) {
			const [uk, en, headword] = sentence;
			assert.match(uk, /^[^[\]{}]*(\{[^[\]{}]+\}[^[\]{}]*\[[^[\]{}]+\]|\[[^[\]{}]+\][^[\]{}]*\{[^[\]{}]+\})[^[\]{}]*$/, uk);
			assert.match(en, /[.?!]”?$/, uk);
			const gap = agreementGap(id, rule, sentence, seededRandom(uk));
			const at = rowAsked(rule, headword, rule.forms(headword).indexOf(gap.answer));
			assert.ok(rule.rows[at], uk);
			// A rule by the word asks for the first of its forms
			if (rule.rowOf) assert.equal(gap.answer, rule.forms(headword)[0], uk);
			rows.set(at, (rows.get(at) ?? 0) + 1);
			assert.equal(gap.uk.slice(gap.start, gap.start + gap.length).toLowerCase(), plain(gap.answer), uk);
			assert.equal(new Set(gap.choices).size, 4, uk);
			assert.ok(gap.choices.includes(gap.answer), uk);
			// What stands in the ending's place is the ending the rule's card has for it
			assert.equal(plain(endingOf(gap).ending), rule.rows[at].ending, uk);
		}
		// No ending is so common that guessing it pays
		assert.equal(rows.size, rule.rows.length, id);
		assert.ok(Math.max(...rows.values()) - Math.min(...rows.values()) <= 1, `${id}: ${[...rows.values()]}`);
	}
});

test('a round goes round the endings, and repeats no sentence', () => {
	for (const { id, rule } of rules) {
		const asked: AgreementAsked = new Map();
		const random = seededRandom(id);
		const round = Array.from({ length: ROUND }, () => drawAgreement(id, rule, random, asked));
		assert.equal(new Set(round.map((gap) => gap.uk)).size, ROUND, id);
		// чай and молоко both stay as they are, so the rows are counted by their endings
		const first = round.slice(0, rule.rows.length).map((gap) => endingOf(gap).ending.replaceAll('́', ''));
		assert.equal(new Set(first).size, new Set(rule.rows.map(({ ending }) => ending)).size, id);
	}
});

test('a typed form of the past is marked by its ending', () => {
	const coffee = asked('past-who', 'Кава');
	assert.equal(coffee.answer, 'була́');
	assert.equal(coffee.uk.slice(coffee.cue_start, coffee.cue_start! + coffee.cue_length!), 'Кава');
	assert.equal(checkAnswer(coffee, 'була'), 'right');
	assert.equal(checkAnswer(coffee, 'було'), 'form');
	const worked = asked('past-who', 'Він працював');
	for (const typed of ['працюв', 'працювал']) assert.ok(isMistaken(worked, typed), typed);
	assert.equal(asked('past-self', 'Пане Іване').answer, 'чита́ли');
	const woke = asked('past-sia', 'Вона прокинулася');
	assert.equal(checkAnswer(woke, 'прокинулась'), 'right');
	assert.ok(isMistaken(woke, 'прокинула'));
	const came = asked('past-ity', 'Тато');
	assert.equal(came.answer, 'прийшо́в');
	assert.deepEqual([endingOf(came).stem, endingOf(came).ending], ['прий', 'шо́в']);
	assert.ok(isMistaken(came, 'прийв'));
	assert.equal(asked('past-ity', 'Оля').answer, 'ви́йшла');
});

test('a typed future is marked by its ending', () => {
	const read = asked('future-done', 'Завтра я прочитаю');
	assert.equal(read.answer, 'прочита́ю');
	assert.ok(isMistaken(asked('future-done', 'Тато приготує'), 'приготуває'));
	assert.equal(asked('future-done', 'Він подякує').answer, 'подя́кує');
	assert.equal(asked('future-done', 'Тато приготує').answer, 'приготу́є');
	// The short form of ми is taken too
	assert.equal(checkAnswer(asked('future-go', 'Завтра ми'), 'підем'), 'right');
	const came = asked('future-go', 'Ми прийдемо');
	assert.deepEqual([endingOf(came).stem, endingOf(came).ending], ['при́й', 'демо']);
	assert.ok(isMistaken(came, 'придемо'));
	assert.ok(isMistaken(asked('future-done-yty', 'Ти купиш'), 'купеш'));
	// Four of the six forms are offered, the right one always
	for (const seed of ['a', 'b', 'c']) {
		const gap = drawAgreement('future-budu', agreementRule('future-budu')!, seededRandom(seed), new Map());
		assert.equal(gap.choices.length, 4);
		assert.ok(gap.choices.includes(gap.answer));
	}
});

test('a typed command is marked by who is spoken to', () => {
	const wait = asked('command-ai', 'Мамо');
	assert.equal(wait.answer, 'почека́й');
	assert.equal(wait.uk.slice(wait.cue_start, wait.cue_start! + wait.cue_length!), 'Мамо');
	assert.equal(checkAnswer(wait, 'почекайте'), 'form');
	const say = asked('command-y', 'Пане Іване');
	assert.equal(checkAnswer(say, 'скажіть'), 'right');
	assert.equal(checkAnswer(say, 'скажіте'), 'right');
	assert.ok(isMistaken(say, 'скажите'));
	assert.ok(isMistaken(asked('command-soft', 'Діти, будьте'), 'будте'));
});

test('a typed adjective is marked by its ending', () => {
	const book = asked('adj-hard', 'Це нова книга');
	assert.equal(book.answer, 'нова́');
	// The noun stands after the gap, and is what decides
	assert.equal(book.uk.slice(book.cue_start, book.cue_start! + book.cue_length!), 'книга');
	assert.equal(checkAnswer(book, 'новий'), 'form');
	assert.ok(isMistaken(book, 'новя'));
	assert.ok(isMistaken(asked('adj-soft', 'Сьогодні небо'), 'сине'));
	assert.equal(asked('adj-acc', 'Ми маємо').answer, 'ново́го');
	assert.equal(asked('adj-acc', 'Вона годує').answer, 'мале́нького');
	const tables = agreementTables(['adj-hard', 'adj-soft', 'adj-acc'].map((id) => agreementRule(id)!));
	assert.deepEqual(tables.map((table) => table.columns.map((column) => column.word)), [['новий', 'синій'], ['новий']]);
});

test("the lesson's page has a table for each set of rows, and two sentences of each rule", () => {
	const points = LESSONS.find((lesson) => lesson.id === 'past-tense')!.points;
	const tables = agreementTables(points.map((id) => agreementRule(id)!));
	assert.deepEqual(tables.map((table) => table.columns.map((column) => column.word)), [['читати', 'дивитися', 'прийти'], ['читати']]);
	assert.deepEqual(tables[0].columns[2].cells[0], { stem: 'прий', ending: 'шов' });
	const examples = agreementExamples(points.map((id) => [id, agreementRule(id)!]));
	assert.deepEqual(examples.map((each) => each.point), points.flatMap((id) => [id, id]));
	assert.equal(new Set(examples.map((each) => each.uk)).size, examples.length);
});

test('lists of words under one heading are one table', () => {
	const tablesOf = (id: string) => agreementTables(LESSONS.find((lesson) => lesson.id === id)!.points.map((point) => agreementRule(point)!));
	const [calling, ...more] = tablesOf('calling-people');
	assert.equal(more.length, 0);
	assert.equal(calling.plainAs, 'Це …');
	assert.deepEqual(calling.columns.map(({ word, cells }) => [word, cells.length]), [['Привіт, …!', calling.who.length]]);
	assert.equal(new Set(calling.who).size, calling.who.length);
	assert.equal(tablesOf('plurals').length, 1);
	assert.equal(tablesOf('objects').length, 2);
});

test('his and her go by the owner, my and their by the thing', () => {
	const sister = asked('poss-his', 'Це Тарас');
	assert.equal(sister.answer, 'його́');
	assert.equal(sister.uk.slice(sister.cue_start, sister.cue_start! + sister.cue_length!), 'Тарас');
	assert.equal(checkAnswer(sister, 'її'), 'form');
	assert.deepEqual([endingOf(sister).stem, endingOf(sister).ending], ['', 'його́']);
	assert.equal(asked('poss-my', 'Як твоє').answer, 'твоє́');
	assert.equal(asked('poss-our', 'Де ваша').answer, 'ва́ша');
	assert.equal(asked('poss-their', 'Де їхня').answer, 'ї́хня');
});

test('a comparison is asked from the plain adjective', () => {
	const water = asked('comp-ish', 'Ця вода');
	assert.deepEqual([water.word, water.answer], ['теплий', 'теплі́ша']);
	const lake = asked('comp-own', 'Це озеро');
	assert.equal(lake.answer, 'бі́льше');
	assert.ok(isMistaken(lake, 'великіше'));
	const friend = asked('comp-most', 'Він мій');
	assert.deepEqual([friend.answer, endingOf(friend).stem], ['найкра́щий', 'найкра́щ']);
	assert.ok(isMistaken(friend, 'кращий'));
});

test('a name is called when spoken to, and stays as it is when spoken about', () => {
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'calling-people')?.points, ['call-a', 'call-ia', 'call-man', 'call-title']);
	const hello = asked('call-a', 'Привіт, Олено');
	// A name keeps its capital, in the question and in the dictionary's address
	assert.deepEqual([hello.word, hello.answer], ['Олена', 'Оле́но']);
	assert.equal(checkAnswer(hello, 'олено'), 'right');
	assert.equal(checkAnswer(hello, 'Олена'), 'form');
	assert.ok(isMistaken(hello, 'Олене'));
	const reads = asked('call-a', 'Олена читає');
	assert.equal(reads.answer, 'Оле́на');
	assert.equal(checkAnswer(reads, 'Олено'), 'form');
	assert.ok(isMistaken(asked('call-ia', 'Привіт, Маріє'), 'Маріо'));
	assert.equal(asked('call-man', 'Петре').answer, 'Пе́тре');
	const teacher = asked('call-title', 'Пане вчителю');
	assert.equal(checkAnswer(teacher, 'учителю'), 'right');
	assert.equal(asked('call-title', 'Пане Андрію').word, 'пан');
});

test("a name's wrong forms are looked up and named", { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const seed of ['a', 'b', 'c', 'd']) {
		for (const gap of await drawGaps(db, ['call-a', 'call-ia', 'call-man', 'call-title'], seededRandom(seed))) {
			for (const wrong of gap.choices.filter((form) => form !== gap.answer)) assert.ok(gap.readings?.[wrong]?.length, `${gap.uk}: ${wrong}`);
		}
	}
});

test('a table is no wider than a phone has room for', () => {
	const points = LESSONS.find((lesson) => lesson.id === 'future-tense')!.points;
	const tables = agreementTables(points.map((id) => agreementRule(id)!));
	assert.deepEqual(tables.map((table) => table.columns.map((column) => column.word)), [['бути', 'прочитати'], ['подзвонити', 'піти']]);
	const compared = agreementTables(LESSONS.find((lesson) => lesson.id === 'comparisons')!.points.map((id) => agreementRule(id)!));
	assert.deepEqual(compared.map((table) => table.columns.map((column) => column.word)), [['новий', 'великий'], ['добрий']]);
});

test("a rule's tip shows the endings its card has", () => {
	for (const { id, rule } of rules) {
		for (const { ending } of rule.rows) if (ending) assert.match(TIPS[id].rule, new RegExp(`\\[-?${ending}\\]`), `${id}: -${ending}`);
		for (const { uk, word } of TIPS[id].examples) {
			const [, stem, ending] = /(\S*)\[(.+)\]/.exec(uk)!;
			// A rule by the word knows the stems of its own words alone, and a tip has others
			if (!rule.rowOf || rule.stem(word)) assert.equal(stem.toLowerCase(), rule.stem(word), uk);
			assert.ok(rule.rows.some((row) => row.ending === ending), uk);
		}
	}
	assert.equal(pointOf('past-who')!.endings, '-в, -ла, -ло, -ли');
});

/** What the answer of a rule by the word is, in the dictionary's words. */
const BY_WORD: Readonly<Record<string, readonly string[]>> = {
	'plural-ending': ['nominative', 'plural'], 'plural-change': ['nominative', 'plural'], 'plural-own': ['nominative', 'plural'],
	'object-thing': ['accusative', 'singular'], 'object-living': ['accusative', 'singular'],
	'pronoun-whom': ['accusative'], 'pronoun-to': ['dative'], 'pronoun-u': ['genitive'], 'pronoun-with': ['instrumental'],
	'call-ia': ['vocative', 'singular'], 'call-man': ['vocative', 'singular'], 'call-title': ['vocative', 'singular']
};

test('the dictionary has every form the rules make, stress and all', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const genders = [['masculine', 'singular'], ['feminine', 'singular'], ['neuter', 'singular'], ['plural']];
	const persons = ['singular', 'plural'].flatMap((number) => ['first', 'second', 'third'].map((person) => ['future', `${person}-person`, number]));
	const wantedOf = (id: string) =>
		id.startsWith('stem-') ? persons.map((tags) => ['present', ...tags.slice(1)])
		: id === 'gender-this' ? genders.map((tags) => ['nominative', ...tags])
		: id === 'call-a' ? ['vocative', 'nominative', 'accusative', 'instrumental'].map((kase) => [kase, 'singular'])
		: id.startsWith('future-') ? persons
		: id.startsWith('command-') ? [['imperative', 'singular'], ['imperative', 'second-person', 'plural'], ['second-person', 'singular'], ['second-person', 'plural']]
		:
		id === 'adj-acc'
			? [['masculine', 'inanimate'], ['masculine', 'animate'], ['feminine'], ['neuter']].map((tags) => ['accusative', ...tags])
			: genders.map((tags) => [/^(adj|poss)-/.test(id) ? 'nominative' : 'past', ...tags]);
	let compared = 0;
	for (const { id, rule } of rules) {
		for (const headword of new Set(rule.sentences.map(([, , each]) => each))) {
			const rows = await db.all<{ form: string; tags: string }>(
				'SELECT f.form, f.tags FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.pos IN (SELECT value FROM json_each(?)) AND e.word = ?',
				[JSON.stringify(posOf(rule)), wordOf(headword)]
			);
			const forms = rule.forms(headword);
			// A comparison is a word of its own there, and not every one is in it; його and її are nobody's forms
			if (id.startsWith('comp-')) {
				const found = await db.all<{ headword: string }>("SELECT headword FROM entries WHERE pos = 'adj' AND word = ?", [plain(forms[0])]);
				for (const each of found) assert.equal(each.headword, forms[0], id);
				compared += found.length;
				assert.ok(rows.length, `${id}: ${headword}`);
				continue;
			}
			if (rule.rowOf) {
				// The answer is the form asked for, and what stands beside it is another form of the word, never the same case
				const kases = BY_WORD[id];
				const [answer, ...others] = forms;
				const tagsOf = (form: string) => rows.filter((row) => row.form === form).map((row) => JSON.parse(row.tags) as string[]);
				assert.ok(tagsOf(answer).some((tags) => kases.every((tag) => tags.includes(tag))), `${id}: ${answer}`);
				for (const other of others) {
					assert.ok(tagsOf(other).length, `${id}: ${other}`);
					// The dictionary has його as a genitive beside нього; after a preposition only нього is right
					if (id === 'pronoun-u' && /^[йї]/.test(other)) continue;
					assert.ok(!rows.some((row) => plain(row.form) === plain(other) && kases.every((tag) => row.tags.includes(`"${tag}"`))), `${id}: ${other} would be right too`);
				}
				continue;
			}
			if (id === 'gender-who' || id === 'gender-hidden') {
				for (const form of forms) assert.ok((await db.all("SELECT 1 FROM entries WHERE pos = 'pron' AND headword = ?", [form])).length, form);
				continue;
			}
			if (id === 'poss-his') {
				for (const form of forms.slice(0, 3)) {
					assert.ok((await db.all("SELECT 1 FROM entries WHERE pos = 'pron' AND headword = ?", [form])).length, form);
				}
				continue;
			}
			for (const [at, tags] of wantedOf(id).entries()) {
				assert.ok(rows.some((row) => {
					const own = JSON.parse(row.tags) as string[];
					return row.form === forms[at] && tags.every((tag) => own.includes(tag));
				}), `${id}: ${forms[at]}`);
			}
			for (const form of rule.mistaken(plain(headword))) {
				// великая is in the dictionary, as dated: still a mistake here
				if (rows.some((row) => plain(row.form) === form && !row.tags.includes('dated'))) assert.fail(`${form} is a form of ${headword}`);
			}
		}
	}
	assert.ok(compared >= 20, `${compared} comparisons are in the dictionary`);
	// Its other forms come with it: a typed present is a form of the verb
	const [gap] = await drawGaps(db, ['past-who'], seededRandom('x'));
	assert.ok(gap.forms.length > 6);
	assert.equal(checkAnswer(gap, gap.word), 'form');
});
