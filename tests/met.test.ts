// Where a saved word was met (src/lib/met.ts) and the sentence of a card's turn (src/lib/review/turns.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { checkedPlace, findWord, parsePlace, parsePlaces, placeOf, sentenceWith } from '../src/lib/met.ts';
import { TEXTS, TEXT_IDS } from '../src/lib/modern-texts.ts';
import { POEMS, POEM_IDS } from '../src/lib/poems.ts';
import { REVIEW, type ReviewCard } from '../src/lib/review/fsrs.ts';
import { inTurn } from '../src/lib/review/turns.ts';
import type { WordCard } from '../src/lib/search/word.ts';
import { wordCards } from '../src/lib/search/word.ts';
import { tokens } from '../src/lib/sentence.ts';
import { linesMet } from '../src/lib/server/met.ts';
import {
	deleteUser, findOrCreateUser, listSaved, mergeSaved, parseSavedWords, removeWord, removeWords, saveWord, setPlace
} from '../src/lib/server/users.ts';
import { openLocal, openMemoryUsers } from './local-db.ts';

const skip = existsSync('nebokrai.db') ? false : 'needs nebokrai.db';
const noDb = { all: async () => assert.fail('a poem needs no database') } as unknown as Parameters<typeof linesMet>[0];

test('a place is a reference to our own texts and nothing else', () => {
	const place = placeOf('story/ripka/3.1', 'рі́пку');
	assert.equal(place, 'story/ripka/3.1/ріпку');
	assert.deepEqual(parsePlace(place), { kind: 'story', id: 'ripka', at: '3.1', word: 'ріпку' });
	for (const bad of ['', 'note/x/1/слово', 'poem/hope/слово', 'poem/hope/1/два слова', 'poem/../1/а', `poem/hope/1/${'а'.repeat(200)}`, 7, null]) {
		assert.equal(checkedPlace(bad), undefined, String(bad));
	}
	assert.deepEqual([...parsePlaces({ ріпка: place, кіт: 'my own secret text' })], [['ріпка', place]]);
	assert.equal(parsePlaces(['x']).size, 0);
});

test('a word is found whole, and in the sentence it stands in', () => {
	assert.deepEqual(findWord('Кіт і ко́тик.', 'котик'), { start: 6, length: 6 });
	assert.equal(findWord('Ко́тик спить.', 'кот'), null);
	assert.equal(sentenceWith('Був ра́нок. «Де кіт?» Він спав… Кіт прийшо́в.', 'спав'), 'Він спав…');
});

test('every word of every poem and modern text is found again in its line', async () => {
	const places = [
		...POEM_IDS.flatMap((id) => POEMS[id].stanzas.flat().map((line, i) => [`poem/${id}/${i}`, line.text] as const)),
		...TEXT_IDS.flatMap((id) => TEXTS[id].paragraphs.map((p, i) => [`text/${id}/${i}`, p.text] as const))
	].flatMap(([line, text]) => tokens(text).filter((t) => t.word).map((t) => placeOf(line, t.text)));
	assert.ok(places.length > 1000);
	const met = await linesMet(noDb, places);
	for (const place of places) {
		const found = met.get(place);
		assert.ok(found, place);
		const { word } = parsePlace(place)!;
		assert.equal(found.uk.slice(found.start, found.start + found.length).replaceAll('\u0301', ''), word);
	}
});

test('a line that has moved is found by its word, and a word that is gone gives nothing', async () => {
	const line = POEMS[POEM_IDS[0]].stanzas.flat()[2].text;
	const word = tokens(line).filter((t) => t.word).sort((a, b) => b.text.length - a.text.length)[0].text;
	const moved = placeOf(`poem/${POEM_IDS[0]}/999`, word);
	const gone = `poem/${POEM_IDS[0]}/2/холодильник`;
	const met = await linesMet(noDb, [moved, gone, 'poem/no-such/1/а']);
	assert.deepEqual([...met.keys()], [moved]);
});

test('a sentence of a story is found', { skip }, async () => {
	const db = openLocal('nebokrai.db');
	const [row] = await db.all<{ slug: string; page: number; n: number; uk: string }>(
		'SELECT t.slug, s.page, s.n, s.uk FROM texts t JOIN text_sentences s ON s.text_id = t.id WHERE s.page = 3 ORDER BY t.id LIMIT 1');
	const word = tokens(row.uk).find((t) => t.word)!.text;
	const place = placeOf(`story/${row.slug}/${row.page}.${row.n}`, word);
	const met = (await linesMet(db, [place])).get(place);
	assert.equal(met?.path, `/read/${row.slug}`);
	assert.ok(row.uk.includes(met!.uk));
});

test('the account keeps a place with its word, and lets it go with it', async () => {
	const db = openMemoryUsers();
	const user = await findOrCreateUser(db, 'github', '42', null);
	const place = 'poem/hope/4/мрії';
	await setPlace(db, user, 'мрія', place);
	assert.deepEqual(await db.all('SELECT 1 FROM saved_places'), [], 'not for a word that is not saved');
	await saveWord(db, user, 'мрія', 5);
	await setPlace(db, user, 'мрія', place);
	assert.deepEqual(await listSaved(db, user), [{ word: 'мрія', saved_at: 5, place }]);
	// Merged from a browser: the account's own place stays, a new word brings its own
	const merged = await mergeSaved(db, user, parseSavedWords([
		{ word: 'мрія', saved_at: 9, place: 'poem/hope/1/мрій' }, { word: 'день', saved_at: 7, place: 'text/letter/0/дні' },
		{ word: 'ніч', saved_at: 6, place: 'whatever they typed' }
	]));
	assert.deepEqual(merged.map((w) => [w.word, w.place]), [['день', 'text/letter/0/дні'], ['ніч', undefined], ['мрія', place]]);
	await removeWord(db, user, 'мрія');
	await removeWords(db, user, ['день']);
	assert.deepEqual(await db.all('SELECT 1 FROM saved_places'), []);
	await saveWord(db, user, 'мрія');
	await setPlace(db, user, 'мрія', place);
	await deleteUser(db, user);
	assert.deepEqual(await db.all('SELECT 1 FROM saved_places'), []);
});

const card = (reps: number, stability: number) => ({ word: 'вода', state: REVIEW, reps, stability }) as ReviewCard;

test('a word that holds takes its sentences in turn; a shaky one keeps its first', { skip }, async () => {
	const [info] = await wordCards(openLocal('nebokrai.db'), ['вода'], { recall: true });
	assert.ok(info.more?.length, 'вода has more sentences than one');
	const said = (reps: number, stability = 10) => inTurn(info, card(reps, stability)).example?.uk;
	const all = [info.example?.uk, ...info.more.map((each) => each.example.uk)];
	assert.equal(new Set(all).size, all.length, 'no sentence twice');
	assert.deepEqual(all.map((_, i) => said(all.length * 2 + i)), all, 'each once before the first again');
	assert.deepEqual([1, 2, 3].map((reps) => said(reps, 3)), [1, 2, 3].map(() => all[0]));
	assert.equal(inTurn(info, null), info);
	// The gap goes with its sentence
	for (const { example, gap } of info.more) {
		assert.ok(info.recall?.forms.includes(example.uk.slice(gap.start, gap.start + gap.length).toLowerCase()));
	}
	const [plainCard] = await wordCards(openLocal('nebokrai.db'), ['вода']);
	assert.equal(plainCard.more, undefined, 'an export gets one sentence');
	assert.equal((plainCard as WordCard).example?.uk, all[0]);
});
