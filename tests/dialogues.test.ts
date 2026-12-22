// The everyday dialogues (src/lib/dialogues.ts): how they are written, a
// round, and their stresses, which are held to the dictionary (needs nebokrai.db).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import {
	DIALOGUES, DIALOGUE_IDS, dialoguePath, dialogueReturns, isDialogue, newDialogueRound, nextDialogue, said
} from '../src/lib/dialogues.ts';
import { openLocal } from './local-db.ts';

const STRESS = '\u0301';
const wordsOf = (text: string) => text.match(/[а-яіїєґ\u0301’-]+/gi) ?? [];
const WORDS = [...new Set(DIALOGUE_IDS.flatMap((id) => DIALOGUES[id].flatMap(({ text }) => wordsOf(text))))];

test('the speakers take turns, and every line has its English', () => {
	for (const id of DIALOGUE_IDS) {
		const lines = DIALOGUES[id];
		assert.ok(lines.length >= 8, id);
		lines.forEach(({ mine, text, meaning }, i) => {
			assert.ok(text && meaning, `${id} ${i}`);
			assert.doesNotMatch(text, /[a-z>=]/i, text);
			if (i) assert.notEqual(mine, lines[i - 1].mine, `${id}: ${text} follows a line of the same speaker`);
		});
		// The page keeps its list by the text
		assert.equal(new Set(lines.map(({ text }) => text)).size, lines.length, id);
	}
});

test('a word has one stress where there is a choice, and none where there is not', () => {
	for (const word of WORDS) {
		const vowels = word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
		const marks = word.split(STRESS).length - 1;
		assert.equal(marks, vowels > 1 ? 1 : 0, word);
		if (marks) assert.match(word, /[аеєиіїоуюя]\u0301/i, word);
	}
});

test('a round asks the learner’s lines in order, and a missed one again at the end', () => {
	let round = newDialogueRound('cafe');
	assert.deepEqual(round.queue, [1, 3, 5, 7, 9]);
	assert.equal(newDialogueRound('directions').queue[0], 0, 'the learner may speak first');
	round = said(round, false);
	assert.deepEqual([round.queue, round.missed], [[3, 5, 7, 9, 1], [1]]);
	while (round.queue.length > 1) round = said(round, true);
	round = said(round, false);
	assert.deepEqual([round.queue, round.missed], [[1], [1]], 'missed twice, listed once');
	round = said(round, true);
	assert.deepEqual([round.queue, round.missed, round.total], [[], [1], 5]);
});

test('addresses, the one after, and coming back', () => {
	assert.equal(dialoguePath('cafe'), '/dialogues/cafe');
	assert.ok(isDialogue('doctor') && !isDialogue('toString'));
	assert.equal(nextDialogue('cafe'), 'shop');
	assert.equal(nextDialogue('office'), null);
	const progress = dialogueReturns.practised({}, 'shop', 20_000);
	assert.deepEqual(dialogueReturns.due(progress, 20_000), []);
	assert.deepEqual(dialogueReturns.due(progress, 20_001), ['shop']);
});

test('the dictionary stresses each word as the dialogues do', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	// A name, an adverb the dictionary has only as its adjective, a word it lacks,
	// and forms of words whose tables it lacks (накладна́, приклада́ти, розписа́тися)
	const OWN = new Set(['алекс', 'щасливо', 'посвідка', 'накладної', 'прикладайте', 'розпишіться']);
	const known = new Set<string>();
	const bare = (word: string) => word.replaceAll(STRESS, '').toLowerCase().replaceAll('’', "'");
	const rows = await db.all<{ text: string }>('SELECT form AS text FROM forms UNION SELECT headword FROM entries', []);
	for (const { text } of rows) known.add(text.normalize('NFC').toLowerCase().replaceAll('’', "'"));
	for (const word of WORDS) {
		if (!word.includes(STRESS) || OWN.has(bare(word))) continue;
		assert.ok(known.has(word.normalize('NFC').toLowerCase().replaceAll('’', "'")), word);
	}
});
