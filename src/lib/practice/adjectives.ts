// The rules of the adjectives' lesson (/grammar/adjectives) and their
// sentences, for agreement.ts to ask: the noun decides the ending, новий
// телефон, нова книга, нове авто, нові книги.
//
// Three rules: the hard adjectives in -ий, which are most of them; the soft
// ones in -ій; and the accusative, the first case a learner needs an adjective
// in (Я читаю нову книгу). The 2024 State Standard has all three at A1. The
// other cases are named on the lesson's page as still to learn.
//
// Kept out: питання and життя, the same in the plural. Out of the accusative: the plural, which is the nominative's or the
// genitive's by whether it lives, and собаку, a masculine
// noun with a feminine's endings.
import type { AgreementRule } from './agreement.ts';

const HARD = ['ий', 'а', 'е', 'і'];
const SOFT = ['ій', 'я', 'є', 'і'];
const ACCUSATIVE = ['ий', 'ого', 'у', 'е'];

const base = (word: string) => word.slice(0, -2);

/** нови́й: нова́, with the stress on the ending; ціка́вий: ціка́ва, without. */
const withEndings = (endings: readonly string[]) => (headword: string): string[] => {
	const stressed = /и́й$/.test(headword);
	const stem = headword.replace(/и́?й$|ій$/, '');
	return endings.map((ending) => stem + (stressed ? ending.replace(/^[иаоуеі]/, '$&́') : ending));
};

const NOUNS = ['телефон', 'книга', 'місто', 'книги'];
const byNoun = (endings: readonly string[]) => endings.map((ending, form) => ({ who: NOUNS[form], ending, form }));

