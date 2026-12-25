// Modern prose for adults (/modern-texts): eight short texts that Ukrainians
// wrote by 2022, a letter, essays, posts and a comic diary.
// Before them, reading on the site ended at children's stories and ten classic
// poems.
//
// Where they are from: UA-GEC 2.1.3 (https://github.com/grammarly/ua-gec), a
// corpus of texts given by volunteers and corrected by proofreaders with a
// degree in Ukrainian, under CC BY 4.0. `document` is the text's number there;
// the wording is the corrected one (gec-fluency/target). The authors are not
// named in the corpus, so the pages credit the corpus. Every author here is a
// native speaker by its metadata.
//
// Which texts may go in:
// - `submission_type` essay or text_donation. A translation is of somebody
//   else's book.
// - Nothing that points at a real person: no full names, accounts, schools or
//   workplaces, though the corpus has them. The authors gave a text to
//   research, and here strangers read it.
// - Not `is_sensitive`.
// What was looked at and left out: Global Voices in Ukrainian. It is CC BY 3.0
// too, but the translations are by volunteers, and in the four articles read on
// 2026-12-22 every page had wrong cases or commas ("з Сирдар'я",
// "страждають на ... стрімко поширюваний туберкульоз").
//
// Why real texts, and why with help: 37 adults who read a text in English as
// written or simplified understood the simplified one better, and by multiple
// choice only the weaker readers did
// (https://ualresearchonline.arts.ac.uk/id/eprint/19862/1/Rets_Rogaten_JCAL_eye-tracking_online_proof.pdf),
// so these are for learners past the stories, and say so. 82 learners kept more
// words from a text with glosses, or with its translation after it, than from
// the text alone (https://nflrc.hawaii.edu/rfl/item-detail/419). Neither study
// was of Ukrainian.
//
// What is changed: mistakes the proofreaders left, a few words cut, smileys and
// brand names thinned out, and a text of one block parted into paragraphs. The
// stress marks, the English and the notes are the site's own, written and
// checked by AI; no native speaker has read them, and About says
// so (#how-made).
//
// The notes give each word that the dictionary lacks, or would explain wrongly
// (галера is a company here, not a ship), and idioms at the word pressed.
// A word the dictionary explains well, but behind another of the same spelling, has
// its meaning in MODERN_MEANINGS (chosen-meanings.ts) instead.
//
// No Svelte and no SvelteKit, so `npm test` runs this file.

export const TEXT_IDS = [
	'frozen-thames', 'a-letter-about-chernihiv', 'life-in-a-flat', 'life-in-a-house', 'chinese-style-chicken',
	'the-day-i-felt-happy', 'a-programmers-diary', 'two-summits'
] as const;
export type TextId = (typeof TEXT_IDS)[number];

export type TextKind = 'letter' | 'essay' | 'post' | 'story';

export interface Paragraph {
	text: string;
	meaning: string;
}

export interface TextNote {
	/** The word as the text has it, without its stress mark. */
	word: string;
	/** The dictionary's entry to open from the note, where there is one. */
	entry?: string;
	en: string;
	uk: string;
}

export interface ModernText {
	kind: TextKind;
	/** With stress marks. Most are the site's own: few of the texts had one. */
	title: string;
	titleEn: string;
	/** Its number in UA-GEC. */
	document: string;
	paragraphs: readonly Paragraph[];
	/** In the order of the text. */
	notes: readonly TextNote[];
}

export const CORPUS_URL = 'https://github.com/grammarly/ua-gec';
export const LICENCE_URL = 'https://creativecommons.org/licenses/by/4.0/';

/** A line of Ukrainian, then a line with "= " and its English: a paragraph each. */
const prose = (text: string): Paragraph[] => {
	const lines = text.trim().split('\n').map((line) => line.trim());
	return lines.flatMap((line, i) => (line.startsWith('= ') ? [{ text: lines[i - 1], meaning: line.slice(2) }] : []));
};

/** word | the dictionary's entry, or nothing | English | Ukrainian */
const notes = (text: string): TextNote[] =>
	text.trim().split('\n').map((line) => {
		const [word, entry, en, uk] = line.trim().split('|');
		return entry ? { word, entry, en, uk } : { word, en, uk };
	});

