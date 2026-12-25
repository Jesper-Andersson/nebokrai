// Which meaning a saved word stands for (src/lib/meaning.ts), and the ones
// chosen by hand for the site's own texts. The last tests need nebokrai.db.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { ANSWER_MEANINGS, MODERN_MEANINGS, POEM_MEANINGS, TOPIC_MEANINGS, type Chosen } from '../src/lib/chosen-meanings.ts';
import { ANSWERS } from '../src/lib/in-ukrainian/answers.ts';
import { bare } from '../src/lib/in-ukrainian/words.ts';
import { MAX_MEANING, chosenEntry, glossAt, looksAlike, meaningKey, parseMeaning, parseMeanings } from '../src/lib/meaning.ts';
import { TEXTS } from '../src/lib/modern-texts.ts';
import { FIRST_TO_SAY } from '../src/lib/review/decks.ts';
import { FIRST_MEANINGS, cardMeanings } from '../src/lib/review/first-meanings.ts';
import { POEMS } from '../src/lib/poems.ts';
import { phraseAt } from '../src/lib/search/phrase-at.ts';
import { search } from '../src/lib/search/search.ts';
import { wordCards, wordDetails, wordSummaries } from '../src/lib/search/word.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { tokens } from '../src/lib/sentence.ts';
import { NOT_A_PHRASE, STORY_MEANINGS } from '../src/lib/story-meanings.ts';
import { WORD_TOPICS } from '../src/lib/word-topics.ts';
import { notesOf } from '../src/lib/story-notes.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';

const castle = { headword: 'за́мок', pos: 'noun', glosses: ['castle'] };
const lock = { headword: 'замо́к', pos: 'noun', glosses: ['lock', 'bolt'] };
const caress = { headword: 'ла́ска', pos: 'noun', glosses: ['caress'] };
const weasel = { headword: 'ла́ска', pos: 'noun', glosses: ['weasel'] };

test('a meaning finds its entry, and the commonest stands in for one that is gone', () => {
	assert.equal(meaningKey(lock, 'lock'), 'noun|замо́к|lock');
	assert.equal(meaningKey(lock, undefined), undefined);
	const chosen = (entries: (typeof castle)[], key?: string) => chosenEntry(entries, key);
	assert.deepEqual(chosen([castle, lock], 'noun|замо́к|bolt'), { entry: lock, at: 1 });
	assert.equal(chosen([castle, lock]).entry, castle);
	// Reworded since: the stress still tells which
	assert.deepEqual(chosen([castle, lock], 'noun|замо́к|a padlock'), { entry: lock, at: 0 });
	// Two entries it may be, or none
	assert.equal(chosen([caress, weasel], 'noun|ла́ска|stoat').entry, caress);
	assert.equal(chosen([caress, weasel], 'noun|ла́ска|weasel').entry, weasel);
	assert.equal(chosen([castle, lock], 'verb|замка́ти|to lock').entry, castle);
	assert.ok(looksAlike('noun|ла́ска|weasel', 'noun|ла́ска|caress'));
	assert.ok(!looksAlike('noun|за́мок|castle', 'noun|замо́к|lock'));
});

test('a long meaning is cut and still found', () => {
	const long = `${'a very long meaning '.repeat(20)}`;
	const key = meaningKey(castle, long)!;
	assert.ok(key.length < MAX_MEANING);
	assert.equal(glossAt(key, castle, ['castle', long]), 1);
	assert.equal(parseMeaning(key), key);
});

test('what a browser sends is read, and anything else dropped', () => {
	for (const bad of [null, 7, '', 'knife', 'noun|ніж|', '|ніж|knife', `noun|ніж|${'я'.repeat(MAX_MEANING)}`]) {
		assert.equal(parseMeaning(bad), undefined);
	}
	assert.deepEqual([...parseMeanings({ ніж: 'noun|ніж|knife', кіт: 5 })], [['ніж', 'noun|ніж|knife']]);
	for (const bad of [undefined, null, [], 'x']) assert.equal(parseMeanings(bad).size, 0);
});

test('a card shows the entry it was saved with, with its own forms and sentence', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const words = ['ніж', 'вода'];
	const [than] = await wordCards(db, words, { recall: true });
	assert.equal(than.pos, 'conj');
	assert.ok(than.entries!.some((entry) => entry.gloss === 'knife'));
	const [knife, water] = await wordCards(db, words, { recall: true, meanings: new Map([['ніж', 'noun|ніж|knife']]) });
	assert.equal(knife.pos, 'noun');
	assert.deepEqual(knife.glosses, ['knife']);
	assert.ok(knife.recall!.forms.includes('ножа'));
	assert.equal(water.entries, undefined);
	// The Saved page and the export show the same
	const [summary] = await wordSummaries(db, ['ніж'], new Map([['ніж', 'noun|ніж|knife']]));
	assert.equal(summary.pos, 'noun');
	assert.equal((await wordCards(db, ['ніж'], { meanings: new Map([['ніж', 'noun|ніж|knife']]) }))[0].entries, undefined);
});

test('the meaning saved leads the card, also one past the third', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const [entry] = (await wordDetails(db, 'коло')).filter((each) => each.senses.length > 4);
	const fifth = entry.senses[4].gloss;
	const [card] = await wordCards(db, ['коло'], { meanings: new Map([['коло', meaningKey(entry, fifth)!]]) });
	assert.deepEqual(card.glosses, [fifth, entry.senses[0].gloss, entry.senses[1].gloss]);
});

