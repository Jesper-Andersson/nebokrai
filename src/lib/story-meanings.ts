// What a word means in a story, where that is not what its card would open on:
// ба́тько in one tale is a father and in the next the parents, and жив in every
// one of them is "lived", never "alive". By the story's slug, then by the word
// as the dictionary writes it, a meaning as chosen-meanings.ts keeps it. The
// card shows it first (gloss.ts), and a word saved from the story is saved
// with it (meaning.ts).
//
// Every word of the 73 stories was pressed, about 18,000 times, and the card
// read beside its sentence (2026-12-25). One choice holds for a whole story,
// so a word with two meanings in it (за хвіст, "by the tail", and шви́дше за
// ме́не, "than me") has none, and its card lists both. Written and checked by
// AI. Server only: a story's page gets its own part. tests/meaning.test.ts
// holds each line to the dictionary and to its story.
import type { Chosen } from './chosen-meanings.ts';

const THAT = 'det|той|that';
const UNTIL = 'conj|по́ки|until, before';
const HIM = 'pron|його́|accusative of він: him';
const THEM = 'pron|їх|genitive/accusative of вони́';
const WHAT = 'pron|що|what (interrogative pronoun)';
const WHETHER = 'particle|чи|if, whether';
const NEAR = 'prep|ко́ло|around (near)';
const AFTER = 'prep|че́рез|in, after (time)';
const TIME = 'noun|час|time';
const PARENTS = 'noun|ба́тько|parents';
const TO_LIVE = 'verb|жи́ти|to live';
const FASTER = 'adj|шви́дший|comparative degree of швидки́й: faster, quicker';
const BROTHER = 'noun|брат|brother (biological sibling)';
const SECOND = 'adj|дру́гий|second';
const THEN = 'conj|то|then';
const AND = 'conj|а|and, and yet, but';
const DEAR = 'adj|лю́бий|dear, beloved';
const TO_ROAR = 'verb|реві́ти|to roar (to make a loud deep noise)';
const DAD = 'noun|та́то|dad';
const STEEP = 'adj|крути́й|steep, precipitous';
const NEITHER = 'adv|ні|neither, nor';
const GOOD = 'adj|га́рний|good, nice, pleasant';
const LIKE = 'conj|як|as, like';
const FOLLOWING = 'prep|за|indicating following, supervision, tracking, etc.';
const WELL = 'intj|ну|well ... !, so ... ! (used in encouragements)';
const MOTHER = 'noun|ма́ти|mother';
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
const INTERESTING = 'adj|ціка́во|it is interesting';
const INDIFFERENT = 'adj|ба́йдуже|does not matter, is all the same, is a matter of indifference';
const YES = 'intj|так|yes';
const OF_COURSE = 'intj|звича́йно|of course, certainly';

