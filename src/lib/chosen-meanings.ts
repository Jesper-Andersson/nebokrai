// What a word means in the site's own texts, where that is not its commonest
// entry: ніж among the cooking words is a knife, and its commonest entry is
// "than". A word saved from there is saved with this meaning (meaning.ts).
//
// Chosen by hand from the sentences, 2026-12-22: every word of the topics, the
// poems, the modern texts, the /in-ukrainian pages and the stories that the dictionary has more
// than one entry for was looked at. A story's prepositions, conjunctions and
// particles are left as they are, and so are words whose right entry says less
// than the wrong one ("synonym of знадоби́тися"). A new text is looked at the
// same way. tests/meaning.test.ts holds each line to the dictionary.
import type { AnswerId } from './in-ukrainian/list.ts';
import { meaningKey } from './meaning.ts';

/** By the word: ніж → noun|ніж|knife (meaningKey) */
export type Chosen = Readonly<Record<string, string>>;

const MOTHER = 'noun|ма́ти|mother';
const IT_IS_COLD = 'adj|хо́лодно|it is cold';
// Four words of the tales that opened on another word spelled the same: a
// mushroom, a sunbeam on the wall, a pond, sowing
const LITTLE_FOX = 'noun|лиси́чка|diminutive of лиси́ця (“fox”): little fox, foxie';
const LITTLE_HARE = 'noun|за́йчик|endearing diminutive of за́єць';
const CRAYFISH = 'noun|рак|crawfish, crayfish';
const TOP = 'noun|верх|top, upper part';
const TO_BECOME = 'verb|ста́ти|to become';
const SAT_DOWN = 'verb|сі́сти|to sit down';
const TO_COOK = 'verb|звари́ти|to boil, to cook (by boiling)';
const TO_SPEND = 'verb|прово́дити|to spend, to pass (:time)';
const ONCE = 'adv|яко́сь|once (at some point in the past)';
const RUN_OUT = 'verb|вибіга́ти|to run out (outside)';
// Longer than what is kept of a meaning, so cut as a saved one is
const DRESS_UP = meaningKey({ pos: 'verb', headword: 'вбира́ти' },
	'alternative form of убира́ти impf (“to attire, to dress; to adorn, to dress; to don, to put on”)')!;
const TO_LOOM = meaningKey({ pos: 'verb', headword: 'мрі́ти' },
	'to loom (to appear indistinctly, e.g. when seen on the horizon or through the murk)')!;
const BEAT_IN = meaningKey({ pos: 'verb', headword: 'вби́ти' },
	'to beat in, to drive in, to hammer in, to stick in (insert something into a surface or object with force)')!;
const INTERESTING = 'adj|ціка́во|it is interesting';
const INDIFFERENT = 'adj|ба́йдуже|does not matter, is all the same, is a matter of indifference';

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
	мріти: TO_LOOM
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
	цікаво: INTERESTING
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

