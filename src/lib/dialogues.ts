// Everyday dialogues (/dialogues): eleven short conversations to hear, read and
// then take part in. They follow the first phrases (phrases.ts) and use many
// of them where they are said.
//
// Why dialogues: teaching set word combinations directly works well
// (https://www.degruyterbrill.com/document/doi/10.1515/iral-2021-0218/html, 17
// studies, of collocations and not of dialogues, so it speaks for them only
// indirectly). Why the practice asks for the line and does not show it again:
// in a small classroom study (29 students of German) recalling set phrases
// taught more than reading them again
// (https://revistas.uvigo.es/index.php/vial/article/view/1463).
//
// The text is the site's own, written by an AI and read by other AI reviewers;
// no native speaker has read it, and the pages say so. If one does, change
// `m.dialogues.unchecked` with it.
//
// How they are written, held by tests/dialogues.test.ts:
// - The two speakers take turns, so every line of the learner's has a cue.
// - The learner's lines suit a man and a woman alike: no я зрозумів, which a
//   woman would have to say as я зрозуміла.
// - A word of more than one syllable has its stress marked, as in the stories.
//
// The last five are for someone moving to Ukraine (moving.ts, /moving-to-ukraine).
// They teach what is said and not what is required: which papers an office asks
// for differs and changes, and the page says so.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { returning, type Progress } from './returns.ts';

export const DIALOGUE_IDS = ['cafe', 'shop', 'directions', 'meeting', 'doctor', 'grandma', 'taxi', 'flat', 'repair', 'parcel', 'office'] as const;
export type DialogueId = (typeof DIALOGUE_IDS)[number];

export interface Line {
	/** The learner's own line, to be said in practice; the other speaker's is its cue. */
	mine: boolean;
	text: string;
	meaning: string;
}

/** "> " begins a line of the learner's. */
const dialogue = (lines: string): Line[] =>
	lines.trim().split('\n').map((line) => {
		const [text, meaning] = line.trim().replace(/^> /, '').split(' = ');
		return { mine: line.trim().startsWith('> '), text, meaning };
	});

