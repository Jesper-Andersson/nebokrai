// What finds a lesson on /practice and a page on /learn (src/lib/find.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finds, isAsked } from '../src/lib/find.ts';

const FOR = ['For, without and about', 'для · без · про · за', 'без цу́кру', 'genitive'];

test('a lesson is found by its name, a word it teaches, an example and its case', () => {
	for (const query of ['without', 'With', 'без', 'цукр', 'genitive', 'for about', ' БЕЗ ']) assert.ok(finds(query, FOR), query);
	for (const query of ['future', 'ithout', 'for future']) assert.ok(!finds(query, FOR), query);
});

test('an ending is found with its hyphen or without, and either apostrophe will do', () => {
	assert.ok(finds('-ати', ['-ати · -увати']));
	assert.ok(finds('ати', ['-ати · -увати']));
	assert.ok(finds("п'ять", ['п’ять книг']));
});

test('spaces and marks alone ask for nothing', () => {
	for (const query of ['', '  ', '-', '…']) assert.ok(!isAsked(query), query);
	assert.ok(isAsked('у'));
});
