// The rules of the lesson on what one eats, reads and sees
// (/grammar/objects) and their sentences, for agreement.ts to ask: Я п’ю каву.
// Я бачу брата.
//
// Two rules: a thing (каву, пісню, and чай and молоко, which stay as they are)
// and a living being (брата, вчителя, сестру, бабусю). It is the first use of
// the accusative, with no preposition. The accusative's page used to send the
// reader to "who does what to whom" (roles.ts), where собаку бачить кіт is read
// and nothing of the learner's own is said.
//
// What the sources say (looked up 2026-12-22): the accusative of what is acted
// on is at A1 in the 2024 State Standard; Dobra Forma teaches things first (5.1)
// and living beings later (8.1), and says to look for one change, -а and -я,
// as the rest stay the same. Half the things here stay the same, so that
// putting -у on everything does not pay.
//
// What is offered beside the answer is never right in the sentence too. So
// not пісні (we may sing songs), not чаю (some tea) nor листа, which many say
// for лист; and the English says one thing.
import { byWord, eitherV, type AgreementRule } from './agreement.ts';

const things = byWord({
	'ка́ва': [0, 'ка́в|у', 'ка́ва ка́ві ка́вою'],
	'ри́ба': [0, 'ри́б|у', 'ри́ба ри́бі ри́бою'],
	'кни́га': [0, 'кни́г|у', 'кни́га кни́зі кни́гою'],
	'робо́та': [0, 'робо́т|у', 'робо́та робо́ті робо́тою'],
	'маши́на': [0, 'маши́н|у', 'маши́на маши́ні маши́ною'],
	'пі́сня': [1, 'пі́сн|ю', 'пі́сня пі́снею пісня́ми'],
	'су́кня': [1, 'су́кн|ю', 'су́кня су́кнею су́княми'],
	'істо́рія': [1, 'істо́рі|ю', 'істо́рія істо́рією істо́ріями'],
	'стаття́': [1, 'статт|ю́', 'стаття́ статте́ю стаття́ми'],
	'ди́ня': [1, 'ди́н|ю', 'ди́ня ди́нею ди́нями'],
	'чай': [2, 'чай|', 'ча́єві ча́єм чая́ми'],
	'фільм': [2, 'фільм|', 'фі́льмові фі́льмом фі́льмі'],
	'суп': [2, 'суп|', 'су́пові су́пом су́пі'],
	'телефо́н': [2, 'телефо́н|', 'телефо́нові телефо́ном телефо́ні'],
	'журна́л': [2, 'журна́л|', 'журна́лові журна́лом журна́лі'],
	'молоко́': [3, 'молоко́|', 'молоку́ молоко́м молоці́'],
	'мо́ре': [3, 'мо́ре|', 'мо́рю мо́рем мо́рі'],
	'вікно́': [3, 'вікно́|', 'вікну́ вікно́м вікні́'],
	'я́блуко': [3, 'я́блуко|', 'я́блуку я́блуком я́блукові'],
	'сло́во': [3, 'сло́во|', 'сло́ву сло́вом сло́ві']
});

const living = byWord({
	'брат': [0, 'бра́т|а', 'брат бра́тові бра́том'],
	'син': [0, 'си́н|а', 'син си́нові си́ном'],
	'кіт': [0, 'кот|а́', 'кіт кото́ві кото́м'],
	'студе́нт': [0, 'студе́нт|а', 'студе́нт студе́нтові студе́нтом'],
	'сусі́д': [0, 'сусі́д|а', 'сусі́д сусі́дові сусі́дом'],
	'вчи́тель': [1, 'вчи́тел|я', 'вчи́тель вчи́телеві вчи́телем'],
	'лі́кар': [1, 'лі́кар|я', 'лі́кар лі́кареві лі́карем'],
	'воді́й': [1, 'воді|я́', 'воді́й водію́ водіє́м'],
	'діду́сь': [1, 'дідус|я́', 'діду́сь дідусе́ві дідусе́м'],
	'хло́пець': [1, 'хло́пц|я', 'хло́пець хло́пцеві хло́пцем'],
	'сестра́': [2, 'сестр|у́', 'сестра́ сестрі́ сестро́ю'],
	'ма́ма': [2, 'ма́м|у', 'ма́ма ма́мі ма́мою'],
	'по́друга': [2, 'по́друг|у', 'по́друга по́друзі по́другою'],
	'дружи́на': [2, 'дружи́н|у', 'дружи́на дружи́ні дружи́ною'],
	'кі́шка': [2, 'кі́шк|у', 'кі́шка кі́шці кі́шкою'],
	'бабу́ся': [3, 'бабу́с|ю', 'бабу́ся бабу́сі бабу́сею'],
	'ня́ня': [3, 'ня́н|ю', 'ня́ня ня́ні ня́нею'],
	'учени́ця': [3, 'учени́ц|ю', 'учени́ця учени́ці учени́цею'],
	'племі́нниця': [3, 'племі́нниц|ю', 'племі́нниця племі́нниці племі́нницею'],
	'мату́ся': [3, 'мату́с|ю', 'мату́ся мату́сі мату́сею']
});

