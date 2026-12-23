// немає with the genitive (src/lib/practice/absence.ts). The tests that make sentences need nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { ABSENCE_POINT, MISSING, absenceGap, drawAbsence, isAbsencePoint } from '../src/lib/practice/absence.ts';
import { drawGaps, pointCounts } from '../src/lib/practice/gaps.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { pointOf } from '../src/lib/practice/points.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

test('the rule is a point of its own lesson, made from frames', () => {
	assert.ok(isAbsencePoint(ABSENCE_POINT));
	assert.equal(pointOf(ABSENCE_POINT)?.source, 'frames');
	assert.deepEqual(LESSONS.find((lesson) => lesson.id === 'there-is-no')?.points, [ABSENCE_POINT]);
	assert.equal(new Set(MISSING.map((noun) => noun.word)).size, MISSING.length);
});

test('a round asks each noun once while others are left', () => {
	const taken = new Set<number>();
	const random = seededRandom('n');
	const words = Array.from({ length: 10 }, () => drawAbsence(random, taken).absent.word);
	assert.equal(new Set(words).size, 10);
});

test('every noun makes a sentence with its genitive singular', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	assert.equal((await pointCounts(db))[ABSENCE_POINT], MISSING.length);
	for (const noun of MISSING) {
		const entries = await db.all<{ id: number; word: string; headword: string }>(
			"SELECT id, word, headword FROM entries WHERE pos = 'noun' AND word = ? ORDER BY id", [noun.word]
		);
		const made = [];
		for (const entry of entries) {
			const forms = await db.all<{ form: string; plain: string; tags: string }>(
				'SELECT form, plain, tags FROM forms WHERE entry_id = ?', [entry.id]
			);
			made.push(absenceGap({ point: ABSENCE_POINT, absent: noun, noun }, entry, forms, seededRandom(noun.word)));
		}
		const gap = made.find((one) => one !== null);
		assert.ok(gap, noun.word);
		assert.match(gap.uk, /немає /, gap.uk);
		assert.equal(plain(gap.uk.slice(gap.start, gap.start + gap.length)), plain(gap.answer), gap.uk);
		assert.notEqual(plain(gap.answer), plain(gap.word), gap.uk);
		assert.equal(gap.choices.length, 4, gap.uk);
		assert.ok(gap.choices.includes(gap.answer), gap.uk);
	}
	// A round draws them through the same path as every other rule
	const round = await drawGaps(db, Array<string>(10).fill(ABSENCE_POINT), seededRandom('r'));
	assert.equal(round.length, 10);
	assert.equal(new Set(round.map((gap) => gap.word)).size, 10);
});

test('the plural is never a wrong choice, and is right when typed: у мене немає ключів', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	let typed = 0;
	for (const noun of MISSING) {
		const entry = (await db.all<{ id: number; word: string; headword: string }>(
			"SELECT id, word, headword FROM entries WHERE pos = 'noun' AND word = ? ORDER BY id", [noun.word]))[0];
		const forms = await db.all<{ form: string; plain: string; tags: string }>(
			'SELECT form, plain, tags FROM forms WHERE entry_id = ?', [entry.id]);
		const plurals = new Set(forms.filter(({ tags }) => {
			const all: string[] = JSON.parse(tags);
			return all.includes('genitive') && all.includes('plural');
		}).map((form) => form.plain));
		for (const seed of ['a', 'b', 'c']) {
			const gap = absenceGap({ point: ABSENCE_POINT, absent: noun, noun }, entry, forms, seededRandom(seed));
			if (!gap) continue;
			const wrong = gap.choices.map(plain).filter((choice) => choice !== plain(gap.answer));
			assert.deepEqual(wrong.filter((choice) => plurals.has(choice)), [], gap.uk);
			if (gap.also?.some((each) => plurals.has(plain(each)))) typed += 1;
		}
	}
	assert.ok(typed > 0);
});