export const DIALOGUES: Readonly<Record<DialogueId, readonly Line[]>> = {
	cafe: dialogue(`
		До́брий день! Що бажа́єте? = Hello! What would you like?
		> До́брий день! Мені́ ка́ву з молоко́м, будь ла́ска. = Hello! A coffee with milk for me, please.
		Вели́ку чи мале́ньку? = Large or small?
		> Мале́ньку. А що у вас є до ка́ви? = Small. And what do you have to go with the coffee?
		Є си́рники та я́блучний пирі́г. = There are syrnyky (curd cheese pancakes) and apple pie.
		> Тоді́ ще шмато́чок пирога́, будь ла́ска. = Then a slice of pie as well, please.
		Тут чи з собо́ю? = For here or to take away?
		> Тут. Мо́жна заплати́ти ка́рткою? = For here. Can I pay by card?
		Так, звича́йно. Смачно́го! = Yes, of course. Enjoy!
		> Дя́кую! = Thank you!
	`),
	shop: dialogue(`
		До́брий день! Вам допомогти́? = Hello! Can I help you?
		> Так, будь ла́ска. Скі́льки ко́штують ці я́блука? = Yes, please. How much are these apples?
		Со́рок гри́вень за кілогра́м. = Forty hryvnias a kilo.
		> До́бре. Да́йте, будь ла́ска, два кілогра́ми. = OK. Give me two kilos, please.
		Щось іще́? = Anything else?
		> Так, ще хліб і молоко́. = Yes, bread and milk too.
		Паке́т потрі́бен? = Do you need a bag?
		> Ні, дя́кую. Скі́льки з ме́не? = No, thank you. How much do I owe you?
		Сто п’ятдеся́т гри́вень. = A hundred and fifty hryvnias.
		> Ось, будь ла́ска. = Here you are.
		Дя́кую. Га́рного дня! = Thank you. Have a nice day!
	`),
	directions: dialogue(`
		> Ви́бачте, як дійти́ до вокза́лу? = Excuse me, how do I get to the railway station?
		Іді́ть пря́мо, а по́тім поверні́ть ліво́руч. = Go straight on, and then turn left.
		> Перепро́шую, мо́жна тро́хи пові́льніше? = Sorry, could you say that a little more slowly?
		Зві́сно. Споча́тку пря́мо, по́тім ліво́руч. = Of course. First straight on, then left.
		> Дя́кую. Це дале́ко? = Thank you. Is it far?
		Ні, хвили́н де́сять пі́шки. = No, about ten minutes on foot.
		> А авто́бусом туди́ мо́жна дої́хати? = And can I get there by bus?
		Так, зупи́нка ось там. Вам потрі́бен п’я́тий авто́бус. = Yes, the stop is over there. You need bus number five.
		> Ду́же дя́кую! До поба́чення. = Thank you very much! Goodbye.
		Нема́ за що. Щасли́во! = Don’t mention it. All the best!
	`),
	meeting: dialogue(`
		Приві́т! Я Ма́рта. А тебе́ як зва́ти? = Hi! I’m Marta. And what’s your name?
		> Приві́т! Мене́ зва́ти А́лекс. Ду́же приє́мно. = Hi! My name is Alex. Pleased to meet you.
		Взає́мно! Ти зві́дки? = Likewise! Where are you from?
		> Я з Кана́ди. А ти? = I’m from Canada. And you?
		Я зі Льво́ва. Ти вчиш украї́нську? = I’m from Lviv. Are you learning Ukrainian?
		> Так, але́ ще пога́но говорю́. = Yes, but I still speak badly.
		Ні, ти ду́же до́бре гово́риш! = No, you speak very well!
		> Дя́кую! Хо́чеш ка́ви? = Thank you! Do you want some coffee?
		Залюбки́! Ході́мо. = Gladly! Let’s go.
	`),
	doctor: dialogue(`
		До́брий день! Сіда́йте, будь ла́ска. Що вас турбу́є? = Hello! Take a seat, please. What’s troubling you?
		> До́брий день! У ме́не боли́ть го́рло. = Hello! I have a sore throat.
		Температу́ра є? = Do you have a temperature?
		> Так, три́дцять ві́сім. = Yes, thirty-eight.
		Давно́ боли́ть? = How long has it been hurting?
		> Уже́ три дні. = For three days now.
		У вас є алергі́я на лі́ки? = Do you have any allergies to medicines?
		> Ні, нема́є. = No, I don’t.
		Я ви́пишу вам реце́пт. Прийма́йте лі́ки дві́чі на день. = I’ll write you a prescription. Take the medicine twice a day.
		> Дя́кую. А де тут апте́ка? = Thank you. And where is the pharmacy here?
		На пе́ршому по́версі. Оду́жуйте! = On the ground floor. Get well soon!
	`),
	grandma: dialogue(`
		Алло́! = Hello!
		> Приві́т, бабу́сю! Це я. Як ти? = Hi, Grandma! It’s me. How are you?
		Ой, приві́т, со́нечко! У ме́не все до́бре. А ти як? = Oh, hello, sweetheart! I’m fine. And how are you?
		> Теж до́бре. Я суму́ю за тобо́ю. = I’m fine too. I miss you.
		І я за тобо́ю. Коли́ ти приї́деш? = I miss you too. When are you coming?
		> На Різдво́. А як діду́сь? = At Christmas. And how is Grandpa?
		До́бре, передає́ тобі́ приві́т. = He’s well, he says hello.
		> Обійми́ його́ від ме́не. = Give him a hug from me.
		Обов’язко́во! А ти там до́бре їси́? = I certainly will! And are you eating well there?
		> Так, бабу́сю, не хвилю́йся. = Yes, Grandma, don’t worry.
		До́бре. Бережи́ себе́, со́нечко. = Good. Take care, sweetheart.
		> І ти бережи́ себе́. Я тебе́ люблю́! = You take care too. I love you!
		І я тебе́! Цілу́ю! = I love you too! Kisses!
	`),
	taxi: dialogue(`
		До́брий день! Ви замовля́ли таксі́? = Hello! Did you order a taxi?
		> До́брий день! Так, на ву́лицю Шевче́нка, сім. = Hello! Yes, to 7 Shevchenko Street.
		Сіда́йте. Бага́ж є? = Get in. Any luggage?
		> Так, одна́ валі́за. Мо́жна в бага́жник? = Yes, one suitcase. Can it go in the boot?
		Звича́йно. Вам до яко́го під’ї́зду? = Of course. Which entrance do you need?
		> До дру́гого. До́вго ї́хати? = The second one. Is it a long drive?
		Хвили́н два́дцять, за́раз зато́ри. = About twenty minutes, there’s traffic at the moment.
		> Нічо́го, я не поспіша́ю. = That’s fine, I’m in no hurry.
		Ось ми й приї́хали. З вас сто вісімдеся́т гри́вень. = Here we are. That’s a hundred and eighty hryvnias.
		> Ось, будь ла́ска. Ре́шти не тре́ба. = Here you are. Keep the change.
		Дя́кую! Допомогти́ з валі́зою? = Thank you! Shall I help with the suitcase?
		> Так, дя́кую. На все до́бре! = Yes, thank you. All the best!
	`),
	flat: dialogue(`
		До́брий день! Ви що́до кварти́ри? = Hello! Are you here about the flat?
		> До́брий день! Так. Мо́жна подиви́тися? = Hello! Yes. May I have a look?
		Звича́йно, прохо́дьте. Тут кімна́та, а там ку́хня. = Of course, come in. The room is here, and the kitchen is there.
		> Га́рна кварти́ра. Скі́льки вона́ ко́штує на мі́сяць? = It’s a nice flat. How much is it per month?
		П’ятна́дцять ти́сяч гри́вень, комуна́льні окре́мо. = Fifteen thousand hryvnias, bills not included.
		> А заста́ва потрі́бна? = And is there a deposit?
		Так, за оди́н мі́сяць. = Yes, one month’s rent.
		> Інтерне́т уже́ є? = Is there internet already?
		Є, і пра́льна маши́на теж. = There is, and a washing machine too.
		> Чудо́во. Коли́ мо́жна заї́хати? = Great. When can I move in?
		Хоч за́втра. Споча́тку підпи́шемо догові́р. = Tomorrow, if you like. First we’ll sign the contract.
		> До́бре, дя́кую! = OK, thank you!
	`),
	repair: dialogue(`
		Алло́, слу́хаю. = Hello?
		> До́брий день! Це А́лекс із двадця́тої кварти́ри. = Hello! This is Alex from flat twenty.
		До́брий день! Щось тра́пилося? = Hello! Has something happened?
		> Так. У ме́не нема́є гаря́чої води́. = Yes. I have no hot water.
		Давно́ її́ нема́є? = How long has it been off?
		> Ще з учо́ра. І кран на ку́хні тече́. = Since yesterday. And the kitchen tap is leaking.
		Зрозумі́ло. Я ви́кличу ма́йстра. = I see. I’ll call someone to fix it.
		> Дя́кую. Коли́ він при́йде? = Thank you. When will he come?
		Сього́дні пі́сля тре́тьої. Ви бу́дете вдо́ма? = Today after three. Will you be at home?
		> Так, я бу́ду вдо́ма. = Yes, I’ll be at home.
		До́бре. Він вам зателефону́є. = Good. He’ll ring you.
		> Ду́же дя́кую! До поба́чення. = Thank you very much! Goodbye.
	`),
	parcel: dialogue(`
		До́брий день! Отри́мати чи відпра́вити? = Hello! Collecting or sending?
		> До́брий день! Отри́мати. Ось но́мер накладно́ї. = Hello! Collecting. Here’s the tracking number.
		Ва́ше прі́звище та но́мер телефо́ну? = Your surname and phone number?
		> Сміт. А но́мер ось тут. = Smith. And the number is here.
		Дя́кую. Ма́єте докуме́нт? = Thank you. Do you have any ID?
		> Так, ось мій па́спорт. = Yes, here’s my passport.
		Доста́вку ще не опла́чено. З вас дев’яно́сто гри́вень. = Delivery hasn’t been paid for yet. That’s ninety hryvnias.
		> До́бре. Мо́жна ка́рткою? = OK. Can I pay by card?
		Так, приклада́йте. Ось ва́ша поси́лка. = Yes, tap it here. Here’s your parcel.
		> Мо́жна розпакува́ти її́ тут? = Can I open it here?
		Звича́йно. Переві́рте, чи все гара́зд. = Of course. Check that everything is all right.
		> Усе́ гара́зд, дя́кую! = Everything’s fine, thank you!
	`),
	office: dialogue(`
		До́брий день! Ви за за́писом? = Hello! Do you have an appointment?
		> До́брий день! Так, на деся́ту годи́ну. = Hello! Yes, for ten o’clock.
		З яко́го пита́ння ви прийшли́? = What have you come about?
		> Хо́чу зареєструва́ти мі́сце прожива́ння. = I want to register my address.
		Ва́ші докуме́нти, будь ла́ска. = Your documents, please.
		> Ось па́спорт і по́свідка. = Here are my passport and residence permit.
		Дя́кую. Тепе́р запо́вніть цю зая́ву. = Thank you. Now fill in this form.
		> Ви́бачте, що тут тре́ба написа́ти? = Sorry, what do I need to write here?
		Ва́ше прі́звище та адре́су. І розпиші́ться внизу́. = Your surname and address. And sign at the bottom.
		> Гото́во. Коли́ мені́ прийти́ ще раз? = Done. When should I come back?
		У п’я́тницю. Ми вам зателефону́ємо. = On Friday. We’ll ring you.
		> Зрозумі́ло, дя́кую! = I see, thank you!
	`)
};

