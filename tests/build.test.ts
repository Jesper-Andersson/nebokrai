// "Build a sentence" (src/lib/build/): the sentences, the words given and which orders are right.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { isRight, judge, same, shown, strangers, tilesOf, typedWords, wordsOf } from '../src/lib/build/order.ts';
import { SENTENCES, SET_IDS, WAYS, type BuildSentence } from '../src/lib/build/sentences.ts';
import { CHECK_TEXTS } from '../src/lib/check/texts.ts';
import { messagesFor } from '../src/lib/i18n.ts';
import { seededRandom } from '../src/lib/practice/intros.ts';
import { plain } from '../src/lib/search/normalize.ts';
import { openLocal } from './local-db.ts';

const all = SET_IDS.flatMap((id) => SENTENCES[id]);
const find = (start: string): BuildSentence => all.find((each) => shown(each).startsWith(start))!;
const STRESS = '\u0301';

test('every set has ten sentences, none twice, and a name in both languages', () => {
	for (const id of SET_IDS) {
		assert.equal(SENTENCES[id].length, 10, id);
		for (const lang of ['en', 'uk'] as const) assert.ok(messagesFor(lang).path.stage[id], id);
	}
	assert.equal(new Set(all.map((each) => plain(shown(each)))).size, all.length);
});

test('a sentence is whole: punctuation, and words that do not belong', () => {
	for (const each of all) {
		assert.match(shown(each), /^[А-ЯІЇЄҐ].*[.?]$/u, each.uk);
		assert.match(each.en, /[.?]$/, each.en);
		assert.doesNotMatch(shown(each), /[_|]/);
		assert.ok(each.extra.length >= 1 && each.extra.length <= 2, each.uk);
		const right = wordsOf(each).map(same);
		for (const word of each.extra) assert.ok(!right.includes(same(word)), `${each.uk}: ${word} belongs`);
		// Every way it may be put has the same words
		for (const other of each.also) {
			assert.deepEqual(other.replaceAll(' | ', ' ').replaceAll('_', ' ').split(' ').map(same).sort(), [...right].sort(), other);
		}
	}
});

test('a word is written small on its tile, but for a name', () => {
	assert.deepEqual(wordsOf(find('Він приї')), ['він', 'приї́хав', 'із', 'Ки́єва']);
	for (const each of all) {
		const tiles = tilesOf(each, seededRandom(each.uk));
		assert.equal(tiles.length, wordsOf(each).length + each.extra.length);
		assert.notDeepEqual(tiles.slice(0, wordsOf(each).length), wordsOf(each));
	}
});

test('the usual order is right, and so is any that keeps what belongs together', () => {
	for (const each of all) {
		assert.equal(judge(each, wordsOf(each)), 'usual', each.uk);
		for (const other of each.also) assert.equal(judge(each, other.replaceAll(' | ', ' ').replaceAll('_', ' ').split(' ')), 'also', other);
	}
	const city = find('Я живу');
	const say = (sentence: BuildSentence, text: string) => judge(sentence, text.split(' '));
	assert.equal(say(city, 'в місті я живу'), 'also');
	assert.equal(say(city, 'живу я в місті'), 'also');
	assert.equal(say(city, 'в я живу місті'), 'order');
	assert.equal(say(city, 'я живу в місто'), 'words');
	assert.equal(say(city, 'я живу місті'), 'words');
	assert.equal(say(city, 'я живу в місті місто'), 'words');
	const where = find('Де ти');
	assert.equal(say(where, 'де живеш ти'), 'also');
	assert.equal(say(where, 'ти живеш де'), 'order');
	const rain = find('Якщо');
	assert.equal(say(rain, 'ми будемо вдома якщо піде дощ'), 'also');
	assert.equal(say(rain, 'якщо ми будемо вдома піде дощ'), 'order');
	assert.ok(isRight('also') && isRight('usual') && !isRight('order') && !isRight('words'));
});

test('typed: capitals, stops, the apostrophe and у or в are not mistakes', () => {
	const coffee = find('Я п’ю');
	assert.equal(judge(coffee, typedWords("я п'ю каву удома")), 'usual');
	assert.equal(judge(find('Я живу'), typedWords('Я живу у місті!')), 'usual');
	assert.equal(judge(find('Два квитки'), typedWords('Будь ласка, два квитки до Львова.')), 'also');
	assert.equal(judge(find('Він не прийшов'.replace('прийшов', 'прийшо́в')), typedWords('Він не прийшов, тому що захворів.')), 'usual');
	assert.equal(judge(find('Якби́'), typedWords('Якби я мав час, я прийшов би')), 'also');
	assert.equal(judge(find('Якби́'), typedWords('Якби я мав час, я прийшов б')), 'order');
	assert.equal(judge(coffee, typedWords('я пю каву вдома')), 'words');
	assert.deepEqual(typedWords('  Так — це я.  '), ['Так', 'це', 'я']);
});

