// What a word means in the site's own texts, where that is not its commonest
// entry: ніж among the cooking words is a knife, and its commonest entry is
// "than". A word saved from there is saved with this meaning (meaning.ts).
//
// Chosen by hand from the sentences, 2026-12-22: every word of the topics, the
// poems, the modern texts and the /in-ukrainian pages that the dictionary has more
// than one entry for was looked at, and again with every word pressed,
// 2026-12-25. Words whose right entry says less than the wrong one ("synonym of
// знадоби́тися") are left as they are. A new text is looked at the same way.
// The stories have a file of their own, story-meanings.ts. tests/meaning.test.ts holds each line to the dictionary.
import type { AnswerId } from './in-ukrainian/list.ts';
import { meaningKey } from './meaning.ts';

/**
 * By the word: ніж → noun|ніж|knife (meaningKey). For the card over a word, also
 * by the form a text has, where another form is another word: ту is той, "that",
 * and та is "and" (gloss.ts). "Add the new words" saves words and not forms, so
 * a meaning chosen for a form alone is not saved by it.
 */
export type Chosen = Readonly<Record<string, string>>;

const MOTHER = 'noun|ма́ти|mother';
const IT_IS_COLD = 'adj|хо́лодно|it is cold';
const TO_SPEND = 'verb|прово́дити|to spend, to pass (:time)';
// Longer than what is kept of a meaning, so cut as a saved one is
const DRESS_UP = meaningKey({ pos: 'verb', headword: 'вбира́ти' },
	'alternative form of убира́ти impf (“to attire, to dress; to adorn, to dress; to don, to put on”)')!;
const TO_LOOM = meaningKey({ pos: 'verb', headword: 'мрі́ти' },
	'to loom (to appear indistinctly, e.g. when seen on the horizon or through the murk)')!;
const INTERESTING = 'adj|ціка́во|it is interesting';

const YES = 'intj|так|yes';
const OF_COURSE = 'intj|звича́йно|of course, certainly';
const TO_GO = 'verb|пої́хати|to go (by vehicle), to drive, to ride';
const ALL_RIGHT = 'intj|до́бре|OK, all right';

export const TOPIC_MEANINGS: Chosen = {
	ніж: 'noun|ніж|knife',
	холодно: IT_IS_COLD
};

export const POEM_MEANINGS: Chosen = {
	злитися: 'verb|зли́тися|to flow together, to interflow, to merge, to mingle',
	коло: 'prep|ко́ло|around (near)',
	мати: MOTHER,
	сіяти: 'verb|сі́яти|to sow',
	провідний: 'adj|провідни́й|guiding, leading (providing guidance or direction)',
	геть: 'intj|геть|get out!, get lost!, go away!',
	заки: 'conj|за́ки|until, before',
	вбирати: DRESS_UP,
	ген: 'adv|ген|far away, over yonder',
	край: 'noun|край|edge',
	мріти: TO_LOOM,
	ясний: 'adj|ясни́й|clear, distinct, lucid',
	шовковий: 'adj|шовко́вий|silken',
	одягнути: 'verb|одягну́ти|to put on, to don (:garment, accessory)',
	золотий: 'adj|золоти́й|golden, gold',
	крутий: 'adj|крути́й|steep, precipitous',
	ту: 'det|той|that',
	літо: 'noun|лі́то|year',
	слід: 'noun|слід|track, trail',
	трава: 'noun|трава́|grass',
	шуміти: 'verb|шумі́ти|to make noise, to be noisy; to rustle',
	востаннє: 'adv|воста́ннє|for the last time',
	дзвінкий: 'adj|дзвінки́й|sonorous, resonant (of loud and clear sound)',
	давно: 'adv|давно́|long, for a long time',
	дивний: 'adj|ди́вний|amazing, wonderful, wondrous',
	ревіти: 'verb|реві́ти|to roar (to make a loud deep noise)',
	злий: 'adj|злий|bad, evil'
};

/**
 * The words of all the modern texts: none has one meaning in one text and
 * another in the next. танути, стати and поїхати have one entry each, and are
 * here because тане, став and поїхали opened on Таня, a pond and "Let's go!".
 */
export const MODERN_MEANINGS: Chosen = {
	звичайно: OF_COURSE,
	захід: 'noun|за́хід|sunset',
	капець: 'noun|капе́ць|the end, game over (bad, crazy or unmanageable situation)',
	керівництво: 'noun|керівни́цтво|authorities, government',
	лікарняний: 'noun|лікарня́ний|sick day',
	любов: 'noun|любо́в|love (strong affection)',
	поїхати: TO_GO,
	прекрасно: 'adj|прекра́сно|great, wonderful',
	проводити: TO_SPEND,
	стати: 'verb|ста́ти|to become',
	танути: 'verb|та́нути|to thaw, to melt',
	термін: 'noun|те́рмін|term, date, time',
	цікаво: INTERESTING,
	другий: 'adj|дру́гий|second',
	прямо: 'adv|пря́мо|directly',
	час: 'noun|час|time',
	особливий: 'adj|особли́вий|special, particular',
	передати: 'verb|переда́ти|to render (express in words or visually)',
	'віддавати перевагу': 'verb|віддава́ти перева́гу|to prefer (to favor)',
	легший: 'adj|ле́гший|comparative degree of легки́й (lehkýy):; easier',
	підтримувати: 'verb|підтри́мувати|to sustain, to maintain, to keep up',
	роздутий: 'adj|розду́тий|bloated, distended, inflated, swollen',
	підводити: 'verb|підво́дити|to raise (to cause (something) to rise)',
	минуле: 'noun|мину́ле|past (period of time that has already happened)',
	Женя: 'name|Же́ня|a diminutive, Zhenya, of the male given name Євге́н (Yevhén), equivalent to Engl',
	джерело: 'noun|джерело́|spring (place where water emerges from the ground)',
	гарний: 'adj|га́рний|good, nice, pleasant',
	слизько: 'adv|сли́зько|(impersonal) it is slippery (на дорозі слизько “the road is slippery”)'
};

export const ANSWER_MEANINGS: Partial<Record<AnswerId, Chosen>> = {
	yes: { так: YES, добре: ALL_RIGHT },
	mother: { мати: MOTHER },
	darling: {
		коханий: 'noun|коха́ний|beloved, love',
		сонечко: 'noun|со́нечко|darling, sweetheart, baby (form of address)'
	},
	cold: { холодно: IT_IS_COLD }
};