export const isDialogue = (id: string): id is DialogueId => (DIALOGUE_IDS as readonly string[]).includes(id);

export const dialoguePath = (id: DialogueId): string => `/dialogues/${id}`;

/** The dialogue after this one in the list, or null after the last. */
export const nextDialogue = (id: DialogueId): DialogueId | null => DIALOGUE_IDS[DIALOGUE_IDS.indexOf(id) + 1] ?? null;

// --- Which have been practised, and when each comes back (review/progress.ts keeps it) ---

export type DialogueProgress = Progress<DialogueId>;

/** As the first phrases do (returns.ts). */
export const dialogueReturns = returning(DIALOGUE_IDS);

// --- A round: each of the learner's lines after its cue, a missed one again at the end ---

export interface DialogueRound {
	/** Places in the dialogue of the lines still to be said rightly; the first is the one asked. */
	queue: readonly number[];
	total: number;
	/** Not remembered at least once, in the order they were. */
	missed: readonly number[];
}

/** In the order they are said: here the conversation is the cue, so it is not shuffled. */
export function newDialogueRound(id: DialogueId): DialogueRound {
	const queue = DIALOGUES[id].flatMap(({ mine }, i) => (mine ? [i] : []));
	return { queue, total: queue.length, missed: [] };
}

export function said({ queue, total, missed }: DialogueRound, knew: boolean): DialogueRound {
	const [asked, ...rest] = queue;
	if (knew) return { queue: rest, total, missed };
	return { queue: [...rest, asked], total, missed: missed.includes(asked) ? missed : [...missed, asked] };
}
