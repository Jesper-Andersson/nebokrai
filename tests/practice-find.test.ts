// What finds a lesson on /practice (src/lib/practice/find.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findsLesson, isAsked } from '../src/lib/practice/find.ts';

const FOR = ['For, without and about', 'для · без · про · за', 'без цу́кру', 'genitive'];

test('a lesson is found by its name, a word it teaches, an example and its case', () => {
	for (const query of ['without', 'With', 'без', 'цукр', 'genitive', 'for about', ' БЕЗ ']) assert.ok(findsLesson(query, FOR), query);
	for (const query of ['future', 'ithout', 'for future']) assert.ok(!findsLesson(query, FOR), query);
});

test('an ending is found with its hyphen or without, and either apostrophe will do', () => {
	assert.ok(findsLesson('-ати', ['-ати · -увати']));
	assert.ok(findsLesson('ати', ['-ати · -увати']));
	assert.ok(findsLesson("п'ять", ['п’ять книг']));
});

test('spaces and marks alone ask for nothing', () => {
	for (const query of ['', '  ', '-', '…']) assert.ok(!isAsked(query), query);
	assert.ok(isAsked('у'));
});