export const ADJECTIVES: Readonly<Record<string, AgreementRule>> = {
	'adj-hard': {
		pos: 'adj',
		rows: byNoun(HARD),
		shown: 'новий',
		forms: withEndings(HARD),
		stem: base,
		mistaken: (word) => ['я', 'є', 'ая', 'ое'].map((ending) => base(word) + ending),
		sentences: [
			['Це [новий] {телефон}.', 'This is a new phone.', 'нови́й'],
			['Це [нова] {книга}.', 'This is a new book.', 'нови́й'],
			['У нас [великий] {стіл}.', 'We have a big table.', 'вели́кий'],
			['{Чай} [гарячий].', 'The tea is hot.', 'гаря́чий'],
			['Це [цікавий] {фільм}.', 'This is an interesting film.', 'ціка́вий'],
			['Мій {тато} [високий].', 'My dad is tall.', 'висо́кий'],
			['Це [старий] {будинок}.', 'This is an old building.', 'стари́й'],
			['У мене [маленька] {кухня}.', 'I have a small kitchen.', 'мале́нький'],
			['{Вода} [холодна].', 'The water is cold.', 'холо́дний'],
			['У нас [велика] {родина}.', 'We have a big family.', 'вели́кий'],
			['Ця {сумка} [дорога].', 'This bag is expensive.', 'дороги́й'],
			['Це [старе] {місто}.', 'This is an old city.', 'стари́й'],
			['Яке [гарне] {озеро}!', 'What a beautiful lake!', 'га́рний'],
			['{Море} [тепле].', 'The sea is warm.', 'те́плий'],
			['У неї [червоне] {пальто}.', 'She has a red coat.', 'черво́ний'],
			['Це [смачне] {яблуко}.', 'This is a tasty apple.', 'смачни́й'],
			['Це [цікаві] {люди}.', 'These are interesting people.', 'ціка́вий'],
			['Тут [високі] {будинки}.', 'There are tall buildings here.', 'висо́кий'],
			['Які [гарні] {квіти}!', 'What beautiful flowers!', 'га́рний'],
			['Ці {яблука} [смачні].', 'These apples are tasty.', 'смачни́й'],
			['У мене [нові] {черевики}.', 'I have new shoes.', 'нови́й']
		]
	},
	'adj-soft': {
		pos: 'adj',
		rows: byNoun(SOFT),
		shown: 'синій',
		forms: withEndings(SOFT),
		stem: base,
		mistaken: (word) => ['ий', 'а', 'е', 'яя', 'ее'].map((ending) => base(word) + ending),
		sentences: [
			['У мене [синій] {рюкзак}.', 'I have a blue backpack.', 'си́ній'],
			['Це [остання] {сторінка}.', 'This is the last page.', 'оста́нній'],
			['Це [останній] {автобус}.', 'This is the last bus.', 'оста́нній'],
			['Він мій [давній] {друг}.', 'He’s an old friend of mine.', 'да́вній'],
			['Це [домашній] {хліб}.', 'This is homemade bread.', 'дома́шній'],
			['Він [справжній] {друг}.', 'He’s a true friend.', 'спра́вжній'],
			['У неї [синя] {сукня}.', 'She has a blue dress.', 'си́ній'],
			['Це [домашня] {їжа}.', 'This is home-cooked food.', 'дома́шній'],
			['Це [справжня] {кава}.', 'This is real coffee.', 'спра́вжній'],
			['Це [вечірня] {сукня}.', 'This is an evening dress.', 'вечі́рній'],
			['Сьогодні {небо} [синє].', 'The sky is blue today.', 'си́ній'],
			['Це [останнє] {місце}.', 'This is the last seat.', 'оста́нній'],
			['Це [домашнє] {вино}.', 'This is homemade wine.', 'дома́шній'],
			['Це [справжнє] {золото}.', 'This is real gold.', 'спра́вжній'],
			['Яке гарне [вечірнє] {місто}!', 'How beautiful the city is in the evening!', 'вечі́рній'],
			['У нього [сині] {очі}.', 'He has blue eyes.', 'си́ній'],
			['Це [справжні] {гроші}.', 'This is real money.', 'спра́вжній'],
			['Це [останні] {новини}.', 'This is the latest news.', 'оста́нній'],
			['Скоро [літні] {канікули}.', 'The summer holidays are coming soon.', 'лі́тній'],
			['Ми [давні] {друзі}.', 'We’re old friends.', 'да́вній']
		]
	},
	'adj-acc': {
		pos: 'adj',
		rows: ACCUSATIVE.map((ending, form) => ({ who: ['телефон', 'друга', 'книгу', 'місто'][form], ending, form })),
		shown: 'новий',
		forms: withEndings(ACCUSATIVE),
		stem: base,
		mistaken: (word) => ['ую', 'ю', 'его', 'аго'].map((ending) => base(word) + ending),
		sentences: [
			['Я читаю [нову] {книгу}.', 'I’m reading a new book.', 'нови́й'],
			['Вона годує [маленького] {кота}.', 'She’s feeding a small cat.', 'мале́нький'],
			['Я маю [новий] {телефон}.', 'I have a new phone.', 'нови́й'],
			['Я п’ю [гарячий] {чай}.', 'I’m drinking hot tea.', 'гаря́чий'],
			['Ми дивимося [цікавий] {фільм}.', 'We’re watching an interesting film.', 'ціка́вий'],
			['Він має [старий] {велосипед}.', 'He has an old bicycle.', 'стари́й'],
			['Вона купує [великий] {стіл}.', 'She’s buying a big table.', 'вели́кий'],
			['Я чекаю на [старого] {друга}.', 'I’m waiting for an old friend.', 'стари́й'],
			['Ми маємо [нового] {вчителя}.', 'We have a new teacher.', 'нови́й'],
			['Я знаю [цікавого] {письменника}.', 'I know an interesting writer.', 'ціка́вий'],
			['Я бачу [високого] {чоловіка}.', 'I see a tall man.', 'висо́кий'],
			['Ми їмо [смачну] {рибу}.', 'We’re eating tasty fish.', 'смачни́й'],
			['Він п’є [холодну] {воду}.', 'He’s drinking cold water.', 'холо́дний'],
			['Вона має [червону] {сумку}.', 'She has a red bag.', 'черво́ний'],
			['Я бачу [гарну] {дівчину}.', 'I see a beautiful girl.', 'га́рний'],
			['Я їм [смачне] {яблуко}.', 'I’m eating a tasty apple.', 'смачни́й'],
			['Він відчиняє [велике] {вікно}.', 'He’s opening the big window.', 'вели́кий'],
			['Вона має [червоне] {пальто}.', 'She has a red coat.', 'черво́ний'],
			['Я п’ю [холодне] {молоко}.', 'I’m drinking cold milk.', 'холо́дний'],
			['Ми бачимо [гарне] {озеро}.', 'We see a beautiful lake.', 'га́рний']
		]
	}
};
