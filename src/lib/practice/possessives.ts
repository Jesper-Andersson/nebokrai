// The rules of the lesson on whose something is (/grammar/possessives) and
// their sentences, for agreement.ts to ask: мій телефон, моя сестра; його
// сестра, її брат.
//
// Four rules: мій and твій; наш and ваш; його or її, by who the owner is; and
// їхній. All in the nominative, as the learner has met no other case of them;
// the lesson's page says that they change like adjectives.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has мій,
// моя, моє, мої and їхні at A1, their other cases at A2 and чий at B1. Speakers
// of Italian and Spanish, whose "his" goes by the thing owned, say "her" for
// "his mother" in English more than Dutch speakers do, and mostly where the one
// owned is a person (Antón-Méndez 2011). Ukrainian has both kinds, моя by the
// thing and його by the owner, so his and her are asked beside someone of the
// other gender in most sentences. That study was of English and tested no
// exercise; the design is a guess.
//
// Kept out: свій (Він любить свою сестру), a lesson of its own, so no sentence
// has the owner as the subject of the verb that його belongs to; and їхній with
// собака, a noun of both genders. їх for їхній is right too, and is taken when
// typed.
import type { AgreementRule } from './agreement.ts';

const NOUNS = ['телефон', 'книга', 'місто', 'книги'];
const rows = (endings: readonly string[]) => endings.map((ending, form) => ({ who: NOUNS[form], ending, form }));

const MY = ['ій', 'оя', 'оє', 'ої'];
const OUR = ['ш', 'ша', 'ше', 'ші'];
const THEIR = ['ій', 'я', 'є', 'і'];

