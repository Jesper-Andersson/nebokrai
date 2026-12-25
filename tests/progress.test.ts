// The progress records kept beside the cards (src/lib/review/progress.ts):
// reading them defensively and joining two copies. Needs no data.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import { GROUP_IDS } from '../src/lib/phrases.ts';
import { MAX_START } from '../src/lib/placement.ts';
import {
	MAX_ASKED, PLACEMENT_KEPT, addResult, isRead, mergeAlphabet, mergePractice, mergeReading, mergeRecords, mergeSets, mergeStress, oldLetters, oldPractice, parseAlphabet, parsePlacement, parsePractice,
	parseReading, parseRecords, parseSets, parseStress, placedOf, readsCyrillic, startOf, textsRead, undoResult, withAnswer, withDay, withHand, withLetters, withPastDays, withSets, withSkipped, withText, withoutLetters, type AlphabetRecord, type PlacementResult
} from '../src/lib/review/progress.ts';
import { dayKey, dayOfKey, keyOfDay } from '../src/lib/review/days.ts';
import { FORM_QUESTIONS, MEANING_QUESTIONS } from '../src/lib/stress/round.ts';

const T0 = 1_800_000_000_000;
const result = (at: number, start: number, placed: string[] = []): PlacementResult =>
	({ at, size: start - 1, start, reliable: true, placed });

test('a placement record is read defensively', () => {
	assert.equal(parsePlacement('x', T0), null);
	const sent = {
		results: [
			// From the future, with a lesson that does not exist and one twice
			{ at: T0 + 999, size: 1000, start: 1001, reliable: true, placed: ['where', 'made-up', 'where'] },
			// Past the decks
			{ at: T0, size: 900, start: 99999, reliable: true, placed: [] },
			// Unreliable: placed nowhere
			{ at: T0, size: 400, start: 401, reliable: false, placed: ['where'] },
			// Beyond the three kept
			{ at: T0, size: 1, start: 2, reliable: true, placed: [] }
		],
		updated_at: T0 + 5
	};
	assert.deepEqual(parsePlacement(sent, T0), {
		results: [
			{ at: T0, size: 1000, start: 1001, reliable: true, placed: ['where'] },
			{ at: T0, size: 400, start: 1, reliable: false, placed: [] }
		],
		updated_at: T0
	});
	assert.equal(MAX_START, 5001);
});

test('a retake replaces the result in force, three are kept, and an undo brings the one before back', () => {
	let record = addResult(undefined, result(T0, 501), T0);
	assert.equal(startOf(record), 501);
	for (let i = 1; i <= 3; i++) record = addResult(record, result(T0 + i, 1001, ['where']), T0 + i);
	assert.equal(record.results.length, PLACEMENT_KEPT);
	assert.deepEqual([startOf(record), [...placedOf(record)]], [1001, ['where']]);
	const undone = undoResult(addResult(record, result(T0 + 9, 2001), T0 + 9), T0 + 10);
	assert.deepEqual([startOf(undone), undone.updated_at], [1001, T0 + 10]);
	assert.deepEqual([startOf(undefined), placedOf(undefined).size], [1, 0]);
	assert.equal(startOf({ results: [{ ...result(T0, 1001), reliable: false }], updated_at: T0 }), 1);
});

test('the placement record changed later wins whole, an undo included', () => {
	const a = addResult(undefined, result(T0, 1001), T0);
	const undone = undoResult(a, T0 + 1);
	assert.deepEqual(mergeRecords({ placement: a }, { placement: undone }).placement, undone);
	assert.deepEqual(mergeRecords({ placement: undone }, { placement: a }).placement, undone);
	assert.deepEqual(mergeRecords({}, { placement: a }), { placement: a });
});

const alphabet = (letters: AlphabetRecord['letters'], updated_at: number, cleared_at = 0, skipped = false): AlphabetRecord =>
	({ letters, skipped, cleared_at, updated_at });

