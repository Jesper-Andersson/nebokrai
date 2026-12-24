// The longer sentences of rules already known (src/lib/practice/long.ts) and
// when a round asks for them (askLong in round.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { wordsOf } from '../src/lib/practice/ease.ts';
import { drawGaps, drawRound } from '../src/lib/practice/gaps.ts';
import { PRACTISED } from '../src/lib/practice/government.ts';
import { seeded } from '../src/lib/practice/homework.ts';
import { LONG, LONG_POINTS, longOf } from '../src/lib/practice/long.ts';
import { cardKey, POINTS } from '../src/lib/practice/points.ts';
import { LONG_MARK, askLong, gradePoint, stateOf } from '../src/lib/practice/round.ts';
import type { ReviewCard } from '../src/lib/review/fsrs.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';
const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 24, 12);

/** A card after so many good rounds, each on its day, and the moment of the next one. */
function held(id: string, rounds: number): { card: ReviewCard; now: number } {
	let now = START;
	let card = gradePoint(id, undefined, ['right'], now);
	for (let i = 1; i < rounds; i++) {
		now = Math.max(card.due, now + DAY);
		card = gradePoint(id, card, ['right'], now);
	}
	return { card, now: Math.max(card.due, now + DAY) };
}

test('every pattern practised has four longer sentences, no two alike', () => {
	assert.deepEqual([...LONG_POINTS].sort(), PRACTISED.map((pattern) => pattern.id).sort());
	const seen = new Set<string>();
	for (const point of LONG_POINTS) {
		assert.equal(longOf(point).length, 4, point);
		for (const { uk, en, form, start, cue_start, cue_length } of longOf(point)) {
			assert.ok(wordsOf(uk).length >= LONG, uk);
			assert.doesNotMatch(uk + en, /[{}[\]]/);
			assert.ok(cue_length && uk.slice(start, start + form.length) === form, uk);
			assert.ok(cue_start + cue_length <= start || cue_start >= start + form.length, uk);
			assert.ok(!seen.has(uk), uk);
			seen.add(uk);
		}
	}
});

test('only a rule that is known is asked in longer sentences', () => {
	const cards = new Map<string, ReviewCard>();
	const { card, now } = held('diakuvaty-dat', 6);
	assert.equal(stateOf(card, now), 'known');
	const ask = (points: string[], at: number) => askLong(points, cards, at, () => 0);
	assert.deepEqual(ask(['diakuvaty-dat'], now), ['diakuvaty-dat'], 'never met');
	cards.set(cardKey('diakuvaty-dat'), held('diakuvaty-dat', 2).card);
	assert.deepEqual(ask(['diakuvaty-dat'], held('diakuvaty-dat', 2).now), ['diakuvaty-dat'], 'still being learnt');
	cards.set(cardKey('diakuvaty-dat'), card);
	assert.deepEqual(ask(['diakuvaty-dat', 'u-loc'], now), ['diakuvaty-dat:long', 'u-loc']);
	// Half of them, and none once the rule has been left so long that it is shaky
	assert.deepEqual(askLong(['diakuvaty-dat'], cards, now, () => 0.6), ['diakuvaty-dat']);
	assert.deepEqual(ask(['diakuvaty-dat'], now + 5000 * DAY), ['diakuvaty-dat']);
	// A sentence asked as де? or куди? keeps its own list, and made sentences have no longer ones
	for (const id of ['u-loc', 'few-nom', 'aspect-habit']) cards.set(cardKey(id), held(id, 6).card);
	assert.deepEqual(ask(['u-loc:where', 'few-nom', 'aspect-habit', 'u-loc'], now), ['u-loc:where', 'few-nom', 'aspect-habit', 'u-loc:long']);
});

test('each longer sentence is found in the dictionary, with wrong forms beside it', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const point of LONG_POINTS) {
		const wanted = new Set(longOf(point).map(({ uk }) => uk));
		for (let i = 0; wanted.size && i < 20; i++) {
			for (const gap of await drawGaps(db, Array<string>(20).fill(point + LONG_MARK), seeded(`${point} ${i}`))) {
				assert.equal(gap.point, point);
				if (!wanted.delete(gap.uk)) continue;
				// справедливість has three spellings in all
				assert.ok(gap.choices.length >= 3, gap.uk);
				assert.equal(gap.uk.slice(gap.start, gap.start + gap.length).toLowerCase().replace('’', "'"), plain(gap.answer), gap.uk);
				assert.ok(gap.choices.includes(gap.answer) && gap.cue_length, gap.uk);
			}
		}
		assert.deepEqual([...wanted], [], point);
	}
});

test('a round asks longer sentences where marked, in order and none twice', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	for (const { id } of POINTS.filter((point) => point.source === 'cloze')) {
		const gaps = await drawRound(db, [id + LONG_MARK, id, id + LONG_MARK, 'few-nom'], seeded(id));
		assert.deepEqual(gaps.map((gap) => gap.point), [id, id, id, 'few-nom']);
		assert.equal(new Set(gaps.map((gap) => gap.uk)).size, 4, id);
		assert.ok(gaps.filter((gap) => wordsOf(gap.uk).length >= LONG).length >= 1, `${id}: ${gaps.map((gap) => gap.uk).join(' | ')}`);
	}
});
