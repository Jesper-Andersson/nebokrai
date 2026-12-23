// The checks of the path's stages (src/lib/check/): what each asks, and what is kept of it.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { listGloss } from '../src/lib/browse.ts';
import {
	COUNT, PARTS, TOTAL, buildingQuestions, decksOf, grammarQuestions, lessonsOf, listeningQuestions, pointsOf,
	readingQuestions, scoreOf, wordQuestions, wordsToFetch
} from '../src/lib/check/check.ts';
import { CHECK_IDS, isCheck, passed } from '../src/lib/check/ids.ts';
import { CHECK_TEXTS } from '../src/lib/check/texts.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { STAGE_IDS } from '../src/lib/path.ts';
import { drawGaps } from '../src/lib/practice/gaps.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { mergeChecks, parseChecks, parseRecords, withCheck } from '../src/lib/review/progress.ts';
import { wordCards } from '../src/lib/search/word.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { SPOKEN } from '../src/lib/spoken.ts';
import { openLocal } from './local-db.ts';

test('every stage after the letters has a check, with what one can do after it', () => {
	assert.deepEqual(CHECK_IDS, STAGE_IDS.slice(1));
	assert.ok(isCheck('everyday') && !isCheck('letters'));
	assert.equal(TOTAL, 18);
	for (const lang of ['en', 'uk'] as const) {
		const m = messagesFor(lang);
		for (const id of CHECK_IDS) assert.ok(m.check.can[id].length >= 2, `${lang}: ${id}`);
		for (const part of PARTS) assert.ok(m.check.part[part] && m.check.ask[part], part);
	}
});

test('a check asks the lessons its stage adds, and the last goes back over all', () => {
	assert.deepEqual(lessonsOf('first-words'), ['where', 'where-to']);
	assert.deepEqual(lessonsOf('everyday'), ['who-whom', 'there-is-no', 'with-from']);
	assert.ok(lessonsOf('getting-around').includes('numbers') && !lessonsOf('getting-around').includes('where'));
	assert.ok(lessonsOf('reading').includes('where') && lessonsOf('reading').length > 10);
	for (const id of CHECK_IDS) {
		for (const seed of ['a', 'b', 'c']) {
			const points = pointsOf(id, seededRandom(seed));
			assert.equal(points.length, COUNT.grammar);
			// First-words has five rules: only there one is asked twice
			assert.ok(new Set(points).size >= 5, `${id}: ${points}`);
		}
	}
});

test('a line is heard, has a recording, and stands beside two other meanings', () => {
	for (const id of CHECK_IDS) {
		for (const seed of ['a', 'b', 'c', 'd']) {
			const questions = listeningQuestions(id, seededRandom(seed));
			assert.equal(questions.length, COUNT.listening);
			for (const each of questions) {
				assert.ok(each.part === 'listening' && SPOKEN[each.line.text], id);
				assert.equal(each.options.length, 3);
				assert.equal(new Set(each.options.map((option) => option.text)).size, 3);
				assert.equal(each.options.filter((option) => option.right).length, 1);
			}
		}
	}
});

test('each text has three questions with three answers, in both languages', () => {
	for (const id of CHECK_IDS) {
		assert.match(CHECK_TEXTS[id].uk, /[.!»]$/);
		assert.equal(readingQuestions(id, seededRandom(id)).length, COUNT.reading);
		for (const { ask, answers } of CHECK_TEXTS[id].questions) {
			for (const lang of ['en', 'uk'] as const) {
				assert.match(ask[lang], /\?$/);
				assert.equal(new Set(answers.map((answer) => answer[lang])).size, 3, ask[lang]);
			}
		}
		assert.equal(buildingQuestions(id, seededRandom(id)).length, COUNT.building);
	}
	// The texts get longer from stage to stage
	const lengths = CHECK_IDS.map((id) => CHECK_TEXTS[id].uk.split(' ').length);
	assert.deepEqual(lengths, [...lengths].sort((a, b) => a - b));
});

test('grammar and words from the dictionary: one right answer each', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const words = (await db.all<{ word: string }>("SELECT word FROM entries WHERE freq_rank IS NOT NULL AND pos != 'name' GROUP BY word ORDER BY MIN(freq_rank) LIMIT 400")).map(({ word }) => word);
	for (const id of CHECK_IDS) {
		const random = seededRandom(id);
		const gaps = await drawGaps(db, pointsOf(id, random), random);
		const grammar = grammarQuestions(gaps, random);
		assert.equal(grammar.length, COUNT.grammar, id);
		for (const each of grammar) {
			assert.ok(each.part === 'grammar');
			assert.equal(each.options.filter((option) => option.right).length, 1, each.gap.uk);
			assert.ok(each.options.length >= 2, each.gap.uk);
		}
		const common = new Map(decksOf(id).map((deck) => [deck, words]));
		const cards = await wordCards(db, wordsToFetch(id, common, random));
		const asked = wordQuestions(cards, listGloss, random);
		assert.equal(asked.length, COUNT.words, id);
		for (const each of asked) {
			assert.ok(each.part === 'words');
			assert.equal(new Set(each.options.map((option) => option.text)).size, 4, plain(each.headword));
			assert.equal(each.options.filter((option) => option.right).length, 1);
		}
	}
});

test('a score by part, and four in five to pass', () => {
	assert.deepEqual(scoreOf([{ part: 'reading', right: true }, { part: 'grammar', right: false }, { part: 'reading', right: false }]), [
		{ part: 'grammar', right: 0, total: 1 }, { part: 'reading', right: 1, total: 2 }
	]);
	assert.ok(passed(15, 18) && !passed(14, 18) && !passed(0, 0));
});

test('the best result of a stage is kept, on every device', () => {
	const first = withCheck(undefined, 'everyday', 12, 18, 100);
	const better = withCheck(first, 'everyday', 16, 18, 200);
	const worse = withCheck(better, 'everyday', 9, 18, 300);
	assert.deepEqual(worse.stages.everyday, { at: 200, right: 16, total: 18 });
	assert.deepEqual(mergeChecks(first, better).stages, mergeChecks(better, first).stages);
	// Two questions could not be heard: the share counts, not the number
	assert.equal(withCheck(better, 'everyday', 15, 16, 400).stages.everyday.total, 16);
	assert.deepEqual(parseChecks({ stages: { everyday: { at: 5, right: 19, total: 18 }, reading: { at: 5, right: 3, total: 18 }, 'NO WAY': { at: 5, right: 1, total: 2 } } }, 10)?.stages,
		{ reading: { at: 5, right: 3, total: 18 } });
	assert.equal(parseChecks('x'), null);
	assert.ok(parseRecords({ checks: worse, build: { sets: { everyday: { times: 1, day: 5 } } } }).build);
});