test('letters are joined letter by letter, the copy asked more often winning, and a clear wins', () => {
	const phone = alphabet({ ж: { box: 3, seen: 8, right: 7 }, ш: { box: 1, seen: 2, right: 1 } }, T0 + 10);
	const laptop = alphabet({ ж: { box: 1, seen: 3, right: 2 }, щ: { box: 2, seen: 4, right: 3 } }, T0 + 20, 0, true);
	const both = mergeAlphabet(phone, laptop);
	assert.deepEqual(both.letters,
		{ ж: { box: 3, seen: 8, right: 7 }, ш: { box: 1, seen: 2, right: 1 }, щ: { box: 2, seen: 4, right: 3 } });
	assert.deepEqual([both.skipped, both.updated_at], [true, T0 + 20]);
	assert.deepEqual(mergeAlphabet(laptop, phone), both);

	// Forgotten on the laptop after the phone last practised: the phone's letters go
	const cleared = alphabet({ ф: { box: 0, seen: 1, right: 0 } }, T0 + 30, T0 + 25);
	assert.deepEqual(mergeAlphabet(phone, cleared).letters, { ф: { box: 0, seen: 1, right: 0 } });
	// Practised on the phone after the clear: kept
	const later = alphabet({ ж: { box: 1, seen: 1, right: 1 } }, T0 + 40);
	assert.deepEqual(mergeAlphabet(cleared, later).letters,
		{ ф: { box: 0, seen: 1, right: 0 }, ж: { box: 1, seen: 1, right: 1 } });
	assert.equal(mergeAlphabet(cleared, later).cleared_at, T0 + 25);

	// Only letters of the alphabet, only counts that can be
	assert.deepEqual(
		parseAlphabet({ letters: { ж: { box: 9, seen: 2, right: 5 }, w: { box: 1, seen: 1, right: 1 } }, updated_at: T0 }, T0),
		alphabet({ ж: { box: 4, seen: 2, right: 2 } }, T0));
});

test('stories marked are a union, the later mark of each winning, so taking one back carries too', () => {
	const cat = (at: number, read = true) => ({ level: 1, at, read });
	const a = { texts: { 'kit-i-mysha': cat(T0) }, updated_at: T0 };
	const b = { texts: { 'kit-i-mysha': cat(T0 + 5, false), 'u-misti': { level: 4, at: T0 + 1, read: true } }, updated_at: T0 + 5 };
	assert.deepEqual(mergeReading(a, b).texts, { 'kit-i-mysha': cat(T0 + 5, false), 'u-misti': { level: 4, at: T0 + 1, read: true } });
	assert.deepEqual(mergeReading(b, a), mergeReading(a, b));
	assert.deepEqual(textsRead(mergeReading(a, b)).map((mark) => mark.level), [4]);

	// Only slugs, only the levels there are; a mark that does not say it is read is not
	const sent = { 'Bad Id': cat(T0), none: { band: 500, at: T0 }, six: { level: 6, at: T0, read: true }, fine: { level: 5, at: T0 + 9, read: true }, vague: { level: 2, at: T0 } };
	assert.deepEqual(parseReading({ texts: sent }, T0),
		{ texts: { fine: { level: 5, at: T0, read: true }, vague: { level: 2, at: T0, read: false } }, updated_at: 0 });
	assert.deepEqual(parseRecords({ placement: 1, alphabet: null, reading: { texts: {} } }, T0),
		{ reading: { texts: {}, updated_at: 0 } });
	assert.deepEqual(parseRecords('nothing', T0), {});
});

test('a story marked, taken back and marked again, even on a device whose clock is behind', () => {
	const read = withText(undefined, 'vohon', 2, true, T0);
	assert.deepEqual([isRead(read, 'vohon'), isRead(read, 'other'), isRead(undefined, 'vohon')], [true, false, false]);
	const back = withText(read, 'vohon', 2, false, T0 - 1000);
	assert.equal(isRead(mergeReading(read, back), 'vohon'), false);
	assert.equal(isRead(mergeReading(back, withText(back, 'vohon', 2, true, T0 - 900)), 'vohon'), true);
});