test('the first cards say yes, OK, who and what, unless the word was saved with another meaning', { skip }, async () => {
	for (const word of Object.keys(FIRST_MEANINGS)) assert.ok(FIRST_TO_SAY.includes(word), word);
	const saved = (own: Record<string, string>) => ({ meaningOf: (word: string) => new Map(Object.entries(own)).get(word) });
	const asked = ['так', 'добре', 'хто', 'що'];
	const meanings = new Map(Object.entries(cardMeanings([...asked, 'constructor'], saved({}))));
	assert.equal(meanings.size, 4);
	const cards = await wordCards(openLocal('nebokrai.db'), asked, { recall: true, meanings });
	assert.deepEqual(cards.map(({ glosses }) => glosses[0]), ['yes', 'OK, all right', 'who (interrogative pronoun)', 'what (interrogative pronoun)']);
	assert.deepEqual(cardMeanings(['так'], saved({ так: 'adv|так|so, thus' })), { так: 'adv|так|so, thus' });
});

test('no letter of the alphabet is offered as a meaning', { skip }, async () => {
	const [card] = await wordSummaries(openLocal('nebokrai.db'), ['у']);
	assert.ok(card.entries!.length > 1);
	assert.ok(card.entries!.every(({ pos }) => pos !== 'character'));
});

test('the meanings chosen by hand are in the dictionary', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const small = (await db.all("SELECT 1 FROM meta WHERE key = 'part'")).length > 0;
	const all: [string, Chosen][] = [
		['first cards', FIRST_MEANINGS], ['topics', TOPIC_MEANINGS], ['poems', POEM_MEANINGS], ['modern texts', MODERN_MEANINGS], ...Object.entries(ANSWER_MEANINGS), ...Object.entries(STORY_MEANINGS)
	];
	for (const [where, chosen] of all) {
		for (const [word, key] of Object.entries(chosen)) {
			// By the word, or by a form of it that is named itself: ту, which is той
			const found = [
				...(await wordDetails(db, word)).map((entry) => ({ ...entry, glosses: entry.senses.map((sense) => sense.gloss) })),
				...(await search(db, word, { limit: 10 }))
			];
			// Or by a note on the form, for the word that is saved from it: позичену, for позичити
			const entry = notesOf(where)[word]?.entry;
			if (entry) found.push(...(await wordDetails(db, entry)).map((entry) => ({ ...entry, glosses: entry.senses.map((sense) => sense.gloss) })) as typeof found);
			// The small dictionary of the tests lacks some words, and some entries of others: зле, садок
			const [pos, headword] = key.split('|');
			if (small && !found.some((entry) => entry.pos === pos && entry.headword === headword)) continue;
			assert.ok(found.some((entry) => glossAt(key, entry, entry.glosses) >= 0), `${where}: ${word}`);
		}
	}
});

test('each stands beside a word of its text', { skip }, async () => {
	const topics = Object.values(WORD_TOPICS).flat().map(({ word }) => word);
	for (const word of Object.keys(TOPIC_MEANINGS)) assert.ok(topics.includes(word), word);
	for (const [id, chosen] of Object.entries(ANSWER_MEANINGS)) {
		const words = ANSWERS[id as keyof typeof ANSWERS].words.map(({ text }) => bare(text));
		for (const word of Object.keys(chosen)) assert.ok(words.includes(word), `${id}: ${word}`);
	}
	const db = openLocal('nebokrai.db');
	const spelt = (texts: string[]) => new Set(texts.flatMap((text) => tokens(text).filter((token) => token.word).map((token) => plain(token.text))));
	for (const [chosen, words] of [
		[POEM_MEANINGS, spelt(Object.values(POEMS).flatMap((poem) => [...poem.stanzas.flat().map((line) => line.text), ...poem.words]))],
		[MODERN_MEANINGS, spelt(Object.values(TEXTS).flatMap((text) => text.paragraphs.map((paragraph) => paragraph.text)))]
	] as const) {
		for (const word of Object.keys(chosen)) {
			if (word.includes(' ') || words.has(plain(word))) continue;
			const forms = await db.all<{ plain: string }>('SELECT f.plain FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.word = ?', [word]);
			assert.ok(!forms.length || forms.some((form) => words.has(form.plain)), word);
		}
	}
	for (const [slug, chosen] of Object.entries(STORY_MEANINGS)) {
		const rows = await db.all<{ uk: string; lemmas: string }>(
			'SELECT s.uk, s.lemmas FROM text_sentences s JOIN texts t ON t.id = s.text_id WHERE t.slug = ?', [slug]);
		const there = new Set([...spelt(rows.map(({ uk }) => uk)), ...rows.flatMap(({ lemmas }) => (JSON.parse(lemmas) as string[][]).flat()),
			...Object.values(notesOf(slug)).flatMap(({ entry }) => entry ?? [])]);
		// A form only VESUM knows stands without its word: проговорили, for проговорити, and поб’ємось, for побитися
		const start = new Set([...there].map((word) => word.slice(0, 3)));
		for (const word of Object.keys(chosen)) assert.ok(there.has(word) || start.has(word.slice(0, 3)), `${slug}: ${word}`);
	}
	for (const [slug, phrases] of Object.entries(NOT_A_PHRASE)) {
		// Each is in the story, and is a phrase to whoever does not say which text it is
		const rows = await db.all<{ uk: string }>('SELECT s.uk FROM text_sentences s JOIN texts t ON t.id = s.text_id WHERE t.slug = ?', [slug]);
		const runs = rows.map(({ uk }) => tokens(uk).filter((token) => token.word).map((token) => plain(token.text)));
		for (const phrase of phrases) {
			const found = await Promise.all(runs.flatMap((words) => words.map((word, i) =>
				phraseAt(db, word, words.slice(0, i).join(' '), words.slice(i + 1).join(' ')))));
			assert.ok(found.includes(phrase), `${slug}: ${phrase}`);
		}
	}
});
