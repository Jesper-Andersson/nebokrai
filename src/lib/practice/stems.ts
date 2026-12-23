// The rules of the lesson on verbs with a stem of their own
// (/grammar/verb-stems) and their sentences, for agreement.ts to ask: я пишу,
// ти живеш.
//
// Two rules: писати and its like, whose last consonant changes in every person
// (пиш-, каж-, мож-); and жити, йти, їхати, брати and нести, whose stem has to
// be known. Both take -у, -еш, -е, -емо, -ете, -уть. The page on the present
// tense had neither, and its rule for -ати led to "писаю", which is another
// verb altogether; a tutor would have met it in the first lesson (review of
// December 2026).
//
// What the sources say (looked up 2026-12-22): Dobra Forma 21.3 teaches писати,
// казати and жити together and says that they are best memorised. The 2024 State
// Standard has могти, іти and їхати at A1 and казати at A2. So the verbs are
// few and common, and each is asked several times. That is a judgement.
//
// Kept out: пити (п’ю, п’єш), whose endings are the first set's, and їсти and
// дати, which follow no set.
import type { AgreementRule } from './agreement.ts';
import { PERSONS } from './intros.ts';
import { plain } from '../search/normalize.ts';

const ENDINGS = ['у', 'еш', 'е', 'емо', 'ете', 'уть'];
const rows = ENDINGS.map((ending, form) => ({ who: PERSONS[form], ending, form }));

/** Each verb's six forms, the first and the rest: the stress moves in some. */
const VERBS: Readonly<Record<string, readonly string[]>> = {
	'писа́ти': ['пишу́', 'пи́шеш', 'пи́ше', 'пи́шемо', 'пи́шете', 'пи́шуть'],
	'каза́ти': ['кажу́', 'ка́жеш', 'ка́же', 'ка́жемо', 'ка́жете', 'ка́жуть'],
	'могти́': ['мо́жу', 'мо́жеш', 'мо́же', 'мо́жемо', 'мо́жете', 'мо́жуть'],
	'хоті́ти': ['хо́чу', 'хо́чеш', 'хо́че', 'хо́чемо', 'хо́чете', 'хо́чуть'],
	'рі́зати': ['рі́жу', 'рі́жеш', 'рі́же', 'рі́жемо', 'рі́жете', 'рі́жуть'],
	'пла́кати': ['пла́чу', 'пла́чеш', 'пла́че', 'пла́чемо', 'пла́чете', 'пла́чуть'],
	'жи́ти': ['живу́', 'живе́ш', 'живе́', 'живемо́', 'живете́', 'живу́ть'],
	'йти': ['йду', 'йдеш', 'йде', 'йдемо́', 'йдете́', 'йдуть'],
	'ї́хати': ['ї́ду', 'ї́деш', 'ї́де', 'ї́демо', 'ї́дете', 'ї́дуть'],
	'бра́ти': ['беру́', 'бере́ш', 'бере́', 'беремо́', 'берете́', 'беру́ть'],
	'нести́': ['несу́', 'несе́ш', 'несе́', 'несемо́', 'несете́', 'несу́ть']
};
const STEM = new Map(Object.entries(VERBS).map(([headword, forms]) => [plain(headword), plain(forms[0]).slice(0, -1)]));
const stem = (word: string) => STEM.get(word) ?? '';

const FIRST = ['ю', 'єш', 'є', 'ємо', 'єте', 'ють'];
const SECOND = ['иш', 'ить', 'имо', 'ите'];
/** писаю, казаєш, хотю, and пишиш: the dictionary form's stem kept, or the other endings put on the right one. */
const mistaken = (word: string) => {
	const kept = word.replace(/ти$/, '');
	const cut = kept.replace(/[аи]$/, '');
	return [
		...FIRST.map((ending) => kept + ending),
		...[...ENDINGS, ...SECOND, 'ю'].map((ending) => cut + ending),
		...['ю', 'єш', 'є', ...SECOND, 'ють'].map((ending) => stem(word) + ending)
		// Not the right forms of нести, which keeps its stem, nor the short infinitive жить
	].filter((form) => form !== 'жить' && !right.has(form));
};

const right = new Set(Object.values(VERBS).flat().map(plain));

