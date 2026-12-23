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
	Де тут укриття́? = Where is the shelter?
	Де найбли́жча апте́ка? = Where is the nearest pharmacy?
	Де банкома́т? = Where is the cash machine?
	Де зупи́нка авто́буса? = Where is the bus stop?
	Де мо́жна обміня́ти гро́ші? = Where can I change money?
	Цей авто́бус ї́де до це́нтру? = Does this bus go to the centre?
	Зупині́ть тут, будь ла́ска. = Please stop here.
	На зупи́нці, будь ла́ска. = At the stop, please. (in a minibus)
	Переда́йте за прої́зд, будь ла́ска. = Please pass my fare along. (in a minibus)
	Ви́кличте таксі́, будь ла́ска. = Please call a taxi. (polite)
	Мені́ потрі́бна сім-ка́ртка. = I need a SIM card.
	Я хо́чу попо́внити раху́нок. = I want to top up my phone. (at a phone shop)
	Я хо́чу відкри́ти раху́нок. = I want to open a bank account.
	Я хо́чу надісла́ти поси́лку. = I want to send a parcel.
	Я хо́чу забра́ти поси́лку. = I want to collect a parcel.
	Я шука́ю кварти́ру. = I am looking for a flat.
	Я хо́чу зня́ти кварти́ру. = I want to rent a flat.
	Скі́льки ко́штує оре́нда на мі́сяць? = How much is the rent per month?
	Нема́є гаря́чої води́. = There is no hot water.
	Нема́є сві́тла. = There is no electricity; the power is out.
	Нема́є інтерне́ту. = There is no internet.
	Опа́лення не працю́є. = The heating does not work.
	Кран тече́. = The tap is leaking.
	Мені́ потрі́бен ма́йстер. = I need a repairman.
	Мені́ потрі́бна до́відка. = I need a certificate. (an official paper)
	У вас є щось від головно́го бо́лю? = Do you have something for a headache?
	Ті́льки підрівня́йте, будь ла́ска. = Just a trim, please.
	У вас є меню́ англі́йською? = Do you have a menu in English?
	Я живу́ в Ки́єві. = I live in Kyiv.
	Я працю́ю відда́лено. = I work remotely.
	Я волонте́р. / Я волонте́рка. = I am a volunteer. (a man / a woman)
	Вам потрі́бна допомо́га? = Do you need help? (polite)
`;

// What a newcomer is asked or told, and looks up as it was heard. Of 28 signs
// and set replies tried on 2026-12-22, 6 were answered: «карткою чи готівкою»
// found nothing.
const HEARD = `
	Ка́рткою чи готі́вкою? = By card or in cash?
	Прикладі́ть ка́ртку. = Tap your card.
	Паке́т тре́ба? = Do you need a bag?
	Є дрібні́? = Do you have any change? (small notes or coins)
	Без зда́чі? = Do you have the exact money? (colloquial: the standard word for change is ре́шта)
	Ва́ша ре́шта. = Your change.
	Ка́ртка магази́ну є? = Do you have a loyalty card? (at a till)
	Ваш но́мер телефо́ну? = Your phone number? (at a parcel counter)
	На насту́пній вихо́дите? = Are you getting off at the next stop? (someone wants to get past)
	Хто оста́нній? = Who is last in the queue?
	Я за ва́ми. = I am after you. (in a queue)
	Слу́хаю вас. = How can I help you? (at a counter or on the phone)
	Зачека́йте, будь ла́ска. = Please wait.
	Підпиші́ть тут, будь ла́ска. = Sign here, please.
	Ваш па́спорт, будь ла́ска. = Your passport, please.
	Насту́пна зупи́нка… = The next stop is… (an announcement)
	Обере́жно, две́рі зачиня́ються. = Mind the closing doors. (an announcement)
	Та ні. = No, not really.
`;

// What is written on a door, a notice or in a message, with where it is met
const SEEN = `
	Від се́бе = Push (on a door)
	До се́бе = Pull (on a door)
	Вхід заборо́нено = No entry (a sign)
	Сторо́ннім вхід заборо́нено = No entry for unauthorised persons (a sign)
	Не працю́є = Out of order; closed (a sign)
	Аварі́йний ви́хід = Emergency exit (a sign)
	Запасни́й ви́хід = Emergency exit (a sign)
	Обі́дня пере́рва = Lunch break (a sign)
	Техні́чна пере́рва = Closed for a short break (a sign)
	Без вихідни́х = Open every day (a sign)
	Гра́фік робо́ти = Opening hours (a sign)
	Режи́м робо́ти = Opening hours (a sign)
	Гра́фік відклю́чень = Schedule of power cuts (a notice)
	Не кури́ти = No smoking (a sign)
	Курі́ння заборо́нено = No smoking (a sign)
	Ліфт не працю́є = The lift is out of order (a notice)
	Без реце́пта = Without a prescription
	Здає́ться кварти́ра = To let (an advert for a flat)
	Без посере́дників = No letting agents (an advert)
	Ко́мплексний обі́д = Set lunch (a menu)
	Варе́ники з карто́плею = Varenyky (dumplings) with potato (a menu)
`;

export const SAYINGS: readonly { uk: string; en: string }[] = [LINES, HEARD, SEEN].flatMap((lines) => lines.trim().split('\n')).map((line) => {
	const [uk, en] = line.trim().split(' = ');
	return { uk, en: en.replaceAll("'", '’') };
});
