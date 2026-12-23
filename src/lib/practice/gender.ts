// The rules of the lesson on the gender of nouns (/grammar/noun-gender) and
// their sentences, for agreement.ts to ask: Де книга? Ось вона. Скільки
// коштує ця сумка?
//
// Three rules: він, вона, воно and вони for a thing, by the ending of its noun;
// цей, ця, це and ці beside it; and the nouns whose ending does not tell (ніч,
// тато, ім’я). A noun's gender shows only in the words around it, so it is
// those that are asked for.
//
// What the research supports (looked up 2026-12-22): saying the rule and
// having the learner write the form. Forty English speakers new to Russian met
// adjectives that agree with their nouns. Those told the rule filled in 80% of
// the gaps right, those who had only read the sentences 12%, though both could
// tell a right sentence from a wrong one (Incidental Learning of Gender
// Agreement in L2, PMC5613073). It was Russian, and every noun's ending told
// its gender. The nouns whose ending hides it come last, on our own guess.
//
// The 2024 State Standard has the three genders and цей, ця, це at A1, and
// gender by groups of endings at A2.
//
// Kept out: sentences where це could stand for "this is" beside any noun (Чий
// це телефон? Чому це квитки такі дорогі?), собака, a noun of both genders, and дитина for a boy.
import type { AgreementRule } from './agreement.ts';

const NOUNS = ['телефон', 'книга', 'місто', 'книги'];
const THEY = ['він', 'вона', 'воно', 'вони'];

/** він, вона, воно, вони: words of their own, so each is all ending. */
const he = {
	pos: 'pron',
	shown: 'ось',
	forms: () => ['він', 'вона́', 'воно́', 'вони́'],
	stem: () => '',
	mistaken: () => ['вон', 'віна', 'вана', 'оно', 'они']
} as const;

