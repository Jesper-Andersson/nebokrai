// What the practice page calls a wrong answer: допомо́гу is the accusative
// singular (src/lib/practice/readings.ts, given.ts). The forms' names come
// from the dictionary, so those tests need nebokrai.db in the repo root.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { messagesFor } from '../src/lib/i18n.ts';
import { drawGaps } from '../src/lib/practice/gaps.ts';
import { givenIs } from '../src/lib/practice/given.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { POINTS } from '../src/lib/practice/points.ts';
import { caseReadings, verbReadings, type Readings } from '../src/lib/practice/readings.ts';
import type { Gap } from '../src/lib/practice/round.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';

/** The whole line, as the page puts it together. */
function line(lang: 'en' | 'uk', readings: Readings | undefined, given: string): string | null {
	const is = givenIs(messagesFor(lang), readings, given);
	return is && `${[is.form, is.says, is.who].filter(Boolean).join(' ')}.`;
}

const rows = (list: readonly (readonly [form: string, tags: string])[]) =>
	list.map(([form, tags]) => ({ form, plain: plain(form), tags: JSON.stringify(tags.split(' ')) }));
const gapFor = (word: string, answer: string, choices: string[] = []) => ({ word, answer, choices, also: [] as string[] }) as unknown as Gap;

const HAND = caseReadings(gapFor('рука', 'руко́ю'), rows([
	['рука́', 'nominative singular'], ['руки́', 'genitive singular'], ['руці́', 'dative singular'], ['руці́', 'locative singular'],
	['руко́ю', 'instrumental singular'], ['ру́ки', 'nominative plural'], ['ру́ки', 'accusative plural'], ['ру́ки', 'plural vocative'],
	['ру́ко', 'singular vocative']
]));

test('a wrong case is named, two of them together, and the vocative only where a form is nothing else', () => {
	assert.equal(line('en', HAND, 'рука́'), 'рука́ is the nominative singular.');
	assert.equal(line('uk', HAND, 'рука́'), 'рука́ — це називний відмінок однини.');
	assert.equal(line('en', HAND, 'руці́'), 'руці́ is the dative or locative singular.');
	assert.equal(line('uk', HAND, 'руці́'), 'руці́ — це давальний чи місцевий відмінок однини.');
	assert.equal(line('en', HAND, 'ру́ки'), 'ру́ки is the nominative or accusative plural.');
	assert.equal(line('en', HAND, 'ру́ко'), 'ру́ко is the vocative singular.');
});

test('a typed form is found without its stress, and named both ways where the stress decides', () => {
	assert.equal(line('en', HAND, ' Рука '), 'рука́ is the nominative singular.');
	assert.equal(line('en', HAND, 'руки'), 'руки is the genitive singular, or the nominative or accusative plural.');
	assert.equal(line('uk', HAND, 'руки'), 'руки — це родовий відмінок однини або називний чи знахідний відмінок множини.');
	// The right one, no form of the word, and nothing known: nothing is said
	for (const given of ['рукою', 'ніс', '']) assert.equal(line('en', HAND, given), null);
	assert.equal(line('en', undefined, 'рука'), null);
});

test('a verb says whom it goes with, or that it is another tense', () => {
	const forms = rows([
		['соли́ть', 'imperfective infinitive'], ['соли́ти', 'imperfective infinitive'], ['солю́', 'first-person present singular'],
		['со́лить', 'present singular third-person'], ['со́лять', 'plural present third-person'],
		['соли́в', 'masculine past singular'], ['соли́тиму', 'first-person future singular'], ['со́лений', 'passive past']
	]);
	// соли́ть, a short infinitive, is spelt like the answer and does not make the infinitive what is asked
	const salts = verbReadings(gapFor('солити', 'со́лить'), forms);
	assert.equal(line('en', salts, 'со́лять'), 'со́лять goes with вони.');
	assert.equal(line('uk', salts, 'со́лять'), 'со́лять — це форма для «вони».');
	assert.equal(line('en', salts, 'солив'), 'соли́в is the past tense.');
	assert.equal(line('uk', salts, 'солити'), 'соли́ти — це інфінітив.');
	assert.equal(line('en', salts, 'солений'), null);
	assert.equal(line('en', salts, 'солитиму'), null);
	const he = verbReadings(gapFor('солити', 'солю́'), forms);
	assert.equal(line('en', he, 'со́лить'), 'со́лить goes with він, вона.');
	assert.equal(line('uk', he, 'со́лить'), 'со́лить — це форма для «він» і «вона».');
});

test('every name sent has words in both languages', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { id } of POINTS) {
		for (const gap of await drawGaps(db, Array<string>(5).fill(id), seededRandom(id))) {
			for (const form of Object.keys(gap.readings ?? {})) {
				for (const lang of ['en', 'uk'] as const) {
					const said = line(lang, gap.readings, form);
					assert.ok(said, `${id}: ${form}`);
					assert.doesNotMatch(said, /undefined|null|person| (singular|plural) (singular|plural)/, id);
				}
				assert.notEqual(plain(form), plain(gap.answer), id);
				assert.ok(!gap.also.includes(plain(form)), `${id}: ${form} is right`);
			}
		}
	}
});

test('every wrong choice is named, but for a verb chosen, a question, his or her, and його after a preposition', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { id } of POINTS) {
		for (const gap of await drawGaps(db, Array<string>(10).fill(id), seededRandom(`choices ${id}`))) {
			if (gap.kind || id === 'poss-his') {
				assert.equal(Object.keys(gap.readings ?? {}).length, 0, id);
				continue;
			}
			for (const choice of gap.choices.filter((each) => plain(each) !== plain(gap.answer))) {
				if (id === 'pronoun-u' && /^(його|її|їх)$/.test(plain(choice))) continue;
				assert.ok(givenIs(messagesFor('en'), gap.readings, choice), `${id}: ${choice} for ${gap.answer}`);
			}
		}
	}
	const [where] = await drawGaps(db, ['u-acc:where'], seededRandom('where'));
	assert.ok(!('readings' in where));
});
