// The words by topic (src/lib/word-topics.ts): the rules for what stands
// together, and what the dictionary has for them. The last needs nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { DIALOGUE_IDS } from '../src/lib/dialogues.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { cleanListName } from '../src/lib/lists.ts';
import { offered, soundsOf } from '../src/lib/phrases.ts';
import { TOPIC_DIALOGUE, WORD_TOPICS, WORD_TOPIC_IDS, isWordTopic, topicAfter } from '../src/lib/word-topics.ts';
import { openLocal } from './local-db.ts';

const ALL = WORD_TOPIC_IDS.flatMap((id) => WORD_TOPICS[id]);

test('ten words to a topic, none in two, each with its stress and a meaning', () => {
	for (const id of WORD_TOPIC_IDS) assert.equal(WORD_TOPICS[id].length, 10, id);
	assert.equal(new Set(ALL.map(({ word }) => word)).size, ALL.length);
	for (const { word, text, meaning } of ALL) {
		assert.ok(meaning, word);
		const vowels = text.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
		assert.equal(text.split('\u0301').length - 1, vowels > 1 ? 1 : 0, text);
	}
});

test('no two words of a topic begin alike or mean the same', () => {
	for (const id of WORD_TOPIC_IDS) {
		const words = WORD_TOPICS[id].map(({ word }) => word);
		assert.equal(new Set(words.map((word) => word.slice(0, 3))).size, words.length, id);
		// A round offers four of the meanings: one said of two words would be right twice
		const meanings = WORD_TOPICS[id].flatMap(({ meaning }) => meaning.replace(/\(.*?\)/g, '').split(/[,;]/).map((part) => part.trim()));
		assert.equal(new Set(meanings).size, meanings.length, `${id}: ${meanings}`);
	}
});

test('no topic has both of two opposites', () => {
	const opposites = [['гарячий', 'холодний'], ['праворуч', 'ліворуч'], ['далеко', 'близько'], ['дешевий', 'дорогий'], ['легкий', 'важкий'],
		['чистий', 'брудний'], ['початок', 'кінець'], ['прокидатися', 'засинати'], ['купувати', 'продавати'], ['питання', 'відповідь'],
		['довгий', 'короткий'], ['щасливий', 'сумний'], ['теплий', 'холодний'], ['хворий', 'здоровий'], ['онук', 'онука']];
	for (const id of WORD_TOPIC_IDS) {
		const words = WORD_TOPICS[id].map(({ word }) => word);
		for (const pair of opposites) assert.ok(!pair.every((word) => words.includes(word)), `${id}: ${pair}`);
	}
});

test('four meanings of the topic are offered, the right one among them', () => {
	for (const id of WORD_TOPIC_IDS) {
		for (const asked of WORD_TOPICS[id]) {
			const four = offered(WORD_TOPICS[id], asked, Math.random);
			assert.equal(new Set(four).size, 4);
			assert.ok(four.includes(asked));
		}
	}
});

test('a topic’s name can be the name of a list, and its dialogue is there', () => {
	for (const lang of ['en', 'uk'] as const) {
		const names = WORD_TOPIC_IDS.map((id) => messagesFor(lang).topics.name[id]);
		assert.equal(new Set(names).size, names.length);
		for (const name of names) assert.equal(cleanListName(name), name);
	}
	for (const id of Object.values(TOPIC_DIALOGUE)) assert.ok(DIALOGUE_IDS.includes(id));
});

test('the topics follow one another in a ring', () => {
	assert.equal(topicAfter('cafe'), 'cooking');
	assert.equal(topicAfter('doctor'), 'cafe');
	assert.ok(isWordTopic('walk') && !isWordTopic('toString'));
});

test('the dictionary has every word, stressed as here and with a recording', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const sounds = await soundsOf(db, ALL.map(({ word }) => word));
	for (const { word, text } of ALL) {
		const rows = await db.all<{ headword: string }>('SELECT headword FROM entries WHERE word = ?', [word]);
		// All of them: a recording found by its spelling must not be of о́бід where обі́д is meant
		assert.ok(rows.length, word);
		for (const { headword } of rows) assert.equal(headword.normalize('NFC'), text.normalize('NFC'));
		assert.match(sounds[word] ?? '', /^https:\/\/upload\.wikimedia\.org\//, word);
	}
});
