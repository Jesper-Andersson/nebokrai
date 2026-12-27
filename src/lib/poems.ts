// Poems for adults (/poems): twelve classic Ukrainian poems, from four lines to
// 28, each line of eleven of them with its English. The stories of /read are for children, and a
// learner who has outgrown them had only texts of their own to bring.
//
// Why poems: 160 learners of French aged 13 and 14 read either poems or factual
// texts matched to them in length, topic and vocabulary, and learnt the texts'
// own words best from the poems
// (https://nul.repository.guildhe.ac.uk/id/eprint/2023/1/MLJ-23-0148-04.R1_Proof_hi_revision.pdf).
// No such study of adults was found, nor of Ukrainian. Why a meaning in English
// for each word: 42 studies together found 45% of the words learnt with
// meanings beside the text and 27% without, and more with meanings in the
// reader's own language
// (https://cambridge.org/core/journals/studies-in-second-language-acquisition/article/how-do-different-forms-of-glossing-contribute-to-l2-vocabulary-learning-from-reading/38124150D59DF3039EE1FF5AE88FE922).
//
// Eleven are in the public domain, by both rules:
// - Ukraine and the EU: its author died more than 70 years ago. For an author
//   the Soviets punished and later cleared, Ukraine counts the 70 years from
//   the day they were cleared, so Pluzhnyk, Zerov, Voronyi and others of the
//   Executed Renaissance are not free yet, though they died in the 1930s.
// - The USA: the text was printed before 1931.
// Their text is that of a dated book whose scan is on Ukrainian Wikisource
// (`source`), never a page without one. The English is the site's own: a
// translation has an author too.
//
// One is still in copyright and is here under an open licence that its source
// gives (`Portal`): Tychyna died in 1967, so Ukraine protects him until 2038.
// The licence, CC BY-NC-ND, lets a site that earns nothing show the poem whole
// and unchanged, with credit. A translation counts as a change, and we take a
// stress mark for one too, so such a poem has neither, and its text stays as
// its source has it, letter for letter: never correct it, not even a dash. The
// notes explain single words and must not add up to a translation of a line.
// The owner decided on this on 2026-12-24.
//
// What is changed in the eleven: the spelling is today's (кровю → кров’ю, менї → мені), where
// the sound of the line stays. An old form that holds the metre is kept and
// explained in the notes (вечеря for вечеряє). A stress mark is the verse's;
// where everyday speech has another, a note says so.
//
// The notes also give every word the dictionary lacks, or would explain wrongly
// (полину is "I will fly" here, not wormwood). Written and checked by AI; no
// native speaker has read them, and About says so (#how-made).
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

export const POEM_IDS = [
	'day-and-night', 'i-stood-and-listened', 'at-your-window', 'joy-and-sorrow', 'hope', 'cranes', 'seamstress', 'cherry-orchard', 'asters',
	'testament', 'groves', 'contra-spem-spero'
] as const;
export type PoemId = (typeof POEM_IDS)[number];

export const AUTHORS = {
	shevchenko: { uk: 'Тарас Шевченко', en: 'Taras Shevchenko', life: '1814–1861', died: 1861 },
	ukrainka: { uk: 'Леся Українка', en: 'Lesya Ukrainka', life: '1871–1913', died: 1913 },
	franko: { uk: 'Іван Франко', en: 'Ivan Franko', life: '1856–1916', died: 1916 },
	oles: { uk: 'Олександр Олесь', en: 'Oleksandr Oles', life: '1878–1944', died: 1944 },
	lepky: { uk: 'Богдан Лепкий', en: 'Bohdan Lepky', life: '1872–1941', died: 1941 },
	hrabovskyi: { uk: 'Павло Грабовський', en: 'Pavlo Hrabovskyi', life: '1864–1902', died: 1902 },
	tychyna: { uk: 'Павло Тичина', en: 'Pavlo Tychyna', life: '1891–1967', died: 1967 }
} as const;
export type AuthorId = keyof typeof AUTHORS;

export interface PoemLine {
	text: string;
	/** Left out where the licence allows no translation. */
	meaning?: string;
}

/** The book a text is from, its year of printing, and its page on Ukrainian Wikisource. */
export interface Book {
	book: string;
	printed: number;
	page: string;
}

/** A site that publishes a poem still in copyright under an open licence. */
export interface Portal {
	portal: string;
	url: string;
	/** The words the portal asks to be credited with, as it wrote them. */
	credit: string;
	licence: { name: string; url: string };
	/** The museum that looks after what the author left. It wrote to the owner on 2026-12-24 and would like a link. */
	museum: string;
}

export interface PoemNote {
	/** The word as the poem has it, without its stress mark. */
	word: string;
	/** The dictionary's entry to open from the note, where there is one. */
	entry?: string;
	en: string;
	uk: string;
}

export interface Poem {
	author: AuthorId;
	/** With stress marks, but for a poem from a `Portal`. A poem without a title of its own goes by its first line. */
	title: string;
	/** Left out with the rest of the English. */
	titleEn?: string;
	/** When it was written, as its book or the author's biographers have it. */
	year: string;
	source: Book | Portal;
	stanzas: readonly (readonly PoemLine[])[];
	notes: readonly PoemNote[];
	/**
	 * Its words as the dictionary has them, in the poem's order, for the button
	 * that saves them. Written out by hand, because a form alone does not say
	 * which word it is: "весна золота" is золотий, and never золото. Left out are the
	 * LITTLE_WORDS and what the dictionary lacks. One whose commonest entry is
	 * something else (коло, a circle) is in POEM_MEANINGS too. іти is
	 * under йти, the same verb in its commoner spelling, so that no list gets it
	 * twice.
	 */
	words: readonly string[];
}

