// The first phrases (src/lib/phrases.ts): the list, a round, and what the
// dictionary has for them. The dictionary check needs nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import {
	GROUP_IDS, PHRASES, PHRASE_COUNT, answered, choices, daysLeft, dueGroups, groupPath, isGroup, isSaid, latin, newRound,
	nextGroup, parseProgress, phraseSounds, practised, type Progress
} from '../src/lib/phrases.ts';
import { GAPS } from '../src/lib/returns.ts';
import { openLocal } from './local-db.ts';

const ALL = GROUP_IDS.flatMap((id) => PHRASES[id]);

/** The same numbers on every run (mulberry32). */
function seeded(seed: number): () => number {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

test('48 phrases, each once, with a stress where there is a choice and a meaning', () => {
	assert.equal(PHRASE_COUNT, 48);
	assert.equal(new Set(ALL.map(({ word }) => word)).size, 48);
	for (const { word, text, meaning } of ALL) {
		assert.ok(meaning, word);
		assert.doesNotMatch(word, /[?!…\u0301]|\s$/, word);
		for (const part of text.split(' ')) {
			const vowels = part.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
			if (vowels > 1) assert.match(part, /\u0301/, `${text}: ${part} has no stress`);
		}
	}
});

test('a phrase in Latin letters keeps its stress and is spelt as the alphabet page teaches', () => {
	assert.equal(latin('приві́т'), 'pryvít');
	assert.equal(latin('хай щасти́ть!'), 'khai shchastýt!');
	assert.equal(latin('я з …'), 'ya z …');
	assert.equal(latin('дя́кую'), 'diákuiu');
});

test('four meanings are offered, the right one among them, and none that would be right too', () => {
	const near = [['вибачте', 'перепрошую'], ['удачі', 'хай щастить'], ['дуже приємно', 'приємно познайомитися'],
		['я тебе люблю', 'я тебе кохаю']];
	const random = seeded(1);
	for (const id of GROUP_IDS) {
		for (const asked of PHRASES[id]) {
			for (let i = 0; i < 100; i++) {
				const offered = choices(id, asked, random);
				const words = offered.map(({ word }) => word);
				assert.equal(new Set(words).size, 4, asked.word);
				assert.ok(offered.includes(asked), asked.word);
				for (const pair of near) if (pair.includes(asked.word)) assert.ok(!pair.every((word) => words.includes(word)), asked.word);
			}
		}
	}
});

test('a round asks every phrase, and a missed one again until it is right', () => {
	let round = newRound('hello', seeded(2));
	const [first, second] = round.queue;
	assert.deepEqual(new Set(round.queue), new Set(PHRASES.hello));

	round = answered(round, false);
	assert.equal(round.queue[0], second);
	assert.equal(round.queue.at(-1), first);
	while (round.queue.length > 1) round = answered(round, true);
	assert.equal(round.queue[0], first);
	round = answered(round, false);
	assert.deepEqual(round.queue, [first], 'the last one left is asked again');
	round = answered(round, true);
	assert.deepEqual([round.queue, round.missed, round.total], [[], [first], PHRASES.hello.length]);
});

test('the groups: their addresses, what was stored, and the next one', () => {
	assert.equal(groupPath('hello'), '/phrases');
	assert.equal(groupPath('thanks'), '/phrases/thanks');
	assert.ok(isGroup('yes-no') && !isGroup('toString'));
	const day = 20_000;
	const hello = { times: 2, day };
	assert.deepEqual(parseProgress(JSON.stringify({ hello, gone: hello, thanks: { times: 0, day }, meeting: 3 })), { hello });
	for (const bad of [null, '', '{', '{}', 'null', '["hello"]']) assert.deepEqual(parseProgress(bad), {});
	assert.equal(nextGroup({}), 'hello');
	assert.equal(nextGroup({ hello, 'yes-no': hello }), 'thanks');
	assert.equal(nextGroup(Object.fromEntries(GROUP_IDS.map((id) => [id, hello]))), null);
});

test('the first round of a group is picked from four, the later ones are said', () => {
	const progress = practised({}, 'family', 20_000);
	assert.deepEqual([isSaid({}, 'family'), isSaid(progress, 'family'), isSaid(progress, 'hello')], [false, true, false]);
});

test('a practised group comes back after each gap, and then no more', () => {
	let day = 20_000;
	let progress: Progress = practised({}, 'thanks', day);
	assert.equal(daysLeft(progress, 'hello', day), null);
	for (const gap of GAPS) {
		assert.equal(daysLeft(progress, 'thanks', day), gap);
		assert.deepEqual(dueGroups(progress, day + gap - 1), []);
		assert.equal(practised(progress, 'thanks', day + gap - 1), progress, 'a round before its day moves nothing');
		// Two days late: the next gap is counted from the day it was done
		day += gap + 2;
		assert.deepEqual(dueGroups(progress, day), ['thanks']);
		progress = practised(progress, 'thanks', day);
	}
	assert.equal(daysLeft(progress, 'thanks', day), null);
	assert.deepEqual(dueGroups(progress, day + 1000), []);
	assert.equal(practised(progress, 'thanks', day + 1000), progress);
});

test('the dictionary stresses each phrase as the list does', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const letters = (text: string) => text.normalize('NFC').replace(/[\s.?!…]+$/, '');
	const wrong: string[] = [];
	const missing: string[] = [];
	for (const { word, text } of ALL) {
		const rows = await db.all<{ headword: string }>('SELECT headword FROM entries WHERE word = ?', [word]);
		if (!rows.length) missing.push(word);
		else if (!rows.some(({ headword }) => letters(headword) === letters(text))) wrong.push(`${text}: ${rows[0].headword}`);
	}
	assert.deepEqual(wrong, []);
	// Entries from translation tables, which a database built without that optional part lacks
	const tables = ['до завтра', 'дуже дякую', 'я не розумію', 'скільки це коштує'];
	// Said by everyone, and no dictionary's entry
	const own = ['як ти', 'обіймаю'];
	assert.deepEqual(missing.filter((word) => ![...tables, ...own].includes(word)), []);

	const sounds = await phraseSounds(db);
	assert.match(sounds['привіт'] ?? '', /^https:\/\/upload\.wikimedia\.org\//);
	assert.equal(sounds['вибачте'], null);
});
