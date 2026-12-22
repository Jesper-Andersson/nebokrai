// The rules of the lesson on me, you and him in their cases
// (/grammar/pronouns) and their sentences, for agreement.ts to ask: Ти чуєш
// мене? Подзвони мені. У нього є машина. Ходи з нами!
//
// Four rules, by what stands before the pronoun: a verb that acts on someone
// (мене, його), a verb that gives or says to someone (мені, йому), у, для, до,
// без and their like (у мене, у нього, with the н-), and з and its like (мною,
// ним). The verb or the preposition stands in bold, as it decides the form.
//
// What the sources say (looked up 2026-12-22): the 2024 State Standard has
// мене, мені and the like for я, ти, ми and ви at A1, and він, вона, вони and
// the instrumental at A2. Dobra Forma takes them in this order too (13.1 to
// 15.1, though the dative last). The dative comes second here, as мені
// подобається is met in the first lessons.
//
// The stress moves back after a preposition: мене́, but у ме́не.
//
// Kept out: sentences where його, її or їх beside the noun would say his, her or
// their (Я дарую їй квіти, її квіти); the locative (на мені), seldom said; and воно, which has the forms
// of він.
import { byWord, type AgreementRule, type OwnForms } from './agreement.ts';

const HEADWORDS = ['я', 'ти', 'він', 'вона́', 'ми', 'ви', 'вони́'];

/** Seven pronouns in one case, each with three of its other forms to offer: its own, as it is the case that is asked. */
const pronouns = (shown: string, answers: readonly string[], others: readonly string[]) => {
	const words = Object.fromEntries(HEADWORDS.map((headword, row): [string, OwnForms] => [headword, [row, `|${answers[row]}`, others[row]]]));
	return {
		pos: 'pron',
		...byWord(words),
		rows: HEADWORDS.map((headword, row) => ({ who: headword.replace('́', ''), stem: '', ending: answers[row].replace('́', ''), form: 0 })),
		shown
	} as const;
};

/** What learners write for them, Russian's forms among them; the н- left out (у його) is a real form of the word already. */
const mistaken = () => ['меня', 'тебя', 'мене́', 'міне', 'мни', 'єго', 'йму', 'єму', 'єй', 'ніх', 'іх', 'іми', 'йими', 'мной', 'тобой', 'мню', 'єю'].map((form) => form.replace('́', ''));

