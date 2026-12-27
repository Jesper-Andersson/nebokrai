// Which entry a story's word is saved as (src/lib/story-words.ts).
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { STORY_MEANINGS } from '../src/lib/story-meanings.ts';
import { chosenFirst, withChosenWords } from '../src/lib/story-words.ts';
import { textBySlug } from '../src/lib/texts.ts';
import { openLocal } from './local-db.ts';

const skip = !existsSync('nebokrai.db') && 'no nebokrai.db';

test('the entry chosen for the story goes first', () => {
	const chosen = {
		любий: 'adj|лю́бий|dear, beloved', його: 'pron|його́|accusative of він: him', їх: 'pron|їх|genitive/accusative of вони́',
		ту: 'det|той|that', як: 'conj|як|as, like', коло: 'prep|ко́ло|around (near)'
	};
	assert.deepEqual(chosenFirst(['Люба', 'любий', 'люба'], 'любі', chosen), ['любий', 'Люба', 'люба']);
	assert.deepEqual(chosenFirst(['кола', 'коло'], 'ко́ло', chosen), ['коло', 'кола']);
	// Chosen to say "him", "them" and "that" on the card over the form: the word to learn is він, вони, той
	assert.deepEqual(chosenFirst(['він', 'його', 'воно'], 'його́', chosen), ['він', 'його', 'воно']);
	assert.deepEqual(chosenFirst(['вони', 'їх'], 'їх', chosen), ['вони', 'їх']);
	assert.deepEqual(chosenFirst(['той', 'ту'], 'ту', chosen), ['той', 'ту']);
	// яка is a form of який, though a form of the noun як too
	assert.deepEqual(chosenFirst(['який', 'як'], 'Яка', chosen), ['який', 'як']);
	const same = { самий: 'pron|са́мий|the very, the selfsame, the very same' };
	assert.deepEqual(chosenFirst(['сам', 'самий'], 'са́му', same), ['самий', 'сам']);
	assert.deepEqual(chosenFirst(['сам', 'самий'], 'само́', same), ['сам', 'самий']);
	assert.deepEqual(chosenFirst([], 'Няр', chosen), []);
});

test('the words offered at the end of the fox’s tale are those of the tale', { skip }, async () => {
	const slug = 'kutsa-lysytsia';
	const before = await textBySlug(openLocal('nebokrai.db'), slug);
	assert.ok(before);
	const text = withChosenWords(before, STORY_MEANINGS[slug]);
	const offered = new Set(text.vocab.map(([lemmas]) => lemmas[0]));
	assert.ok(offered.has('любий') && offered.has('золотий'));
	assert.ok(!offered.has('Люба') && !offered.has('золото'));
	// The same words, as many times
	const count = (vocab: typeof text.vocab) => vocab.reduce((sum, [, times]) => sum + times, 0);
	assert.equal(count(text.vocab), count(before.vocab));
	assert.equal(withChosenWords(before, undefined), before);
});
