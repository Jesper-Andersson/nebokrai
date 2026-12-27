// The look-alikes (src/lib/alike/): the list, the round and the notes.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { alikeLeads } from '../src/lib/alike/leads.ts';
import { alikeTyped, alikesOf, withAlike } from '../src/lib/alike/notes.ts';
import { ROUND, alikesFor, answered, choices, overlap, parts, planRound, textsOf } from '../src/lib/alike/round.ts';
import { KNOWN, LOOK_ALIKES, PARTS, RUSSIAN_SPELLINGS } from '../src/lib/alike/words.ts';
import { finds } from '../src/lib/find.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { plain } from '../src/lib/search/normalize.ts';
import type { LookupResult } from '../src/lib/search/suggest.ts';

const vowels = (word: string) => word.match(/[аеєиіїоуюя]/gi)?.length ?? 0;
const random = () => 0.4;

test('every row is whole, and no word is listed twice', () => {
	assert.equal(new Set(LOOK_ALIKES.map((each) => plain(each.word))).size, LOOK_ALIKES.length);
	for (const each of LOOK_ALIKES) {
		assert.ok(each.means && each.en, each.word);
		assert.match(each.uk, /^[^[\]]*\[[^[\]]+\][^[\]]*[.!?]$/, `${each.word}: one marked word, and a mark at the end`);
		assert.match(each.en, /[.!?]$/, each.word);
		const foreign = KNOWN.flatMap((lang) => each[lang] ?? []);
		assert.ok(foreign.length, `${each.word} looks like nothing`);
		for (const { word, means, say } of foreign) {
			assert.ok(word && means && say, each.word);
			assert.notEqual(means, each.means, each.word);
			// "In Russian, плитка means tile. In Ukrainian that is плитка" would help nobody
			assert.notEqual(plain(word), plain(say), each.word);
		}
	}
});