export const STORY_MEANINGS: Readonly<Record<string, Chosen>> = {
	'anansi-i-mudrist': {
		стати: TO_BECOME, сіяти: 'verb|сі́яти|to sow', цікаво: INTERESTING, тато: DAD, поділитися: 'verb|поділи́тися|to share', за: FOLLOWING
	},
	'avtobus-nomer-shist': {
		так: YES
	},
	'babusyni-banany': {
		стати: TO_BECOME, цікаво: INTERESTING, якось: ONCE,
		чарівний: 'adj|чарівни́й|magic, magical (having supernatural talents, properties or qualities attributed ', ні: NEITHER, через: AFTER,
		'коли-небудь': 'adv|коли́-не́будь|ever (at any time)', звичайно: OF_COURSE, батько: PARENTS
	},
	'bidnyi-vovk': {
		верх: TOP, з: 'prep|з|from (from inside a place, e.g., a building or a geographical place)', коли: 'conj|коли́|if', то: THEN,
		дати: 'verb|да́ти|to beat, to hit, to pound', рот: 'noun|рот|mouth', сісти: SAT_DOWN, живий: 'adj|живи́й|live, alive',
		напитися: "verb|напи́тися|to have a drink, to quench/slake one's thirst, to wet one's whistle", рука: 'noun|рука́|hand', брат: BROTHER,
		дістати: 'verb|діста́ти|to reach, to touch', хоч: 'particle|хоч|at least, if only'
	},
	'borshch': {
		що: WHAT
	},
	'chervona-kurochka': {
		курочка: 'noun|ку́рочка|endearing diminutive of ку́рка: (small) hen', водити: 'verb|води́ти|to lead, to conduct',
		його: 'pron|його́|accusative of воно́: it'
	},
	'choho-zh-vony-zradily': {
		тихо: 'adj|ти́хо|quiet', сісти: SAT_DOWN, коло: NEAR, чи: WHETHER,
		збиратися: 'verb|збира́тися|to gather, to assemble, to congregate, convene',
		витягти: 'verb|ви́тягти|to pull out (to remove from something)', битися: 'verb|би́тися|to writhe, to toss about'
	},
	'chomu-u-hipopotamiv-nemaie-shersti': {
		за: 'prep|за|[with accusative]; indicating exchange value: for'
	},
	'chudova-zama': {
		мило: 'noun|ми́ло|soap'
	},
	'chuzhyi-pidzhak': {
		Богдан: 'name|Богда́н|a male given name, Bohdan', одягнути: 'verb|одягну́ти|to put on, to don (:garment, accessory)',
		важкий: 'adj|важки́й|hard, difficult'
	},
	'chyi-tse-harbuz': {
		сіяти: 'verb|сі́яти|to sow', сісти: SAT_DOWN, зварити: TO_COOK, що: WHAT, а: AND, будинок: 'noun|буди́нок|building',
		штука: 'noun|шту́ка|piece (single item belonging to a class of similar items)', за: 'prep|за|[with accusative]; than'
	},
	'de-rudyi-kit': {
		так: YES, його: HIM, Іван: 'name|Іва́н|a male given name, Ivan, equivalent to English John or Russian Ива́н (Yván)',
		то: 'conj|то|in that case'
	},
	'desiat-robitnykiv': {
		чисто: 'adj|чи́сто|clean', зварити: TO_COOK
	},
	'duzhe-vysokyi-cholovik': {
		сісти: SAT_DOWN
	},
	'dva-stiltsi': {
		нести: 'verb|нести́|to carry (on foot)', так: YES
	},
	'dvi-kizochky': {
		один: 'num|оди́н|one (1)', бік: 'noun|бік|side, flank', крутий: STEEP, другий: SECOND
	},
	'dytyna-visliuk': {
		мати: MOTHER, зрозуміти: 'verb|зрозумі́ти|to grasp, to understand, to comprehend', захворіти: 'verb|захворі́ти|to fall ill, to sicken'
	},
	'holodnyi-krokodyl': {
		поки: UNTIL
	},
	'ivasyk-ta-tarasyk': {
		рак: CRAYFISH, би: 'particle|би|would, expresses an unreal/hypothetical statement (following a consonant)', за: FOLLOWING
	},
	'kanikuly-z-babuseiu': {
		якось: ONCE, жити: TO_LIVE, покупець: 'noun|покупе́ць|buyer, purchaser', проговорити: 'verb|проговори́ти|to talk (for a while)', їх: THEM
	},
	'kava-bez-tsukru': {
		солодкий: 'adj|соло́дкий|sweet (having a pleasant taste)', так: YES
	},
	'khto-na-kukhni': {
		за: 'prep|за|[with accusative]; indicating future time interval: in'
	},
	'korzhyk': {
		лисичка: LITTLE_FOX, зайчик: LITTLE_HARE,
		вбити: 'verb|вби́ти|to beat in, to drive in, to hammer in, to stick in (insert something into a surf', зварити: TO_COOK, другий: SECOND,
		завести: 'verb|завести́|to start', рот: 'noun|рот|mouth', поки: 'conj|по́ки|so long as, while', ну: WELL, то: THEN, його: HIM
	},
	'koza-dereza': {
		лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, сісти: SAT_DOWN, коса: 'noun|коса́|scythe', пити: 'verb|пи́ти|to drink', любий: DEAR,
		привезти: 'verb|привезти́|to bring, to fetch (to transport to a place by vehicle)',
		півник: 'noun|пі́вник|diminutive of пі́вень (“rooster”)', добро: 'noun|добро́|goods, property',
		прогнати: 'verb|прогна́ти|to drive away, to chase away (to force to leave)',
		за: 'prep|за|[with accusative]; indicating exchange value: for'
	},
	'koza-sobaka-ta-korova': {
		байдуже: INDIFFERENT, винний: 'adj|ви́нний|indebted', її: 'pron|її́|genitive/accusative of вона́'
	},
	'kurka-i-bahatonizhka': {
		копати: 'verb|ко́пати|to kick', копнути: 'verb|ко́пнути|to kick', рахунок: 'noun|раху́нок|score',
		забити: 'verb|заби́ти|to score, to bang in (:goal)', гол: 'noun|гол|goal', ворота: 'noun|воро́та|goal', швидший: FASTER,
		середина: 'noun|сере́дина|inside (inner part of something)', поки: UNTIL
	},
	'kurka-i-orel': {
		плата: 'noun|пла́та|pay, payment', якось: ONCE, позичити: 'verb|пози́чити|to lend', підшити: 'verb|підши́ти|to sew on, to line',
		курча: 'noun|курча́|chick, young chicken', земля: 'noun|земля́|land', шафа: 'noun|ша́фа|cabinet, cupboard',
		позичила: 'verb|пози́чити|to borrow', позичену: 'verb|пози́чити|to borrow', його: HIM
	},
	'kutsa-lysytsia': {
		лисичка: LITTLE_FOX, стати: TO_BECOME, любий: DEAR, золотий: 'adj|золоти́й|golden, gold', швидший: FASTER,
		дарма: "adj|дарма́|it doesn't matter, one does not care", що: WHAT
	},
	'lift-ne-pratsiuie': {
		жити: TO_LIVE, сходи: 'noun|схо́ди|stairs, staircase, stairway', за: 'prep|за|[with accusative]; indicating future time interval: in'
	},
	'lyst-dlia-ivana': {
		лист: 'noun|лист|letter', Іван: 'name|Іва́н|a male given name, Ivan, equivalent to English John or Russian Ива́н (Yván)', що: WHAT, а: AND
	},
	'lysychka-i-rak': {
		лисичка: LITTLE_FOX, рак: CRAYFISH, заклад: 'noun|закла́д|wager, bet',
		лізти: 'verb|лі́зти|to clamber, to crawl, to scramble (through, into, under)', через: AFTER,
		раз: 'adv|раз|once, one day, once upon a time', стати: TO_BECOME, то: THEN, побитися: 'verb|поби́тися|to bet (побитися об заклад)',
		швидший: FASTER, ну: WELL
	},
	'lysychka-i-zhuravel': {
		лисичка: LITTLE_FOX, зварити: TO_COOK, добре: 'intj|до́бре|OK, all right', сумно: 'adv|су́мно|sadly, mournfully', поки: UNTIL,
		радий: 'adj|ра́дий|glad', дістав: 'verb|діста́ти|to get, to obtain, to receive'
	},
	'mahozve': {
		стати: TO_BECOME, сісти: SAT_DOWN, страшно: 'adj|стра́шно|frightful, terrifying, dreadful, (one is) frightened, scared',
		холодно: 'adj|хо́лодно|it is cold', якось: ONCE, жити: TO_LIVE, палити: 'verb|пали́ти|to burn (to cause to be consumed by fire)',
		група: 'noun|гру́па|group', важкий: 'adj|важки́й|hard, difficult', то: THEN, вулиця: 'noun|ву́лиця|street', їх: THEM,
		через: 'prep|че́рез|because of, due to', бруд: 'noun|бруд|dirt, grime, filth',
		витягати: 'verb|витяга́ти|to pull out (to remove from something)', зрозуміти: 'verb|зрозумі́ти|to grasp, to understand, to comprehend',
		щось: 'pron|щось|something', раз: 'noun|раз|time (instance or occurrence)',
		поважний: 'adj|пова́жний|serious (whose actions are thoughtful, mature and worthy of attention or trust)',
		виповнитися: 'verb|ви́повнитися|to turn (of age)', а: AND, час: TIME, здаватися: 'verb|здава́тися|to give up, to give in', коло: NEAR,
		ті: THAT, тому: THAT
	},
	'malenka-nasinynka-istoriia-vanhari-maatai': {
		стати: TO_BECOME, захід: 'noun|за́хід|sunset', проводити: TO_SPEND, час: TIME, батько: PARENTS
	},
	'mistse-nomer-simnadtsiat': {
		Львів: 'name|Львів|Lviv (a city, the administrative center of Lviv Oblast, in western Ukraine)',
		Леся: 'name|Ле́ся|a diminutive, Lesia, of the female given name Оле́ся (Olésya)', звичайно: OF_COURSE,
		число: 'noun|число́|The day of a month; a date.', стати: TO_BECOME, що: WHAT,
		за: 'prep|за|[with accusative]; Indicating reason for positive or negative reaction or verdic'
	},
	'moia-persha-podorozh-do-velykoho-mista': {
		цікаво: INTERESTING, міцно: 'adv|мі́цно|tightly', зрозуміти: 'verb|зрозумі́ти|to realize, to become aware', назва: 'noun|на́зва|name',
		перервати: 'verb|перерва́ти|to interrupt, to break off, to discontinue',
		решта: 'noun|ре́шта|change (balance of money returned to a purchaser who handed over more than the e', чи: WHETHER,
		заплющити: "verb|заплю́щити|to close (one's eyes)", око: 'noun|о́ко|eye', через: AFTER, ті: THAT, ще: 'adv|ще|still'
	},
	'novyi-dim': {
		так: YES, за: 'prep|за|[with accusative]; indicating future time interval: in', гарний: GOOD,
		ви: 'pron|ви|you (second-person plural or formal)'
	},
	'nozibele-i-try-volosyny': {
		зварити: TO_COOK, другий: SECOND, зрозуміти: 'verb|зрозумі́ти|to realize, to become aware', брат: BROTHER, його: HIM,
		самий: 'adj|сами́й|alone, by oneself', за: 'prep|за|indicating position on the other side of something: behind, over'
	},
	'pan-kotskyi': {
		лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, вибігати: RUN_OUT, зварити: TO_COOK, лист: 'noun|лист|leaves',
		вивезти: 'verb|ви́везти|to take out (by vehicle), to remove', його: HIM, згодитися: 'verb|зго́дитися|to agree to, to consent to',
		би: 'particle|би|would, expresses an unreal/hypothetical statement (following a consonant)',
		я: 'pron|я|I (first-person singular subject pronoun)',
		з: 'prep|з|with (somebody, with a comitative meaning; otherwise, to express "with/using/thr',
		доводити: 'verb|дово́дити|to bring, to lead, to accompany (:somebody to a place)',
		простягтися: 'verb|простягти́ся|to stretch out (of a person, animal: to lie fully extended)',
		повернути: 'verb|поверну́ти|to turn (change the direction or orientation of)', схопитися: 'verb|схопи́тися|to jump up', їх: THEM,
		ті: THAT, просили: 'verb|проси́ти|to invite', прошу: 'verb|проси́ти|to invite'
	},
	'pisnia-sakimy': {
		якось: ONCE, батьки: 'noun|батьки́|parents, mother and father',
		чотирирічний: 'adj|чотирирі́чний|four-year-old (attributive), four years old (predicative) (having an age of four',
		шестирічний: 'adj|шестирі́чний|six-year-old (attributive), six years old (predicative) (having an age of six ye',
		земля: 'noun|земля́|land', тато: DAD, здаватися: 'verb|здава́тися|to give up, to give in', провести: 'verb|провести́|to accompany',
		ноші: 'noun|но́ші|stretcher', за: 'prep|за|[with accusative]; Indicating reason for positive or negative reaction or verdic'
	},
	'pokarannia': {
		байдуже: INDIFFERENT, зле: 'adj|зле|ill, unwell', їх: THEM
	},
	'pomsta-voskoida': {
		поки: UNTIL, за: FOLLOWING, через: AFTER, особливий: 'adj|особли́вий|special, particular', як: LIKE,
		жало: 'noun|жа́ло|sting (pointed portion of an insect or arachnid used for attack)', провести: 'verb|провести́|to accompany',
		узбіччя: 'noun|узбі́ччя|edge, verge (of forest, field, etc.)', цей: 'det|цей|this', розвести: 'verb|розвести́|to make, to start (:fire)',
		перервати: 'verb|перерва́ти|to interrupt, to break off, to discontinue', вивернути: 'verb|ви́вернути|to twist, to wrench',
		сонний: 'adj|со́нний|sleepy (feeling the need for sleep)'
	},
	'pro-dvokh-tsapiv': {
		тісно: 'adj|ті́сно|tight, cramped', поки: UNTIL, тому: THAT
	},
	'rakhuiemo-tvaryn': {
		ревіти: TO_ROAR
	},
	'rishennia': {
		молодий: 'adj|молоди́й|young', паперовий: 'adj|паперо́вий|paper (attributive)',
		обгортка: 'noun|обго́ртка|wrapper (something that is wrapped around something else as a cover or protectio',
		босий: 'adj|бо́сий|barefoot, barefooted', час: TIME, вирішити: 'verb|ви́рішити|to solve', вирішувати: 'verb|вирі́шувати|to solve',
		восьмирічний: 'adj|восьмирі́чний|eight-year-old (attributive), eight years old (predicative) (having an age of ei',
		запропонувати: 'verb|запропонува́ти|to suggest'
	},
	'rukavychka': {
		лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, ревіти: TO_ROAR, ту: THAT, край: 'noun|край|edge'
	},
	'shcho-skazala-sestra-vuzi': {
		наробити: 'verb|нароби́ти|to cause, to bring about, to do (trouble, harm, a mess)', батько: PARENTS,
		зламатися: 'verb|злама́тися|to fracture (break)', ні: NEITHER,
		за: 'prep|за|[with accusative]; Indicating reason for positive or negative reaction or verdic', як: LIKE
	},
	'shcho-ty-robysh': {
		плескати: 'verb|плеска́ти|to clap (to applaud)'
	},
	'shist-salativ': {
		зустріти: 'verb|зустрі́ти|to meet, to receive, to greet',
		Іван: 'name|Іва́н|a male given name, Ivan, equivalent to English John or Russian Ива́н (Yván)', самий: 'adj|сами́й|alone, by oneself',
		їх: THEM
	},
	'simeinyi-retsept': {
		поки: UNTIL, як: LIKE, шафа: 'noun|ша́фа|cabinet, cupboard',
		з: 'prep|з|from (from inside a place, e.g., a building or a geographical place)', тому: THAT
	},
	'solomianyi-bychok': {
		лисичка: LITTLE_FOX, зайчик: LITTLE_HARE, стати: TO_BECOME, сісти: SAT_DOWN, вибігати: RUN_OUT, птиця: 'noun|пти́ця|poultry',
		світ: 'noun|світ|light', проїсти: 'verb|прої́сти|to spend (money) on food', причепитися: 'verb|причепи́тися|to pester',
		бір: 'noun|бір|pinewood, pine forest, coniferous forest', поки: UNTIL, зараз: 'adv|за́раз|right away, immediately, instantly',
		швидший: FASTER, ще: 'adv|ще|still', ні: NEITHER, зоря: 'noun|зоря́|dawn', воля: 'noun|во́ля|freedom, liberty', вони: 'pron|вони́|they',
		він: 'pron|він|he', притягти: 'verb|притягти́|to bring, to summon', радий: 'adj|ра́дий|glad', ну: WELL, ту: THAT
	},
	'stara-fotohrafiia': {
		молодий: 'adj|молоди́й|young', за: 'prep|за|indicating position on the other side of something: behind, over'
	},
	'taras-znaie-dorohu': {
		поїхати: 'verb|пої́хати|to go (by vehicle), to drive, to ride', світити: 'verb|світи́ти|to shine, to glow, to radiate or reflect light',
		гора: 'noun|гора́|mountain', гриб: 'noun|гриб|mushroom, toadstool', так: YES
	},
	'telesyk': {
		мати: MOTHER, тато: DAD, плисти: 'verb|плисти́|to sail',
		напитися: "verb|напи́тися|to have a drink, to quench/slake one's thirst, to wet one's whistle", коваль: 'noun|кова́ль|smith, blacksmith',
		гуляти: 'verb|гуля́ти|to spend time with fun, to have fun', робитися: 'verb|роби́тися|to occur, to happen',
		за: 'prep|за|[with accusative]; indicating place of holding: by', топити: 'verb|топи́ти|to stoke (fireplace, oven, furnace)',
		пристати: 'verb|приста́ти|to put in (of a boat)'
	},
	'tinhi-ta-korovy': {
		минути: 'verb|мину́ти|to pass, to elapse, to go by (of time, life, events, feelings, etc.)', аж: 'adv|аж|till, until',
		солдат: 'noun|солда́т|soldier (male or female)'
	},
	'tom-prodavets-bananiv': {
		підтримувати: 'verb|підтри́мувати|to provide physical support, to hold up, to prop up, to underpin', вони: 'pron|вони́|they'
	},
	'try-mishky-khytroshchiv': {
		лисичка: LITTLE_FOX, виноград: 'noun|виногра́д|grapes', коли: 'conj|коли́|if', чи: WHETHER, по: 'prep|по|[with locative]; after',
		весь: 'pron|весь|all, the whole', витягти: 'verb|ви́тягти|to pull out (to remove from something)',
		небіж: 'noun|не́біж|endearing term of address for a younger man', вік: 'noun|вік|lifetime', поки: UNTIL
	},
	'tsap-ta-baran': {
		верх: TOP, чоловік: 'noun|чолові́к|husband', жінка: 'noun|жі́нка|wife',
		прогнати: 'verb|прогна́ти|to drive away, to chase away (to force to leave)', збиратися: 'verb|збира́тися|to prepare, to get ready',
		вовчий: "adj|во́вчий|wolfish, wolf's, lupine", подати: 'verb|пода́ти|hand over, hand (to)',
		самий: 'pron|са́мий|the very, the selfsame, the very same', молодець: 'noun|молоде́ць|brave young fellow, brave young man',
		брат: BROTHER, гарний: GOOD, компанія: 'noun|компа́нія|party, crew', його: HIM, їх: THEM, то: THEN, сісти: SAT_DOWN,
		нижче: 'adv|ни́жче|below', схопитися: 'verb|схопи́тися|to jump up', ті: THAT, ту: THAT
	},
	'vid-zaichyka': {
		зайчик: LITTLE_HARE, бігти: 'verb|бі́гти|to run', коло: NEAR, їх: THEM,
		зачепитися: 'verb|зачепи́тися|to catch, to get caught, to snag, to get snagged, to hook', що: WHAT, а: AND,
		нести: 'verb|нести́|to carry (on foot)', "розв'язати": "verb|розв'яза́ти|to unbind, to unfasten, to undo, to untie",
		дістати: 'verb|діста́ти|to fetch, to take, to take out (from, e.g., the fridge or a box; followed by the',
		гладити: "verb|гла́дити|to stroke, to caress (pass one's hand over, touching lightly)",
		за: 'prep|за|[with accusative]; indicating place of holding: by', садити: 'verb|сади́ти|to seat, to sit (cause to be seated)'
	},
	'vohon': {
		палити: 'verb|пали́ти|to burn (to cause to be consumed by fire)'
	},
	'vorona-i-hadiuka': {
		лисичка: LITTLE_FOX, жити: TO_LIVE, плач: 'noun|плач|crying, weeping', крутий: STEEP, винний: 'adj|ви́нний|guilty',
		минув: 'verb|мину́ти|to pass, to elapse, to go by (of time, life, events, feelings, etc.)', за: FOLLOWING
	},
	'voskovi-dity': {
		восковий: 'adj|воскови́й|wax', брат: BROTHER, батько: PARENTS, через: 'prep|че́рез|because of, due to'
	},
	'vovk-viitom': {
		війт: 'noun|війт|head of a village', раз: 'adv|раз|once, one day, once upon a time', могти: 'verb|могти́|to be able; can',
		хіба: 'particle|хіба́|perhaps, maybe', сісти: SAT_DOWN, чи: WHETHER, дух: 'noun|дух|breathing'
	},
	'yak-kalai-rozmovliaie-z-kvitamy': {
		любий: DEAR, коло: NEAR, зеленіти: 'verb|зелені́ти|to become green, to go green, to turn green', дорогий: 'adj|дороги́й|dear'
	},
	'zapyska-na-dveriakh': {
		швидкий: 'adj|швидки́й|fast, quick', та: THAT
	},
	'zavziatyi-zaiets': {
		зайчик: LITTLE_HARE, я: 'pron|я|I (first-person singular subject pronoun)', далі: 'adv|да́лі|next, then (in sequence of events / items)',
		бути: 'verb|бу́ти|to be', чути: 'verb|чу́ти|to feel, to sense', самісінький: 'adj|самі́сінький|the very, the very same',
		бігти: 'verb|бі́гти|to run', його: HIM
	},
	'zimbehvire': {
		проводити: TO_SPEND, якось: ONCE, зажити: 'verb|зажи́ти|to start living (differently from the way one used to live)',
		щасливо: 'adv|щасли́во|happily (in a happy manner)', подати: 'verb|пода́ти|hand over, hand (to)', через: AFTER,
		відрядження: 'noun|відря́дження|business trip', стягнути: 'verb|стягну́ти|to pull, to pull away, to pull off',
		зачепитися: 'verb|зачепи́тися|to catch, to get caught, to snag, to get snagged, to hook', коло: NEAR, жити: TO_LIVE, чи: WHETHER,
		за: 'prep|за|[with accusative]; indicating place of holding: by'
	}
};

/**
 * Two neighbours that are an entry of their own elsewhere and not in this
 * story: Маґо́зве lives on the street, на ву́лиці, which as one entry is
 * "outdoors", and «пішо́в я з рушни́цею» is not "I'm from". Those that hardly
 * ever are, as «як би», are in search/phrase-at.ts.
 */
export const NOT_A_PHRASE: Readonly<Record<string, readonly string[]>> = {
	'bidnyi-vovk': ['на руку'],
	'chyi-tse-harbuz': ['у мене'],
	'de-rudyi-kit': ['у мене'],
	'dvi-kizochky': ['з одного боку'],
	'dytyna-visliuk': ['як тільки'],
	'mahozve': ['на вулиці'],
	'moia-persha-podorozh-do-velykoho-mista': ['все ще', 'заплющити очі'],
	'pan-kotskyi': ['я з'],
	'pomsta-voskoida': ['все ще'],
	'solomianyi-bychok': ['ще ні'],
	'stara-fotohrafiia': ['все ще', 'мати багато роботи'],
	'try-mishky-khytroshchiv': ['по всьому'],
	'vorona-i-hadiuka': ['не минути'],
	'vovk-viitom': ['може бути'],
	'zavziatyi-zaiets': ['я з', 'далі буде']
};
