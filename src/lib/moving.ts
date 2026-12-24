// Moving to Ukraine (/moving-to-ukraine): five everyday situations of a first
// week, each a dialogue (dialogues.ts) and a round of understanding the reply.
//
// Why the replies: a phrase learnt by heart gets a question asked, and then
// comes an answer that was not in the dialogue. Here the learner's question is
// on show, one of three replies to it is heard, and its meaning is picked.
// The three answer one question differently, so catching its subject is not enough.
//
// What research says: in 13 studies of learners of English, practice in making
// out the words that are heard helped listening more than other teaching did
// (Jia and Hew 2021, g = 0.55, https://doi.org/10.1016/j.edurev.2021.100392).
// Most of it was dictation, which this is not, so it speaks for these rounds
// only indirectly. Set phrases were also easier to make out than other words
// (Yeldham 2020, https://doi.org/10.1177/1362168818787828), so the replies are
// ones that are often said. No study of newcomers to Ukraine was found: the
// choice of situations is the site's own.
//
// As with the dialogues, the text was written by an AI and read by other AI
// reviewers. It teaches what is said, not rules: no fees, hours or lists of papers.
//
// tests/moving.test.ts holds how they are written, and their stress to the dictionary.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { dialoguePath, dialogueReturns, type DialogueId, type DialogueProgress } from './dialogues.ts';
import { phraseLines, roundOf, type Phrase, type Random, type Round } from './phrases.ts';
import { returning, type Progress } from './returns.ts';

export const MOVING_PATH = '/moving-to-ukraine';

/** In the order a newcomer is likely to meet them. */
export const MOVING_IDS = ['taxi', 'flat', 'repair', 'parcel', 'office'] as const satisfies readonly DialogueId[];
export type MovingId = (typeof MOVING_IDS)[number];

export const isMoving = (id: string): id is MovingId => (MOVING_IDS as readonly string[]).includes(id);
export const repliesPath = (id: MovingId): string => `${MOVING_PATH}/${id}`;

/** Something the learner asks, and three things that may be said back. */
export interface Exchange {
	question: Phrase;
	replies: readonly Phrase[];
}

/** A question on the first line, its replies on the next three; an empty line between exchanges. */
const exchanges = (text: string): Exchange[] =>
	text.trim().split(/\n\s*\n/).map((block) => {
		const [question, ...replies] = phraseLines(block);
		return { question, replies };
	});

export const REPLIES: Readonly<Record<MovingId, readonly Exchange[]>> = {
	taxi: exchanges(`
		Де ви за́раз? = Where are you now?
		Стою́ бі́ля вхо́ду, бі́ла маши́на. = I’m by the entrance, in a white car.
		Бу́ду за п’ять хвили́н. = I’ll be there in five minutes.
		Я з і́ншого бо́ку буди́нку. = I’m on the other side of the building.

		Чому́ ми стоїмо́? = Why have we stopped?
		Тут зато́р, пої́демо і́ншою доро́гою. = There’s a traffic jam here, we’ll go another way.
		Міст перекри́то, тре́ба об’їжджа́ти. = The bridge is closed, we have to go round.
		Чека́ємо на зеле́не сві́тло. = We’re waiting for the green light.

		Мо́жна заплати́ти ка́рткою? = Can I pay by card?
		Ні, ті́льки готі́вкою. = No, cash only.
		Мо́жна переказа́ти на ка́ртку. = You can transfer it to my card.
		Опла́та вже пройшла́ в застосу́нку. = The payment has already gone through in the app.
	`),
	flat: exchanges(`
		Кварти́ра ще ві́льна? = Is the flat still available?
		Ви́бачте, її́ вже здали́. = Sorry, it’s already been let.
		Так, прихо́дьте подиви́тися за́втра о шо́стій. = Yes, come and see it tomorrow at six.
		Вона́ бу́де ві́льна з пе́ршого числа́. = It will be free from the first of the month.

		Скі́льки ко́штує оре́нда на мі́сяць? = How much is the rent per month?
		Двана́дцять ти́сяч, комуна́льні окре́мо. = Twelve thousand, bills not included.
		Двана́дцять ти́сяч, усе́ вклю́чено. = Twelve thousand, everything included.
		Два́дцять ти́сяч, але́ мо́жна домо́витися. = Twenty thousand, but it’s negotiable.

		Мо́жна з соба́кою? = Can I bring a dog?
		На жаль, з твари́нами не мо́жна. = I’m afraid pets aren’t allowed.
		Мо́жна, якщо́ соба́ка невели́кий. = Yes, if it isn’t a big dog.
		Мо́жна, але́ заста́ва бу́де бі́льша. = Yes, but the deposit will be higher.
	`),
	repair: exchanges(`
		Коли́ при́йде ма́йстер? = When will the repairman come?
		За́втра вра́нці, з дев’я́тої до двана́дцятої. = Tomorrow morning, between nine and twelve.
		Він уже́ в доро́зі, бу́де за пів годи́ни. = He’s on his way, he’ll be there in half an hour.
		Цього́ ти́жня він не змо́же. = He can’t come this week.

		Чому́ нема́є гаря́чої води́? = Why is there no hot water?
		Ава́рія, води́ нема́є в усьо́му буди́нку. Вже ремонту́ють. = Something broke and the whole building has no water. They’re repairing it.
		Це пла́новий ремо́нт, во́ду даду́ть у п’я́тницю. = It’s planned work, the water will be back on Friday.
		Ма́буть, злама́вся бо́йлер. Я подивлю́ся. = The boiler has probably broken. I’ll take a look.

		Хто пла́тить за ремо́нт? = Who pays for the repair?
		Я заплачу́, не хвилю́йтеся. = I’ll pay, don’t worry.
		Заплаті́ть ви, а я по́тім поверну́ гро́ші. = You pay, and I’ll give you the money back later.
		Якщо́ злама́ли ви, то пла́тите ви. = If you broke it, you pay.
	`),
	parcel: exchanges(`
		Моя́ поси́лка вже прийшла́? = Has my parcel arrived yet?
		Так, за́раз принесу́. = Yes, I’ll bring it now.
		Ще ні, вона́ бу́де за́втра. = Not yet, it’ll be here tomorrow.
		Вона́ в і́ншому відді́ленні, на сусі́дній ву́лиці. = It’s at another branch, on the next street.

		Скі́льки з ме́не? = How much do I owe you?
		Нічо́го, доста́вку вже опла́чено. = Nothing, delivery has already been paid for.
		Сімдеся́т гри́вень за доста́вку. = Seventy hryvnias for delivery.
		Вісімсо́т гри́вень за това́р і доста́вку. = Eight hundred hryvnias for the goods and delivery.

		Мо́жна відпра́вити це за кордо́н? = Can I send this abroad?
		Так, запо́вніть ось цю фо́рму. = Yes, fill in this form.
		Мо́жна, але́ в і́ншому відді́ленні. = You can, but at another branch.
		Ні, ріди́ни відправля́ти не мо́жна. = No, you can’t send liquids.
	`),
	office: exchanges(`
		Куди́ мені́ підійти́? = Where should I go?
		Візьмі́ть тало́н і чека́йте. = Take a ticket and wait.
		Підійді́ть до тре́тього вікна́. = Go to window three.
		Це на дру́гому по́версі, кабіне́т п’ять. = It’s on level two, one floor up, room five.

		З докуме́нтами все гара́зд? = Are my documents all right?
		Так, тепе́р чека́йте на дзвіно́к. = Yes, now wait for a call.
		Ні, потрі́бна ще ко́пія па́спорта. = No, a copy of your passport is needed too.
		Ні, тут нема́є ва́шого пі́дпису. = No, your signature is missing here.

		Коли́ все бу́де гото́во? = When will it all be ready?
		Прихо́дьте в понеді́лок пі́сля обі́ду. = Come on Monday afternoon.
		Че́рез два ти́жні. Ми надішлемо́ повідо́млення. = In two weeks. We’ll send you a message.
		Уже́ гото́во, забира́йте. = It’s ready now, you can collect it.
	`)
};

