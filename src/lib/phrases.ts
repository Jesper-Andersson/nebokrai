// The first phrases (/phrases): what to say on a first day, to be heard and
// said before anything is asked. Six groups, each a list to listen to and
// one round of practice (the owner's pick, "B", 2026-12-21). They are not
// flashcards: a whole group comes back for another round on a few later days,
// with a reminder on /learn and the search page (the owner, the same day).
//
// Picked by hand from the dictionary's entries, most of them in Wiktionary's
// Ukrainian phrasebook or Wikivoyage's. The English is the site's own and says
// what an entry leaves out: who a phrase is said to, and when. Left out on
// purpose: спасибі, which sounds Russian to many, and прошу for "please",
// which is regional. tests/phrases.test.ts holds each to the dictionary.
//
// The last group is for family and partners: in a survey of 1,038 learners of
// Ukrainian, 51% were learning because of someone close to them
// (https://chytomo.com/en/from-solidarity-to-literature-why-people-around-the-world-are-learning-ukrainian/).
// Its phrases are said to one person and suit a man and a woman alike: not я
// скучив, which a woman would have to say as я скучила. Two are not in the
// dictionary (як ти, обіймаю), and none has a recording.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import { returning, type Progress as Returns } from './returns.ts';
import type { Db } from './search/db.ts';
import { nationalTranslit } from './search/normalize.ts';

const STRESS = '́';

export const GROUP_IDS = ['hello', 'thanks', 'yes-no', 'meeting', 'out-and-about', 'family'] as const;
export type GroupId = (typeof GROUP_IDS)[number];

export interface Phrase {
	/** As the dictionary spells its entry: what its page and its recording are found by. */
	word: string;
	/** As it is shown: with its stress, and the "?" or "…" that says how it is used. */
	text: string;
	meaning: string;
}

const group = (lines: string): Phrase[] =>
	lines.trim().split('\n').map((line) => {
		const [text, meaning] = line.trim().split(' = ');
		return { word: text.replaceAll(STRESS, '').replace(/\s*[?!…]$/, ''), text, meaning };
	});

export const PHRASES: Readonly<Record<GroupId, readonly Phrase[]>> = {
	hello: group(`
		приві́т = hi, hello (to a friend)
		до́брий де́нь = hello, good day (polite, in the daytime)
		до́брого ра́нку = good morning
		до́брий ве́чір = good evening
		добра́ніч = good night (at bedtime)
		до поба́чення = goodbye
		бува́й = bye (to a friend)
		до зу́стрічі = see you
		до за́втра = see you tomorrow
	`),
	thanks: group(`
		дя́кую = thank you
		ду́же дя́кую = thank you very much
		будь ла́ска = please; you’re welcome
		нема́ за́ що = don’t mention it
		ви́бачте = sorry; excuse me (polite)
		перепро́шую = excuse me (to interrupt)
	`),
	'yes-no': group(`
		так = yes
		ні = no
		до́бре = good, fine; OK
		гара́зд = okay, all right
		як спра́ви? = how are you? how’s it going?
		я не зна́ю = I don’t know
		я не розумі́ю = I don’t understand
	`),
	meeting: group(`
		мене́ зва́ти … = my name is …
		ду́же приє́мно = pleased to meet you
		приє́мно познайо́митися = nice to meet you
		ласка́во про́симо = welcome
		ви гово́рите англі́йською? = do you speak English? (polite)
		я з … = I’m from …
		я украї́нець = I’m Ukrainian (a man)
		я украї́нка = I’m Ukrainian (a woman)
	`),
	'out-and-about': group(`
		де? = where?
		скі́льки це ко́штує? = how much is it?
		смачно́го! = enjoy your meal
		уда́чі! = good luck!
		хай щасти́ть! = good luck! all the best!
		на все до́бре = all the best (when parting)
		бережі́ть себе́ = take care (polite)
		з днем наро́дження! = happy birthday!
		з Нови́м ро́ком! = Happy New Year!
	`),
	family: group(`
		я тебе́ люблю́ = I love you (to family or a partner)
		я тебе́ коха́ю = I love you (only to a partner)
		я суму́ю за тобо́ю = I miss you
		як ти? = how are you? (to someone close)
		у ме́не все до́бре = I’m fine, all is well
		не хвилю́йся = don’t worry (to someone close)
		обійма́ю! = hugs! (ending a call or a message)
		бережи́ себе́ = take care (to someone close)
		соло́дких снів = sweet dreams
	`)
};

export const PHRASE_COUNT = GROUP_IDS.reduce((sum, id) => sum + PHRASES[id].length, 0);