test('what does not belong is told apart', () => {
	assert.deepEqual(strangers(find('Я живу'), ['я', 'живу́', 'в', 'мі́сто']), [false, false, false, true]);
	assert.deepEqual(strangers(find('Я живу'), ['я', 'я']), [false, true]);
});

test('every word of the sentences and the texts is stressed as the dictionary has it', { skip: !existsSync('nebokrai.db') && 'no nebokrai.db' }, async () => {
	const db = openLocal('nebokrai.db');
	const vowels = (word: string) => (word.match(/[аеєиіїоуюя]/gi) ?? []).length;
	const bare = (text: string) => (vowels(text) === 1 ? text.replaceAll(STRESS, '') : text).replaceAll("'", '’');
	const wrong: string[] = [];
	const missing: string[] = [];
	const text = [...all.flatMap((each) => [...wordsOf(each), ...each.extra]), ...SET_IDS.flatMap((id) => CHECK_TEXTS[id].uk.replace(/[«».,!?:—]/g, ' ').split(/\s+/).filter(Boolean))];
	for (const word of new Set(text)) {
		if (vowels(word) > 1) assert.equal([...word].filter((c) => c === STRESS).length, 1, `${word} has no stress, or two`);
		const rows = await db.all<{ form: string }>(
			'SELECT form FROM forms WHERE plain = ? UNION SELECT headword AS form FROM entries WHERE word IN (?, ?)', [plain(word), plain(word), word.replaceAll(STRESS, '')]
		);
		if (!rows.length) missing.push(word);
		else if (!rows.some((row) => bare(row.form.toLowerCase()) === bare(word.toLowerCase()))) wrong.push(`${word} (${rows.map((row) => row.form)})`);
	}
	assert.deepEqual(wrong, []);
	assert.ok(missing.length < 40, missing.join(' '));
	console.log('not in the dictionary:', missing.join(' '));
});

test('other right words are right when typed, and said to be so', () => {
	const typed = (start: string, text: string) => judge(find(start), typedWords(text));
	assert.equal(typed('Кни́жка', 'Книга на столі.'), 'way');
	assert.equal(typed('Ми йдемо́', 'Ми йдемо до парку'), 'way');
	assert.equal(typed('Я чека́ю', 'Я чекаю автобуса'), 'way');
	assert.equal(typed('Якщо́', 'Якщо буде дощ, ми будемо вдома.'), 'way');
	assert.equal(typed('Якби́', 'Якби в мене був час, я прийшов би'), 'way');
	assert.equal(typed('Якби́', 'Якби в мене був час, я прийшов б'), 'words');
	assert.equal(typed('Пі́сля', 'Після роботи ми зустрілись біля театру'), 'usual');
	assert.equal(typed('Якщо́', 'Якщо піде дощ, то будемо вдома'), 'way');
	assert.equal(typed('Мій брат', 'Мого брата цікавить історія'), 'way');
	assert.equal(typed('Мій брат', 'Історія мого брата цікавить'), 'words');
	// я, ти, ми and ви may be left out where the verb shows them, and only there
	assert.equal(typed('Я живу́', 'Живу в місті'), 'way');
	assert.equal(typed('Чому́', 'Чому не спиш?'), 'way');
	assert.equal(typed('Сього́дні', 'Сьогодні не працюю'), 'way');
	assert.equal(typed('Ви мо́жете', 'Чи можете говорити повільніше?'), 'way');
	assert.equal(typed('Він іде́', 'Іде до школи'), 'words');
	assert.equal(typed('Жі́нка', 'Жінка, яку зустріли, працює в лікарні'), 'words');
	assert.equal(typed('Я живу́', 'Живеш в місті'), 'words');
	// Near them, and wrong
	assert.equal(typed('Кни́жка', 'Книга на стіл'), 'words');
	assert.equal(typed('Він приї́хав', 'Він приїхав від Києва'), 'words');
	assert.equal(typed('У нас', 'У нас немає хліб'), 'words');
	assert.ok(isRight('way'));
	for (const each of all) {
		for (const way of each.ways ?? []) {
			const words = way.replaceAll(' | ', ' ').replaceAll('_', ' ').split(' ').map((word) => word.split('/'));
			assert.ok(words.flat().every((word) => /^[а-яіїєґ’-]+$/iu.test(word)), way);
			// Each word that may stand in a place, with the first of the others
			words.forEach((options, at) => {
				for (const option of options) {
					const said = words.map((other, i) => (i === at ? option : other[0]));
					assert.ok(isRight(judge(each, said)), said.join(' '));
				}
			});
		}
	}
	// Every list belongs to a sentence that is there: a sentence reworded would lose its own without a word
	assert.deepEqual(Object.keys(WAYS).filter((uk) => !all.some((each) => each.uk === uk)), []);
});
