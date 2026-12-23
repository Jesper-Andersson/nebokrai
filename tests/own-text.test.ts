// A text the learner brings (src/lib/own-text.ts), and which dictionary words
// its words may be (lemmasOf in search/match.ts). The last tests read
// nebokrai.db and are skipped without it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import {
	TEXT_MAX, cleanText, fitText, missingWords, paragraphsOf, requestsFor, settleNames, settleShort, shareKnown, unknownWords, wordsIn, wordsToLearn,
	type Lookup
} from '../src/lib/own-text.ts';
import { DAY, REVIEW, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { MATCH_MAX, lemmasOf } from '../src/lib/search/match.ts';
import { openLocal } from './local-db.ts';

const NOW = Date.UTC(2026, 11, 22);
const known = (word: string): [string, ReviewCard] => [word, {
	word, due: NOW + 30 * DAY, stability: 30, difficulty: 5, state: REVIEW, step: 0, reps: 5, lapses: 0,
	added_at: NOW - 100 * DAY, last_review: NOW
}];

test('a pasted text is cleaned of what a web page leaves in it', () => {
	assert.equal(cleanText('  мо\u00ADло\u200Bко\u00A0і  хліб \r\n\r\n\r\n\r\nсир  \r\nмасло '), 'молоко і хліб\n\nсир\nмасло');
	// й copied as и and a separate breve is one letter again
	assert.equal(cleanText('мии\u0306').length, 3);
	// Latin i and a in Ukrainian words; an English word stays as it is
	assert.equal(cleanText('мiстa Kyiv'), 'міста Kyiv');
	assert.equal(cleanText('Мама i тато, i кіт. Chapter i is'), 'Мама і тато, і кіт. Chapter i is');
	assert.equal(cleanText(' \n '), '');
});

test('a text over the limit ends at a whole word and says that it was cut', () => {
	assert.deepEqual(fitText('слово'), { text: 'слово', cut: false });
	const exact = 'а'.repeat(TEXT_MAX);
	assert.deepEqual(fitText(exact), { text: exact, cut: false });
	const long = fitText('слово '.repeat(TEXT_MAX));
	assert.equal(long.cut, true);
	assert.ok(long.text.length <= TEXT_MAX);
	assert.match(long.text, /слово$/);
	assert.equal(fitText('а'.repeat(TEXT_MAX + 5)).text.length, TEXT_MAX);
});

test('empty lines part paragraphs, and a song keeps its lines', () => {
	assert.deepEqual(paragraphsOf('рядок\nрядок\n\nкуплет'), ['рядок\nрядок', 'куплет']);
});

test('the server is asked for each word once, in alphabetical order, and for nothing else', () => {
	assert.deepEqual(requestsFor('Мама, tel. 555-12: «мама» ЇЛА п’ять а́рф! anna@example.com'), [['арф', 'мама', "п'ять", 'їла']]);
	// What may be an abbreviation is asked for with its full stop too, not a word that also stands without one
	assert.deepEqual(requestsFor('Франка, буд. 12, біля школи. Школи є'), [['буд', 'буд.', 'біля', 'франка', 'школи', 'є']]);
	const letters = 'абвгдежзиклмнопрст';
	const many = [...letters].flatMap((a) => [...letters].flatMap((b) => [...'абвг'].map((c) => a + b + c)));
	const asked = requestsFor(many.join(' '));
	assert.ok(asked.length > 1);
	assert.ok(asked.every((words) => words.length <= MATCH_MAX));
	assert.equal(asked.flat().length, many.length);
});

const LOOKUP: Lookup = {
	води: { lemmas: ['вода', 'водити'], rank: 286 },
	києва: { lemmas: ['Київ'], rank: 1220, name: 'only' },
	пив: { lemmas: ['пити'], rank: 500 },
	кіт: { lemmas: ['кіт'], rank: 900 },
	гурзуля: { lemmas: [], rank: null }
};
const TEXT = 'Кіт пив води Києва, пив і гурзуля. Кіт!';

test('names and words the dictionary lacks count neither way', () => {
	const cards = new Map([known('водити')]);
	// кіт twice, пив twice, води once: one of five is known
	assert.equal(shareKnown(TEXT, LOOKUP, cards, NOW), 0.2);
	assert.equal(shareKnown('Києва гурзуля', LOOKUP, cards, NOW), null);
	assert.deepEqual(unknownWords('Кіт пив води Києва гурзуля', LOOKUP, cards), [true, true, false, false, false]);
	assert.deepEqual(wordsIn('Кіт пив'), ['кіт', 'пив']);
	assert.equal(missingWords(LOOKUP), 1);
});

test('an abbreviation is itself, and not the word its letters spell', () => {
	const буда = { lemmas: ['буда'], rank: null };
	const none = { lemmas: [], rank: null };
	const asked: Lookup = { буд: буда, 'буд.': { lemmas: ['буд.'], rank: null }, дім: LOOKUP['кіт'], 'дім.': none };
	const settled = settleShort('буд. 12, старий дім.', asked);
	assert.deepEqual(settled, { буд: { lemmas: ['буд.'], rank: null }, дім: LOOKUP['кіт'] });
	assert.equal(missingWords(settled), 0);
});

test('a capital inside a sentence tells a name from a word', () => {
	const lookup: Lookup = { роман: { lemmas: ['роман', 'Роман'], rank: 3000, name: 'also' }, кіт: LOOKUP['кіт'] };
	const name = (text: string) => settleNames(text, lookup)['роман'].name;
	assert.equal(name('Прийшов Роман, і кіт.'), 'only');
	assert.equal(name('Роман сів. Тоді Роман устав.'), 'only');
	assert.equal(name('Роман цікавий.\nРоман довгий. «Роман» — книга.'), 'also');
	assert.equal(name('Роман читає роман.'), 'also');
	assert.equal(settleNames('Прийшов Кіт', lookup)['кіт'].name, undefined);
});

test('the words to learn are those the text uses most, then the commonest', () => {
	const none = () => false;
	assert.deepEqual(wordsToLearn(TEXT, LOOKUP, new Map(), none), ['пити', 'кіт', 'вода']);
	assert.deepEqual(wordsToLearn(TEXT, LOOKUP, new Map([known('водити')]), (w) => w === 'кіт'), ['пити']);
});

const DB = 'nebokrai.db';
test('a word of a text is every entry it may be', { skip: !existsSync(DB) }, async () => {
	const db = openLocal(DB);
	const found = await lemmasOf(db, ['води', 'його', 'києва', 'вміти', 'у', 'роман', 'гурзуля', "п'ять"]);
	assert.equal(db.queries, 1);
	assert.deepEqual(found['води'].lemmas, ['вода', 'водити']);
	assert.equal(found['його'].lemmas[0], 'він');
	assert.equal(found['києва'].name, 'only');
	assert.deepEqual(found['києва'].lemmas, ['Київ']);
	assert.ok(found['вміти'].lemmas.includes('уміти') && found['вміти'].lemmas.includes('вміти'));
	assert.deepEqual(found['у'].lemmas, ['у']);
	// The novel comes before the name
	assert.equal(found['роман'].lemmas[0], 'роман');
	assert.equal(found['роман'].name, 'also');
	assert.deepEqual(found['гурзуля'], { lemmas: [], rank: null });
	assert.deepEqual(await lemmasOf(db, []), {});
});

test('every mark typed for an apostrophe keeps its word in one piece', () => {
	for (const mark of ['`', '‘', '´']) assert.equal(cleanText(`п${mark}ять`), 'п’ять', mark);
	assert.equal(cleanText('сказав ‘так’'), 'сказав ‘так’', 'a quotation mark stays one');
	assert.equal(cleanText('по\u2011перше'), 'по-перше');
});