export const isGroup = (id: string): id is GroupId => (GROUP_IDS as readonly string[]).includes(id);

/** The first group is the page's own address, so /phrases opens on something to hear. */
export const groupPath = (id: GroupId): string => (id === GROUP_IDS[0] ? '/phrases' : `/phrases/${id}`);

// --- Which groups have been practised, and when each comes back: kept in this browser ---

export const PROGRESS_KEY = 'phrases';

export type Progress = Returns<GroupId>;

/** A practised group comes back after a day, then three, seven and twenty-one (returns.ts). */
export const {
	parse: parseProgress, daysLeft, due: dueGroups, practised, next: nextGroup
} = returning(GROUP_IDS);

// --- A round: every phrase of a group, a missed one again until it is right ---

/**
 * A group's first round asks what each phrase means, from four; every later
 * one shows the English and has the learner say the phrase. All five rounds
 * used to be the first kind, and a phrase is learnt to be said. In a small
 * classroom study (29 students of German) recalling set phrases taught saying
 * them better than having them pointed out did
 * (https://revistas.uvigo.es/index.php/vial/article/view/1463). That the
 * change comes at the second round is the site's own guess.
 */
export const isSaid = (progress: Progress, id: GroupId): boolean => progress[id] !== undefined;

/** Phrases near enough in meaning that one is a fair answer for another: never offered for each other. */
const ALIKE: readonly (readonly string[])[] = [
	['привіт', 'добрий день'],
	['до побачення', 'бувай', 'до зустрічі'],
	['дякую', 'дуже дякую'],
	['будь ласка', 'нема за що'],
	['вибачте', 'перепрошую'],
	['так', 'добре', 'гаразд'],
	['дуже приємно', 'приємно познайомитися'],
	['удачі', 'хай щастить', 'на все добре'],
	['я тебе люблю', 'я тебе кохаю']
];

const alike = (a: Phrase, b: Phrase): boolean =>
	a.word === b.word || ALIKE.some((set) => set.includes(a.word) && set.includes(b.word));

export type Random = () => number;

function shuffled<T>(items: readonly T[], random: Random): T[] {
	const out = [...items];
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

export interface Round {
	/** Still to be answered rightly; the first is the one asked. */
	queue: readonly Phrase[];
	total: number;
	/** Answered wrongly at least once, in the order they were. */
	missed: readonly Phrase[];
}

export const newRound = (id: GroupId, random: Random): Round => {
	const queue = shuffled(PHRASES[id], random);
	return { queue, total: queue.length, missed: [] };
};

/** The round after its first phrase was answered: a right one is done, a wrong one is asked again at the end. */
export function answered({ queue, total, missed }: Round, right: boolean): Round {
	const [asked, ...rest] = queue;
	if (right) return { queue: rest, total, missed };
	return { queue: [...rest, asked], total, missed: missed.includes(asked) ? missed : [...missed, asked] };
}

/** Four phrases of the group whose meanings are offered for `asked`, itself among them. */
export function choices(id: GroupId, asked: Phrase, random: Random): Phrase[] {
	const picked = [asked];
	for (const phrase of shuffled(PHRASES[id], random)) {
		if (picked.length < 4 && !alike(asked, phrase)) picked.push(phrase);
	}
	return shuffled(picked, random);
}

// --- How a phrase is read and heard ---

/**
 * A phrase in Latin letters with its stress: khai shchastýt. For someone who
 * cannot read Cyrillic yet, so in the spelling the alphabet page teaches
 * (щ is shch) and not the dictionary's scholarly one (xaj ščastýtʹ).
 */
export const latin = (text: string): string =>
	text.normalize('NFC').split(' ').map((word) => {
		const at = word.indexOf(STRESS);
		const whole = nationalTranslit(word);
		if (at === -1) return whole;
		const upTo = nationalTranslit(word.slice(0, at)).length;
		return (whole.slice(0, upTo) + STRESS + whole.slice(upTo)).normalize('NFC');
	}).join(' ');

/** The recording of every phrase the dictionary has, by its `word`: null for an entry with none. */
export async function phraseSounds(db: Db): Promise<Record<string, string | null>> {
	const words = GROUP_IDS.flatMap((id) => PHRASES[id].map(({ word }) => word));
	const rows = await db.all<{ word: string; audio_url: string | null }>(
		'SELECT word, audio_url FROM entries WHERE word IN (SELECT value FROM json_each(?)) ORDER BY id',
		[JSON.stringify(words)]);
	const sounds: Record<string, string | null> = {};
	for (const { word, audio_url } of rows) sounds[word] ??= audio_url;
	return sounds;
}