// --- Which have been practised, and when each comes back ---

/** Kept beside the dialogues (review/progress.ts dialogues), under a name of its own: "taxi-replies". */
export type RepliesId = `${MovingId}-replies`;
export const repliesId = (id: MovingId): RepliesId => `${id}-replies`;
export type RepliesProgress = Progress<RepliesId>;

/** As the dialogues do (returns.ts). */
export const repliesReturns = returning(MOVING_IDS.map(repliesId));

/** The place whose replies they are: today's list names it. */
export const movingIdOf = (id: RepliesId): MovingId => MOVING_IDS.find((each) => repliesId(each) === id)!;

/** One thing to do on the route. */
export interface Step {
	id: MovingId;
	kind: 'dialogue' | 'replies';
	href: string;
}

const STEPS: readonly Step[] = MOVING_IDS.flatMap((id): Step[] => [
	{ id, kind: 'dialogue', href: dialoguePath(id) }, { id, kind: 'replies', href: repliesPath(id) }
]);

const keyOf = ({ id, kind }: Step) => (kind === 'dialogue' ? id : repliesId(id));

/** Every id there is is in one record, the dialogues' and the replies' alike. */
export type RouteProgress = DialogueProgress & RepliesProgress;

export const isDone = (progress: RouteProgress, step: Step): boolean => progress[keyOf(step)] !== undefined;
export const doneCount = (progress: RouteProgress): number => STEPS.filter((step) => isDone(progress, step)).length;
export const STEP_COUNT = STEPS.length;

export const stepsOf = (id: MovingId): readonly Step[] => STEPS.filter((step) => step.id === id);

export function isDue(progress: RouteProgress, { id, kind }: Step, today: number): boolean {
	return kind === 'dialogue'
		? dialogueReturns.due(progress, today).includes(id)
		: repliesReturns.due(progress, today).includes(repliesId(id));
}

/** What to do now: what has come back first, then the first not done yet; null once there is neither. */
export function nextStep(progress: RouteProgress, today: number): Step | null {
	return STEPS.find((step) => isDue(progress, step, today)) ?? STEPS.find((step) => !isDone(progress, step)) ?? null;
}

// --- A round: each reply once, and a missed one again at the end (phrases.ts) ---

export const exchangeOf = (id: MovingId, reply: Phrase): Exchange =>
	REPLIES[id].find(({ replies }) => replies.includes(reply))!;

/**
 * The questions take turns, so that no two replies to one question stand
 * together: the second would be the easier for the first.
 */
export function newReplies(id: MovingId, random: Random): Round {
	const each = REPLIES[id].map(({ replies }) => roundOf(replies, random).queue);
	const queue = each[0].flatMap((_, turn) => each.map((replies) => replies[turn]));
	return { queue, total: queue.length, missed: [] };
}