/**
 * Words that only hold a sentence together: what they mean is learnt from
 * sentences and not from a flashcard, and anyone who reads these poems has
 * met them. They can still be saved one at a time, by pressing them.
 */
export const LITTLE_WORDS: ReadonlySet<string> = new Set((
	'і й а та але чи то що як так ж щоб не ні в у на з за про до по від над під без для де там тут ще іще все весь може могти ' +
	'я ти ми ви він вона воно вони хто мій твій свій наш їх себе це цей той'
).split(' '));

/** Each line " = " its English, where it has one; an empty line parts two stanzas. */
const verse = (text: string): PoemLine[][] =>
	text.trim().split(/\n\s*\n/).map((stanza) =>
		stanza.trim().split('\n').map((line) => {
			const [uk, meaning] = line.trim().split(' = ');
			return meaning ? { text: uk, meaning } : { text: uk };
		}));

/** word | the dictionary's entry, or nothing | English | Ukrainian */
const notes = (text: string): PoemNote[] =>
	text.trim().split('\n').map((line) => {
		const [word, entry, en, uk] = line.trim().split('|').map((part) => part.trim());
		return entry ? { word, entry, en, uk } : { word, en, uk };
	});

export const POEMS: Readonly<Record<PoemId, Poem>> = {
	'day-and-night': {
		author: 'shevchenko',
		title: 'І день іде́, і ніч іде́',
		titleEn: 'Day goes by, and night goes by',
		year: '1860',
		source: { book: '«Кобзарь», том 1 (Прага, 1876)', printed: 1876, page: 'Кобзарь_(1876)/Том_1/І_день_іде,_і_ніч_іде' },
		stanzas: verse(`
			І день іде́, і ніч іде́… = Day goes by, and night goes by…
			І, го́лову схопи́вши в ру́ки, = And, clutching your head in your hands,
			Диву́єшся — чому́ не йде = You wonder why he does not come,
			Апо́стол пра́вди і нау́ки?! = The apostle of truth and learning?
		`),
		notes: notes(`
			схопивши|схопити|having seized: what is done first, before the main verb|схопити: дія, що відбулася раніше за головну
			дивуєшся|дивуватися|you wonder; “you” here is anyone, the poet too|тут: питаєш себе; «ти» тут — будь-хто, і сам поет
			науки|наука|learning, knowledge; today mostly science|тут: знання
		`),
		words: `
			день йти ніч голова схопити рука дивуватися чому апостол правда наука
		`.trim().split(/\s+/)
	},
	'i-stood-and-listened': {
		author: 'ukrainka',
		title: 'Стоя́ла я і слу́хала весну́',
		titleEn: 'I stood and listened to the spring',
		year: '1893–1894',
		source: {
			book: '«Думи і мрії» (Львів, 1899)', printed: 1899, page: 'Сторінка:Леся_Українка_–_Думи_і_мрії._Поезиї_(1899).pdf/53'
		},
		stanzas: verse(`
			Стоя́ла я і слу́хала весну́, = I stood and listened to the spring,
			Весна́ мені́ бага́то говори́ла, = The spring told me many things,
			Співа́ла пі́сню дзвінку́, голосну́, = It sang a ringing song, a loud one,
			То знов тає́мно-ти́хо шепоті́ла. = Then again it whispered, secretly and softly.

			Вона́ мені́ співа́ла про любо́в, = It sang to me of love,
			Про мо́лодощі, ра́дощі, наді́ї, = Of youth, of joys, of hopes,
			Вона́ мені́ переспіва́ла знов = It sang to me all over again
			Те, що давно́ мені́ співа́ли мрі́ї. = What my dreams had long been singing to me.
		`),
		notes: notes(`
			таємно-тихо||secretly and softly: two adverbs joined into one|таємно й тихо водночас
			молодощі|молодість|youth, the years when one is young; always plural|молоді роки, молодість; лише множина
			переспівала||sang over again|проспівала ще раз
		`),
		words: `
			стояти слухати весна багато говорити співати пісня дзвінкий голосний знов таємно тихо шепотіти любов
			молодість радощі надія давно мрія
		`.trim().split(/\s+/)
	},
	'at-your-window': {
		author: 'franko',
		title: 'Як почу́єш вночі́ край свойо́го вікна́',
		titleEn: 'If you hear, at night, beside your window',
		year: '1895',
		source: { book: '«Зівяле листя» (Львів, 1922)', printed: 1922, page: 'Зівяле_листя/Як_почуєш_в_ночі' },
		stanzas: verse(`
			Як почу́єш вночі́ край свойо́го вікна́, = If you hear, at night, beside your window,
			Що щось пла́че і хли́пає ва́жко, = Something weeping and sobbing hard,
			Не триво́жся зовсі́м, не збавля́й собі́ сна, = Do not worry at all, do not rob yourself of sleep,
			Не диви́ся в той бік, моя́ пта́шко! = Do not look that way, my little bird!

			Се не та сирота́, що без ма́ми блука́, = It is not an orphan, wandering without a mother,
			Не голо́дний жебра́к, моя́ зі́рко, = Not a hungry beggar, my star,
			Се розпу́ка моя́, невтиши́ма тоска́, = It is my despair, my longing that nothing can calm,
			Се любо́в моя́ пла́че так гі́рко. = It is my love that weeps so bitterly.
		`),
		notes: notes(`
			край||by, at the edge of|біля, коло
			свойого|свій|your own; today свого|свого
			тривожся|тривожитися|worry (не тривожся: do not worry)|хвилюйся (не тривожся — не хвилюйся)
			зовсім|зовсім|at all; the verse stresses the end, but everyday speech says зо́всім|наголос тут віршовий; звичайно — зо́всім
			збавляй||take away (не збавляй собі сна: do not lose sleep)|позбавляй (не збавляй собі сна — спи спокійно)
			сна|сон|sleep; an old form of сну, from сон|сну
			дивися|дивитися|look; today also дивись|дивись
			як|як|here: if, when|тут: якщо, коли
			та|той|here: that one, the (не та сирота, що…: not the orphan who…)|тут: ота, саме та
			жебрак|жебрак|a beggar|той, хто просить милостиню
			розпука|розпука|despair|відчай
			се|це|this, it; an old form of це|це
			блука|блукати|wanders; short for блукає|блукає
			невтишима||that cannot be calmed|яку не можна втишити, заспокоїти
			тоска|туга|longing, anguish; an old word, today туга|туга
		`),
		words: `
			почути вночі вікно щось плакати хлипати важко тривожитися зовсім сон дивитися бік пташка сирота мама
			блукати голодний жебрак зірка розпука туга любов гірко
		`.trim().split(/\s+/)
	},
	'joy-and-sorrow': {
		author: 'oles',
		title: 'З журбо́ю ра́дість обняла́сь',
		titleEn: 'Joy and sorrow embraced',
		year: '1906',
		source: {
			book: '«З журбою радість обнялась…» (Київ; Відень, 1919)', printed: 1919,
			page: 'З_журбою_радість_обнялась…_(збірка)/З_журбою_радість_обнялась…'
		},
		stanzas: verse(`
			З журбо́ю ра́дість обняла́сь… = Joy and sorrow have embraced…
			В сльоза́х, як в же́мчугах, мій сміх. = My laughter is in tears, as if in pearls.
			І з ди́вним ра́нком ніч злила́сь, = And night has merged with a wondrous morning,
			І як мені́ розня́ти їх?! = And how am I to part them?!

			В обі́ймах з ра́дістю журба́. = Sorrow is in the arms of joy.
			Одна́ лети́ть, друга́ спиня́… = One flies, the other holds it back…
			І йде між ни́ми боротьба́, = And a struggle goes on between them,
			І ду́жчий хто — не зна́ю я… = And which is stronger, I do not know…
		`),
		notes: notes(`
			обнялась|обнятися|embraced; short for обнялася|обнялася
			злилась||merged, flowed together; short for злилася|злилася: з’єдналася
			жемчугах||pearls; an old word, today перли|перлах
			розняти||to pull apart those who hold each other|роз’єднати
			їх|вони|them: joy and sorrow|радість і журбу
			радістю|радість|joy; з радістю is here “with Joy”, not “gladly”|радість: тут вона жива, як людина
			друга|другий|the other; the verse stresses the end, but everyday speech says дру́га|наголос тут віршовий; звичайно — дру́га
			спиня|спиняти|holds back, stops; short for спиняє|спиняє
			дужчий|дужий|stronger, from дужий, strong|сильніший
		`),
		words: `
			журба радість обнятися сльоза сміх дивний ранок ніч злитися обійми один летіти другий спиняти йти між боротьба
			дужий знати
		`.trim().split(/\s+/)
	},
	hope: {
		author: 'ukrainka',
		title: 'Наді́я',
		titleEn: 'Hope',
		year: '1880',
		source: { book: '«На крилах пісень» (Львів, 1892)', printed: 1892, page: 'На_крилах_пісень/Надія' },
		stanzas: verse(`
			Ні до́лі, ні во́лі у ме́не нема́, = I have no good fortune, I have no freedom,
			Зоста́лася ті́льки наді́я одна́: = Only hope is left, and nothing more:
			Наді́я верну́тись ще раз на Вкраї́ну, = The hope of returning once more to Ukraine,
			Погля́нуть іще́ раз на рі́дну краї́ну, = Of looking once more at my native country,
			Погля́нуть іще́ раз на си́ній Дніпро́, — = Of looking once more at the blue Dnipro;
			Там жи́ти чи вме́рти, мені́ все одно́; = To live there or to die, it is all the same to me;
			Погля́нуть іще́ раз на степ, могилки́, = Of looking once more at the steppe, the old burial mounds,
			Воста́ннє згада́ти палкі́ї гадки́… = Of recalling for the last time my burning thoughts…
			Ні до́лі, ні во́лі у ме́не нема́, = I have no good fortune, I have no freedom,
			Зоста́лася ті́льки наді́я одна́. = Only hope is left, and nothing more.
		`),
		notes: notes(`
			волі|воля|freedom; the word also means “will”|свободи
			долі|доля|fate; here a good fate, happiness|доля; тут: щаслива доля
			одна|один|only, alone: nothing but hope|лише вона, більше нічого
			вернутись|вернутися|to return; also written вернутися|повернутися
			вкраїну|Україна|Ukraine; Вкраїна is the poets’ short form of Україна|Україну
			поглянуть|поглянути|to look; short for поглянути|поглянути
			могилки|могила|here the ancient burial mounds of the steppe|тут: степові кургани
			палкії|палкий|burning, passionate; the long, songlike form of палкі|палкі
			гадки|гадка|thoughts|думки
		`),
		words: `
			доля воля нема зостатися тільки надія один вернутися раз Україна поглянути рідний країна синій Дніпро жити
			умерти степ могила востаннє згадати палкий гадка
		`.trim().split(/\s+/)
	},
	cranes: {
		author: 'lepky',
		title: 'Журавлі́',
		titleEn: 'Cranes',
		year: '1910',
		source: { book: '«Струни», том 2 (Берлін, 1922)', printed: 1922, page: 'Струни/2/Богдан_Лепкий/Журавлі' },
		stanzas: verse(`
			Ви́диш, бра́те мій, = Do you see, my brother,
			Това́ришу мій, = My friend,
			Відліта́ють сі́рим шнурко́м = In a grey string, flying away,
			Журавлі́ в ви́рій. = The cranes leave for the warm lands.

			Чу́ти: кру! кру! кру! = You can hear: kru! kru! kru!
			В чужині́ умру́, = I shall die in a foreign land,
			За́ки мо́ре перелечу́, = Before I have flown across the sea
			Кри́лонька зітру́. = I shall wear out my little wings.

			Мерехти́ть в оча́х = It shimmers before my eyes,
			Безконе́чний шлях, = The endless road,
			Ги́не, ги́не в си́ніх хма́рах = Fading, fading in the blue clouds
			Слід по журавля́х. = Is the trace the cranes have left.
		`),
		notes: notes(`
			видиш|видіти|you see; a western Ukrainian word, elsewhere бачиш|бачиш
			шнурком|шнурок|here a line of birds, one after another; usually a shoelace|тут: вервечкою, одне за одним
			вирій|вирій|the warm land where birds spend the winter, in old belief|теплий край, куди птахи відлітають на зиму
			чути|чути|one can hear|можна почути
			кру||the call of the cranes; it sounds like the end of умру, “I shall die”|крик журавлів
			заки|заки|before, by the time that; a western Ukrainian word, elsewhere поки|поки
			перелечу|перелетіти|I shall fly across|перелетіти: я перелечу
			крилонька|крило|little wings, said with tenderness|крильця, пестливо
			зітру|стерти|I shall rub away, wear out|стерти: я зітру
			мерехтить|мерехтіти|it shimmers, flickers|блимає, миготить
			гине|гинути|here: fades from sight; usually perishes|тут: зникає з очей
			по|по|here: left behind by|тут: після, від
		`),
		words: `
			видіти брат товариш відлітати сірий шнурок журавель вирій чути чужина заки умерти море перелетіти крило стерти
			мерехтіти око безконечний шлях гинути синій хмара слід
		`.trim().split(/\s+/)
	},
	seamstress: {
		author: 'hrabovskyi',
		title: 'Шва́чка',
		titleEn: 'The seamstress',
		year: '1894',
		source: { book: '«Пролїсок» (Львів, 1894)', printed: 1894, page: 'Пролїсок/Швачка' },
		stanzas: verse(`
			Ру́ченьки те́рпнуть, злипа́ються ві́ченьки… = My poor hands go numb, my eyes are closing…
			Бо́же, чи до́вго тягти́? = God, must I drag on much longer?
			З ра́ннього ра́нку до пі́зньої ні́ченьки = From early morning until late at night
			Го́лкою де́нно верти́. = Keep turning the needle, day after day.

			Кров висиса́є оте́ остоги́джене, = It sucks out my blood, that loathsome sewing,
			Про́кляте ни́шком шиття́, = Cursed under my breath,
			Що паненя́, вередли́ве, змані́жене, = Which a rich man’s child, fussy and pampered,
			Ви́шверне геть на сміття́. = Will fling away onto the rubbish heap.

			Де воно́ зна́тиме, що то за до́ленька — = How would that child know what kind of life it is,
			Ві́дшук черство́го шматка́, = The search for a stale crust,
			Як за робо́тою ві́льна нево́ленька = How at work this free bondage
			Гру́ди ура́з дотика́. = All at once wounds the breast.
		`),
		notes: notes(`
			рученьки|рука|hands; a tender form of руки|руки, пестливо
			терпнуть||go numb|німіють, втрачають чутливість
			злипаються||here, of eyes: are closing with tiredness|тут: заплющуються від утоми
			віченьки|око|eyes; a tender form of вічі, an old word for очі|очі, пестливо
			тягти|тягти|to pull; here, to drag on a hard life|тут: терпіти, ледве жити
			ніченьки|ніч|night; a tender form of ніч|ніч, пестливо
			денно||every day|щодня
			остогиджене||that one is sick and tired of|яке набридло до відрази
			прокляте|проклятий|cursed: someone has cursed it. The adjective прокля́тий, “damned”, has another stress|яке прокляли; прикметник «прокля́тий» має інший наголос
			нишком|нишком|in secret, quietly; here: under one’s breath|потай, тихцем
			паненя|паненя|the child of a master, of rich people|панська дитина
			вередливе|вередливий|fussy, hard to please|примхливе
			зманіжене||pampered, spoilt|розпещене
			вишверне||will fling out; an expressive word|викине, пожбурить
			геть||away, right out|тут: зовсім, далеко від себе
			сміття|сміття|rubbish|непотріб, який викидають
			де|де|here: how could (it know)?; usually where|тут: хіба, як
			доленька|доленька|fate, lot; a tender form of доля|доля, пестливо
			відшук||a search|пошук
			шматка|шматок|a piece; here, of bread|тут: шматка хліба
			неволенька|неволя|bondage; a tender form of неволя. “Free bondage”: no one owns her, but she has no choice|неволя, пестливо. «Вільна неволенька»: жінка нікому не належить, але вибору в неї немає
			ураз||suddenly, all at once; the same as враз|раптом, відразу; те саме, що враз
			дотика||short for дотикає, “touches”; here: hurts|тут: дошкуляє, ранить; коротка форма від «дотикає»
		`),
		words: `
			швачка рука око бог довго тягти ранній ранок пізній ніч голка вертіти кров висисати отой проклятий нишком шиття
			паненя вередливий геть сміття знати доленька черствий шматок робота вільний неволя груди
		`.trim().split(/\s+/)
	},
	'cherry-orchard': {
		author: 'shevchenko',
		title: 'Садо́к вишне́вий ко́ло ха́ти',
		titleEn: 'A cherry orchard by the house',
		year: '1847',
		source: { book: '«Украінська Муза», випуск 2 (Київ, 1908)', printed: 1908, page: 'Украінська_Муза/2/Вечір' },
		stanzas: verse(`
			Садо́к вишне́вий ко́ло ха́ти, = A cherry orchard by the house,
			Хрущі́ над ви́шнями гуду́ть, = Above the cherry trees the cockchafers hum,
			Плугатарі́ з плуга́ми йдуть, = The ploughmen are coming with their ploughs,
			Співа́ють, ідучи́, дівча́та, = The girls are singing as they walk,
			А матері́ вече́рять ждуть. = And the mothers are waiting with supper.

			Сім’я́ вече́ря ко́ло ха́ти, = The family has supper by the house,
			Вечі́рня зі́ронька встає́. = The evening star is rising.
			Дочка́ вече́рять подає́, = The daughter serves the supper,
			А ма́ти хо́че науча́ти, = And the mother would like to teach her,
			Так солове́йко не дає́. = But the nightingale won’t let her.

			Покла́ла ма́ти ко́ло ха́ти = By the house the mother has put to bed
			Мале́ньких ді́точок свої́х; = Her little children;
			Сама́ засну́ла ко́ло їх. = She has fallen asleep beside them.
			Зати́хло все, ті́льки дівча́та = All has gone quiet, only the girls
			Та солове́йко не зати́х. = And the nightingale have not.
		`),
		notes: notes(`
			садок|садок|here an orchard, not a kindergarten|тут: невеликий сад
			хати|хата|a village house, whitewashed and thatched|сільський будинок
			хрущі|хрущ|cockchafers, big brown beetles that fly on May evenings|великі травневі жуки
			плугатарі|плугатар|ploughmen, coming home from the field|ті, хто оре плугом
			ідучи|іти|while walking: what is done at the same time as the main verb|іти: дія, що відбувається одночасно з головною
			вечерять|вечеряти|to have supper; short for вечеряти|вечеряти
			ждуть|ждати|wait; the same as чекають|чекають
			вечеря|вечеряти|here a verb, “is having supper”, short for вечеряє|тут: вечеряє
			зіронька|зірка|star, said with tenderness|зірка, пестливо
			подає|подавати|serves, brings to the table|ставить на стіл
			научати|навчати|to teach (how things are done); today навчати|навчати
			так|так|here: but, only|тут: та, але
			дає|давати|не дає: won’t let her; first of all gives|не дає: не дозволяє, заважає
			діточок|дитина|little children, said with tenderness|діти, пестливо
			їх|вони|them; after a word such as коло today’s form is них|них
			затихло|затихнути|has gone quiet|стихло
			затих|затихнути|has fallen silent|замовк
		`),
		words: `
			садок вишневий коло хата хрущ вишня густи плугатар плуг йти співати дівчина вечеряти ждати сім'я вечірній зірка
			вставати дочка подавати мати хотіти навчати соловейко давати покласти маленький дитина сам заснути затихнути
			тільки
		`.trim().split(/\s+/)
	},
	asters: {
		author: 'oles',
		title: 'А́йстри',
		titleEn: 'Asters',
		year: '1905',
		source: {
			book: '«З журбою радість обнялась…» (Київ; Відень, 1919)', printed: 1919, page: 'З_журбою_радість_обнялась…_(збірка)/Айстри'
		},
		stanzas: verse(`
			Опі́вночі а́йстри в саду́ розцвіли́… = At midnight the asters in the garden came into bloom…
			Уми́лись росо́ю, вінки́ одягли́, = They washed in the dew, they put on their wreaths,
			І ста́ли роже́вого ра́нку чека́ть, = And began to wait for the rosy morning,
			І в ра́йдугу ба́рвів життя́ убира́ть… = And to dress life in a rainbow of colours…

			І ма́рили а́йстри в розкі́шнім півсні́ = And the asters dreamed, in luxurious half-sleep,
			Про тра́ви шовко́ві, про со́нячні дні, — = Of silken grass, of sunny days,
			І в мрі́ях ввижа́лась їм ка́зка ясна́, = And in their dreams they saw a bright fairy tale
			Де кві́ти не в’я́нуть, де ві́чна весна́… = Where flowers do not fade, where spring is eternal…

			Так ма́рили а́йстри в саду́ восени́, = So the asters dreamed in the garden in autumn,
			Так ма́рили а́йстри і жда́ли весни́… = So the asters dreamed and waited for spring…
			А ра́нок стріва́в їх холо́дним доще́м, = But the morning met them with cold rain,
			І пла́кав десь ві́тер в саду́ за куще́м… = And somewhere in the garden, behind a bush, the wind was weeping…

			І вгле́діли а́йстри, що вко́ло — тюрма́… = And the asters saw that all around was a prison…
			І вгле́діли а́йстри, що жи́ти дарма́, — = And the asters saw that it was no use living,
			Схили́лись і вме́рли… І тут, як на сміх, = They bowed down and died… And then, as if in mockery,
			Зася́яло со́нце над тру́пами їх!.. = The sun shone out over their dead bodies!
		`),
		notes: notes(`
			умились|вмитися|washed their faces; short for умилися|умилися
			стали|стати|began (стали чекать: began to wait); usually became|тут: почали
			чекать|чекати|to wait; short for чекати|чекати
			барвів|барва|of colours; today барв|барв
			убирать|вбирати|to dress up, adorn; short for убирати|прикрашати, наряджати
			марили|марити|dreamed, longed (about: про)|мріяли
			розкішнім|розкішний|luxurious; the short ending of розкішному|розкішному
			півсні||half-sleep, from півсон|напівсні
			ввижалась|ввижатися|appeared, as in a dream; short for ввижалася|ввижалася, уявлялася
			ясна|ясний|bright, clear|світла, гарна
			стрівав||was meeting; a poetic word, usually зустрічав|зустрічав
			їх|вони|them (стрівав їх); in the last line, after its noun: their|їх (стрівав їх); в останньому рядку: їхніми
			вгледіли||caught sight of, saw|побачили
			вколо|навколо|all around; today навколо|навколо
			дарма|дарма|in vain, no use|марно
			схилились|схилитися|bowed down; short for схилилися|схилилися
			сміх|сміх|як на сміх: as if in mockery; сміх is laughter|як на сміх: ніби хтось глузує
			засяяло|засяяти|began to shine|почало сяяти
			трупами|труп|corpses: a hard word, chosen on purpose|мертвими тілами
		`),
		words: `
			опівночі айстра сад розцвісти вмитися роса вінок одягти стати рожевий ранок чекати райдуга барва життя вбирати
			марити розкішний трава шовковий сонячний день мрія ввижатися казка ясний квіт в'янути вічний весна восени
			ждати холодний дощ плакати десь вітер кущ навколо тюрма жити дарма схилитися умерти сміх засяяти сонце
			труп
		`.trim().split(/\s+/)
	},
	testament: {
		author: 'shevchenko',
		title: 'Запові́т',
		titleEn: 'Testament',
		year: '1845',
		source: { book: '«Струни», том 1 (Берлін, 1922)', printed: 1922, page: 'Струни/1/Заповіт' },
		stanzas: verse(`
			Як умру́, то похова́йте = When I die, bury me
			Мене́ на моги́лі, = On a burial mound,
			Се́ред сте́пу широ́кого, = Amid the wide steppe,
			На Вкраї́ні ми́лій: = In my dear Ukraine:
			Щоб лани́ широкопо́лі, = So that the broad fields,
			І Дніпро́, і кру́чі = And the Dnipro, and its cliffs
			Було́ ви́дно, було́ чу́ти, = Can be seen, and one can hear
			Як реве́ реву́чий! = The roaring river roar!

			Як понесе́ з Украї́ни = When it carries from Ukraine
			У си́нєє мо́ре = Into the blue sea
			Кров воро́жу, — отоді́ я = The enemy’s blood, only then will I
			І лани́, і го́ри — = The fields and the hills,
			Все поки́ну і поли́ну = Leave it all, and fly
			До само́го Бо́га = To God himself
			Моли́тися. А до то́го — = To pray. But until then
			Я не зна́ю Бо́га! = I know no God!

			Похова́йте та встава́йте, = Bury me, and rise up,
			Кайда́ни порві́те, = Break your chains,
			І вра́жою зло́ю кро́в’ю = And with the enemy’s evil blood
			Во́лю окропі́те! = Sprinkle your freedom!
			І мене́ в сім’ї́ вели́кій, = And in the great family,
			В сім’ї́ во́льній, но́вій, = In the family new and free,
			Не забу́дьте пом’яну́ти = Do not forget to remember me
			Незли́м, ти́хим сло́вом! = With a kind and quiet word!
		`),
		notes: notes(`
			як|як|here: when|тут: коли
			могилі|могила|here one of the ancient burial mounds of the steppe; today mostly “grave”|тут: степовий курган
			вкраїні|Україна|Ukraine; Вкраїна is the poets’ short form of Україна|Україні
			милій|милий|dear, beloved|дорогій, любій
			лани|лан|wide fields of grain|великі поля
			широкополі||broad, reaching far|широкі, просторі
			кручі|круча|cliffs, the steep high banks of the river|стрімкі високі береги
			чути|чути|було чути: one could hear|було чути: можна було почути
			ревучий|ревіти|the roaring one: the Dnipro|той, що реве, — Дніпро
			синєє|синій|blue; the long, songlike form of синє|синє
			отоді|отоді|only then, at that very time|саме тоді
			полину||I shall fly, soar (полинути); not the plant полин|полинути: я полечу
			порвіте|порвати|tear, break! Today порвіть|порвіть
			вражою|вражий|the enemy’s|ворожою
			волю|воля|freedom; the word also means “will”|свободу
			окропіте|окропити|sprinkle, as with holy water! Today окропіть|окропіть
			вольній|вольний|free; today вільній|вільній
			новій|новий|new; the verse stresses the beginning, but everyday speech says нові́й|наголос тут віршовий; звичайно — нові́й
			пом’янути||to remember, to speak of the dead|згадати
			незлим|злий|not unkind: “not” + злий, evil|добрим
		`),
		words: `
			умерти поховати могила серед степ широкий Україна милий лан Дніпро круча бути видно чути ревіти понести
			синій море кров ворожий отоді гора покинути самий бог молитися знати вставати кайдани порвати вражий злий
			воля окропити сім'я великий вольний новий забути тихий слово
		`.trim().split(/\s+/)
	},
	groves: {
		author: 'tychyna',
		title: 'Гаї шумлять...',
		year: '1914',
		source: {
			portal: 'Посестри',
			url: 'https://posestry.eu/chitalniy-zal/statya/gai-shumlyat',
			credit: 'Матеріал походить із порталу posestry.eu',
			licence: { name: 'CC BY-NC-ND 3.0 PL', url: 'https://creativecommons.org/licenses/by-nc-nd/3.0/pl/' },
			museum: 'https://kyivcity.gov.ua/kultura_sport__dozvillia/muzei/memorialnyi_muzei_pavla_tychyny/'
		},
		stanzas: verse(`
			Гаї шумлять —
			Я слухаю.
			Хмарки біжать —
			Милуюся.
			Милуюся-дивуюся,
			Чого душі моїй
			так весело.

			Гей, дзвін гуде —
			Іздалеку.
			Думки пряде —
			Над нивами.
			Над нивами — приливами.
			Купаючи мене,
			мов ластівку.

			Я йду, іду —
			Зворушений.
			Когось все жду —
			Співаючи.
			Співаючи — кохаючи
			Під тихий шепіт трав
			голублячий.

			Щось мріє гай —
			Над річкою.
			Ген неба край —
			Як золото.
			Мов золото — поколото,
			Горить-тремтить ріка,
			як музика.
		`),
		notes: notes(`
			милуюся-дивуюся||two verbs joined into one, as in folk songs: милуватися, to enjoy looking at something, and дивуватися, to wonder|два дієслова, поєднані в одне, як у народних піснях: милуватися й дивуватися
			чого||here: why|тут: чому
			гуде|гудіти|of a bell: makes a long, deep sound|тут: протяжно дзвонить
			іздалеку|здалеку|from far away; the same as здалеку|здалеку
			гей|гей|a call, as in songs: hey!, oh!|вигук, як у піснях
			пряде|прясти|spins, as wool is spun into thread; here a figure of speech|тут: снує, ніби тягне нитку
			нивами|нива|нива: a field of grain|нива: поле, засіяне збіжжям
			приливами|прилив|in waves, now stronger, now weaker; прилив is a rare word for приплив, a surge or a tide|хвилями, то сильніше, то слабше; прилив — рідкісне слово, звичайне — приплив
			ластівку|ластівка|a swallow, the bird|невеликий птах із роздвоєним хвостом
			зворушений|зворушити|moved, touched by a feeling|схвильований, розчулений
			все||here: all the time|тут: весь час
			жду|ждати|the same as чекаю, which is more common|чекаю
			голублячий||tender, caressing; a rare word, from голубити, to caress|ніжний, пестливий; рідкісне слово, від «голубити»
			щось||here: somehow, for some reason|тут: чомусь, якось
			мріє|мріти|can be read two ways: from мріти, to be seen dimly, far off, or from мріяти, to dream|можна зрозуміти двояко: від «мріти», ледь видніти вдалині, або від «мріяти»
			ген|ген|far away, over there|далеко, он там
			край|край|here: the edge. The word is also in небокрай, horizon, which gave this site its name|тут: межа. Це слово є і в назві цього сайту: небокрай
			як|як|here: like|тут: мов, наче
			поколото||split into pieces|розколото на шматки
			горить-тремтить||two verbs joined into one: горіти, to burn, and тремтіти, to tremble|два дієслова, поєднані в одне: горіти й тремтіти
		`),
		words: `
			гай шуміти слухати хмарка бігти милуватися дивуватися душа весело гей дзвін гудіти здалеку думка прясти
			нива прилив купати мов ластівка йти зворушити хтось ждати співати кохати тихий шепіт трава мріти річка
			ген небо край золото горіти тремтіти ріка музика
		`.trim().split(/\s+/)
	},
	'contra-spem-spero': {
		author: 'ukrainka',
		title: 'Contra spem spero!',
		titleEn: 'Against hope, I hope!',
		year: '1890',
		source: { book: '«Украінська Муза», випуск 6 (Київ, 1908)', printed: 1908, page: 'Украінська_Муза/6/Contra_spem_spero!' },
		stanzas: verse(`
			Ге́тьте, ду́ми, ви хма́ри осі́нні! = Away, you thoughts, you autumn clouds!
			То ж тепе́ра весна́ золота́! = It is golden spring now!
			Чи то так у жалю́, в голосі́нні = Is it like this, in sorrow and in wailing,
			Промину́ть молоді́ї літа́? = That the years of youth will pass?

			Ні, я хо́чу крізь сльо́зи смія́тись, = No, I want to laugh through tears,
			Се́ред ли́ха співа́ти пісні́, = To sing songs amid misfortune,
			Без наді́ї таки́ сподіва́тись, — = To hope all the same, without hope,
			Жи́ти хо́чу! Геть, ду́ми сумні́! = I want to live! Away, sad thoughts!

			Я на вбо́гім сумні́м перело́зі = On the poor, sad, untilled field
			Бу́ду сі́ять барви́сті квітки́, — = I shall sow bright flowers,
			Бу́ду сі́ять квітки́ на моро́зі, = I shall sow flowers in the frost,
			Бу́ду лить на їх сльо́зи гіркі́. = I shall pour bitter tears on them.

			І од сліз тих гаря́чих розта́не = And from those hot tears it will melt,
			Та кора́ льодова́я, міцна́, = That crust of ice, so strong,
			Мо́же, кві́ти зійду́ть — і наста́не = Perhaps the flowers will come up, and there will come
			Ще й для ме́не весе́ла весна́. = For me, too, a joyful spring.

			Я на го́ру круту́ крем’яну́ю = Up a steep and flinty mountain
			Бу́ду ка́мінь важки́й підійма́ть, = I shall lift a heavy stone,
			І, вагу́ несучи́ ту страшну́ю, = And, carrying that terrible weight,
			Бу́ду пі́сню весе́лу співа́ть. = I shall sing a joyful song.

			В до́вгу те́мную ні́чку неви́дну = In the long, dark night, when nothing can be seen,
			Не стулю́ ні на хви́льку оче́й, = I shall not close my eyes for a moment,
			Все шука́тиму зі́рку прові́дну, = I shall keep looking for the guiding star,
			Ясну́ вла́дарку те́мних ноче́й. = The bright queen of dark nights.

			Так! я бу́ду крізь сльо́зи смія́тись, = Yes! I shall laugh through tears,
			Се́ред ли́ха співа́ти пісні́, = Sing songs amid misfortune,
			Без наді́ї таки́ сподіва́тись, = Hope all the same, without hope,
			Бу́ду жи́ти! Геть, ду́ми сумні́! = I shall live! Away, sad thoughts!
		`),
		notes: notes(`
			думи|дума|thoughts|думки
			гетьте|геть|go away! Said to several: геть with the ending of a command|геть, ідіть геть
			тепера|тепер|now; today тепер|тепер
			жалю|жаль|sorrow; the verse stresses the end, but everyday speech says жа́лю|смутку; наголос тут віршовий; звичайно — жа́лю
			голосінні||loud weeping, as over the dead (голосіння)|голосіння: гучний плач, як за померлим
			проминуть|минути|will pass by|минуть
			молодії|молодий|young; the long, songlike form of молоді|молоді
			лиха|лихо|misfortune, trouble|біди
			таки|таки|all the same, in spite of everything|усе-таки
			вбогім|убогий|poor; the short ending of вбогому|убогому
			перелозі||land left untilled for years (переліг)|поле, якого довго не орали
			сіять|сіяти|to sow; short for сіяти|сіяти
			од|від|from; the same as від|від
			кора|кора|here a crust of ice, not bark|тут: крижаний верхній шар
			зійдуть|зійти|will come up, sprout; the verse stresses the end, but everyday speech says зі́йдуть|проростуть; наголос тут віршовий; звичайно — зі́йдуть
			розтане|розтанути|will melt|розтанути: стане водою
			льодовая||of ice; the long, songlike form of льодова|льодова
			крем’яную||of flint, hard; the long form of крем’яну|крем’яну
			страшную|страшний|terrible; the long form of страшну|страшну
			темную|темний|dark; the long form of темну|темну
			невидну||with no light to see by|темну, коли нічого не видно
			їх|вони|them; after a word such as на today’s form is них|них
			стулю|стулити|I shall close (my eyes)|заплющу
			хвильку|хвилька|a moment|мить
			провідну|провідний|guiding; the verse stresses the middle, but everyday speech says провідну́|наголос тут віршовий; звичайно — провідну́
			ясну|ясний|bright|світлу, яка сяє
			владарку|володарка|ruler, queen|володарку
		`),
		words: `
			геть дума хмара осінній тепер весна золотий жаль минути молодий літо хотіти крізь сльоза сміятися серед лихо
			співати пісня надія таки сподіватися жити сумний убогий бути сіяти барвистий квітка мороз лити гіркий гарячий
			розтанути кора міцний квіт зійти настати веселий гора крутий камінь важкий підіймати вага нести страшний
			довгий темний нічка стулити хвилька око шукати зірка провідний ясний володарка ніч
		`.trim().split(/\s+/)
	}
};

