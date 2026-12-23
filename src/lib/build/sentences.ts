// The sentences of "Build a sentence" (/build): the English is shown, and the
// learner puts the Ukrainian together, from the words given or, from the
// second day on, by typing it. A set of ten goes with each stage of the path
// (path.ts) after the letters, with the grammar that stage asks for.
//
// Ukrainian word order is free, so one answer to a sentence would mark good
// Ukrainian as wrong. How a sentence may be turned is written with it:
//
//   Я живу́ в_мі́сті.                 _ holds words together that do not part:
//                                    a preposition or an adjective and its noun, не and its verb
//   Де | ти живе́ш?                  | keeps what is before it before what is after
//
// The groups of words between two bars may stand in any order: Я живу в місті,
// В місті я живу, Живу я в місті. Each says something a little different about
// what is new, and all are Ukrainian, so all are right (order.ts); the one
// written is the usual one and is shown with the others. A bar is there where
// another order would be wrong, odd, or mean something else: На столі книжка is
// "there is a book on the table". `also` has another way to put the parts, for
// the two halves of a sentence with якщо, or where only some orders are good.
//
// `extra` are the words that do not belong: another form of a word that does,
// so that the ending has to be chosen, or the word most often taken for it.
//
// The sentences were written by an AI and read by others; no native speaker
// has read them, and About says so (#how-made).
//
// Nothing here imports from Svelte, so `npm test` runs it.

import { CHECK_IDS, type CheckId } from '../check/ids.ts';

export const SET_IDS = CHECK_IDS;
export type SetId = CheckId;

export interface BuildSentence {
	/** The usual order, with stress, its punctuation, and the marks above. */
	uk: string;
	en: string;
	extra: readonly string[];
	also: readonly string[];
	/** Said by or to a man: the past form shows which, and the English does not. */
	man?: 'by' | 'to';
}

const s = (uk: string, en: string, extra: string[], more: Partial<BuildSentence> = {}): BuildSentence => ({ uk, en, extra, also: [], ...more });

