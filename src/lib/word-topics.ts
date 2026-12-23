// Words by topic (/topics): twelve everyday situations, ten words each, to
// hear, practise and add to the flashcards. The flashcards bring each word
// back in its own time, so nothing here keeps a schedule of its own.
//
// Why situations and not kinds of things ("fruit", "furniture"): words of one
// kind taught together (knife, fork, spoon) were slower to learn than
// unrelated ones, and words of one scene (beach, sunny, swim) quicker
// (Tinkham 1994, https://ideals.illinois.edu/items/19069). It is not settled:
// with 133 students words of one kind scored no worse on the test, but were
// mixed up with each other more often
// (https://eric.ed.gov/?id=EJ1221509). So each topic mixes things, actions and
// qualities, and tests/word-topics.test.ts holds these:
// - no pair of opposites and no two words for nearly the same thing in one topic
//   (праворуч is here without ліворуч);
// - no two words of one topic that begin with the same three letters;
// - no word in two topics.
// That there are ten to a topic is the site's own choice: with the time between
// repeats equal, sets of 4, 10 and 20 made little difference (Nakata and Webb
// 2016, "Does studying vocabulary in smaller sets increase learning?").
//
// The words are entries of the dictionary, with its stress. The English is the
// site's own and gives the meaning the topic needs.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.
import type { DialogueId } from './dialogues.ts';
import { phraseLines, type Phrase } from './phrases.ts';
import { returning } from './returns.ts';

export const WORD_TOPIC_IDS = [
	'cafe', 'cooking', 'market', 'town', 'journey', 'home', 'clothes', 'family', 'work', 'study', 'walk', 'doctor'
] as const;
export type WordTopicId = (typeof WORD_TOPIC_IDS)[number];

export const WORD_TOPICS: Readonly<Record<WordTopicId, readonly Phrase[]>> = {
	cafe: phraseLines(`
		ка́ва = coffee
		чай = tea
		цу́кор = sugar
		ті́стечко = a small cake, a pastry
		меню́ = menu
		офіціа́нт = waiter
		замовля́ти = to order
		смачни́й = tasty
		раху́нок = the bill
		готі́вка = cash
	`),
	cooking: phraseLines(`
		ку́хня = kitchen
		вече́ря = dinner, evening meal
		карто́пля = potato, potatoes
		цибу́ля = onion
		сіль = salt
		ніж = knife
		рі́зати = to cut
		вари́ти = to boil, to cook in water
		гаря́чий = hot
		тарі́лка = plate
	`),
	market: phraseLines(`
		ри́нок = market
		я́блуко = apple
		помідо́р = tomato
		сир = cheese; curd cheese
		сві́жий = fresh
		деше́вий = cheap
		гро́ші = money
		купува́ти = to buy
		паке́т = bag
		че́рга = queue, line
	`),
	town: phraseLines(`
		мі́сто = city, town
		ву́лиця = street
		пло́ща = square
		буди́нок = building, house
		апте́ка = pharmacy
		зупи́нка = stop (for a bus or tram)
		шука́ти = to look for
		право́руч = on the right
		дале́ко = far
		пі́шки = on foot
	`),
	journey: phraseLines(`
		вокза́л = station
		по́їзд = train
		квито́к = ticket
		валі́за = suitcase
		ваго́н = carriage, train car
		па́спорт = passport
		кордо́н = border
		до́вгий = long
		подорожува́ти = to travel
		запі́знюватися = to be late
	`),
	home: phraseLines(`
		кімна́та = room
		две́рі = door
		вікно́ = window
		лі́жко = bed
		дзе́ркало = mirror
		ключ = key
		по́верх = floor, storey
		сусі́д = neighbour (a man)
		за́тишний = cosy
		прибира́ти = to tidy, to clean
	`),
	clothes: phraseLines(`
		о́дяг = clothes
		соро́чка = shirt
		су́кня = dress
		шкарпе́тка = sock
		взуття́ = shoes, footwear
		кише́ня = pocket
		ро́змір = size
		те́плий = warm
		чи́стий = clean
		носи́ти = to wear; to carry
	`),
	family: phraseLines(`
		роди́на = family
		гість = guest
		весі́лля = wedding
		подару́нок = present, gift
		торт = cake (for a party)
		кві́тка = flower
		ону́к = grandson
		щасли́вий = happy
		святкува́ти = to celebrate
		обійма́ти = to hug
	`),
	work: phraseLines(`
		прокида́тися = to wake up
		сніда́нок = breakfast
		робо́та = work, job
		о́фіс = office
		коле́га = colleague
		зу́стріч = meeting
		лист = letter, email
		поча́ток = beginning, start
		зарпла́та = salary, pay
		вто́млений = tired
	`),
	study: phraseLines(`
		уро́к = lesson
		вчи́тель = teacher (a man)
		зо́шит = notebook, exercise book
		ру́чка = pen
		сторі́нка = page
		пита́ння = question
		поми́лка = mistake
		і́спит = exam
		легки́й = easy; light
		розумі́ти = to understand
	`),
	walk: phraseLines(`
		пого́да = weather
		со́нце = sun
		не́бо = sky
		дощ = rain
		ві́тер = wind
		хо́лодно = it’s cold
		парасо́лька = umbrella
		ліс = forest
		рі́чка = river
		гуля́ти = to go for a walk
	`),
	doctor: phraseLines(`
		лі́кар = doctor
		хво́рий = ill, sick
		болі́ти = to hurt, to ache
		голова́ = head
		го́рло = throat
		живі́т = stomach, belly
		ка́шель = cough
		температу́ра = temperature, fever
		реце́пт = prescription; recipe
		відпочива́ти = to rest
	`)
};

export const isWordTopic = (id: string): id is WordTopicId => (WORD_TOPIC_IDS as readonly string[]).includes(id);
export const topicPath = (id: WordTopicId): string => `/topics/${id}`;

/** Which topics were practised, kept as the dialogues are, for the tick on /topics. No topic is asked for again: its words come back as flashcards. */
export const topicReturns = returning(WORD_TOPIC_IDS);

/** The topic after this one, and after the last the first again. */
export const topicAfter = (id: WordTopicId): WordTopicId =>
	WORD_TOPIC_IDS[(WORD_TOPIC_IDS.indexOf(id) + 1) % WORD_TOPIC_IDS.length];

/** The everyday dialogue set in the same place, to meet such words in use. */
export const TOPIC_DIALOGUE: Readonly<Partial<Record<WordTopicId, DialogueId>>> = {
	cafe: 'cafe', market: 'shop', town: 'directions', doctor: 'doctor', family: 'grandma', home: 'flat'
};
