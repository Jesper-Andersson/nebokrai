// The tips over a new rule's first question (src/lib/practice/tips.ts). Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { markedParts, parts } from '../src/lib/practice/intros.ts';
import { LESSONS } from '../src/lib/practice/lessons.ts';
import { pointOf } from '../src/lib/practice/points.ts';
import { TIPS, TIP_LESSONS, spoken, tipFor } from '../src/lib/practice/tips.ts';

test('every rule of a lesson on trial has a tip, and no other rule', () => {
	const trial = LESSONS.filter((lesson) => TIP_LESSONS.includes(lesson.id)).flatMap((lesson) => [...lesson.points]);
	assert.equal(trial.length, 12);
	assert.deepEqual(Object.keys(TIPS).sort(), [...trial].sort());
	for (const id of trial) assert.ok(pointOf(id), id);
});

test('the sentence shown is never about the noun asked for', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		const [one, two] = tip.examples;
		assert.notEqual(one.word, two.word, id);
		for (const asked of [one.word, two.word, 'хліб']) assert.notEqual(tipFor(id, asked)!.example.word, asked, `${id}: ${asked}`);
	}
	assert.equal(tipFor('z-ins', 'хліб'), undefined);
	// A headword with its stress mark is the same noun
	assert.equal(tipFor('na-loc', 'ро' + 'бо' + String.fromCharCode(0x301) + 'та')!.example.word, 'диван');
});

test('a tip is short: one marked ending, few words, one line of rule', () => {
	for (const [id, tip] of Object.entries(TIPS)) {
		for (const { uk, en } of tip.examples) {
			assert.equal(markedParts(uk).filter((part) => part.mark).length, 1, uk);
			assert.ok(spoken(uk).split(' ').length <= 5, uk);
			assert.match(spoken(uk), /^[А-ЯІЇЄҐа-яіїєґ’ ]+\.$/, uk);
			assert.ok(en.endsWith('.'), en);
		}
		const said = parts(tip.rule).map((part) => part.text).join('');
		assert.doesNotMatch(said, /[{}[\]]/, id);
		assert.ok(said.split(/\s+/).length <= 24, `${id}: ${said}`);
	}
});