test('letters kept before they had an account join it, unless they were forgotten there since', () => {
	const mark = { box: 4, seen: 9, right: 8 };
	assert.equal(oldLetters(null, null), null);
	assert.equal(oldLetters({ w: mark }, false), null);
	const old = oldLetters({ ж: mark }, true)!;
	assert.deepEqual([old.letters, old.skipped], [{ ж: mark }, true]);

	const account = withLetters(undefined, { ш: mark }, T0);
	const joined = mergeAlphabet(account, old);
	assert.deepEqual(joined, { letters: { ш: mark, ж: mark }, skipped: true, cleared_at: 0, updated_at: T0 });
	assert.deepEqual(mergeAlphabet(old, account).letters, joined.letters);
	// As the browser stores it and the server reads it back
	assert.deepEqual(parseAlphabet(JSON.parse(JSON.stringify(old)), T0), old);

	// Started over on a device whose clock is behind: the copies elsewhere lose their letters, "I read Cyrillic" stays
	const cleared = withoutLetters(joined, T0 - 1000);
	for (const copy of [joined, account, old]) assert.deepEqual(mergeAlphabet(copy, cleared).letters, {});
	assert.equal(cleared.skipped, true);
	// What is learnt after it is kept
	const again = withLetters(cleared, { ф: mark }, T0 - 900);
	assert.deepEqual(mergeAlphabet(cleared, again).letters, { ф: mark });
	assert.equal(withSkipped(undefined, T0).skipped, true);
});

test('phrases and dialogues practised are a union, the copy with more rounds winning', () => {
	const phone = { sets: { hello: { times: 3, day: 20_800 }, thanks: { times: 1, day: 20_801 } }, updated_at: T0 };
	const laptop = { sets: { hello: { times: 1, day: 20_805 }, thanks: { times: 1, day: 20_803 }, meeting: { times: 1, day: 20_805 } }, updated_at: T0 + 5 };
	const both = mergeSets(phone, laptop);
	assert.deepEqual(both, {
		// One round on a new device does not send a group back to its first repeat
		sets: { hello: { times: 3, day: 20_800 }, thanks: { times: 1, day: 20_803 }, meeting: { times: 1, day: 20_805 } },
		updated_at: T0 + 5
	});
	assert.deepEqual(mergeSets(laptop, phone), both);
	assert.deepEqual(mergeSets(both, phone), both);
	assert.deepEqual(withSets(phone, { hello: { times: 4, day: 20_807 } }, T0 + 9).sets,
		{ hello: { times: 4, day: 20_807 }, thanks: { times: 1, day: 20_801 } });
});

test('sets practised are read defensively, and the id of every one on the site is kept', () => {
	const today = Math.floor(T0 / 86_400_000);
	assert.equal(parseSets({ sets: [] }, T0), null);
	assert.deepEqual(parseSets({
		sets: { hello: { times: 99, day: today + 40 }, 'Not an id': { times: 1, day: 1 }, thanks: { times: 0, day: 5 }, meeting: 3, shop: { times: 1.5, day: 5 } },
		updated_at: T0 + 9
	}, T0), { sets: { hello: { times: 5, day: today + 1 } }, updated_at: T0 });
	const all = Object.fromEntries([...GROUP_IDS, ...DIALOGUE_IDS].map((id) => [id, { times: 1, day: today }]));
	assert.deepEqual(parseSets({ sets: all, updated_at: T0 }, T0)?.sets, all);
	// As the server reads its own rows back
	assert.deepEqual(parseSets({ sets: all, updated_at: T0 }, Infinity)?.sets, all);
});