export const POSSESSIVES: Readonly<Record<string, AgreementRule>> = {
	'poss-my': {
		pos: 'pron',
		rows: rows(MY),
		shown: 'мій',
		// моя́, моє́, мої́, and мій with its one vowel
		forms: (headword) => MY.map((ending, i) => headword.slice(0, -2) + ending + (i ? '́' : '')),
		stem: (word) => word.slice(0, -2),
		mistaken: (word) => ['ий', 'оа', 'ое', 'оі', 'ая', 'ійа', 'ія', 'іє', 'ії'].map((ending) => word.slice(0, -2) + ending),
		sentences: [
			['Це [мій] {телефон}.', 'This is my phone.', 'мій'],
			['Це [моя] {сестра}.', 'This is my sister.', 'мій'],
			['Де [твій] {паспорт}?', 'Where’s your passport?', 'твій'],
			['Тут живе [мій] {брат}.', 'My brother lives here.', 'мій'],
			['Це [твій] {чай}?', 'Is this your tea?', 'твій'],
			['Ось [мій] {квиток}.', 'Here’s my ticket.', 'мій'],
			['Де [твоя] {сумка}?', 'Where’s your bag?', 'твій'],
			['Це [твоя] {кава}?', 'Is this your coffee?', 'твій'],
			['Ось [моя] {адреса}.', 'Here’s my address.', 'мій'],
			['Тут працює [моя] {мама}.', 'My mum works here.', 'мій'],
			['Це [моє] {місце}.', 'This is my seat.', 'мій'],
			['Як [твоє] {ім’я}?', 'What’s your name?', 'твій'],
			['Це [твоє] {яблуко}?', 'Is this your apple?', 'твій'],
			['Ось [моє] {вікно}.', 'Here’s my window.', 'мій'],
			['Це [моє] {місто}.', 'This is my city.', 'мій'],
			['Це [мої] {друзі}.', 'These are my friends.', 'мій'],
			['Де [твої] {ключі}?', 'Where are your keys?', 'твій'],
			['Ось [мої] {документи}.', 'Here are my documents.', 'мій'],
			['Це [твої] {окуляри}?', 'Are these your glasses?', 'твій'],
			['Тут живуть [мої] {батьки}.', 'My parents live here.', 'мій']
		]
	},
	'poss-our': {
		pos: 'pron',
		rows: rows(OUR),
		shown: 'наш',
		// на́ша, на́ше, на́ші
		forms: (headword) => OUR.map((ending, i) => headword.slice(0, -1) + (i ? '́' : '') + ending),
		stem: (word) => word.slice(0, -1),
		mistaken: (word) => ['шя', 'шє', 'шї', 'ший', 'ши', 'шо'].map((ending) => word.slice(0, -1) + ending),
		sentences: [
			['Це [наш] {будинок}.', 'This is our house.', 'наш'],
			['Де [ваша] {машина}?', 'Where’s your car?', 'ваш'],
			['Де [ваш] {багаж}?', 'Where’s your luggage?', 'ваш'],
			['Ось [наш] {автобус}.', 'Here’s our bus.', 'наш'],
			['Це [ваш] {син}?', 'Is this your son?', 'ваш'],
			['Це [наш] {кіт}.', 'This is our cat.', 'наш'],
			['Це [наша] {вулиця}.', 'This is our street.', 'наш'],
			['Ось [наша] {школа}.', 'Here’s our school.', 'наш'],
			['Це [ваша] {донька}?', 'Is this your daughter?', 'ваш'],
			['Яка [ваша] {адреса}?', 'What’s your address?', 'ваш'],
			['Це [наше] {місто}.', 'This is our city.', 'наш'],
			['Де [ваше] {село}?', 'Where’s your village?', 'ваш'],
			['Ось [наше] {вікно}.', 'Here’s our window.', 'наш'],
			['Це [ваше] {місце}?', 'Is this your seat?', 'ваш'],
			['Як [ваше] {ім’я}?', 'What’s your name?', 'ваш'],
			['Це [наші] {діти}.', 'These are our children.', 'наш'],
			['Де [ваші] {речі}?', 'Where are your things?', 'ваш'],
			['Ось [наші] {квитки}.', 'Here are our tickets.', 'наш'],
			['Це [ваші] {гроші}?', 'Is this your money?', 'ваш'],
			['Тут живуть [наші] {друзі}.', 'Our friends live here.', 'наш']
		]
	},
	'poss-his': {
		pos: 'pron',
		rows: [
			{ who: 'він', ending: 'його', form: 0 },
			{ who: 'вона', ending: 'її', form: 1 }
		],
		shown: 'чий?',
		// The words change for nothing: their's stand beside them to choose from
		forms: () => ['його́', 'її́', 'ї́хній', 'ї́хня'],
		stem: () => '',
		mistaken: () => ['єго', 'йога', 'ії', 'єї', 'йиї', 'їїй'],
		sentences: [
			['Це {Тарас}, а це [його] сестра.', 'This is Taras, and this is his sister.', 'він'],
			['Це {Оля}, а це [її] брат.', 'This is Olia, and this is her brother.', 'вона́'],
			['{Він} живе тут, а [його] мама в Києві.', 'He lives here, and his mum is in Kyiv.', 'він'],
			['{Андрій} шукає ключі. Це [його] ключі?', 'Andrii is looking for some keys. Are these his keys?', 'він'],
			['{Тато} вдома, але [його] машини немає.', 'Dad is at home, but his car isn’t here.', 'він'],
			['{Іван} тут, а де [його] дружина?', 'Ivan is here, but where’s his wife?', 'він'],
			['Я знаю {Марка} та [його] сестру.', 'I know Marko and his sister.', 'він'],
			['{Дідусь} спить, і [його] собака теж спить.', 'Grandpa is asleep, and his dog is asleep too.', 'він'],
			['{Син} у школі, але [його] сумка вдома.', 'My son is at school, but his bag is at home.', 'він'],
			['{Він} учитель, а [його] дружина — лікарка.', 'He’s a teacher, and his wife is a doctor.', 'він'],
			['Це {Петро} та [його] діти.', 'This is Petro and his children.', 'він'],
			['{Вона} живе тут, а [її] тато у Львові.', 'She lives here, and her dad is in Lviv.', 'вона́'],
			['{Ірина} тут, а де [її] чоловік?', 'Iryna is here, but where’s her husband?', 'вона́'],
			['Я знаю {Олену} та [її] брата.', 'I know Olena and her brother.', 'вона́'],
			['{Мама} вдома, але [її] телефон не працює.', 'Mum is at home, but her phone isn’t working.', 'вона́'],
			['{Бабуся} читає. Це [її] окуляри?', 'Grandma is reading. Are these her glasses?', 'вона́'],
			['{Донька} в школі, але [її] зошит удома.', 'My daughter is at school, but her notebook is at home.', 'вона́'],
			['{Вона} лікарка, а [її] чоловік — учитель.', 'She’s a doctor, and her husband is a teacher.', 'вона́'],
			['Це {Марія} та [її] діти.', 'This is Mariia and her children.', 'вона́'],
			['{Сестра} співає, а [її] син танцює.', 'My sister is singing, and her son is dancing.', 'вона́']
		]
	},
	'poss-their': {
		pos: 'pron',
		rows: rows(THEIR),
		shown: 'їхній',
		forms: (headword) => THEIR.map((ending) => headword.slice(0, -2) + ending),
		stem: (word) => word.slice(0, -2),
		also: () => ['їх'],
		mistaken: (word) => ['ий', 'а', 'е', 'и', 'йа', 'ї'].map((ending) => word.slice(0, -2) + ending),
		sentences: [
			['Це [їхній] {будинок}.', 'This is their house.', 'ї́хній'],
			['Це [їхня] {квартира}.', 'This is their flat.', 'ї́хній'],
			['Де [їхній] {автобус}?', 'Where’s their bus?', 'ї́хній'],
			['Ось [їхній] {номер}.', 'Here’s their hotel room.', 'ї́хній'],
			['Тут працює [їхній] {син}.', 'Their son works here.', 'ї́хній'],
			['Це [їхній] {кіт}.', 'This is their cat.', 'ї́хній'],
			['Де [їхня] {машина}?', 'Where’s their car?', 'ї́хній'],
			['Ось [їхня] {адреса}.', 'Here’s their address.', 'ї́хній'],
			['Тут працює [їхня] {донька}.', 'Their daughter works here.', 'ї́хній'],
			['Це [їхня] {кімната}.', 'This is their room.', 'ї́хній'],
			['Це [їхнє] {село}.', 'This is their village.', 'ї́хній'],
			['Де [їхнє] {місце}?', 'Where’s their seat?', 'ї́хній'],
			['Ось [їхнє] {вікно}.', 'Here’s their window.', 'ї́хній'],
			['Як [їхнє] {прізвище}?', 'What’s their surname?', 'ї́хній'],
			['Це [їхнє] {місто}.', 'This is their city.', 'ї́хній'],
			['Це [їхні] {діти}.', 'These are their children.', 'ї́хній'],
			['Де [їхні] {речі}?', 'Where are their things?', 'ї́хній'],
			['Ось [їхні] {квитки}.', 'Here are their tickets.', 'ї́хній'],
			['Тут живуть [їхні] {друзі}.', 'Their friends live here.', 'ї́хній'],
			['Це [їхні] {гроші}.', 'This is their money.', 'ї́хній']
		]
	}
};