/** By the story's slug. */
export const STORY_MEANINGS: Readonly<Record<string, Chosen>> = {
	'anansi-i-mudrist': { стати: TO_BECOME, сіяти: 'verb|сі́яти|to sow', цікаво: INTERESTING },
	'avtobus-nomer-shist': { так: YES },
	'babusyni-banany': { стати: TO_BECOME, цікаво: INTERESTING, якось: ONCE },
	'bidnyi-vovk': { верх: TOP },
	'choho-zh-vony-zradily': { тихо: 'adj|ти́хо|quiet' },
	'chuzhyi-pidzhak': { Богдан: 'name|Богда́н|a male given name, Bohdan' },
	'chyi-tse-harbuz': { сіяти: 'verb|сі́яти|to sow', сісти: SAT_DOWN, зварити: TO_COOK },
	'de-rudyi-kit': { так: YES },
	'desiat-robitnykiv': { чисто: 'adj|чи́сто|clean', зварити: TO_COOK },
	'duzhe-vysokyi-cholovik': { сісти: SAT_DOWN },
	'dva-stiltsi': { нести: 'verb|нести́|to carry (on foot)', так: YES },
	'dytyna-visliuk': { мати: MOTHER },
	'ivasyk-ta-tarasyk': { рак: CRAYFISH },
	'kanikuly-z-babuseiu': { якось: ONCE },
	'kava-bez-tsukru': { солодкий: 'adj|соло́дкий|sweet (having a pleasant taste)', так: YES },
	'korzhyk': { лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, вбити: BEAT_IN, зварити: TO_COOK },
	'koza-dereza': { лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, стати: TO_BECOME, сісти: SAT_DOWN, коса: 'noun|коса́|scythe' },
	'koza-sobaka-ta-korova': { байдуже: INDIFFERENT },
	'kurka-i-bahatonizhka': { копати: 'verb|ко́пати|to kick', копнути: 'verb|ко́пнути|to kick', рахунок: 'noun|раху́нок|score' },
	'kurka-i-orel': { плата: 'noun|пла́та|pay, payment', якось: ONCE },
	'kutsa-lysytsia': { лисичка: LITTLE_FOX, стати: TO_BECOME },
	'lift-ne-pratsiuie': { жити: 'verb|жи́ти|to live', сходи: 'noun|схо́ди|stairs, staircase, stairway' },
	'lysychka-i-rak': { лисичка: LITTLE_FOX, рак: CRAYFISH, заклад: 'noun|закла́д|wager, bet' },
	'lysychka-i-zhuravel': { лисичка: LITTLE_FOX, зварити: TO_COOK, добре: ALL_RIGHT, сумно: 'adv|су́мно|sadly, mournfully' },
	'mahozve': {
		стати: TO_BECOME, сісти: SAT_DOWN, страшно: 'adj|стра́шно|frightful, terrifying, dreadful, (one is) frightened, scared', холодно: IT_IS_COLD, якось: ONCE
	},
	'malenka-nasinynka-istoriia-vanhari-maatai': { стати: TO_BECOME, захід: 'noun|за́хід|sunset', проводити: TO_SPEND },
	'mistse-nomer-simnadtsiat': { Львів: 'name|Львів|Lviv (a city, the administrative center of Lviv Oblast, in western Ukraine)', Леся: 'name|Ле́ся|a diminutive, Lesia, of the female given name Оле́ся (Olésya)', звичайно: OF_COURSE, число: 'noun|число́|The day of a month; a date.', стати: TO_BECOME },
	'moia-persha-podorozh-do-velykoho-mista': { захід: 'noun|за́хід|west (compass point)', цікаво: INTERESTING },
	'novyi-dim': { так: YES },
	'nozibele-i-try-volosyny': { зварити: TO_COOK },
	'pan-kotskyi': { лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, вибігати: RUN_OUT, зварити: TO_COOK, лист: 'noun|лист|leaves' },
	'pisnia-sakimy': { стати: TO_BECOME, якось: ONCE },
	'pokarannia': { байдуже: INDIFFERENT },
	'pro-dvokh-tsapiv': { тісно: 'adj|ті́сно|tight, cramped' },
	'rukavychka': { лисичка: LITTLE_FOX, зайчик: LITTLE_HARE },
	'solomianyi-bychok': { лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, стати: TO_BECOME, сісти: SAT_DOWN, вибігати: RUN_OUT, птиця: 'noun|пти́ця|poultry', світ: 'noun|світ|light' },
	'stara-fotohrafiia': { молодий: 'adj|молоди́й|young' },
	'taras-znaie-dorohu': { поїхати: TO_GO, світити: 'verb|світи́ти|to shine, to glow, to radiate or reflect light', гора: 'noun|гора́|mountain', гриб: 'noun|гриб|mushroom, toadstool', так: YES },
	'telesyk': { стати: TO_BECOME, мати: MOTHER },
	'try-mishky-khytroshchiv': { лисичка: LITTLE_FOX },
	'tsap-ta-baran': { верх: TOP },
	'vid-zaichyka': { зайчик: LITTLE_HARE },
	'vorona-i-hadiuka': { лисичка: LITTLE_FOX },
	'zapyska-na-dveriakh': { швидкий: 'adj|швидки́й|fast, quick' },
	'zavziatyi-zaiets': { зайчик: LITTLE_HARE, стати: TO_BECOME },
	'zimbehvire': { проводити: TO_SPEND, якось: ONCE }
};