/** каваю, пісню for пісня's у: another ending on the noun as it stands, or on its stem. */
const mistaken = (stem: (word: string) => string) => (word: string) =>
	[word, stem(word)].flatMap((each) => ['у', 'ю', 'а', 'я', 'ого'].map((ending) => each + ending));

export const OBJECTS: Readonly<Record<string, AgreementRule>> = {
	'object-thing': {
		pos: 'noun',
		...things,
		rows: [
			{ who: 'кава', stem: 'кав', ending: 'у', form: 0 },
			{ who: 'пісня', stem: 'пісн', ending: 'ю', form: 0 },
			{ who: 'чай', stem: 'чай', ending: '', form: 0 },
			{ who: 'молоко', stem: 'молоко', ending: '', form: 0 }
		],
		shown: 'що?',
		mistaken: mistaken(things.stem),
		sentences: [
			['Я {п’ю} [каву].', 'I’m drinking coffee.', 'ка́ва'],
			['Мама {купує} [рибу].', 'Mum is buying fish.', 'ри́ба'],
			['Вона {читає} [книгу].', 'She’s reading a book.', 'кни́га'],
			['Брат {шукає} [роботу].', 'My brother is looking for a job.', 'робо́та'],
			['Тато {миє} [машину].', 'Dad is washing the car.', 'маши́на'],
			['Ми {співаємо} [пісню].', 'We’re singing a song.', 'пі́сня'],
			['Я {купую} [сукню].', 'I’m buying a dress.', 'су́кня'],
			['Дідусь {розповідає} [історію].', 'Grandpa is telling a story.', 'істо́рія'],
			['Він {читає} [статтю].', 'He’s reading an article.', 'стаття́'],
			['Ми {їмо} [диню].', 'We’re eating a melon.', 'ди́ня'],
			['Я {люблю} [чай].', 'I love tea.', 'чай'],
			['Ми {дивимося} [фільм].', 'We’re watching a film.', 'фільм'],
			['Бабуся {варить} [суп].', 'Grandma is making soup.', 'суп'],
			['Вона {шукає} [телефон].', 'She’s looking for her phone.', 'телефо́н'],
			['Він {читає} [журнал].', 'He’s reading a magazine.', 'журна́л'],
			['Діти {люблять} [молоко].', 'The children love milk.', 'молоко́'],
			['Я {бачу} [море].', 'I can see the sea.', 'мо́ре'],
			['Він {миє} [вікно].', 'He’s washing the window.', 'вікно́'],
			['Дитина {їсть} [яблуко].', 'The child is eating an apple.', 'я́блуко'],
			['Вона {пише} [слово].', 'She’s writing a word.', 'сло́во']
		]
	},
	'object-living': {
		pos: 'noun',
		...living,
		also: eitherV,
		rows: [
			{ who: 'брат', stem: 'брат', ending: 'а', form: 0 },
			{ who: 'вчитель', stem: 'вчител', ending: 'я', form: 0 },
			{ who: 'сестра', stem: 'сестр', ending: 'у', form: 0 },
			{ who: 'бабуся', stem: 'бабус', ending: 'ю', form: 0 }
		],
		shown: 'кого?',
		mistaken: mistaken(living.stem),
		sentences: [
			['Я {бачу} [брата].', 'I can see my brother.', 'брат'],
			['Він {любить} [сина].', 'He loves his son.', 'син'],
			['Вона {кличе} [кота].', 'She’s calling the cat.', 'кіт'],
			['Ми {знаємо} цього [студента].', 'We know this student.', 'студе́нт'],
			['Я {чую} [сусіда].', 'I can hear the neighbour.', 'сусі́д'],
			['Ми {слухаємо} [вчителя].', 'We’re listening to the teacher.', 'вчи́тель'],
			['Ми {шукаємо} [лікаря].', 'We’re looking for a doctor.', 'лі́кар'],
			['Я {бачу} [водія].', 'I can see the driver.', 'воді́й'],
			['Онучка {любить} [дідуся].', 'The granddaughter loves her grandpa.', 'діду́сь'],
			['Ти {знаєш} того [хлопця]?', 'Do you know that boy?', 'хло́пець'],
			['Я {люблю} [сестру].', 'I love my sister.', 'сестра́'],
			['Дитина {кличе} [маму].', 'The child is calling for Mum.', 'ма́ма'],
			['Вона {запрошує} [подругу].', 'She’s inviting her friend.', 'по́друга'],
			['Він {любить} [дружину].', 'He loves his wife.', 'дружи́на'],
			['Хлопчик {годує} [кішку].', 'The boy is feeding the cat.', 'кі́шка'],
			['Ми {любимо} [бабусю].', 'We love Grandma.', 'бабу́ся'],
			['Батьки {шукають} [няню].', 'The parents are looking for a nanny.', 'ня́ня'],
			['Учитель {хвалить} [ученицю].', 'The teacher is praising his pupil.', 'учени́ця'],
			['Тітка {зустрічає} [племінницю].', 'The aunt is meeting her niece.', 'племі́нниця'],
			['Донька {обіймає} [матусю].', 'The daughter is hugging her mummy.', 'мату́ся']
		]
	}
};