export const TEXTS: Readonly<Record<TextId, ModernText>> = {
	'frozen-thames': {
		kind: 'post',
		title: 'Я́рмарки на льоду́',
		titleEn: 'Fairs on the ice',
		document: '0567',
		paragraphs: prose(`
			Суму́ю тут за сні́гом і льо́дом, тому́ сього́дні таке́.
			= I miss snow and ice here, so today it’s this.
			Як відо́мо, за́раз Те́мза вже не замерза́є, тому́ що температу́ра у Ло́ндоні ду́же рі́дко опуска́ється ни́жче нуля́. Так, і́нколи (дві́чі-три́чі на рік) бува́є сніг, яки́й ма́йже одра́зу та́не.
			= As we know, the Thames no longer freezes these days, because the temperature in London very rarely drops below zero. Yes, sometimes (two or three times a year) there is snow, which melts almost at once.
			А от від часі́в Середньові́ччя і до на́ших днів Те́мза замерза́ла 23 ра́зи. Причи́н дві. Пе́рша — мали́й льодовико́вий пері́од (похолода́ння у XV–XIX столі́ттях), а дру́га — сама́ Те́мза: рі́чка була́ ши́ршою, спокійні́шою та мілкі́шою.
			= But from the Middle Ages to our own day the Thames has frozen 23 times. There are two reasons. The first is the Little Ice Age (a cold spell in the 15th to 19th centuries), and the second is the Thames itself: the river was wider, calmer and shallower.
			І от хло́пці не розгуби́лися і приду́мали влашто́вувати я́рмарки пря́мо на льоду́. Не про́сто для розва́г, а для бана́льного вижива́ння тих, для ко́го Те́мза була́ єди́ним заробі́тком: рі́зних торгаші́в та переві́зників това́рів (ну, і люде́й).
			= And so the lads kept their heads and came up with the idea of holding fairs right on the ice. Not just for fun, but for the plain survival of those for whom the Thames was their only income: all sorts of traders and carriers of goods (well, and of people).
			Пе́рший задокументо́ваний я́рмарок відбу́вся у сі́чні 1608 ро́ку. У меню́ були́ футбо́л, ке́глі на льоду́, полюва́ння на лиси́ць, лялько́ві спекта́клі, продавці́ фру́ктів, чоботарі́, барбершо́пники, ну і па́би, звича́йно. Це за́вжди була́ важли́ва культу́рна поді́я, на́віть коро́ль Карл II там побува́в.
			= The first documented fair took place in January 1608. On the menu were football, skittles on the ice, fox hunting, puppet shows, fruit sellers, shoemakers, barbers and, of course, pubs. It was always an important cultural event; even King Charles II went there.
			Де́які я́рмарки трива́ли кі́лька мі́сяців, але́ зазвича́й змо́тували ву́дочки че́рез кі́лька днів, бо буква́льно тріща́в лід під нога́ми.
			= Some fairs went on for several months, but usually they packed up after a few days, because the ice was literally cracking under their feet.
			Зві́сно, не обійшло́ся і без траге́дій. 1789 ро́ку під час одного́ з таки́х я́рмарків яки́йсь капіта́н судна́ ви́рішив пришвартува́тися до місце́вого па́бу: я́кір ки́нули в підва́л за́кладу, а прича́льний кана́т прив’яза́ли до одніє́ї з ба́лок. Лід, яки́й уночі́ поча́в рапто́во та́нути, потягну́в за собо́ю корабе́ль, а той — паб. Заги́нуло п’я́теро. От така́ істо́рія, маля́тка.
			= Of course, it did not pass without tragedies. In 1789, during one of these fairs, some ship’s captain decided to moor to a local pub: they dropped the anchor into the cellar of the place, and tied the mooring rope to one of its beams. The ice, which suddenly began to melt in the night, pulled the ship along with it, and the ship pulled the pub. Five people died. So that’s the story, kiddies.
		`),
		notes: notes(`
			сумую|сумувати|сумувати за: to miss|сумую за снігом: мені його бракує
			Темза||the Thames|річка в Лондоні
			двічі-тричі||two or three times|два або три рази
			рази|раз|times: 23 рази, twenty-three times|23 рази: стільки разів це було
			льодовиковий|льодовиковий|льодовиковий період: an ice age|льодовиковий період: час великого холоду
			похолодання||a cold spell, a fall in temperature|час, коли стає холодніше
			спокійнішою|спокійний|calmer, from спокійний|більш спокійною
			мілкішою|мілкий|shallower, from мілкий|не такою глибокою
			розгубилися|розгубитися|не розгубилися: they kept their heads|не розгубилися: швидко знайшли, що робити
			ярмарки|ярмарок|fairs|великі торги з розвагами
			банального|банальний|plain, ordinary|звичайного, простого
			торгашів||petty traders (a little scornful)|дрібних торговців (трохи зневажливо)
			кеглі|кеглі|skittles, ninepins|гра, у якій кулею збивають фігурки
			лялькові||puppet (adjective)|у яких грають ляльки
			спектаклі||shows, performances|вистави
			чоботарі||shoemakers, bootmakers|майстри, що шиють взуття
			барбершопники||barbers: a joking word from the English “barbershop”|жартівливо: перукарі
			паби|паб|pubs|пивні
			звичайно|звичайно|of course; also usually|тут: авжеж
			змотували||змотувати вудочки: to pack up and go (“to wind in the fishing rods”)|змотувати вудочки: збиратися й іти геть
			вудочки|вудочка|fishing rods; see змотували|тут у вислові «змотувати вудочки»
			через|через|через кілька днів: after a few days|через кілька днів: коли минуло кілька днів
			обійшлося|обійтися|не обійшлося без: it did not pass without|не обійшлося без трагедій: трагедії теж були
			судна|судно|of a ship|корабля
			пришвартуватися||to moor|зупинити й прив’язати корабель
			пабу|паб|a pub|пивної
			якір|якір|кинути якір: to drop anchor|важкий гак, що тримає корабель на місці
			закладу|заклад|an establishment, here the pub|тут: пабу
			причальний||mooring (adjective)|яким прив’язують корабель
			балок|балка|beams|товстих колод, на яких тримається будинок
			раптово|раптово|suddenly|несподівано й швидко
			малятка|малятко|little ones: the writer teases the readers, as if telling a bedtime story|так жартома звертаються до читачів, наче до дітей
		`)
	},
	'a-letter-about-chernihiv': {
		kind: 'letter',
		title: 'Куди́ пої́хати на ти́ждень',
		titleEn: 'Where to go for a week',
		document: '1631',
		paragraphs: prose(`
			Добри́день, се́стро!
			= Hello, sister!
			Ти мені́ писа́ла що́до ва́шої з Андрі́єм відпу́стки, пита́ла, чи зна́ю я яке́сь мі́сце, куди́ вам ціка́во було́ б пої́хати на ти́ждень-два. Ви́бач, що не відповіда́ла: був зава́л в університе́ті, за́раз ті́льки дійшли́ ру́ки, щоб сі́сти і норма́льно розписа́ти свої́ думки́ на цю те́му.
			= You wrote to me about your holiday with Andrii and asked whether I know a place you would enjoy going to for a week or two. Sorry I didn’t answer: I was snowed under at university, and only now have I got round to sitting down and setting out my thoughts on this properly.
			Диви́сь, з то́го, що я зна́ю, я пора́дила би Черні́гів. По-пе́рше, там відно́сно де́шево, по-дру́ге, ду́же ціка́ве з істори́чного по́гляду мі́сто. Там ку́па музе́їв, ду́же краси́вих церко́в (стари́х, є на́віть часі́в Ки́ївської Русі́), про́сто буди́нків з ціка́вими віко́нницями. Мені́ ще сподо́балося, що мі́сто ду́же зеле́не: па́рки, скве́ри, на око́лицях є рі́чка і ставки́. Тобі́, як дипломо́ваному екскурсово́ду, ма́є сподо́батися, та й Андрі́й змо́же пофо́ткати, бо місце́вість реа́льно чудо́ва.
			= Look, of the places I know, I would recommend Chernihiv. First, it is fairly cheap there; second, it is a very interesting city historically. There are loads of museums, very beautiful churches (old ones, some even from the times of Kyivan Rus) and simply houses with interesting shutters. I also liked that the city is very green: parks, gardens, and on the outskirts there is a river and ponds. You, as a qualified tour guide, should like it, and Andrii can take photos too, because the area is really wonderful.
			Та́кож змо́жете по́тім пої́хати до о́бласті: прибли́зно годи́на авто́бусом до Козельця́. Це місте́чко, бі́ля яко́го народи́вся Розумо́вський, воно́ трі́шечки поби́те, але́ все одно́ ціка́ве. Ще хло́пці каза́ли, що там ду́же смачне́ пи́во в це́нтрі. Ну, я не поціно́вувач, але́ вам мо́же зайти́.
			= Later you could also go out into the region: it is about an hour by bus to Kozelets. That is the little town near which Rozumovsky was born; it is a tiny bit battered, but still interesting. And the guys said that there is very tasty beer in the centre. Well, I’m no connoisseur, but you might like it.
			Що́до бюдже́ту: готе́ль — десь 400–600 гри́вень за добу́, усіля́кі музе́ї — плюс-мі́нус 800 гри́вень. Харчува́тися теж тре́ба, це щонайме́нше 200 гри́вень на день з люди́ни. Хоча́ мо́жете й еконо́мніше: ду́маю, в готе́лі є ку́хня, щоб яку́сь там гре́чку звари́ти. Ну, і якщо́ пої́дете до Козельця́, то ще 300 гри́вень: по два квитки́ туди́ і зві́дти.
			= As for the budget: the hotel is somewhere around 400–600 hryvnias a night, and all sorts of museums come to 800 hryvnias, give or take. You have to eat as well, that is at least 200 hryvnias a day per person. Though you can do it more cheaply: I think the hotel has a kitchen where you can boil some buckwheat or other. Oh, and if you go to Kozelets, that is another 300 hryvnias: two tickets each, there and back.
			Я́кось так. Сподіва́юся, чи́мось допомогла́.
			= Something like that. I hope I have helped a little.
			З любо́в’ю, Га́нна
			= Love, Hanna
		`),
		notes: notes(`
			тиждень-два||a week or two|один або два тижні
			завал|завал|a pile-up of work; first of all a heap of rubble|тут: дуже багато справ
			дійшли|дійти|руки дійшли: I got round to it (“my hands reached it”)|руки дійшли: нарешті з’явився час
			руки|рука|руки дійшли: I got round to it (“my hands reached it”)|руки дійшли: нарешті з’явився час
			розписати||to set out in detail, in writing|докладно описати
			відносно|відносно|relatively, fairly|порівняно
			погляду|погляд|з погляду: from the point of view|з історичного погляду: якщо думати про історію
			купа|купа|loads, a lot; first of all a heap|тут: дуже багато
			Русі|Русь|Київська Русь, Kyivan Rus, the state of the 9th to 13th centuries|Київська Русь: держава IX–XIII століть
			сквери||small public gardens in a town|невеликі сади в місті
			дипломованому|диплом|qualified, with a diploma|який має диплом
			має|мати|має сподобатися: you should like it; usually has|має сподобатися: мабуть, сподобається
			пофоткати||to take some photos (colloquial)|пофотографувати
			реально|реально|really (colloquial)|справді
			області|область|область: a region; Ukraine has 24. Here the country around the city|тут: місцевість навколо міста
			Козельця||Kozelets, a small town between Kyiv and Chernihiv|Козелець: містечко між Києвом і Черніговом
			Розумовський||Oleksii Rozumovsky (1709–1771), a Cossack’s son who became a count, or his brother Kyrylo, a hetman of Ukraine; both were born in Lemeshi, a village near Kozelets|Олексій Розумовський (1709–1771), козацький син, що став графом, або його брат Кирило, гетьман України; обидва народилися в селі Лемеші біля Козельця
			побите||battered, shabby|тут: занедбане
			одно||все одно: all the same, still|все одно: попри це
			зайти|зайти|тобі зайде: you will like it (colloquial)|тут: сподобатися
			десь|десь|about, roughly (with a number); usually somewhere|тут: приблизно
			гривень|гривня|hryvnias, the money of Ukraine|гроші України
			добу|доба|a day and a night, 24 hours: how hotels count|день і ніч, 24 години
			усілякі||all sorts of|різні
			плюс-мінус||give or take, roughly|приблизно
			економніше|економний|more cheaply, more thriftily|дешевше
			якусь|якийсь|some … or other|якусь там: будь-яку, байдуже яку
			зварити|зварити|to boil, cook|приготувати у воді
		`)
	},
	'life-in-a-flat': {
		kind: 'essay',
		title: 'Чому́ я живу́ в кварти́рі',
		titleEn: 'Why I live in a flat',
		document: '0897',
		paragraphs: prose(`
			Ми прово́димо вдо́ма, на мою́ ду́мку, полови́ну свого́ життя́. Бі́льшу части́ну цьо́го ча́су — уві́ сні, проте́ осе́ля відіграє́ важли́ву роль у на́шій самоідентифіка́ції та почутті́ комфо́рту. Відра́зу ва́рто сказа́ти, що лю́ди рі́зні, тому́ ви́бір між життя́м в окре́мому буди́нку чи в кварти́рі теж індивідуа́льний.
			= We spend, in my opinion, half our lives at home. Most of that time we are asleep, and yet our home plays an important part in how we see ourselves and in our sense of comfort. It is worth saying straight away that people are different, so the choice between living in a house of your own and in a flat is individual too.
			Народи́вшись у мі́сті, в багатокварти́рному пане́льному мура́шнику, я до́сі віддаю́ перева́гу життю́ в кварти́рі. Воно́ ма́є ни́зку перева́г: безпе́ка, мі́німум ха́тньої робо́ти та можли́вість жи́ти в мі́сті.
			= Born in the city, in an anthill of flats built of concrete panels, I still prefer life in a flat. It has a number of advantages: safety, a minimum of housework and the chance to live in the city.
			Пе́рша ніч в окре́мому буди́нку під час пої́здки до бабу́сі за́вжди ляка́є: що це шаруди́ть за вікно́м? Мо́же, хтось хо́дить дворо́м? Якщо́ сюди́ проберу́ться зло́дії, сусі́ди мо́жуть на́віть не почу́ти! У кварти́рі з сусі́дами по́руч почува́єшся безпе́чніше.
			= The first night in a detached house, on a trip to Grandma’s, is always frightening: what is that rustling outside the window? Maybe someone is walking around the yard? If burglars get in here, the neighbours may not even hear! In a flat, with neighbours close by, you feel safer.
			Дру́гий аргуме́нт за кварти́ру — це ха́тня робо́та. Буди́нок потребу́є бі́льше до́гляду та прибира́ння, які́ лю́блять лише́ ду́же ди́вні лю́ди. Ла́годити дах, яки́й протіка́є, сапа́ти бур’яни́ на квітнику́, нести́ відповіда́льність за стан фаса́ду… Прості́ше жи́ти в кварти́рі.
			= The second argument for a flat is housework. A house needs more care and cleaning, which only very strange people love. Mending a leaking roof, hoeing weeds in the flower bed, being responsible for the state of the front… It’s simpler to live in a flat.
			І, наре́шті, можли́вість жи́ти у мі́сті ма́йже за́вжди означа́є життя́ в кварти́рі. Окре́мий буди́нок — це або́ до́рого, або́ за мі́стом. Жо́дне особи́сте барбекю́ й гама́к у дворі́ не ва́рті маринува́ння в тра́нспорті по доро́зі на робо́ту та з робо́ти.
			= And finally, the chance to live in the city almost always means life in a flat. A detached house is either expensive or out of town. No barbecue of your own and no hammock in the yard are worth being pickled in public transport on the way to work and back.
			Кварти́ра ма́є і недо́ліки: відсу́тність свого́ подві́р’я та, можли́во, тонкі́ сті́ни. Проте́ це і ком’ю́ніті ме́шканців, і можли́вість ефекти́вніше організува́ти по́бут, це деше́вше та доста́тньо для невели́ких роди́н. Підо́зрюю, жи́телі прива́тних буди́нків ду́мають зо́всім іна́кше.
			= A flat has its drawbacks too: no yard of your own and, possibly, thin walls. But it is also a community of residents and a chance to organise everyday life more efficiently; it is cheaper, and enough for small families. I suspect that people who live in houses of their own think quite differently.
		`),
		notes: notes(`
			проводимо|проводити|we spend (time)|тут: перебуваємо
			відіграє|відігравати|відіграє роль: plays a part|відіграє роль: має значення
			самоідентифікації||our sense of who we are, self-identification|розумінні того, хто ми
			панельному||built of concrete panels, like most Soviet blocks of flats|збудованому з бетонних плит
			мурашнику|мурашник|an anthill; here a big block of flats|тут: великий багатоповерховий будинок
			віддаю|віддавати|віддаю перевагу: I prefer|віддаю перевагу: мені більше подобається
			низку|низка|a number of, a series; first of all a string of beads|тут: кілька
			хатньої||хатня робота: housework|хатня робота: робота вдома
			проберуться||get in secretly|потай зайдуть
			хатня||хатня робота: housework|хатня робота: робота вдома
			протікає|протікати|leaks|пропускає воду
			сапати||to hoe, weed with a hoe|прибирати бур’яни сапою
			містом|місто|за містом: out of town|за містом: не в місті, а поруч
			варті|вартий|не варті: are not worth|не варті: не заслуговують на це
			маринування|маринувати|being pickled: a joke about crowded buses|жарт про тісний транспорт
			ком’юніті||a community (from English)|спільнота
			ефективніше|ефективний|more efficiently|з кращим результатом
			побут|побут|everyday life at home|щоденне життя
		`)
	},
	'life-in-a-house': {
		kind: 'essay',
		title: 'Чому́ я живу́ в буди́нку',
		titleEn: 'Why I live in a house',
		document: '1354',
		paragraphs: prose(`
			Усе́ своє́ життя́ я живу́ в буди́нку, і мені́ ва́жко уяви́ти, як мо́жна пості́йно жи́ти у кварти́рі. Я живу́ у вели́кому мі́сті в райо́ні, яки́й коли́сь був село́м, але́ 50 рокі́в тому́ став части́ною мі́ста, тому́ тут поєдна́ння місько́го і сільсько́го життя́.
			= I have lived in a house all my life, and I find it hard to imagine how anyone can live in a flat all the time. I live in a big city, in a district that was once a village but became part of the city 50 years ago, so here city life and village life are combined.
			Я звик, що мо́жна поси́діти на подві́р’ї бі́ля до́му, насолоди́тися спо́коєм і ти́шею. Щопра́вда, в прива́тному буди́нку неча́сто мо́жна таке́ собі́ дозво́лити. Бі́ля буди́нку за́вжди є бага́то робо́ти: то газо́н покоси́ти й поли́ти, кущі́ постри́гти, клу́мби прополо́ти, то дах підлата́ти, то водосто́ки почи́стити. Будь-яка́ пробле́ма, що виника́є в буди́нку чи на приле́глій терито́рії, ляга́є на пле́чі вла́сника.
			= I’m used to being able to sit in the yard by the house and enjoy the peace and quiet. True, in a house of your own you can’t often allow yourself that. There is always a lot of work around a house: now it’s mowing and watering the lawn, trimming the bushes and weeding the flower beds, now patching the roof, now cleaning the gutters. Any problem that comes up in the house or on the land around it falls on the owner’s shoulders.
			Але́ мене́ це не ляка́є і на́віть увійшло́ у зви́чку, і якщо́ нема́є яки́хось пробле́м, я пості́йно покра́щую свій буди́нок та подві́р’я. Ти сам відповіда́єш за свою́ терито́рію і вирі́шуєш, що і як зроби́ти чи поремонтува́ти.
			= But that doesn’t scare me and has even become a habit, and if there are no particular problems, I am always improving my house and yard. You are responsible for your own territory yourself, and you decide what to do or repair, and how.
			Для багатьо́х люде́й, що живу́ть у кварти́рах, це пробле́ма, оскі́льки вони́ зви́кли, що все вирі́шує ЖЕК чи ОСББ. З одного́ бо́ку, це перева́га, але́ недо́ліком є те, що ча́сто пробле́ми розв’я́зують не зо́всім вча́сно і не ду́же я́кісно. Де́які мо́жуть не вирі́шуватися рока́ми, вони́ накопи́чуються, і середо́вище стає́ некомфо́ртним для життя́. Лю́ди ска́ржаться, але́ ма́йже ніхто́ не хо́че виявля́ти ініціати́ву і витрача́ти свої́ ко́шти та час.
			= For many people who live in flats this is a problem, since they are used to the housing office or the residents’ association dealing with everything. On the one hand that is an advantage, but the drawback is that problems are often solved not quite on time and not very well. Some may go unsolved for years; they pile up, and the place becomes uncomfortable to live in. People complain, but almost nobody wants to show initiative and spend their own money and time.
			В новобу́довах ситуа́ція кра́ща: там нові́ша та суча́сніша інфраструкту́ра, яку́ ле́гше підтри́мувати, а ме́шканці об’є́днуються в ОСББ — організа́цію, яка́ обслуго́вує буди́нок і на дія́льність яко́ї вони́ ма́ють вплив.
			= In new buildings the situation is better: the infrastructure there is newer and more modern and easier to maintain, and the residents join together in an association, an organisation that looks after the building and whose work they have a say in.
		`),
		notes: notes(`
			тому|тому|50 років тому: 50 years ago; тому тут…: that is why|50 років тому: стільки років минуло; далі «тому»: через це
			собі|себе|дозволити собі: to allow oneself, afford|дозволити собі: мати таку можливість
			то|то|то… то…: now this, now that|то… то…: раз одне, раз інше
			покосити||to mow|зрізати траву
			постригти|постригти|to trim; also to cut someone’s hair|тут: підрізати
			прополоти||to weed|прибрати бур’яни
			підлатати||to patch up|трохи полагодити
			лягає|лягати|лягає на плечі: falls on the shoulders of|лягає на плечі: стає чиїмсь обов’язком
			увійшло|увійти|увійшло у звичку: became a habit|увійшло у звичку: стало звичним
			відповідаєш|відповідати|відповідати за: to be responsible for; also to answer|відповідати за: дбати, мати обов’язок
			поремонтувати||to repair|полагодити
			ЖЕК||the housing office that looked after Soviet blocks of flats; people still say it|контора, що доглядала за будинками
			ОСББ||an association of the owners of flats in one building|об’єднання власників квартир одного будинку
			боку|бік|з одного боку: on the one hand|з одного боку: так говорять про дві сторони чогось
			розв’язують|розв'язувати|solve (a problem); also untie|тут: вирішують
			якісно||well, to a good standard|добре
			накопичуються|накопичуватися|pile up|їх стає дедалі більше
			середовище|середовище|surroundings|усе, що навколо
			некомфортним||uncomfortable|незручним
			новобудовах|новобудова|new blocks of flats|нових будинках
		`)
	},
	'chinese-style-chicken': {
		kind: 'essay',
		title: 'Ку́рочка по-кита́йськи',
		titleEn: 'Chinese-style chicken',
		document: '1861',
		paragraphs: prose(`
			Приготува́ння ї́жі за́вжди чому́сь було́ ви́кликом для ме́не: і́ноді хо́четься чого́сь швидко́го й просто́го, але́ з ча́сом усе́ бі́льше з’явля́ється бажа́ння балува́ти себе́ ціка́вими смака́ми. Нері́дко воно́, як на́стрій, колива́ється з одніє́ї кра́йності в і́ншу. Особли́во коли́ на робо́ті настає́ яки́йсь кола́пс, то бажа́ння швиде́нько перекуси́ти й бі́гти да́лі стає́ но́мером оди́н. І ті́льки коли́ ви́пірнеш, розумі́єш, що тре́ба щось зміни́ти, і витрача́єш де́кілька вечорі́в на куліна́рні експериме́нти і, здава́лося б, надскладні́ стра́ви.
			= Cooking has for some reason always been a challenge for me: sometimes I want something quick and simple, but as time goes on I feel more and more like spoiling myself with interesting flavours. Often this wish, like my mood, swings from one extreme to the other. Especially when everything falls apart at work, the wish to grab a quick bite and run on becomes number one. And only when you come up for air do you realise that something has to change, and you spend several evenings on cooking experiments and dishes that would seem to be terribly complicated.
			Та, му́шу ви́знати, са́ме робо́та познайо́мила мене́ з моє́ю найулю́бленішою стра́вою на сього́дні — ку́рочкою по-кита́йськи. Яка́ це смакота́, про́сто не мо́жу переда́ти! Коли́сь коле́га влаштува́ла куліна́рний ма́йстер-клас, де й познайо́мила мене́ з цим реце́птом. Іде́я суперпроста́: різномані́тні о́вочі обсма́жуються по че́рзі, по́тім змі́шуються та залива́ються суперінгредіє́нтом — ки́сло-соло́дким со́усом. Це про́сто ви́бух смаку́. Ко́жен шмато́чок, що ти кушту́єш, ма́є щось уніка́льне: з одного́ бо́ку, це смак о́воча, а з і́ншого — ки́сло-соло́дкий при́смак со́усу. Особли́ве задово́лення отри́муєш, коли́ вдає́ться не поспіша́ти: тоді́ мо́жна відчу́ти все й по че́рзі. Кисле́ньке одра́зу ж захо́плює реце́птори і потро́ху відступа́є. Солоде́нький при́смак теж до́вго не тя́гне і включа́ється лише́нь тро́хи пізні́ше від кисле́нького. А от наоста́нок, уже́ пі́сля то́го, як розпро́буєш, прокида́ється смак о́вочів. Неймові́рне задово́лення.
			= But, I have to admit, it was work that introduced me to my favourite dish as of today: Chinese-style chicken. How delicious it is, I simply can’t put into words! A colleague once held a cooking class, and that is where she introduced me to this recipe. The idea is super simple: various vegetables are fried one after another, then they are mixed and a super-ingredient is poured over them, sweet and sour sauce. It is simply an explosion of flavour. Every piece you taste has something unique: on the one hand there is the taste of the vegetable, on the other the sweet and sour tang of the sauce. You get a special pleasure when you manage not to hurry: then you can feel everything in turn. The sour seizes your taste buds at once and little by little steps back. The sweet doesn’t keep you waiting long either, and comes in only a little later than the sour. And last of all, once you have really got the taste, the flavour of the vegetables wakes up. Incredible pleasure.
			У ціє́ї стра́ви є лише́ оди́н недо́лік — це час приготува́ння. Щоб підготува́ти та обсма́жити всі інгредіє́нти, йде годи́ни півтори́-дві. Не ко́жного ве́чора хо́четься витрача́ти сті́льки ча́су. Але́ коли́ витрача́єш, то розумі́єш зара́ди чо́го.
			= This dish has only one drawback: the time it takes to make. It takes about an hour and a half or two to prepare and fry all the ingredients. You don’t feel like spending that much time every evening. But when you do, you understand what it is for.
		`),
		notes: notes(`
			викликом|виклик|a challenge|складне завдання
			випірнеш||you come up, surface (like a diver)|піднімешся з води; тут: звільнишся від справ
			найулюбленішою|улюблений|favourite of all, from улюблений|найбільш улюбленою
			сьогодні|сьогодні|на сьогодні: as of today|на сьогодні: на цей час, тепер
			курочкою|курочка|chicken; the pet form of курка makes it sound tasty|пестливе від «курка»
			по-китайськи||Chinese style, the Chinese way|так, як готують у Китаї
			смакота|смакота|a delicious thing, a treat|щось дуже смачне
			рецептом|рецепт|a recipe here; also a doctor’s prescription|тут: опис, як готувати страву
			суперпроста|простий|super simple; супер- joins onto other words|дуже проста
			обсмажуються||are fried on all sides|їх смажать з усіх боків
			черзі|черга|по черзі: in turn, one after another|по черзі: одне за одним
			змішуються||are mixed|їх змішують
			заливаються||are covered with a liquid|їх заливають
			суперінгредієнтом|інгредієнт|a super-ingredient|найважливішим складником
			кисло-солодким|кисло-солодкий|sweet and sour|кислим і солодким водночас
			боку|бік|з одного боку… з іншого: on the one hand… on the other|з одного боку… з іншого: так говорять про дві сторони чогось
			овоча|овоч|of a vegetable|одного з овочів
			кисленьке||something nicely sour, from кислий|щось приємно кисле
			захоплює|захоплювати|seizes, takes over|тут: оволодіває
			рецептори|рецептор|receptors, here the taste buds|тут: чутливі клітини язика
			тягне|тягнути|довго не тягне: doesn’t take long|довго не тягне: не змушує чекати
			включається||switches on, joins in|тут: з’являється
			кисленького||something nicely sour, from кислий|чогось приємно кислого
			розпробуєш||you get the real taste of|добре відчуєш смак
			прокидається|прокидатися|wakes up|тут: стає відчутним
			обсмажити||to fry on all sides|посмажити з усіх боків
			йде|йти|goes, is needed (of time)|тут: потрібно, минає (про час)
			півтори-дві||an hour and a half or two|від півтори до двох
		`)
	},
	'the-day-i-felt-happy': {
		kind: 'essay',
		title: 'Того́ дня я відчу́ла ща́стя',
		titleEn: 'The day I felt happiness',
		document: '0465',
		paragraphs: prose(`
			Того́ дня я відчу́ла ща́стя. Ота́к, фізи́чно, на кі́нчиках па́льців, у розду́тих від ендорфі́нів і соло́ного пові́тря леге́нях. Воно́ підійма́лося по моє́му хребту́, розрі́внюючи пле́чі, підво́дячи ви́соко мою́ го́лову… І от я вже йшла ву́личкою куро́ртного місте́чка, світи́лася, ні́би проковтну́ла зі́рку, і лови́ла до́вгі по́гляди й присоло́джені компліме́нти.
			= That day I felt happiness. Just like that, physically, at my fingertips, in lungs swollen with endorphins and salty air. It was rising up my spine, straightening my shoulders, lifting my head high… And there I was, walking down a little street in a seaside town, glowing as if I had swallowed a star, and catching long looks and sugary compliments.
			Ви ж зна́єте, ща́стя — катего́рія рефлекти́вна, його́ ми поміча́ємо не одра́зу. Трапля́ється, роки́ мина́ють за рока́ми, і лише́ тоді́ ми усвідо́млюємо: а й спра́вді, я ж коли́сь була́ щасли́вою!
			= You know, happiness is something we see only on looking back: we don’t notice it at once. It happens that years pass after years, and only then do we realise: but really, I was happy once!
			А того́ дня не існува́ло ні мину́лого, ні майбу́тнього. І річ не в залиця́нні туре́цького аніма́тора чи хлюпоті́нні еге́йських хвиль на за́ході со́нця. Усе́ було́ набага́то прозаї́чніше: у ме́не нічо́го не болі́ло. Не смі́йтеся, будь ла́ска, я й сама́ не ду́мала, що в свої́ три́дцять два ті́шитимуся таки́ми мале́нькими ра́дощами, але́…
			= But that day neither past nor future existed. And it wasn’t the attentions of a Turkish hotel entertainer or the lapping of Aegean waves at sunset. It was all far more prosaic: nothing hurt. Please don’t laugh, I never thought myself that at thirty-two I would delight in such small joys, but…
			Я могла́ бу́ти в Туре́ччині чи на омрі́яному Мадагаска́рі, вече́ряти на да́ху нью-йо́ркського хмарочо́са чи гуля́ти оде́ськими ву́личками, та коли́ боли́ть зуб, дошкуля́є ка́шель чи ва́лить із ніг гаря́чка, то єди́не мі́сце, де хо́четься бу́ти, — це в своє́му лі́жечку. І я не кривлю́ душе́ю, бо ма́ю до́свід двадцяти́ п’яти́ краї́н, автосто́пу, наме́тів, хосте́лів і готе́лів із п’ятьма́ зірка́ми. Мо́же, я спра́вді зроби́лася пу́ндиковою, і тепе́р подава́й мені́ комфо́рт і шампа́нське в но́мер? Чи про́сто за два лі́тні мі́сяці, спо́внені антибіо́тиків і знебо́лювальних, я ра́птом зрозумі́ла, що є в осно́ві моє́ї пірамі́ди ці́нностей?
			= I could be in Turkey or in the Madagascar of my dreams, dining on the roof of a New York skyscraper or strolling along the little streets of Odesa, but when a tooth aches, a cough plagues you or a fever knocks you off your feet, the only place you want to be is in your own little bed. And I’m not being false, because I have the experience of twenty-five countries, hitchhiking, tents, hostels and five-star hotels. Perhaps I really have gone soft, and now it’s comfort and champagne in my room, please? Or is it just that in two summer months full of antibiotics and painkillers I suddenly understood what lies at the base of my pyramid of values?
			Того́ дня я відчу́ла ща́стя. «То он воно́ яке́», — поду́мала я, ступа́ючи по мо́крому піску́. Тре́ба запам’ята́ти, записа́ти в се́бе на підкі́рці, змалюва́ти на сіткі́вці о́ка, щоб по́тім зга́дувати зимо́вими вечора́ми, розгорта́ти, мов кошто́вну, напи́сану власнору́ч кни́гу. І часті́ше рефлексува́ти.
			= That day I felt happiness. “So that’s what it is like,” I thought, stepping along the wet sand. I must remember it, write it down deep in my brain, sketch it on the retina of my eye, so that later I can recall it on winter evenings, open it like a precious book written by my own hand. And reflect more often.
		`),
		notes: notes(`
			ендорфінів||endorphins, the body’s own feel-good chemicals|речовин, від яких людині добре
			розрівнюючи||straightening, smoothing out|роблячи рівними
			курортного||of a resort, seaside|де люди відпочивають
			присолоджені||sweetened, sugary|трохи солодкі; тут: улесливі
			рефлективна||reflective: we see it only on looking back|яку розуміють, коли думають про минуле
			річ|річ|річ не в…: it is not about…|річ не в…: причина не в…
			аніматора|аніматор|a hotel entertainer|того, хто розважає гостей готелю
			хлюпотінні||the lapping, splashing|тихому плескоті
			егейських||Aegean|Егейського моря
			заході|захід|захід сонця: sunset|захід сонця: коли сонце сідає
			прозаїчніше||more prosaic, more ordinary|простіше, буденніше
			омріяному||longed-for, dreamed of|про який мріяли
			нью-йоркського||of New York|з міста Нью-Йорк
			дошкуляє|дошкуляти|bothers, plagues|дуже заважає
			валить|валити|валить із ніг: knocks you off your feet|валить із ніг: через це не можна встати
			ліжечку|ліжко|a little bed, the pet form of ліжко|пестливе від «ліжко»
			кривлю|душа|кривити душею: to be insincere (“to bend one’s soul”)|кривити душею: казати неправду
			душею|душа|кривити душею: to be insincere (“to bend one’s soul”)|кривити душею: казати неправду
			автостопу|автостоп|of hitchhiking|подорожей на попутних машинах
			хостелів|хостел|hostels|дешевих готелів зі спільними кімнатами
			зірками|зірка|stars: a five-star hotel|готель із п’ятьма зірками: найкращий
			зробилася|зробитися|became|стала
			пундиковою||soft, spoilt: the author’s own word, from пундик, a sweet bun|авторське слово від «пундик»; тут: зніженою
			подавай||give me, I must have: a joking demand|жартівлива вимога: дай
			номер|номер|a hotel room; also a number|тут: кімната в готелі
			он|он|он воно яке: so that’s what it is like|он воно яке: ось яке воно
			підкірці||subcortex, the deep part of the brain|глибокій частині мозку
			рефлексувати||to reflect on one’s feelings|думати про свої почуття
		`)
	},
	'a-programmers-diary': {
		kind: 'story',
		title: 'Хро́ніки програмі́ста',
		titleEn: 'A programmer’s diary',
		document: '0293',
		paragraphs: prose(`
			День 1. Прийшо́в на співбе́сіду. Почали́ докоря́ти, що не ви́вчив осно́в. Сказа́ли, що зв’я́жуться.
			= Day 1. Went to a job interview. They started telling me off for not having learnt the basics. Said they would be in touch.
			День 3. Написа́ли на по́шту, що на гале́рі про́сто не вистача́є люде́й, тому́ знання́ підтя́гнуть. Сказа́ли за́втра вихо́дити на робо́ту. Гада́ю, в них яки́йсь проє́кт гори́ть.
			= Day 3. They emailed to say that the galley is simply short of people, so they will bring my knowledge up to scratch. Told me to start work tomorrow. I guess they have some project on fire.
			День 4. Так і є. Познайо́мили з кома́ндою й одра́зу посади́ли писа́ти проє́кт. Схо́же, що не всі розумі́ють, що вони́ тут ро́блять.
			= Day 4. I was right. They introduced me to the team and at once sat me down to write the project. It looks as if not everyone understands what they are doing here.
			День 6. Виявля́ється, ми ро́бимо ще оди́н Facebook, але́ для поля́ків. Ма́ркетинг не гото́вий, але́ кліє́нт гово́рить, що він то́чно злети́ть.
			= Day 6. It turns out we are making another Facebook, but for Poles. The marketing isn’t ready, but the client says it will definitely take off.
			День 9. Виявля́ється, що ТЗ не дали́, бо все мо́жна поба́чити у фейсбу́ку. Ма́є бу́ти все так само́, як і там. Ви́рішили порахува́ти кі́лькість екра́нів, зби́лися на сімдеся́тому екра́ні. Схо́же, ми не вкладемо́ся в те́рміни.
			= Day 9. It turns out they gave us no spec because you can see it all on Facebook. Everything has to be the same as there. We decided to count the screens and lost count at the 70th. It looks as if we won’t make the deadline.
			День 14. Да́лі ба́вимося в Dota 2 по мере́жі. Якщо́ не завершимо́ проє́кт, то, мо́же, відіб’ємо́ ко́шти на турні́рах.
			= Day 14. We go on playing Dota 2 on the network. If we don’t finish the project, maybe we’ll win the money back at tournaments.
			День 16. Виявля́ється, в нас є ме́неджер проє́кту. Це його́ пе́рший проє́кт, але́ він сказа́в, що все бу́де до́бре. Він до цьо́го працюва́в в одні́й юриди́чній компа́нії дире́ктором.
			= Day 16. It turns out we have a project manager. This is his first project, but he said that everything will be fine. Before this he worked as the director of a law firm.
			День 17. Як з’яви́вся, так і пропа́в. На повідо́млення не відповіда́є і на сте́ндапах не з’явля́ється. Схо́же, він уже́ для се́бе все поріша́в. Затащи́ли ще три ка́тки. З нас мо́же ви́йти спра́вді хоро́ша кома́нда.
			= Day 17. He vanished as he had appeared. Doesn’t answer messages, doesn’t turn up at stand-ups. It looks as if he has already settled everything for himself. We won three more games. We could turn into a really good team.
			День 18. Прийшло́ керівни́цтво і повідо́мило, що у нас бу́де нови́й ме́неджер проє́кту. Ро́бимо ставки́, скі́льки рокі́в йому́ бу́де. Бі́льшість — за 19 рокі́в.
			= Day 18. The management came and announced that we will have a new project manager. We are placing bets on how old he will be. Most say 19.
			День 21. Жо́ден із нас не вгада́в вік: йому́ 55, і рані́ше він працюва́в на держслу́жбі, видава́в до́відки. Привіта́вся, ви́голосив промо́ву, що все бу́де до́бре, і пішо́в на ку́хню набира́ти ха́вку додо́му.
			= Day 21. Not one of us guessed his age: he is 55, and he used to be a civil servant, issuing certificates. He said hello, made a speech about how everything will be fine, and went to the kitchen to collect grub to take home.
			День 23. Згада́ли, що ми працю́ємо по Agile і в нас за́втра де́мо проє́кту. Нови́й ме́неджер заяви́в, що бере́ лікарня́ний і що нічи́м не мо́же допомогти́. Попроси́ли диза́йнера наки́дати кі́лька скрі́нів і зня́ти на ві́део перехо́ди.
			= Day 23. We remembered that we work in Agile and have a demo of the project tomorrow. The new manager announced that he is going on sick leave and can’t help in any way. We asked the designer to throw together a few screenshots and to film the transitions.
			День 24. Мене́ ви́брали же́ртвою для демонстра́ції програ́ми. Ледь не спали́вся, коли́ екра́н сам перескочи́в на і́нший, хоча́ я нічо́го не натиска́в. Сказа́в, що ми зроби́ли AI, яки́й підка́зує користуваче́ві, яку́ статтю́ чита́ти. Кліє́нт пові́рив і попроси́в дода́ти AI на ко́жен екра́н.
			= Day 24. They chose me as the victim to demonstrate the program. I nearly gave the game away when one screen jumped to another by itself, though I hadn’t pressed anything. I said that we had made an AI that suggests to the user which article to read. The client believed it and asked us to add AI to every screen.
			День 28. Ме́неджер поверну́вся з лікарня́ного засма́глим, виправдо́вувався, що мав пробле́ми зі шкі́рою, але́ ми знайшли́ його́ інстагра́м і залиши́ли собі́ кі́лька фо́то для шантажу́.
			= Day 28. The manager came back from sick leave with a tan and made the excuse that he had had problems with his skin, but we found his Instagram and kept a few photos for blackmail.
			День 29. Ме́неджер уже́ вп’я́те прихо́дить і перепи́тує, як спра́ви з проє́ктом і чи всти́гнемо. Поясни́ли, що не всти́гнемо, бо се́ред нас нема́є беке́ндера. Ме́неджер сказа́в, що ви́рішить це пита́ння.
			= Day 29. The manager comes for the fifth time to ask how the project is going and whether we’ll make it. We explained that we won’t, because there is no back-end developer among us. The manager said that he will settle the matter.
			День 30. Він таки́ ви́рішив. До кома́нди долучи́лась Оле́на Бе́ндер, на́віть не зна́ю, як він її́ знайшо́в. На ди́во, вона́ ще й умі́є писа́ти на PHP і кла́сно сапо́ртить на сейф-ле́йні. Тепе́р у нас є кома́нда на Інтерне́шнл. Подали́ зая́вку.
			= Day 30. He did settle it. Olena Bender has joined the team; I don’t even know how he found her. Surprisingly, she can also write PHP, and she plays support brilliantly on the safe lane. Now we have a team for The International. We have applied.
		`),
		notes: notes(`
			докоряти|докоряти|to reproach, tell off|казати, що хтось зробив погано
			зв’яжуться|зв'язатися|will get in touch|напишуть або зателефонують
			галері|галера|a galley, slang for a company that hires out programmers by the hour|сленг: компанія, що продає роботу програмістів
			підтягнуть|підтягнути|will bring up to the level|тут: зроблять кращими
			виходити|виходити|виходити на роботу: to start work, turn up for work|виходити на роботу: починати працювати
			горить|горіти|is on fire: the deadline is close|тут: треба терміново закінчити
			посадили|посадити|sat me down (to work)|тут: дали роботу
			схоже|схожий|it looks as if|здається
			точно|точно|definitely; also exactly|тут: обов’язково
			злетить|злетіти|will take off, be a success|тут: матиме успіх
			ТЗ||технічне завдання: the specification, what is to be built|технічне завдання: опис того, що треба зробити
			має|мати|має бути: it has to be, must be; usually has|має бути: треба, щоб було
			само|так само|так само, як: just the same as|так само, як: однаково
			збилися|збитися|lost count|тут: не змогли рахувати далі
			вкладемося||вкластися в терміни: to meet the deadline|вкластися в терміни: закінчити вчасно
			терміни|термін|deadlines|час, до якого треба закінчити
			бавимося|бавитися|we play (a game); also have fun|граємо
			мережі|мережа|по мережі: on the network, playing together|по мережі: граючи разом на кількох комп’ютерах
			відіб’ємо|відбити|will win back, recoup (money)|тут: повернемо (гроші)
			пропав|пропасти|disappeared|зник
			стендапах||stand-ups, a team’s short daily meetings|коротких щоденних зустрічах команди
			порішав||settled, sorted out (slang)|сленг: усе вирішив
			затащили||won (gamers’ slang); it comes from Russian “to drag in”|сленг гравців: виграли
			катки||rounds, games (gamers’ slang)|сленг гравців: ігри, раунди
			вийти|вийти|to turn out: we could become a good team|тут: стати, утворитися
			керівництво|керівництво|the management; also a manual|тут: керівники, начальство
			ставки||bets; also rates|робити ставки: вгадувати на гроші
			довідки|довідка|certificates, official papers|офіційні папери
			хавку||grub, food (slang)|сленг: їжу
			Agile||a way of managing software projects|спосіб керувати проєктами
			демо||a demo, showing the client what is ready|показ клієнтові того, що готово
			лікарняний|лікарняний|sick leave|дні, коли людина хворіє й не працює
			накидати||to throw together, sketch quickly|швидко зробити
			скрінів|скрін|screenshots|знімків екрана
			зняти|зняти|to film; first of all to take off|тут: записати на відео
			переходи|перехід|transitions from one screen to the next|рух від одного екрана до іншого
			ледь|ледь|ледь не: nearly, almost|ледь не: мало не, майже
			спалився||gave the game away (slang)|сленг: видав себе
			перескочив|перескочити|jumped|тут: сам змінився
			підказує|підказувати|suggests|радить
			засмаглим||suntanned|темнішим від сонця
			виправдовувався|виправдовуватися|made excuses|пояснював, що не винен
			перепитує|перепитувати|asks again|питає ще раз
			бекендера||a back-end developer: the joke is in the next day’s surname|програміста, що працює із серверами; жарт — у прізвищі наступного дня
			вирішить|вирішити|will solve, settle; also decide|тут: розв’яже
			питання|питання|a matter, a problem; also a question|тут: справу, проблему
			вирішив|вирішити|did solve it; also decided|тут: розв’язав
			Бендер||a surname that sounds like the end of бекендер, and that of Ostap Bender, the con man of two famous Soviet novels|прізвище схоже на «бекендер»; так звали й шахрая Остапа Бендера з відомих романів
			сапортить||plays support (gamers’ slang)|сленг гравців: допомагає команді
			сейф-лейні||the safe lane, a part of the map in Dota 2|частина карти у грі Dota 2
			Інтернешнл||The International, the world championship of Dota 2|чемпіонат світу з Dota 2
			заявку|заявка|an application, an entry|прохання взяти участь
		`)
	},
	'two-summits': {
		kind: 'post',
		title: 'Дві верши́ни за оди́н день',
		titleEn: 'Two summits in one day',
		document: '1435',
		paragraphs: prose(`
			Ми добря́че пропекли́ся на Херсо́нщині, і ду́же захоті́лося вдихну́ти сві́же цілю́ще пові́тря Карпа́т. Пора́дившись, ви́рішили ї́хати без діте́й (їм пообіця́ли зимо́ве ката́ння на ли́жах). Три дні на пої́здку, два з яки́х тре́ба провести́ у доро́зі. Прекра́сний план! Ще й дру́зі з на́ми.
			= We had been thoroughly baked by the sun in the Kherson region, and really felt like breathing in the fresh, healing air of the Carpathians. After talking it over, we decided to go without the children (they were promised skiing in the winter). Three days for the trip, two of which have to be spent on the road. A perfect plan! And friends with us too.
			Же́ня десь чув, що є кла́сна гора́ Піп Іва́н Чорногі́рський (2028 ме́трів), на верхі́вці яко́ї є за́лишки старови́нної обсервато́рії. Почита́ли, знайшли́ кла́сний маршру́т: від Дземброні́ че́рез го́ру Вуха́тий Ка́мінь туди́ і че́рез Смо́трич наза́д, довжина́ 24 кіломе́три, за оди́н день реа́льно зганя́ти.
			= Zhenia had heard somewhere that there is a cool mountain, Pip Ivan of Chornohora (2,028 metres), with the remains of an old observatory on its summit. We read up and found a great route: from Dzembronia over Vukhatyi Kamin on the way there and over Smotrych on the way back, 24 kilometres long, quite doable in one day.
			Зупини́лися ми у Верхови́ні, в субо́ту о во́сьмій ра́нку ру́шили на авто́ до Дземброні́, а зві́дти вже пі́шки. Пізні́ше місце́ві підказа́ли, що ви́йти тре́ба було́ о пів на шо́сту.
			= We stayed in Verkhovyna; on Saturday at eight in the morning we set off by car for Dzembronia, and from there on foot. Later the locals told us that we should have left at half past five.
			У ме́не на телефо́ні був маршру́т, але́ мо́жна й без ньо́го, заблука́ти нереа́льно. Бага́то люде́й, сте́жка прото́птана, є вказівники́ і по́значки на дере́вах та камі́нні. Шлях лежа́в че́рез коли́бу, де мо́жна купи́ти сир, джере́ла зі смачно́ю водо́ю, водоспа́ди, чорни́чні галя́вини, густи́й яли́новий ліс. Сло́вом, від краси́ перехо́плювало по́дих. Частко́во від стра́ху, бо я си́льно бою́ся висоти́.
			= I had the route on my phone, but you can do without, it’s impossible to get lost. There are lots of people, the path is well trodden, and there are signposts, and marks on the trees and stones. The way led past a shepherds’ hut where you can buy cheese, springs with delicious water, waterfalls, bilberry clearings, dense spruce forest. In a word, the beauty took my breath away. In part it was fear, because I’m very much afraid of heights.
			Пові́льніше, ніж хоті́лося, о дру́гій годи́ні дня на́ша гру́па з втра́тою в одну́ люди́ну діста́лася гори́ Вуха́тий Ка́мінь (1864 ме́три). На схи́лах є чудерна́цькі кам’яні́ бри́ли, які́ назива́ють у наро́ді «церква́ми».
			= More slowly than we would have liked, at two in the afternoon our group, with the loss of one person, reached Vukhatyi Kamin (1,864 metres). On its slopes there are strangely shaped boulders which people call “churches”.
			Да́лі, ма́йже о тре́тій, прийшли́ до сідлови́ни під знак «Піп Іва́н — 2,7 км». Здава́лося, що руко́ю пода́ти. Але́ обсервато́рію огорну́ли те́мні хма́ри, згі́дно з прогно́зом мала́ поча́тися гроза́. Твере́зо оціни́вши ситуа́цію і свій фізи́чний стан, ми з дру́зями ви́рішили руша́ти до Дземброні́ че́рез Смо́трич. Спуск трива́в п’ять годи́н.
			= Next, at almost three, we came to a saddle and the sign “Pip Ivan, 2.7 km”. It seemed within arm’s reach. But dark clouds had wrapped the observatory, and according to the forecast a thunderstorm was due to start. Having soberly judged the situation and our physical state, my friends and I decided to head for Dzembronia over Smotrych. The descent took five hours.
			О́тже, гора́ Смо́трич (1898 ме́трів) зустрі́ла нас бі́лою хма́рою, крізь яку́ ми пливли́, як че́рез молоко́. Я очі́кувала, що йти наза́д — це йти вниз, а от і ні. Ми без сил продо́вжували де́ртися вго́ру. Люде́й тут зустрі́ли набага́то ме́нше, що мені́ ду́же сподо́балося. А от висота́ і ске́лі — ні. Дві́чі я хоті́ла залиши́тися тут жи́ти і харчува́тися чорни́цею, але́ Же́ня не дозво́лив. Ду́маю, в го́ри тре́ба ходи́ти са́ме з таки́ми людьми́.
			= So, Mount Smotrych (1,898 metres) met us with a white cloud, through which we swam as if through milk. I expected that going back would mean going down, but no. With no strength left, we kept scrambling upwards. We met far fewer people here, which I liked very much. The height and the cliffs, not so much. Twice I wanted to stay here, live here and feed on bilberries, but Zhenia didn’t let me. I think those are exactly the people to go to the mountains with.
			Значну́ части́ну шля́ху наза́д я подола́ла у шкарпе́тках, бо не могла́ ви́тримати біль у нога́х. Десь о во́сьмій ве́чора ми поверну́лися до маши́ни і пої́хали на вече́рю у Верхови́ну. Пі́шки пройшли́ 20 кіломе́трів за 11 годи́н.
			= I covered a good part of the way back in my socks, because I couldn’t stand the pain in my feet. At about eight in the evening we got back to the car and drove to Verkhovyna for dinner. We had walked 20 kilometres in 11 hours.
			Дві верши́ни — це та́кож прекра́сно, я на́ми пиша́юся. Чому́ ж не вдало́ся зайти́ на Піп Іва́н?
			= Two summits are wonderful too; I’m proud of us. So why didn’t we make it up Pip Ivan?
			Я була́ позити́вно налашто́вана, впе́внена у свої́й фізи́чній фо́рмі, та гора́ показа́ла і́нше. Ва́жко ди́хати, се́рце виска́кувало, головни́й біль, закла́дений ніс і ву́ха — це ті́льки кві́точки. Найбі́льше мене́ підвело́ взуття́: легкі́ кросі́вки підійшли́ б кра́ще. Тверді́ п’я́тка і носо́к лиш зра́нили но́ги. Ду́мала, що бу́де мо́кро і сли́зько, — помили́лася. Про тре́кінгові па́лки на́віть не поду́мала! А це мастхе́в, особли́во на спу́ску. В коли́бі пози́чив мені́ дя́дько дерев’я́ну па́лку, вона́ ста́ла моє́ю тре́тьою ного́ю.
			= I was in a positive mood and sure of my fitness, but the mountain showed otherwise. Hard to breathe, my heart leaping out of my chest, a headache, a blocked nose and ears, and that was only the start. What let me down most was my footwear: light trainers would have been better. The hard heel and toe only hurt my feet. I thought it would be wet and slippery, and I was wrong. Trekking poles never even crossed my mind! And they are a must-have, especially on the way down. At the shepherds’ hut a man lent me a wooden stick, and it became my third leg.
			Ну і час: пі́зно почали́ схо́дження, пові́льно йшли, ча́сто перево́дили дух. До́бре, що поверну́лися до те́мряви. Все зрозумі́ла і враху́ю, да́лі бу́де кра́ще.
			= And then the time: we started the climb late, walked slowly and often stopped to catch our breath. It’s good that we got back before dark. I have understood it all and will bear it in mind; next time it will be better.
			Неймові́рно вдя́чна дру́зям і Же́ні за підтри́мку, мотива́цію, га́рний на́стрій і жа́рти на́віть у моме́нт, коли́ я прилягла́ за де́сять сантиме́трів від змії́.
			= I’m incredibly grateful to my friends and to Zhenia for their support, motivation, good mood and jokes, even at the moment when I lay down ten centimetres from a snake.
			P. S. На маршру́ті бага́то воло́гих серве́ток. Невже́ лю́ди ду́мають, що вони́ там розкладу́ться пі́сля дощу́? Капе́ць.
			= P. S. There are lots of wet wipes along the route. Do people really think that they will decompose there after the rain? Unbelievable.
		`),
		notes: notes(`
			пропеклися||got thoroughly baked (in the sun)|дуже нагрілися на сонці
			порадившись|порадитися|having talked it over|обговоривши це
			катання|катання|катання на лижах: skiing|катання на лижах: їзда по снігу на лижах
			провести|провести|to spend (time); also to see someone off|тут: пробути
			прекрасний|прекрасний|excellent, perfect; also very beautiful|чудовий, дуже добрий
			десь|десь|somewhere; with a time, about: десь о восьмій, at about eight|у якомусь місці; з часом — приблизно
			класна|класний|great, cool (colloquial)|дуже гарна
			Піп|піп|Піп Іван: a peak of 2,028 metres; піп is a priest|Піп Іван: гора заввишки 2028 метрів
			Іван|Іван|Піп Іван: the name of a mountain; Іван is a man’s name|Піп Іван: назва гори; Іван — чоловіче ім’я
			Чорногірський||of Chornohora, the highest ridge in the Ukrainian Carpathians|з хребта Чорногора в Карпатах
			почитали||read for a while, read up|трохи прочитали про це
			Дземброні||Dzembronia, a mountain village|Дземброня: село в горах
			Вухатий||“big-eared”; here the name of a mountain, Vukhatyi Kamin|з великими вухами; тут назва гори
			Смотрич||Smotrych, a mountain|назва гори
			реально|реально|it is doable, you can (colloquial)|тут: цілком можливо
			зганяти||to dash there and back (colloquial)|швидко сходити туди й назад
			зупинилися|зупинитися|stayed (for the night); also stopped|тут: оселилися на якийсь час
			підказали|підказати|told us, gave us a tip|порадили
			нереально|нереально|impossible (colloquial)|тут: неможливо
			протоптана||trodden|по якій багато ходили
			вказівники|вказівник|signposts|знаки, що показують дорогу
			позначки||marks|знаки, намальовані на чомусь
			колибу||a shepherds’ hut in the Carpathians|хатину пастухів у Карпатах
			чорничні|чорниця|bilberry (adjective)|де росте чорниця
			перехоплювало|подих|подих перехоплювало: it took my breath away|подих перехоплювало: було важко дихати від захвату
			дісталася|дістатися|reached, got to|дійшла
			церквами|церква|churches: local people call these rocks so|так називають тут великі камені
			далі|далі|next, then; далі буде краще: from now on it will be better|потім, після цього
			сідловини||a saddle, the low place between two peaks|низького місця між двома вершинами
			знак|знак|a sign, a signpost|табличка з написом
			рукою|рука|рукою подати: very near (“you could pass it by hand”)|рукою подати: дуже близько
			подати|рука|рукою подати: very near (“you could pass it by hand”)|рукою подати: дуже близько
			огорнули|огорнути|wrapped, enveloped|закрили з усіх боків
			згідно|згідно|згідно з: according to|згідно з прогнозом: так каже прогноз
			мала|мати|мала початися: was due to start|мала початися: її чекали
			фізичний|фізичний|physical|фізичний стан: скільки є сил і здоров’я
			пливли|пливти|swam|рухалися, наче у воді
			подолала|подолати|covered (a distance); also overcame|пройшла
			зайти|зайти|here: to climb to the top; usually to go in|тут: піднятися на гору
			налаштована|налаштований|in the mood, disposed|тут: з добрим настроєм
			формі|форма|фізична форма: fitness|фізична форма: сила й здоров’я
			вискакувало||was leaping out, pounding|дуже сильно билося
			закладений||blocked (of a nose)|який погано дихає
			квіточки|квіточка|це тільки квіточки: that’s only the start (“only the little flowers”; the berries come later)|це тільки квіточки: далі буде гірше
			підвело|підвести|let me down|не допомогло, коли було треба
			підійшли|підійти|would have suited; first of all came up to|тут: були б зручні
			п’ятка|п'ятка|the heel|задня частина взуття
			носок|носок|the toe of a shoe; also a sock|тут: передня частина взуття
			зранили||hurt, injured|поранили
			буде|бути|will be|майбутній час від «бути»
			мокро|мокро|it is wet|коли все мокре
			трекінгові||trekking (adjective)|для походів у гори
			мастхев||a must-have (from English)|те, що обов’язково треба мати
			спуску|спуск|the way down|дороги вниз
			колибі||a shepherds’ hut in the Carpathians|хатині пастухів у Карпатах
			позичив|позичити|lent; the same verb also means “borrowed”|дав на деякий час
			дядько|дядько|a man, some older fellow; also an uncle|тут: незнайомий чоловік
			сходження|сходження|the climb|шлях на гору
			переводили|дух|переводити дух: to stop to catch one’s breath|переводити дух: відпочивати, щоб легше дихати
			дух|дух|переводити дух: to stop to catch one’s breath|переводити дух: відпочивати, щоб легше дихати
			врахую|врахувати|I will take it into account|не забуду про це
			прилягла||lay down for a while|лягла ненадовго
			вологих|вологий|вологі серветки: wet wipes|вологі серветки: мокрі, щоб витирати руки
			розкладуться||will decompose|згниють
			Капець|капець|awful, the limit: a slang word for shock|сленг: який жах
		`)
	}
};

export const textPath = (id: TextId): string => `/modern-texts/${id}`;
export const isTextId = (id: string): id is TextId => (TEXT_IDS as readonly string[]).includes(id);
export const nextText = (id: TextId): TextId | null => TEXT_IDS[TEXT_IDS.indexOf(id) + 1] ?? null;

/** How many Ukrainian words it has: дві-три is one, 1608 and Dota are none. */
export const wordCount = ({ paragraphs }: ModernText): number =>
	paragraphs.reduce((sum, { text }) => sum + (text.match(/[а-яіїєґ][а-яіїєґ\u0301’-]*/gi)?.length ?? 0), 0);

const key = (word: string) => word.replaceAll('\u0301', '').toLowerCase();

/** The note on a word as the text has it (Капе́ць), for the card that opens on it. */
export const noteFor = (text: ModernText, word: string): TextNote | undefined =>
	text.notes.find((note) => key(note.word) === key(word));