test('stress answers are a union, the later answer of each winning, and the newest are kept', () => {
	const missed = withAnswer(undefined, 'word:вода', false, T0);
	const right = withAnswer(withAnswer(undefined, 'word:вода', true, T0 + 5), 'plural:рука', true, T0 + 6);
	const both = mergeStress(missed, right);
	assert.deepEqual(both, right);
	assert.deepEqual(mergeStress(right, missed), both);
	// Answered on a device whose clock is behind: still the later answer
	assert.deepEqual(withAnswer(right, 'word:вода', false, T0).asked['word:вода'], { at: T0 + 6, right: false });

	const many = (from: number) => ({
		asked: Object.fromEntries(Array.from({ length: MAX_ASKED }, (_, i) => [`word:в${from + i}`, { at: T0 + from + i, right: true }])),
		updated_at: T0
	});
	const joined = mergeStress(many(0), many(500));
	assert.equal(Object.keys(joined.asked).length, MAX_ASKED);
	assert.ok(!joined.asked['word:в499'] && joined.asked['word:в500'] && joined.asked['word:в1499']);

	assert.deepEqual(parseStress({ asked: { 'word:вода': { at: 'x', right: true }, b: { at: 1, right: true }, 'word:ніч': null, 'word:день': { at: T0 + 9, right: false } }, updated_at: T0 }, T0),
		{ asked: { 'word:день': { at: T0, right: false } }, updated_at: T0 });
	const ids = [...FORM_QUESTIONS, ...MEANING_QUESTIONS].map(({ id }) => id).concat('word:п’ять', "word:п'ять");
	const asked = Object.fromEntries(ids.map((id) => [id, { at: T0, right: true }]));
	assert.deepEqual(parseStress({ asked, updated_at: T0 }, T0)?.asked, asked);
});

test('what the pages kept in entries of their own joins the account without undoing later practice', () => {
	assert.deepEqual(oldPractice(null, null, null), {});
	assert.deepEqual(oldPractice({}, 'x', []), {});
	const old = oldPractice({ hello: { times: 1, day: 20_000 } }, null, { 'word:вода': { at: T0 - 9e9, right: false } });
	assert.deepEqual(Object.keys(old), ['phrases', 'stress']);
	const account = { phrases: { sets: { hello: { times: 2, day: 20_002 } }, updated_at: T0 }, stress: withAnswer(undefined, 'word:вода', true, T0 - 1e9) };
	assert.deepEqual(mergeRecords(account, old), account);
});

test('handwritten letters are kept beside the printed ones and joined for themselves', () => {
	const mark = (seen: number) => ({ box: 1, seen, right: 1 });
	const phone = withHand(withLetters(undefined, { т: mark(9) }, T0), { т: mark(2), д: mark(1) }, T0 + 1);
	const laptop = withHand(undefined, { т: mark(3) }, T0 + 2);
	const both = mergeAlphabet(phone, laptop);
	assert.deepEqual(both.letters, { т: mark(9) });
	assert.deepEqual(both.hand, { т: mark(3), д: mark(1) });
	assert.deepEqual(parseAlphabet(JSON.parse(JSON.stringify(both)), T0 + 2), both);
	// A copy from before there were any keeps the account's, and "I read Cyrillic" loses none
	assert.deepEqual(mergeAlphabet(both, withLetters(undefined, { ж: mark(1) }, T0 + 3)).hand, both.hand);
	assert.deepEqual(withSkipped(both, T0 + 4).hand, both.hand);
	// Starting over forgets both, and a record without any says nothing of them
	const cleared = withoutLetters(both, T0 + 5);
	assert.ok(!('hand' in cleared) && !('hand' in mergeAlphabet(both, cleared)));
	assert.ok(!('hand' in parseAlphabet({ letters: {}, hand: 'x', updated_at: T0 }, T0)!));
});

// --- Days practised (2026-12-22) ---

const DAY_MS = 86_400_000;