export const PRONOUNS: Readonly<Record<string, AgreementRule>> = {
	'pronoun-whom': {
		...pronouns(
			'кого?',
			['мене́', 'тебе́', 'його́', 'її́', 'нас', 'вас', 'їх'],
			['я мені́ мно́ю', 'ти тобі́ тобо́ю', 'він йому́ ним', 'вона́ їй не́ю', 'ми нам на́ми', 'ви вам ва́ми', 'вони́ їм ни́ми']
		),
		mistaken,
		sentences: [
			['Ти {чуєш} [мене]?', 'Can you hear me?', 'я'],
			['Вони {знають} [мене].', 'They know me.', 'я'],
			['Мама {любить} [мене].', 'Mum loves me.', 'я'],
			['Я {люблю} [тебе].', 'I love you.', 'ти'],
			['Я {бачу} [тебе].', 'I can see you.', 'ти'],
			['Я добре {розумію} [тебе].', 'I understand you well.', 'ти'],
			['Це мій брат. Ти {знаєш} [його]?', 'This is my brother. Do you know him?', 'він'],
			['Де ключ? Я {шукаю} [його].', 'Where’s the key? I’m looking for it.', 'він'],
			['Це Тарас. Усі {люблять} [його].', 'This is Taras. Everyone loves him.', 'він'],
			['Це Оля. Ти {знаєш} [її]?', 'This is Olia. Do you know her?', 'вона́'],
			['Де сумка? Я {шукаю} [її].', 'Where’s the bag? I’m looking for it.', 'вона́'],
			['Гарна пісня! Я {люблю} [її].', 'What a lovely song! I love it.', 'вона́'],
			['Вони {бачать} [нас].', 'They can see us.', 'ми'],
			['Бабуся {любить} [нас].', 'Grandma loves us.', 'ми'],
			['Друзі {запрошують} [нас] у гості.', 'Our friends are inviting us over.', 'ми'],
			['Я добре {чую} [вас].', 'I can hear you well.', 'ви'],
			['Ми {знаємо} [вас].', 'We know you.', 'ви'],
			['Я {запрошую} [вас] на каву.', 'I’m inviting you for coffee.', 'ви'],
			['Де діти? Ти {бачиш} [їх]?', 'Where are the children? Can you see them?', 'вони́'],
			['Це мої друзі. Я {люблю} [їх].', 'These are my friends. I love them.', 'вони́'],
			['Де ключі? Я {шукаю} [їх].', 'Where are the keys? I’m looking for them.', 'вони́']
		]
	},
	'pronoun-to': {
		...pronouns(
			'кому?',
			['мені́', 'тобі́', 'йому́', 'їй', 'нам', 'вам', 'їм'],
			['я мене́ мно́ю', 'ти тебе́ тобо́ю', 'він його́ ним', 'вона́ її́ не́ю', 'ми нас на́ми', 'ви вас ва́ми', 'вони́ їх ни́ми']
		),
		mistaken,
		sentences: [
			['{Подзвони} [мені] завтра.', 'Call me tomorrow.', 'я'],
			['Брат {допомагає} [мені].', 'My brother is helping me.', 'я'],
			['Цей фільм [мені] {подобається}.', 'I like this film.', 'я'],
			['Я {вірю} [тобі].', 'I believe you.', 'ти'],
			['Я {напишу} [тобі] завтра.', 'I’ll write to you tomorrow.', 'ти'],
			['Чи [тобі] {подобається} це місто?', 'Do you like this city?', 'ти'],
			['Тато на роботі. {Подзвони} [йому]!', 'Dad’s at work. Call him!', 'він'],
			['{Скажи} [йому], де ми.', 'Tell him where we are.', 'він'],
			['Тато далеко. Я часто {пишу} [йому].', 'Dad is far away. I often write to him.', 'він'],
			['Бабуся не спить. {Подзвони} [їй]!', 'Grandma is awake. Call her!', 'вона́'],
			['Це Оля. Я {телефоную} [їй] щодня.', 'This is Olia. I call her every day.', 'вона́'],
			['Ти {віриш} [їй]?', 'Do you believe her?', 'вона́'],
			['Вони {допомагають} [нам].', 'They’re helping us.', 'ми'],
			['{Напиши} [нам]!', 'Write to us!', 'ми'],
			['Цей готель [нам] {подобається}.', 'We like this hotel.', 'ми'],
			['Я {дякую} [вам] за допомогу.', 'Thank you for your help.', 'ви'],
			['Чим я можу {допомогти} [вам]?', 'How can I help you?', 'ви'],
			['Ми {віримо} [вам].', 'We believe you.', 'ви'],
			['Діти втомилися. {Допоможи} [їм]!', 'The children are tired. Help them!', 'вони́'],
			['Ми {допомагаємо} [їм].', 'We’re helping them.', 'вони́'],
			['Я {дзвоню} [їм] щодня.', 'I call them every day.', 'вони́']
		]
	},
	'pronoun-u': {
		...pronouns(
			'у кого?',
			['ме́не', 'те́бе', 'ньо́го', 'не́ї', 'нас', 'вас', 'них'],
			['я мені́ мно́ю', 'ти тобі́ тобо́ю', 'він його́ йому́', 'вона́ її́ їй', 'ми нам на́ми', 'ви вам ва́ми', 'вони́ їх їм']
		),
		mistaken,
		sentences: [
			['{У} [мене] є брат.', 'I have a brother.', 'я'],
			['Ходи {до} [мене]!', 'Come to me!', 'я'],
			['Цей лист {для} [мене]?', 'Is this letter for me?', 'я'],
			['{У} [тебе] є час?', 'Do you have time?', 'ти'],
			['Я не піду {без} [тебе].', 'I won’t go without you.', 'ти'],
			['Це подарунок {для} [тебе].', 'This is a present for you.', 'ти'],
			['{У} [нього] є машина.', 'He has a car.', 'він'],
			['Я часто думаю {про} [нього].', 'I often think about him.', 'він'],
			['Це лист {від} [нього].', 'This is a letter from him.', 'він'],
			['{У} [неї] є син.', 'She has a son.', 'вона́'],
			['Ми йдемо {до} [неї].', 'We’re going to see her.', 'вона́'],
			['Я не можу жити {без} [неї].', 'I can’t live without her.', 'вона́'],
			['{У} [нас] є час.', 'We have time.', 'ми'],
			['Вони живуть {біля} [нас].', 'They live near us.', 'ми'],
			['Приходьте {до} [нас]!', 'Come and see us!', 'ми'],
			['{У} [вас] є діти?', 'Do you have children?', 'ви'],
			['Це квіти {для} [вас].', 'These flowers are for you.', 'ви'],
			['Ми багато чули {про} [вас].', 'We’ve heard a lot about you.', 'ви'],
			['{У} [них] є собака.', 'They have a dog.', 'вони́'],
			['Ми прийшли {без} [них].', 'We came without them.', 'вони́'],
			['Цей чай {для} [них].', 'This tea is for them.', 'вони́']
		]
	},
	'pronoun-with': {
		...pronouns(
			'з ким?',
			['мно́ю', 'тобо́ю', 'ним', 'не́ю', 'на́ми', 'ва́ми', 'ни́ми'],
			['я мене́ мені́', 'ти тебе́ тобі́', 'він його́ йому́', 'вона́ її́ їй', 'ми нас нам', 'ви вас вам', 'вони́ їх їм']
		),
		mistaken,
		sentences: [
			['Ходи {зі} [мною]!', 'Come with me!', 'я'],
			['Сестра живе {зі} [мною].', 'My sister lives with me.', 'я'],
			['Поговори {зі} [мною].', 'Talk to me.', 'я'],
			['Я йду {з} [тобою].', 'I’m going with you.', 'ти'],
			['Я хочу поговорити {з} [тобою].', 'I want to talk to you.', 'ти'],
			['Хто це {з} [тобою]?', 'Who’s that with you?', 'ти'],
			['Вона танцює {з} [ним].', 'She’s dancing with him.', 'він'],
			['Я працюю {з} [ним].', 'I work with him.', 'він'],
			['Машина стоїть {перед} [ним].', 'The car is in front of him.', 'він'],
			['Він живе {з} [нею].', 'He lives with her.', 'вона́'],
			['Я вчуся {з} [нею].', 'I study with her.', 'вона́'],
			['Лампа висить {над} [нею].', 'The lamp hangs above her.', 'вона́'],
			['Ходіть {з} [нами]!', 'Come with us!', 'ми'],
			['Вони снідають {з} [нами].', 'They’re having breakfast with us.', 'ми'],
			['{Перед} [нами] море.', 'The sea is in front of us.', 'ми'],
			['Можна {з} [вами]?', 'May I come with you?', 'ви'],
			['Я згоден {з} [вами].', 'I agree with you.', 'ви'],
			['Хто стоїть {перед} [вами]?', 'Who’s standing in front of you?', 'ви'],
			['Ми граємо {з} [ними].', 'We’re playing with them.', 'вони́'],
			['Я часто говорю {з} [ними].', 'I often talk to them.', 'вони́'],
			['Кіт спить {між} [ними].', 'The cat is asleep between them.', 'вони́']
		]
	}
};
