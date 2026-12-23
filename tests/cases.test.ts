// The pages of the seven cases (src/lib/practice/cases.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { CASES, casePath, termPath } from '../src/lib/grammar.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { CASE_TABLES, formParts } from '../src/lib/practice/case-tables.ts';
import { CASE_PAGES, casePageOf, verbsAsking, wordsAsking } from '../src/lib/practice/cases.ts';
import { INTROS, introOf, parts } from '../src/lib/practice/intros.ts';
import { POINTS } from '../src/lib/practice/points.ts';
import { endingsOfCase } from '../src/lib/practice/rules.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const noDb = !existsSync('nebokrai.db') && 'no nebokrai.db';

test('each case has a page, in the order of a declension table', () => {
	assert.deepEqual(CASE_PAGES.map((page) => page.id), CASES);
	for (const page of CASE_PAGES) {
		assert.ok(page.uses.length >= 3 && page.notes.length >= 2 && page.endings.length, page.id);
		assert.ok(endingsOfCase(page.id).length >= 4, `${page.id} has no endings`);
		if (page.practise) assert.ok(introOf(page.practise), `${page.id}: no lesson ${page.practise}`);
		for (const source of page.sources) assert.match(source.url, /^https:\/\/\S+$/);
	}
	assert.equal(casePageOf('ablative'), undefined);
});

test('a case is told on its page, any other term in the guide', () => {
	assert.equal(termPath('genitive'), '/grammar/cases/genitive');
	assert.equal(termPath('genitive'), casePath('genitive'));
	assert.equal(termPath('declension'), '/grammar#declension');
	assert.equal(termPath('feminine'), '/grammar#feminine');
});

test('each page has a title and a description of its own that fit a search result', () => {
	for (const lang of ['en', 'uk'] as const) {
		const m = messagesFor(lang);
		const titles = CASES.map((id) => m.meta.caseTitle(m.grammar.terms[id].name));
		assert.equal(new Set([...titles, ...INTROS.map((intro) => m.meta.pointTitle(intro))]).size, titles.length + INTROS.length);
		for (const title of titles) assert.ok(title.length <= 59, `${title.length} characters: ${title}`);
	}
});

test('the markup closes, and marks only Ukrainian', () => {
	for (const page of CASE_PAGES) {
		const texts = [page.lead, ...page.endings, ...page.uses.map((each) => each.body), ...page.notes.map((each) => each.body)];
		for (const text of texts) {
			assert.equal(text.replace(/[^{}]/g, '').replaceAll('{}', ''), '', text);
			assert.equal(text.replace(/[^[\]]/g, '').replaceAll('[]', ''), '', text);
			for (const part of parts(text)) {
				if (part.uk) assert.match(part.text, /[а-яіїєґ]|^[\s→,.!?-]*$/i, text);
				else assert.doesNotMatch(part.text, /[[\]]/, `a mark outside Ukrainian: ${text}`);
			}
		}
	}
});

test('every rule of a case is on its page', () => {
	for (const id of CASES) {
		const shown = wordsAsking(id).length + verbsAsking(id).flatMap((each) => each.verbs).length;
		assert.equal(shown, POINTS.filter((point) => point.case === id && point.kind !== 'roles').length, id);
	}
	assert.deepEqual(wordsAsking('vocative'), []);
});

test('every word marked in an example is in the case of its page', { skip: noDb }, async () => {
	const db = openLocal('nebokrai.db');
	const isForm = async (word: string, kase: string) =>
		(await db.all<{ tags: string }>('SELECT tags FROM forms WHERE plain = ?', [plain(word)]))
			.some(({ tags }) => JSON.parse(tags).includes(kase));
	for (const page of CASE_PAGES) {
		for (const example of page.uses.flatMap((each) => each.examples)) {
			const marked = example.uk.split(/[\s,.!?]+/).filter((word) => word.includes('['));
			assert.ok(marked.length, `nothing marked: ${example.uk}`);
			for (const word of marked) {
				assert.ok(await isForm(word.replace(/[[\]]/g, ''), page.id), `${word} is not ${page.id}: ${example.uk}`);
			}
		}
		for (const row of endingsOfCase(page.id)) {
			for (const word of row.words.split(', ')) {
				const found = await db.all<{ form: string; tags: string }>('SELECT form, tags FROM forms WHERE plain = ?', [plain(word)]);
				const number = row.kinds.includes('plural') ? 'plural' : 'singular';
				assert.ok(
					found.some(({ form, tags }) => form === word && JSON.parse(tags).includes(page.id) && JSON.parse(tags).includes(number)),
					`${word} is not a ${page.id} ${number} form`
				);
			}
		}
	}
});

test('every form in the tables is the dictionary’s, in its case', { skip: noDb }, async () => {
	const db = openLocal('nebokrai.db');
	const GENDERS = ['masculine', 'feminine', 'neuter'];
	for (const table of CASE_TABLES) {
		const lemmas = table.rows.nominative!.map((cell) => plain(cell.replace(/[[\]]/g, '')));
		for (const [kase, row] of Object.entries(table.rows)) {
			assert.equal(row.length, table.columns.length, `${table.id}: ${kase}`);
			for (const [i, cell] of row.entries()) {
				const word = table.id === 'adjective' ? 'новий' : table.id === 'many' ? ['брат', 'мама', 'місто'][i] : lemmas[i];
				const found = await db.all<{ form: string; tags: string }>(
					'SELECT f.form, f.tags FROM forms f JOIN entries e ON e.id = f.entry_id WHERE e.word = ?', [word]);
				const number = table.id === 'many' || (table.id === 'adjective' && i === 3) ? 'plural' : 'singular';
				for (const text of cell.split(', ')) {
					const form = formParts(text).map((part) => part.text).join('');
					assert.ok(
						found.some(({ form: known, tags: list }) => {
							const tags: string[] = JSON.parse(list);
							return known === form && tags.includes(kase)
								&& (table.id === 'speakers' || table.id === 'others' || tags.includes(number))
								&& (table.id !== 'adjective' || i === 3 || tags.includes(GENDERS[i]));
						}),
						`${table.id}: ${form} is not the ${kase} of ${word}`
					);
				}
			}
		}
	}
});