export const SENTENCES: Readonly<Record<SetId, readonly BuildSentence[]>> = {
	'first-words': [
		s('Я живу́ в_мі́сті.', 'I live in a city.', ['мі́сто']),
		s('Ма́ма | на_робо́ті.', 'Mum is at work.', ['робо́ту', 'у']),
		s('Ми йдемо́ в_парк.', 'We are walking to the park.', ['па́рку']),
		s('Кни́жка | на_столі́.', 'The book is on the table.', ['стіл', 'в']),
		s('Він іде́ до_шко́ли.', 'He is walking to school.', ['шко́ла']),
		s('Це | моя́_сестра́.', 'This is my sister.', ['мій']),
		s('У_ме́не є | брат.', 'I have a brother.', ['я'], { also: ['у_ме́не | брат | є'] }),
		s('Де | ти живе́ш?', 'Where do you live?', ['живу́']),
		s('Я | п’ю ка́ву вдо́ма.', 'I drink coffee at home.', ['ка́ва'], { also: ['вдо́ма | я | п’ю ка́ву', 'ка́ву | я | п’ю вдо́ма', 'п’ю | я | ка́ву вдо́ма'] }),
		s('Кіт | спить на_дива́ні.', 'The cat is sleeping on the sofa.', ['дива́н'])
	],
	everyday: [
		s('Я ба́чу твою́_сестру́.', 'I can see your sister.', ['сестра́', 'твоя́']),
		s('У_нас нема́є хлі́ба.', 'We have no bread.', ['хліб']),
		s('Вона́ п’є чай_з_лимо́ном.', 'She is drinking tea with lemon.', ['лимо́н']),
		s('Він приї́хав із_Ки́єва.', 'He has come from Kyiv.', ['Ки́єві']),
		s('Ми їмо́ борщ_зі_смета́ною.', 'We are eating borshch with sour cream.', ['смета́на']),
		s('Це | лист_від_бабу́сі.', 'This is a letter from Grandma.', ['бабу́ся']),
		s('Сього́дні я не_працю́ю.', 'I’m not working today.', ['працю́є']),
		s('Ти чита́єш цю_кни́жку?', 'Are you reading this book?', ['ця']),
		s('Мій_друг гово́рить украї́нською.', 'My friend speaks Ukrainian.', ['моя́']),
		s('Чому́ | ти не_спиш?', 'Why aren’t you asleep?', ['спить'], { also: ['ти | чому́ | не_спиш'] })
	],
	'getting-around': [
		s('Два_квитки́_до_Льво́ва, будь_ла́ска.', 'Two tickets to Lviv, please.', ['квиткі́в'], {
			also: ['до_Льво́ва два_квитки́ | будь_ла́ска', 'два_квитки́ | будь_ла́ска | до_Льво́ва', 'будь_ла́ска | до_Льво́ва два_квитки́']
		}),
		s('Як | діста́тися до_вокза́лу?', 'How do I get to the station?', ['вокза́л']),
		s('Цей_подару́нок для_те́бе.', 'This present is for you.', ['ти']),
		s('Вона́ | розповіла́ нам про_свою́_робо́ту.', 'She told us about her work.', ['робо́та'], { also: ['про_свою́_робо́ту | вона́ | розповіла́ нам'] }),
		s('За́втра ми пої́демо в_го́ри.', 'Tomorrow we’ll go to the mountains.', ['го́рах']),
		s('У_мі́сті | п’ять_музе́їв.', 'There are five museums in the city.', ['музе́ї']),
		s('Я чека́ю на_авто́бус.', 'I’m waiting for the bus.', ['авто́бусі']),
		s('Скі́льки | ко́штує ця_ка́рта?', 'How much is this map?', ['ко́штують']),
		s('Він пішо́в без_парасо́льки.', 'He left without an umbrella.', ['парасо́лька']),
		s('Ви мо́жете | говори́ти пові́льніше?', 'Can you speak more slowly?', ['гово́рите'])
	],
	conversations: [
		s('Пі́сля_робо́ти | ми зустрі́лися | бі́ля_теа́тру.', 'After work we met near the theatre.', ['теа́тр'], {
			also: ['ми | зустрі́лися бі́ля_теа́тру пі́сля_робо́ти', 'бі́ля_теа́тру | ми зустрі́лися | пі́сля_робо́ти']
		}),
		s('Мій_брат ціка́виться істо́рією.', 'My brother is interested in history.', ['істо́рію']),
		s('Вона́ допомага́є своє́му_ба́тькові.', 'She helps her father.', ['ба́тька']),
		s('Я ду́маю, | що | він уже́ вдо́ма.', 'I think that he is already home.', ['щоб']),
		s('Ніхто́ не_зна́є цього́_сло́ва.', 'Nobody knows this word.', ['хтось']),
		s('Якщо́ | пі́де дощ, | ми бу́демо вдо́ма.', 'If it rains, we’ll be at home.', ['якби́'], { also: ['ми бу́демо вдо́ма | якщо́ | пі́де дощ'] }),
		s('Він не_прийшо́в, | бо | захворі́в.', 'He didn’t come because he had fallen ill.', ['якщо́']),
		s('Я хо́чу, | щоб | ти подзвони́в мені́.', 'I want you to phone me.', ['що'], { man: 'to' }),
		s('Пе́ред_сном вона́ | чита́є ді́тям казки́.', 'Before bed she reads fairy tales to the children.', ['ді́ти'], { also: ['вона́ | чита́є ді́тям казки́ | пе́ред_сном'] }),
		s('Між_буди́нками росту́ть висо́кі_дере́ва.', 'Tall trees grow between the buildings.', ['буди́нки'])
	],
	reading: [
		s('Жі́нка, | яку́ | ми зустрі́ли, | працю́є в_ліка́рні.', 'The woman we met works in a hospital.', ['яка́']),
		s('Прочита́вши_лист, | вона́ запла́кала.', 'Having read the letter, she started to cry.', ['чита́ючи'], { also: ['вона́ запла́кала | прочита́вши_лист', 'вона́ | прочита́вши_лист | запла́кала'] }),
		s('Якби́ | я мав час, | я_б_прийшо́в.', 'If I had time, I would come.', ['якщо́'], {
			also: ['я_б_прийшо́в | якби́ | я мав час', 'якби́ | я мав час | я_прийшо́в_би', 'я_прийшо́в_би | якби́ | я мав час'], man: 'by'
		}),
		s('Цю_це́ркву збудо́вано сто_рокі́в_тому́.', 'This church was built a hundred years ago.', ['збудо́вана']),
		s('Хоча́ | було́ хо́лодно, | ми пішли́ гуля́ти.', 'Although it was cold, we went for a walk.', ['бо'], { also: ['ми пішли́ гуля́ти | хоча́ | було́ хо́лодно'] }),
		s('Кни́жка, | про_яку́ | ти говори́в, | ду́же_ціка́ва.', 'The book you were talking about is very interesting.', ['яка́'], { man: 'to' }),
		s('Вона́ розмовля́ла з_двома́_дру́зями.', 'She was talking to two friends.', ['дру́зів']),
		s('Вони́ ні_про_що не_домо́вилися.', 'They didn’t agree on anything.', ['нічо́го']),
		s('Письме́нник народи́вся | в_мале́нькому_селі́ на_пі́вночі_Украї́ни.', 'The writer was born in a small village in the north of Ukraine.', ['мале́ньке']),
		s('Вона́ сказа́ла, | що | її́_син | уже́ закі́нчив університе́т.', 'She said that her son had already finished university.', ['свій'])
	]
};