test('every Ukrainian word of more than one syllable has one stress mark', () => {
	for (const each of LOOK_ALIKES) {
		const said = KNOWN.flatMap((lang) => each[lang]?.say ?? []);
		for (const text of [each.word, ...said, each.uk.replace(/[[\]]/g, '')]) {
			for (const word of text.match(/[\p{L}\u0301']+/gu) ?? []) {
				if (vowels(plain(word)) > 1) assert.equal(word.split('\u0301').length, 2, `${word} in ${text}`);
			}
		}
	}
	for (const [, , say] of RUSSIAN_SPELLINGS) if (vowels(say) > 1) assert.ok(say.includes('\u0301'), say);
});

test('no Russian word is given twice', () => {
	const spellings = [...RUSSIAN_SPELLINGS.flatMap(([all]) => all.split(' ')), ...LOOK_ALIKES.flatMap(({ ru }) => (ru ? plain(ru.word) : []))];
	assert.deepEqual(spellings.filter((word, i) => spellings.indexOf(word) !== i), []);
});

const DB = new URL('../nebokrai.db', import.meta.url);
test('every word to press has an entry', { skip: !existsSync(DB) && 'needs nebokrai.db' }, async (t) => {
	const { DatabaseSync } = await import('node:sqlite');
	const db = new DatabaseSync(DB, { readOnly: true });
	const part = db.prepare("SELECT 1 FROM meta WHERE key = 'part'").get();
	const find = db.prepare("SELECT 1 FROM search_keys WHERE key = ? AND kind = 'word'");
	const all = [
		...LOOK_ALIKES.flatMap((each) => [each.word, ...KNOWN.flatMap((lang) => each[lang]?.say ?? [])]),
		...RUSSIAN_SPELLINGS.map(([, , say]) => say)
	];
	const missing = all.filter((word) => !find.get(plain(word)));
	db.close();
	// The small dictionary of the tests has the common words only, by its nature
	if (part) return t.skip(`${missing.length} of ${all.length} are not in the small dictionary`);
	assert.deepEqual(missing, []);
});

test('a round is ten different words, those not asked yet first', () => {
	for (const known of KNOWN) {
		const all = alikesFor(known);
		assert.ok(all.length >= 2 * ROUND, known);
		const first = planRound(known, new Set(), random);
		assert.equal(new Set(first.queue).size, ROUND);
		const second = planRound(known, new Set(first.queue.map((each) => each.word)), random);
		assert.equal(second.queue.filter((each) => first.queue.includes(each)).length, 0);
	}
});

test('a round of one part of the list has only its words, and every part has some', () => {
	for (const known of KNOWN) {
		for (const part of PARTS) {
			const { queue } = planRound(known, new Set(), random, part);
			assert.ok(queue.length >= 4 && queue.every((each) => each.part === part), `${known} ${part}`);
		}
	}
});

test('a word of the list is found by either language, by its meaning, and without Polish letters', () => {
	const found = (query: string, known: 'ru' | 'pl') =>
		alikesFor(known).filter((each) => finds(query, textsOf(each, known))).map((each) => plain(each.word));
	assert.deepEqual(found('другой', 'ru'), ['другий']);
	assert.deepEqual(found('krzeslo', 'pl'), ['крісло']);
	assert.deepEqual(found('kitchen', 'pl'), []);
	for (const query of ['łóżko', 'lozko', 'ложка', 'ліжко', 'spoon', 'bed']) assert.deepEqual(found(query, 'pl'), ['ложка'], query);
});

test('a missed word comes back at the end, and is counted once', () => {
	const start = planRound('ru', new Set(), random);
	const asked = start.queue[0];
	let round = answered(start, false);
	assert.equal(round.queue.at(-1), asked);
	while (round.queue[0] !== asked) round = answered(round, true);
	round = answered(answered(round, false), true);
	assert.deepEqual([round.queue.length, round.missed], [0, [asked]]);
});

test('four meanings, with the right one and the other language’s, and no two that overlap', () => {
	assert.ok(overlap('to think, to suppose', 'to consider, to think') && overlap('match', 'match (for a flame)'));
	assert.ok(!overlap('vegetable', 'vegetable garden'));
	// The same draws in every run, and many of each word: with one draw of each, two
	// overlapping answers were seen in only one run of six (24 December 2026)
	const draw = seededRandom('answers');
	for (const known of KNOWN) {
		for (const each of alikesFor(known)) {
			for (let n = 0; n < 200; n++) {
				const offered = choices(each, known, draw);
				assert.equal(offered.length, 4, each.word);
				assert.ok(offered.includes(each.means) && offered.includes(each[known]!.means), each.word);
				for (const [i, one] of offered.entries()) {
					for (const other of offered.slice(i + 1)) assert.ok(!overlap(one, other), `${each.word}: ${one} / ${other}`);
				}
			}
		}
	}
	assert.deepEqual(parts('У [неді́лю] магази́н.'), ['У ', 'неді́лю', ' магази́н.']);
});

test('a search for a Russian or Polish word says what to say in Ukrainian', () => {
	const said = (query: string) => {
		const note = alikeTyped(query);
		return note && `${note.lang} ${note.means} ${note.say}`;
	};
	assert.equal(said('город'), 'ru city мі́сто');
	assert.equal(said(' Городе '), 'ru city мі́сто');
	assert.equal(said('год'), 'ru year рік');
	assert.equal(said('sklep'), 'pl shop магази́н');
	// Found nothing, or only something else (2026-12-25)
	assert.equal(said('как'), 'ru how як');
	assert.equal(said('часы'), 'ru clock, watch годи́нник');
	assert.equal(alikeTyped('лук')?.also, true);
	assert.equal(said('Свёкла'), 'ru beetroot буря́к');
	assert.equal(said('krzesło'), 'pl chair стіле́ць');
	assert.equal(said('krzeslo'), 'pl chair стіле́ць');
	assert.equal(said('miło'), 'pl nicely, pleasantly приє́мно');
	// Ukrainian words, typed in either alphabet
	for (const query of ['місто', 'рік', 'urok', 'prosto', 'zaraz', 'zakon', 'horod', 'shop', '']) assert.equal(alikeTyped(query), null, query);
});

test('the note is left out where the first card says the word is not standard Ukrainian', () => {
	const answer = (query: string, kind?: string) =>
		({ query, results: [{ through: kind && { word: query, kind } }], suggestions: [] }) as unknown as LookupResult;
	assert.equal(withAlike(answer('неделя', 'nonstandard')).alike, undefined);
	assert.equal(withAlike(answer('город')).alike?.say, 'мі́сто');
	assert.ok(!('alike' in withAlike(answer('кава'))));
});

test('the note comes before a card that only starts with what was typed', () => {
	const answer = (query: string, ...matches: string[]) =>
		withAlike({ query, results: matches.map((match) => ({ match })), suggestions: [] } as unknown as LookupResult);
	assert.ok(alikeLeads(answer('нож', 'prefix')));
	assert.ok(alikeLeads(answer('часы')));
	assert.ok(!alikeLeads(answer('город', 'word', 'prefix')));
	assert.ok(!alikeLeads(answer('кава', 'prefix')));
});

test('a word’s page names each language it misleads in', () => {
	assert.deepEqual(alikesOf('чоловік').map((note) => [note.lang, note.word]), [['ru', 'человек'], ['pl', 'człowiek']]);
	assert.deepEqual(alikesOf('год').map((note) => note.say), ['рік']);
	assert.deepEqual(alikesOf('кава'), []);
});