const shared = {
	pos: 'verb',
	rows,
	forms: (headword: string) => VERBS[headword],
	stem,
	// ми пишем beside ми пишемо; іду beside йду, which are one verb spelled by the sound before it
	also: (form: string) => {
		const short = form.endsWith('емо') ? [form, form.slice(0, -1)] : [form];
		return [...short, ...short.filter((each) => each.startsWith('йд')).map((each) => `і${each.slice(1)}`)].filter((each) => each !== form);
	},
	mistaken
} as const;

export const STEMS: Readonly<Record<string, AgreementRule>> = {
	'stem-pysaty': {
		...shared,
		shown: 'писати',
		sentences: [
			['{Я} [пишу] листа сестрі.', 'I’m writing a letter to my sister.', 'писа́ти'],
			['{Я} [хочу] спати.', 'I want to sleep.', 'хоті́ти'],
			['{Я} не [можу] знайти ключі.', 'I can’t find the keys.', 'могти́'],
			['{Я} завжди [кажу] правду.', 'I always tell the truth.', 'каза́ти'],
			['Що {ти} [пишеш]?', 'What are you writing?', 'писа́ти'],
			['Чому {ти} [плачеш]?', 'Why are you crying?', 'пла́кати'],
			['{Ти} [хочеш] їсти?', 'Are you hungry?', 'хоті́ти'],
			['Що {ти} [кажеш]?', 'What are you saying?', 'каза́ти'],
			['{Тато} [ріже] хліб.', 'Dad is cutting the bread.', 'рі́зати'],
			['{Дитина} голосно [плаче].', 'The child is crying loudly.', 'пла́кати'],
			['{Вона} [пише] книжку.', 'She’s writing a book.', 'писа́ти'],
			['{Ми} [хочемо] додому.', 'We want to go home.', 'хоті́ти'],
			['{Ми} [пишемо] диктант.', 'We’re writing a dictation.', 'писа́ти'],
			['{Ми} не [можемо] чекати.', 'We can’t wait.', 'могти́'],
			['{Ви} [можете] мені допомогти?', 'Can you help me?', 'могти́'],
			['Що {ви} [хочете] подивитися?', 'What do you want to watch?', 'хоті́ти'],
			['Кому {ви} [пишете]?', 'Who are you writing to?', 'писа́ти'],
			['{Діти} [хочуть] гратися.', 'The children want to play.', 'хоті́ти'],
			['{Люди} [кажуть], що він добрий лікар.', 'People say he’s a good doctor.', 'каза́ти'],
			['{Вони} [пишуть] українською.', 'They write in Ukrainian.', 'писа́ти']
		]
	},
	'stem-zhyty': {
		...shared,
		shown: 'жити',
		sentences: [
			['{Я} [живу] в Києві.', 'I live in Kyiv.', 'жи́ти'],
			['{Я} [йду] додому.', 'I’m going home.', 'йти'],
			['{Я} [їду] на роботу автобусом.', 'I’m going to work by bus.', 'ї́хати'],
			['{Я} [беру] парасольку.', 'I’m taking an umbrella.', 'бра́ти'],
			['Де {ти} [живеш]?', 'Where do you live?', 'жи́ти'],
			['Куди {ти} [йдеш]?', 'Where are you going?', 'йти'],
			['Коли {ти} [їдеш] до Львова?', 'When are you going to Lviv?', 'ї́хати'],
			['Що {ти} [береш] у дорогу?', 'What are you taking for the journey?', 'бра́ти'],
			['{Сестра} [живе] у Львові.', 'My sister lives in Lviv.', 'жи́ти'],
			['{Автобус} [їде] в центр.', 'The bus is going to the centre.', 'ї́хати'],
			['{Мама} [несе] важку сумку.', 'Mum is carrying a heavy bag.', 'нести́'],
			['{Ми} [живемо] разом.', 'We live together.', 'жи́ти'],
			['{Ми} [йдемо] в кіно.', 'We’re going to the cinema.', 'йти'],
			['{Ми} [їдемо] до моря.', 'We’re going to the seaside.', 'ї́хати'],
			['Де {ви} [живете]?', 'Where do you live?', 'жи́ти'],
			['Куди {ви} [йдете]?', 'Where are you going?', 'йти'],
			['Коли {ви} [їдете] додому?', 'When are you going home?', 'ї́хати'],
			['{Діти} [йдуть] до школи.', 'The children are going to school.', 'йти'],
			['{Батьки} [живуть] у селі.', 'My parents live in a village.', 'жи́ти'],
			['{Друзі} [несуть] подарунки.', 'Our friends are bringing presents.', 'нести́']
		]
	}
};
