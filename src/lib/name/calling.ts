// The form of a first name used to call someone or greet them, the vocative:
// Окса́на is Окса́но! and Джон is Джо́не!
//
// The endings are those of the Ukrainian orthography of 2019, § 87 and its
// neighbours. A name that ends in a way Ukrainian names do not (Га́ррі, Анто́ніо),
// and a woman's name that ends in a hard consonant (Кармен, Елі́забет), stays
// as it is.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

export type Gender = 'm' | 'f';

const STRESS = '\u0301';
const VOWELS = /[аеєиіїоуюя]/gi;
const plain = (name: string) => name.replaceAll(STRESS, '');

/** Called in a way no ending tells: a vowel or the stress moves, or two forms are both right. */
const OWN: Readonly<Record<string, readonly string[]>> = {
	Петро: ['Пе́тре'], Павло: ['Па́вле'], Дмитро: ['Дми́тре'], Хома: ['Хо́мо'], Ілля: ['І́лле'],
	Яків: ['Я́кове'], Федір: ['Фе́доре'], Сидір: ['Си́доре'], Антін: ['Анто́не'], Прокіп: ['Проко́пе'], Тиміш: ['Тимо́ше'],
	Григір: ['Гри́горе'], Нестір: ['Не́сторе'], Нечипір: ['Нечи́поре'], Прохір: ['Про́хоре'], Тихін: ['Ти́хоне'],
	Олег: ['Оле́же', 'Оле́гу'], Ігор: ['І́горю'], Цезар: ['Це́зарю'], Любов: ['Любо́ве'], Руф: ['Ру́фе', 'Руф'], Ніколя: ['Ніколя́'], Айша: ['Айше'], Рая: ['Ра́ю'], Тая: ['Та́ю']
};

/** Ukrainian men's names in -о, which change. Foreign ones do not: Анто́ніо, Пе́дро, Франче́ско. */
const UKRAINIAN_O = /(?:йло|ило|вло)$/;
const FOND_O = /[^с]ко$/;

/**
 * How to call the bearer of a name written in Ukrainian, the usual form first;
 * the name itself where it does not change. The stress is kept if it is
 * marked. A name of one syllable has no mark, and gets one with its second: Джо́не.
 */
export function call(name: string, gender: Gender): readonly string[] {
	const forms = formsOf(name, gender);
	if (name.match(VOWELS)?.length !== 1) return forms;
	return forms.map((form) => (form.match(VOWELS)!.length > 1 && !form.includes(STRESS) ? form.replace(/[аеєиіїоуюя]/i, `$&${STRESS}`) : form));
}

function formsOf(name: string, gender: Gender): readonly string[] {
	// Both halves of a double name change: Анно-Маріє, Жане-Полю
	if (name.includes('-')) return [name.split('-').map((part) => call(part, gender)[0]).join('-')];
	const bare = plain(name);
	// The Italian Marco, which the stress alone tells from Марко́
	if (name === 'Ма́рко') return [name];
	const own = OWN[bare];
	if (own) return name.includes(STRESS) ? own : own.map(plain);
	/** The name with `end` in place of its last letter, which hands its stress on. */
	const swap = (end: string) => [name.replace(/.\u0301?$/u, (last) => end + (last.endsWith(STRESS) ? STRESS : ''))];

	// Джо́шуа, Франсуа́
	if (/[аеєиіїоуюя]а$/i.test(bare)) return [name];
	if (/а$/.test(bare)) return swap('о');
	if (/[аеєиіїоуюяй'’ь]я$/i.test(bare)) return swap('є');
	// After a consonant they are short, fond names nearly always: Га́лю, О́лю, Ва́ню
	if (/я$/.test(bare)) return swap('ю');
	// Ізабе́ль: the orthography declines it, and it is also left alone
	if (gender === 'f') return /ль$/.test(bare) ? [...swap('е'), name] : [name];
	if (/ьо$/.test(bare)) return [name.replace(/ьо$/, 'ю')];
	if (UKRAINIAN_O.test(bare)) return swap('е');
	if (FOND_O.test(bare)) return swap('у');
	if (/[ьй]$/.test(bare)) return swap('ю');
	if (/[гґкхшч]$/.test(bare)) return [`${name}у`];
	if (/[бвджзлмнпрстфцщ]$/.test(bare)) return [`${name}е`];
	return [name];
}
