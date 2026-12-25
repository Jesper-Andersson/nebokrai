// What a form is, in Ukrainian (src/lib/form-label.ts)
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { labelIn } from '../src/lib/form-label.ts';
import { groupMatched } from '../src/lib/forms.ts';
import { tagLabel } from '../src/lib/i18n.ts';
import { uk } from '../src/lib/i18n/uk.ts';
import { messagesFor } from '../extension/lib/messages.ts';

const named = (tag: string) => tagLabel(uk, 'uk', tag);
const card = messagesFor('uk-UA').forms!;
const said = (tags: string[]) => {
	const [group] = groupMatched([{ form: 'х', tags }]).groups;
	return labelIn(group.labels[0], named);
};

test('a label says in Ukrainian what a search result says', () => {
	for (const tags of [
		['instrumental', 'singular'], ['nominative', 'accusative', 'plural'], ['first-person', 'singular', 'present'],
		['masculine', 'neuter', 'genitive', 'singular'], ['feminine', 'past', 'singular'], ['second-person', 'imperative', 'plural'], ['infinitive']
	]) {
		const own = groupMatched([{ form: 'х', tags }], 4, named).groups[0].labels[0];
		assert.equal(said(tags), own);
		// The extension carries a copy of the names
		const [group] = groupMatched([{ form: 'х', tags }]).groups;
		assert.equal(labelIn(group.labels[0], (tag) => card[tag] ?? tag), own);
	}
	assert.equal(said(['instrumental', 'singular']), 'орудний відмінок, однина');
});

test('no form in the dictionary keeps an English name', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, () => {
	const db = new DatabaseSync('nebokrai.db', { readOnly: true });
	const english = new Set<string>();
	for (const { tags } of db.prepare('SELECT DISTINCT tags FROM forms').all() as { tags: string }[]) {
		for (const { labels } of groupMatched([{ form: 'х', tags: JSON.parse(tags) }]).groups) {
			for (const label of labels) {
				for (const name of [named, (tag: string) => card[tag] ?? tag]) {
					const text = labelIn(label, name);
					if (/[a-z]/i.test(text)) english.add(text);
				}
			}
		}
	}
	assert.deepEqual([...english], []);
});