export const GENDER: Readonly<Record<string, AgreementRule>> = {
	'gender-who': {
		...he,
		rows: THEY.map((ending, form) => ({ who: NOUNS[form], ending, form })),
		sentences: [
			['Де {телефон}? Ось [він].', 'Where’s the phone? Here it is.', 'він'],
			['{Чай} гарячий, але [він] смачний.', 'The tea is hot, but it tastes good.', 'він'],
			['Я люблю цей {парк}, бо [він] тихий.', 'I love this park because it’s quiet.', 'він'],
			['Де наш {автобус}? О, ось [він]!', 'Where’s our bus? Oh, here it is!', 'він'],
			['Це мій {паспорт}. Чому [він] на столі?', 'This is my passport. Why is it on the table?', 'він'],
			['Де {сумка}? Ось [вона].', 'Where’s the bag? Here it is.', 'він'],
			['{Кава} дорога, але [вона] дуже смачна.', 'The coffee is expensive, but it’s very good.', 'він'],
			['Мені подобається ця {сукня}, бо [вона] проста.', 'I like this dress because it’s simple.', 'він'],
			['Де {книга}? Може, [вона] на столі?', 'Where’s the book? Maybe it’s on the table?', 'він'],
			['Наша {кухня} маленька, але [вона] світла.', 'Our kitchen is small, but it’s bright.', 'він'],
			['Де {пальто}? Ось [воно].', 'Where’s the coat? Here it is.', 'він'],
			['{Яблуко} маленьке, але [воно] солодке.', 'The apple is small, but it’s sweet.', 'він'],
			['Я люблю це {місто}, бо [воно] гарне.', 'I love this city because it’s beautiful.', 'він'],
			['Де {молоко}? Може, [воно] в холодильнику?', 'Where’s the milk? Maybe it’s in the fridge?', 'він'],
			['Це {озеро} велике, але [воно] не глибоке.', 'This lake is big, but it isn’t deep.', 'він'],
			['Де {ключі}? Ось [вони].', 'Where are the keys? Here they are.', 'він'],
			['Ці {яблука} маленькі, але [вони] солодкі.', 'These apples are small, but they’re sweet.', 'він'],
			['Де {квитки}? Може, [вони] в сумці?', 'Where are the tickets? Maybe they’re in the bag?', 'він'],
			['Мені подобаються ці {фотографії}, бо [вони] старі.', 'I like these photos because they’re old.', 'він'],
			['Це мої {друзі}. Завтра [вони] їдуть додому.', 'These are my friends. They’re going home tomorrow.', 'він']
		]
	},
	'gender-this': {
		pos: 'det',
		rows: ['ей', 'я', 'е', 'і'].map((ending, form) => ({ who: NOUNS[form], ending, form })),
		shown: 'цей',
		forms: () => ['цей', 'ця', 'це', 'ці'],
		stem: () => 'ц',
		mistaken: () => ['ций', 'ціє', 'ца', 'цє', 'ци', 'цьой', 'цо'],
		sentences: [
			['Скільки коштує [цей] {торт}?', 'How much is this cake?', 'цей'],
			['Мені подобається [цей] {фільм}.', 'I like this film.', 'цей'],
			['Куди їде [цей] {автобус}?', 'Where does this bus go?', 'цей'],
			['Сьогодні [цей] {телефон} не працює.', 'This phone isn’t working today.', 'цей'],
			['Сьогодні [цей] {музей} зачинений.', 'This museum is closed today.', 'цей'],
			['Скільки коштує [ця] {сумка}?', 'How much is this bag?', 'цей'],
			['Мені подобається [ця] {пісня}.', 'I like this song.', 'цей'],
			['Куди веде [ця] {дорога}?', 'Where does this road go?', 'цей'],
			['Мені дуже подобається [ця] {сукня}.', 'I really like this dress.', 'цей'],
			['Сьогодні [ця] {аптека} зачинена.', 'This pharmacy is closed today.', 'цей'],
			['Скільки коштує [це] {вино}?', 'How much is this wine?', 'цей'],
			['Мені подобається [це] {місто}.', 'I like this city.', 'цей'],
			['Як називається [це] {село}?', 'What’s this village called?', 'цей'],
			['Чому [це] {пальто} таке дороге?', 'Why is this coat so expensive?', 'цей'],
			['Сьогодні [це] {кафе} зачинене.', 'This café is closed today.', 'цей'],
			['Скільки коштують [ці] {квіти}?', 'How much are these flowers?', 'цей'],
			['Мені подобаються [ці] {черевики}.', 'I like these shoes.', 'цей'],
			['Де ви купили [ці] {квитки}?', 'Where did you buy these tickets?', 'цей'],
			['Коли відчиняються [ці] {двері}?', 'When do these doors open?', 'цей'],
			['Куди йдуть [ці] {люди}?', 'Where are these people going?', 'цей']
		]
	},
	'gender-hidden': {
		...he,
		rows: THEY.map((ending, form) => ({ who: ['тато', 'ніч', 'ім’я', 'двері'][form], ending, form })),
		sentences: [
			['Де {тато}? Ось [він].', 'Where’s Dad? Here he is.', 'він'],
			['Це мій {дядько}. Тепер [він] живе в Одесі.', 'This is my uncle. He lives in Odesa now.', 'він'],
			['Мені подобається цей {день}, бо [він] сонячний.', 'I like this day because it’s sunny.', 'він'],
			['Де мій {олівець}? Може, [він] у сумці?', 'Where’s my pencil? Maybe it’s in the bag?', 'він'],
			['Це наш {учитель}. Сьогодні [він] у школі.', 'This is our teacher. He’s at school today.', 'він'],
			['Де {сіль}? Ось [вона].', 'Where’s the salt? Here it is.', 'він'],
			['Я люблю {осінь}, бо [вона] золота.', 'I love autumn because it’s golden.', 'він'],
			['Дитина не любить {ніч}, бо [вона] темна.', 'The child doesn’t like the night because it’s dark.', 'він'],
			['Наша {подорож} коротка, але [вона] цікава.', 'Our trip is short, but it’s interesting.', 'він'],
			['Ця {піч} стара, але [вона] добре гріє.', 'This stove is old, but it heats well.', 'він'],
			['Яке гарне {ім’я}! А [воно] українське?', 'What a lovely name! Is it Ukrainian?', 'він'],
			['Це {питання} просте, але [воно] важливе.', 'This question is simple, but it’s important.', 'він'],
			['Моє {життя} просте, але [воно] мені подобається.', 'My life is simple, but I like it.', 'він'],
			['У неї гарне {волосся}, і [воно] дуже довге.', 'She has beautiful hair, and it’s very long.', 'він'],
			['Де {кошеня}? Ось [воно].', 'Where’s the kitten? Here it is.', 'він'],
			['Де мої {окуляри}? Ось [вони].', 'Where are my glasses? Here they are.', 'він'],
			['Зачини {двері}, бо [вони] відчинені.', 'Close the door, because it’s open.', 'він'],
			['Де {гроші}? Може, [вони] в сумці?', 'Where’s the money? Maybe it’s in the bag?', 'він'],
			['Ці {штани} нові, але [вони] вже брудні.', 'These trousers are new, but they’re already dirty.', 'він'],
			['Де {ножиці}? Здається, [вони] на кухні.', 'Where are the scissors? I think they’re in the kitchen.', 'він']
		]
	}
};
