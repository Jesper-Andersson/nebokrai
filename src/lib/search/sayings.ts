// Everyday sentences people search for whole, which neither the dictionary nor
// the phrases and dialogues have: "where is the toilet" found nothing
// (2026-12-22). Written for Nebokrai; sentences.ts offers them first. Two forms
// stand where the speaker's sex or politeness changes the sentence. Read by
// independent agents, not by a native speaker.
const LINES = `
	Де туале́т? = Where is the toilet?
	Як вас зва́ти? = What is your name? (polite)
	Як тебе́ зва́ти? = What is your name? (to a friend)
	Котра́ годи́на? = What time is it?
	Зві́дки ви? = Where are you from? (polite)
	Я голо́дний. / Я голо́дна. = I am hungry. (a man / a woman)
	Я хо́чу пи́ти. = I am thirsty.
	Я втоми́вся. / Я втоми́лася. = I am tired. (a man / a woman)
	Допоможі́ть мені́, будь ла́ска. = Please help me. (polite)
	Ви мо́жете мені́ допомогти́? = Can you help me? (polite)
	Мо́жна ка́ву, будь ла́ска? = Can I have a coffee, please?
	Мо́жна раху́нок, будь ла́ска? = Can I have the bill, please?
	Скі́льки це ко́штує? = How much does it cost?
	Я вчу украї́нську. = I am learning Ukrainian.
	Я не говорю́ украї́нською. = I don't speak Ukrainian.
	Я тро́хи говорю́ украї́нською. = I speak a little Ukrainian.
	Ви розумі́єте англі́йську? = Do you understand English? (polite)
	Говорі́ть пові́льніше, будь ла́ска. = Please speak more slowly. (polite)
	Повторі́ть, будь ла́ска. = Please repeat that. (polite)
	Що це означа́є? = What does this mean?
	Як це сказа́ти украї́нською? = How do you say this in Ukrainian?
	Де ви живете́? = Where do you live? (polite)
	Я живу́ в Ло́ндоні. = I live in London.
	Я хо́чу додо́му. = I want to go home.
	Як спра́ви? = How are you doing?
	Все гара́зд? = Are you okay?
	У ме́не є соба́ка. = I have a dog.
	Сього́дні хо́лодно. = It is cold today.
	Яка́ сього́дні пого́да? = What is the weather like today?
	Я заблука́в. / Я заблука́ла. = I am lost. (a man / a woman)
	Мені́ пога́но. = I feel unwell.
	Мені́ подо́бається. = I like it.
	Я скуча́ю за тобо́ю. = I miss you. (to someone close)
	Не хвилю́йся. = Don't worry. (to a friend)
	Все бу́де до́бре. = Everything will be fine.
	До́брого дня! = Good afternoon; hello (polite)
	Сла́ва Украї́ні! = Glory to Ukraine!
`;

export const SAYINGS: readonly { uk: string; en: string }[] = LINES.trim().split('\n').map((line) => {
	const [uk, en] = line.trim().split(' = ');
	return { uk, en: en.replaceAll("'", '’') };
});