export const poemPath = (id: PoemId): string => `/poems/${id}`;
export const isPoem = (id: string): id is PoemId => (POEM_IDS as readonly string[]).includes(id);
/** A poem still in copyright, shown under its source's licence: unchanged, and without English. */
export const isLicensed = (poem: Poem): boolean => 'portal' in poem.source;
export const lineCount = (poem: Poem): number => poem.stanzas.flat().length;
export const nextPoem = (id: PoemId): PoemId | null => POEM_IDS[POEM_IDS.indexOf(id) + 1] ?? null;
export const sourceUrl = ({ page }: Book): string => `https://uk.wikisource.org/wiki/${encodeURIComponent(page).replaceAll('%2F', '/').replaceAll('%3A', ':')}`;

const key = (word: string): string => word.normalize('NFC').replaceAll('\u0301', '').replaceAll("'", '’').toLowerCase();

/** The note on a word as the poem writes it, with its stress and capital or without. */
export const noteFor = (poem: Poem, word: string): PoemNote | undefined => poem.notes.find((note) => note.word === key(word));

/**
 * The words the button saves: those in none of the learner's lists. A word
 * that is saved but in no list counts too (the owner's ask, 2026-12-22).
 *
 * Is a ready list worth less than one's own? Of 32 studies of word cards, 26
 * used ready-made ones, and those more often had a large effect; none was a
 * fair race between the two
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC9485613). How many words are too
 * many at once was not found, so the button takes them all and Undo is there.
 */
export const wordsToList = (poem: Poem, isListed: (word: string) => boolean): string[] => poem.words.filter((word) => !isListed(word));