test('a finished round adds its day once, and the days of two devices are a union', () => {
	const phone = withDay(withDay(undefined, T0), T0 + 1000);
	assert.deepEqual(phone, { days: [dayKey(T0)], updated_at: T0 + 1000 });
	const laptop = withDay(withDay(undefined, T0), T0 + 2 * DAY_MS);
	const both = mergePractice(phone, laptop);
	assert.deepEqual(both, { days: [dayKey(T0), dayKey(T0 + 2 * DAY_MS)], updated_at: T0 + 2 * DAY_MS });
	assert.deepEqual(mergePractice(laptop, phone), both);
	assert.deepEqual(mergePractice(both, phone), both);
	// Through the records as a whole, and as the server reads its own rows back
	assert.deepEqual(mergeRecords({ practice: phone }, { practice: laptop }), { practice: both });
	assert.deepEqual(mergeRecords({ practice: phone }, {}), { practice: phone });
	assert.deepEqual(parseRecords({ practice: both }, Infinity), { practice: both });
});

test('days practised are read defensively, and none is far ahead of the clock', () => {
	assert.equal(parsePractice({ days: 'x' }, T0), null);
	const today = dayOfKey(new Date(T0).toISOString().slice(0, 10));
	assert.deepEqual(
		parsePractice({ days: [keyOfDay(today + 2), keyOfDay(today + 1), 'x', 7, keyOfDay(today), keyOfDay(today)], updated_at: T0 + 9 }, T0),
		{ days: [keyOfDay(today), keyOfDay(today + 1)], updated_at: T0 });
	// None yet is a record too: the past is not counted a second time
	assert.deepEqual(parsePractice({ days: [], updated_at: 1 }, T0), { days: [], updated_at: 1 });
});

test('practice from before days were kept gives the days the records still tell, once', () => {
	const records = {
		phrases: { sets: { hello: { times: 2, day: 20_700 } }, updated_at: T0 },
		dialogues: { sets: { shop: { times: 1, day: 20_702 } }, updated_at: T0 },
		reading: withText(withText(undefined, 'vohon', 2, true, T0), 'kit', 1, false, T0 - 9 * DAY_MS),
		stress: withAnswer(undefined, 'word:вода', false, T0 - 5 * DAY_MS)
	};
	const seeded = withPastDays(records);
	assert.deepEqual(seeded, {
		...records,
		// A story whose mark was taken back is no day
		practice: { days: [keyOfDay(20_700), keyOfDay(20_702), dayKey(T0 - 5 * DAY_MS), dayKey(T0)].sort(), updated_at: 1 }
	});
	// A stress question answered later, in a round given up, adds none
	const later = { ...seeded, stress: withAnswer(records.stress, 'word:вода', true, T0 + 3 * DAY_MS) };
	assert.equal(withPastDays(later), later);
	const nothing = {};
	assert.equal(withPastDays(nothing), nothing);
});

test('a topic practised is kept and joined as a dialogue is', () => {
	const phone = { sets: { cafe: { times: 1, day: 20_000 } }, updated_at: T0 };
	const laptop = { sets: { town: { times: 1, day: 20_001 } }, updated_at: T0 + 1 };
	const both = mergeRecords({ topics: phone }, { topics: laptop });
	assert.deepEqual(both.topics?.sets, { ...phone.sets, ...laptop.sets });
	assert.deepEqual(parseRecords(both, Infinity), both);
});

test('the letters are read by one who says so, or who knew words in the placement test', () => {
	const placement = (size: number, reliable = true) => ({ results: [{ at: T0, size, start: 1, reliable, placed: [] }], updated_at: T0 });
	assert.equal(readsCyrillic({}), false);
	assert.equal(readsCyrillic({ alphabet: withSkipped(undefined, T0) }), true);
	// "You probably know 500–1,000 words", and every one of them was read in Cyrillic
	assert.equal(readsCyrillic({ placement: placement(700) }), true);
	assert.equal(readsCyrillic({ placement: placement(0) }), false);
	assert.equal(readsCyrillic({ placement: placement(700, false) }), false);
	// Taken back
	assert.equal(readsCyrillic({ placement: undoResult(placement(700), T0 + 1) }), false);
});
