// The look-alikes (/look-alikes): Ukrainian words that a learner who knows
// Russian or Polish reads as a word of that language, and wrongly. неді́ля is
// Sunday, and Russian неделя is a week.
//
// Chosen by hand from the everyday words. Left out: pairs a learner will not
// meet for years, and words whose Ukrainian and foreign meanings overlap so far
// that no sentence tells them apart (лист, a leaf as well as a letter), and
// words whose other half has no page here to lead to (пыльный, dusty). Each
// foreign meaning was looked up in Wiktionary's Russian or Polish entry
// (2026-12-22, and 62 more words on 2026-12-24, some of them from printed lists:
// https://www.sjikp.us.edu.pl/wp-content/uploads/2022/04/pomocnik-jezykowy18-print.pdf
// and https://www.dlibra.umcs.lublin.pl//Content/23821/PDF/czas17868_24_2006_10.pdf), and each Ukrainian word in this site's dictionary, which
// tests/look-alikes.test.ts checks. The sentences are the site's own, written
// by an AI and read by another; no native speaker has read them.
//
// No Svelte, so `npm test` runs this file.

export type Known = 'ru' | 'pl';
export const KNOWN: readonly Known[] = ['ru', 'pl'];

/** The parts of the list, in order: with 54 words for Russian and 67 for Polish, one list was no longer easy to look through. */
export const PARTS = ['places', 'people', 'home', 'doing', 'describing', 'society'] as const;
export type Part = (typeof PARTS)[number];

/** The word of the other language that this one looks like. */
export interface Foreign {
	/** неделя, dywan */
	word: string;
	/** What it means there: week */
	means: string;
	/** What to say in Ukrainian for that, with stress: ти́ждень */
	say: string;
	/** It has the Ukrainian meaning as well: Russian мир is peace and the world. */
	also: boolean;
}

export interface LookAlike {
	/** With stress: неді́ля */
	word: string;
	means: string;
	part: Part;
	/** The word in a sentence that shows its meaning, in [ ]: У [неді́лю] магази́ни зачи́нені. */
	uk: string;
	en: string;
	ru?: Foreign;
	pl?: Foreign;
}

/**
 * The words of one part, the commonest first, with an empty line between them.
 * One word: `неді́ля = Sunday`, then lines of `ru неделя = week = ти́ждень`
 * ("=+" before a meaning the word has beside the Ukrainian one), then the
 * sentence, `> … = …`.
 */
const read = (part: Part, words: string): LookAlike[] => words.trim().split(/\n\s*\n/).map((block) => {
	const [head, ...rest] = block.trim().split('\n').map((line) => line.trim());
	const [word, means] = head.split(' = ');
	const found: LookAlike = { word, means, part, uk: '', en: '' };
	for (const line of rest) {
		if (line.startsWith('> ')) {
			[found.uk, found.en] = line.slice(2).split(' = ');
			continue;
		}
		const [foreign, meaning, say] = line.slice(3).split(/ =\+? /);
		found[line.slice(0, 2) as Known] = { word: foreign, means: meaning, say, also: line.includes(' =+ ') };
	}
	return found;
});

export const LOOK_ALIKES: readonly LookAlike[] = [
	...read('places', `
		час = time
		ru час = hour = годи́на
		> У ме́не за́раз нема́є [ча́су], я ду́же поспіша́ю. = I have no time now, I am in a great hurry.

		за́раз = now
		pl zaraz = soon, in a moment = незаба́ром
		> [За́раз] п'я́та годи́на ра́нку, усі́ ще сплять. = It is five in the morning now, everyone is still asleep.

		мі́сто = city, town
		ru место = place = мі́сце
		> Ки́їв — столи́ця і найбі́льше [мі́сто] Украї́ни. = Kyiv is the capital and the biggest city of Ukraine.

		світ = world
		ru свет =+ light = сві́тло
		> Вона́ мрі́є поба́чити весь [світ]. = She dreams of seeing the whole world.

		магази́н = shop
		pl magazyn = warehouse = склад
		> Я йду в [магази́н] по хліб і молоко́. = I am going to the shop for bread and milk.

		сторона́ = side
		pl strona =+ page = сторі́нка
		> Одна́ [сторона́] квадра́та — п'ять сантиме́трів. = One side of the square is five centimetres.

		ліс = forest
		pl lis = fox = лис
		> У [лі́сі] росту́ть висо́кі со́сни. = Tall pines grow in the forest.

		горо́д = vegetable garden
		ru город = city = мі́сто
		pl ogród =+ garden = сад
		> У саду́ росту́ть я́блуні, а на [горо́ді] — карто́пля. = Apple trees grow in the orchard, and potatoes in the vegetable garden.

		заво́д = factory
		pl zawód = profession = профе́сія
		> На цьо́му [заво́ді] виробля́ють автомобі́лі. = Cars are made at this factory.

		неді́ля = Sunday
		ru неделя = week = ти́ждень
		> У [неді́лю] магази́н зачи́нений, бо це вихідни́й день. = On Sunday the shop is closed, because it is a day off.

		хви́ля = wave
		pl chwila = moment = мить
		> Вели́ка [хви́ля] переверну́ла чо́вен. = A big wave overturned the boat.

		луна́ = echo
		ru луна = moon = мі́сяць
		> Він гукну́в у го́рах і почу́в [луну́]. = He shouted in the mountains and heard an echo.

		ка́чка = duck
		ru качка = rolling (of a ship) = хитави́ця
		> О́зером пливе́ [ка́чка] з каченя́тами. = A duck is swimming across the lake with her ducklings.

		па́м'ятник = monument
		pl pamiętnik = diary = щоде́нник
		> У це́нтрі мі́ста стої́ть [па́м'ятник] Тара́сові Шевче́нку. = In the city centre there is a monument to Taras Shevchenko.

		склеп = burial vault
		pl sklep = shop = магази́н
		> На старо́му кладови́щі є [склеп] відо́мої роди́ни. = The old cemetery has the burial vault of a well-known family.

		по́гріб = cellar
		pl pogrzeb = funeral = по́хорон
		> Карто́плю і ба́нки з варе́нням трима́ють у [по́гребі]. = Potatoes and jars of jam are kept in the cellar.

		цвіт = blossom
		ru цвет =+ colour = ко́лір
		> Ві́тер зрива́є [цвіт] з я́блунь, і він па́дає на траву́. = The wind is blowing the blossom off the apple trees, and it is falling on the grass.
	`),
	...read('people', `
		чолові́к = man, husband
		ru человек = person = люди́на
		pl człowiek = person = люди́на
		> Це мій [чолові́к], ми одружи́лися торі́к. = This is my husband, we got married last year.

		дружи́на = wife
		pl drużyna = team = кома́нда
		> Оле́г і його́ [дружи́на] ма́ють дво́є діте́й. = Oleh and his wife have two children.

		роди́на = family
		ru родина = homeland = батьківщи́на
		> Уся́ [роди́на] обі́дає ра́зом: батьки́, ді́ти й бабу́ся. = The whole family is having lunch together: the parents, the children and Grandma.

		весі́лля = wedding
		ru веселье = merriment = весе́лощі
		> На [весі́ллі] нарече́на була́ в бі́лій су́кні. = At the wedding the bride wore a white dress.

		істо́та = creature, living being
		pl istota =+ essence = суть
		> Люди́на — жива́ [істо́та], їй потрі́бні вода́ і ї́жа. = A human is a living being and needs water and food.

		зло́дій = thief
		ru злодей = villain = лиході́й
		> [Зло́дій] укра́в гамане́ць і втік. = The thief stole a wallet and ran away.

		вда́ча = character, temperament
		ru удача = luck = везі́ння
		> У ньо́го важка́ [вда́ча]: він ча́сто се́рдиться. = He has a difficult temperament: he often gets angry.

		сва́рка = quarrel
		ru сварка = welding = зва́рювання
		> Пі́сля [сва́рки] вони́ два дні не розмовля́ли. = After the quarrel they did not speak for two days.

		жало́ба = mourning
		ru жалоба = complaint = ска́рга
		> Пі́сля сме́рті короля́ в краї́ні оголоси́ли [жало́бу]. = After the king's death, mourning was declared in the country.

		ро́зкіш = luxury
		pl rozkosz = delight, bliss = насоло́да
		> Вони́ живу́ть у [ро́зкоші]: ма́ють пала́ц і два літаки́. = They live in luxury: they have a palace and two planes.
	`),
	...read('home', `
		ми́ло = soap
		pl miło = nicely, pleasantly = приє́мно
		> Поми́й ру́ки з [ми́лом]. = Wash your hands with soap.

		дива́н = sofa
		pl dywan = carpet = ки́лим
		> Я знайшо́в ключі́ між подушка́ми [дива́на]. = I found the keys between the sofa cushions.

		ма́сло = butter
		ru масло =+ oil = олі́я
		> [Ма́сло] з холоди́льника тверде́, його́ ва́жко нама́зати на хліб. = Butter from the fridge is hard, it is difficult to spread on bread.

		ча́шка = cup
		pl czaszka = skull = че́реп
		> Вона́ ви́пила [ча́шку] ка́ви. = She drank a cup of coffee.

		горі́лка = vodka
		ru горелка = burner = пальни́к
		> На весі́ллі го́сті пи́ли вино́ й [горі́лку]. = At the wedding the guests drank wine and vodka.

		крі́сло = armchair
		pl krzesło = chair = стіле́ць
		> Бі́ля стола́ стоя́ть стільці́, а бі́ля вікна́ — м'яке́ [крі́сло]. = There are chairs by the table, and a soft armchair by the window.

		пирі́г = pie
		pl pieróg =+ dumpling = варе́ник
		> Бабу́ся спекла́ в духо́вці [пирі́г] з ви́шнями. = Grandma baked a cherry pie in the oven.

		пе́чиво = biscuits
		pl pieczywo = bread, rolls = хліб
		> Він з'їв ці́лу па́чку [пе́чива] з молоко́м. = He ate a whole packet of biscuits with milk.

		ло́жка = spoon
		pl łóżko = bed = лі́жко
		> Суп їдя́ть [ло́жкою]. = Soup is eaten with a spoon.

		плита́ = cooker, stove
		pl płyta =+ record = платі́вка
		> Суп ще гаря́чий, він стої́ть на [плиті́]. = The soup is still hot, it is on the stove.

		крава́тка = tie
		ru кроватка = cot, small bed = лі́жечко
		> Він прийшо́в на робо́ту в костю́мі та [крава́тці]. = He came to work in a suit and tie.

		о́воч = vegetable
		pl owoc = fruit = фрукт
		> Капу́ста — це [о́воч], а я́блуко — ні. = Cabbage is a vegetable, and an apple is not.

		сірни́к = match (for a flame)
		ru сырник = curd pancake = си́рник
		pl sernik = cheesecake = чизке́йк
		> Він запали́в сві́чку [сірнико́м]. = He lit the candle with a match.

		я́года = berry
		pl jagoda =+ bilberry = чорни́ця
		> Полуни́ця — моя́ улю́блена [я́года]. = The strawberry is my favourite berry.

		ди́ня = melon
		pl dynia = pumpkin = гарбу́з
		> Улі́тку ми їмо́ кавуни́ та соло́дкі [ди́ні]. = In summer we eat watermelons and sweet melons.

		портфе́ль = briefcase, school bag
		pl portfel = wallet = гамане́ць
		> Учи́тель покла́в зо́шити в [портфе́ль]. = The teacher put the exercise books in the briefcase.

		поли́ця = shelf
		ru полиция = police = полі́ція
		pl policja = police = полі́ція
		> Книжки́ стоя́ть на ве́рхній [поли́ці]. = The books are on the top shelf.

		ті́сто = dough
		pl ciasto =+ cake = пирі́г
		> Ма́ма мі́сить [ті́сто] на варе́ники. = Mum is kneading dough for varenyky.

		лю́стра = chandelier
		pl lustro = mirror = дзе́ркало
		> Під сте́лею виси́ть вели́ка [лю́стра]. = A big chandelier hangs from the ceiling.

		гарбу́з = pumpkin
		ru арбуз = watermelon = каву́н
		pl arbuz = watermelon = каву́н
		> Восени́ бабу́ся ва́рить ка́шу з [гарбузо́м]. = In autumn Grandma makes porridge with pumpkin.

		пи́лка = saw
		pl piłka = ball = м'яч
		> Він розпиля́в до́шку [пи́лкою]. = He cut the board with a saw.
	`),
	...read('doing', `
		каза́ти = to say
		pl kazać = to order someone to = нака́зувати
		> Вона́ за́вжди [ка́же] пра́вду. = She always tells the truth.

		чу́ти = to hear
		ru чуять = to sense, to smell = відчува́ти
		pl czuć = to feel, to smell = відчува́ти
		> Говорі́ть гучні́ше, я вас не [чу́ю]. = Speak louder, I can't hear you.

		диви́тися = to look, to watch
		ru дивиться = to be amazed = дивува́тися
		> Уве́чері ми [ди́вимося] фільм. = We are watching a film this evening.

		гада́ти = to think, to suppose
		pl gadać = to chat, to talk = бала́кати
		> Як ти [гада́єш], чи бу́де за́втра дощ? = What do you think, will it rain tomorrow?

		вважа́ти = to consider, to think
		ru уважать = to respect = поважа́ти
		> Я [вважа́ю], що це пога́на іде́я. = I think that this is a bad idea.

		пита́ти = to ask
		ru пытать = to torture = катува́ти
		> Ді́ти за́вжди [пита́ють], чому́ не́бо си́нє. = Children always ask why the sky is blue.

		віта́ти = to greet, to congratulate
		ru витать = to hover, to float = вита́ти
		> Господи́ня [віта́є] госте́й бі́ля двере́й. = The hostess is greeting the guests at the door.

		ляга́ти = to lie down, to go to bed
		ru лягать = to kick (of a horse) = брика́ти
		> Ді́ти [ляга́ють] спа́ти о дев'я́тій. = The children go to bed at nine.

		ру́шити = to set off
		ru рушить = to tear down = руйнува́ти
		> По́тяг [ру́шив], і ми помаха́ли дру́зям з вікна́. = The train set off, and we waved to our friends from the window.

		заби́ти = to score, to hammer in
		pl zabić =+ to kill = уби́ти
		> На́ша кома́нда [заби́ла] гол на оста́нній хвили́ні. = Our team scored a goal in the last minute.

		годува́ти = to feed
		pl hodować = to breed, to raise = розво́дити
		> Ма́ма [году́є] дити́ну ка́шею. = Mum is feeding the child porridge.

		нака́зувати = to order someone to
		ru наказывать = to punish = кара́ти
		> Офіце́р [нака́зує] солда́там іти́ впере́д. = The officer orders the soldiers to go forward.

		ме́шкати = to live somewhere
		ru мешкать = to dawdle = зволіка́ти
		> Ми [ме́шкаємо] в ново́му буди́нку бі́ля па́рку. = We live in a new building near the park.

		лиша́ти = to leave behind
		ru лишать = to deprive = позбавля́ти
		> Не [лиша́й] ключі́ в маши́ні, бо її́ вкра́дуть. = Don't leave the keys in the car, or it will be stolen.

		ора́ти = to plough
		ru орать = to yell = крича́ти
		> Навесні́ фе́рмер почина́є [ора́ти] по́ле тра́ктором. = In spring the farmer starts to plough the field with a tractor.

		ла́яти = to scold
		ru лаять = to bark = га́вкати
		> Ма́ма [ла́є] си́на за бе́злад у кімна́ті. = Mum is scolding her son for the mess in his room.

		куштува́ти = to taste
		pl kosztować =+ to cost = ко́штувати
		> Ку́хар [кушту́є] суп і додає́ со́лі. = The cook tastes the soup and adds some salt.

		лічи́ти = to count
		ru лечить = to treat, to cure = лікува́ти
		> Ді́ти вча́ться [лічи́ти] до десяти́. = The children are learning to count to ten.
	`),
	...read('describing', `
		про́сто = just, simply
		pl prosto =+ straight ahead = пря́мо
		> Я не хво́рий, я [про́сто] хо́чу спа́ти. = I'm not ill, I just want to sleep.

		ду́же = very
		pl duże = big = вели́кий
		> Я [ду́же] вто́млений, бо пога́но спав. = I am very tired, because I slept badly.

		дру́гий = second
		ru другой = other, another = і́нший
		> Сього́дні мій [дру́гий] день на робо́ті, пе́рший був учо́ра. = Today is my second day at work, the first was yesterday.

		бага́то = many, much
		ru богатый = rich = бага́тий
		pl bogaty = rich = бага́тий
		> У ме́не [бага́то] робо́ти, я не ма́ю ча́су. = I have a lot of work, I have no time.

		вла́сний = own, one's own
		ru властный = domineering = вла́дний
		> Тепе́р у них є [вла́сний] буди́нок, і вони́ бі́льше не винайма́ють кварти́ру. = Now they have a house of their own and no longer rent a flat.

		десь = somewhere
		ru здесь = here = тут
		> Я [десь] ба́чив цю люди́ну, але́ не пам'ята́ю де. = I have seen this person somewhere, but I don't remember where.

		хіба́ = really? (in doubt)
		pl chyba = probably, I think = ма́буть
		> [Хіба́] ри́би вмі́ють говори́ти? Звича́йно, ні. = Can fish really talk? Of course not.

		ди́вний = strange
		ru дивный = wonderful = чудо́вий
		> У холоди́льнику [ди́вний] за́пах: ма́буть, щось зіпсува́лося. = There is a strange smell in the fridge: something has probably gone off.

		дурни́й = stupid
		ru дурной =+ bad = пога́ний
		> Він не [дурни́й]: він розв'яза́в усі́ зада́чі за п'ять хвили́н. = He is not stupid: he solved all the problems in five minutes.

		важки́й = heavy, difficult
		ru важный = important = важли́вий
		pl ważny = important = важли́вий
		> Ця валі́за ду́же [важка́], я не мо́жу її́ підня́ти. = This suitcase is very heavy, I can't lift it.

		лю́бий = dear
		ru любой = any = будь-яки́й
		> [Лю́бий] дру́же, дя́кую за твій лист! = Dear friend, thank you for your letter!

		кори́сний = useful
		ru корыстный = self-interested = кори́сливий
		> Дя́кую, це ду́же [кори́сна] пора́да! = Thank you, that is very useful advice!

		гру́бий = rude, rough
		pl gruby =+ fat, thick = товсти́й
		> Він був [гру́бий] і на́віть не перепроси́в. = He was rude and did not even apologise.

		вродли́вий = beautiful
		ru уродливый = ugly = потво́рний
		> Вона́ [вродли́ва], як кінозі́рка. = She is as beautiful as a film star.

		рідки́й = runny, thin
		ru редкий = rare = рі́дкісний
		> Суп на́дто [рідки́й], це про́сто вода́. = The soup is too thin, it is just water.

		на́глий = sudden
		ru наглый = insolent, cheeky = наха́бний
		> Його́ [на́гла] смерть усі́х приголо́мшила. = His sudden death stunned everyone.

		мілки́й = shallow
		ru мелкий =+ small, fine = дрібни́й
		> Тут рі́чка [мілка́], вода́ лише́ до колі́н. = The river is shallow here, the water is only up to the knees.
	`),
	...read('society', `
		річ = thing
		ru речь = speech = промо́ва
		> Парасо́лька — кори́сна [річ], коли́ йде дощ. = An umbrella is a useful thing when it rains.

		пита́ння = question
		ru питание = food, nutrition = харчува́ння
		> Студе́нт поста́вив [пита́ння], але́ ніхто́ не знав ві́дповіді. = The student asked a question, but nobody knew the answer.

		ви́падок = incident, case
		pl wypadek =+ accident = ава́рія
		> Торі́к ста́вся смішни́й [ви́падок]: кі́шка сама́ відчини́ла холоди́льник. = There was a funny incident last year: the cat opened the fridge by herself.

		мир = peace
		ru мир =+ world = світ
		> Війна́ закі́нчилася, і наста́в [мир]. = The war ended, and peace came.

		ра́да = council
		pl rada =+ advice = пора́да
		> Міська́ [ра́да] проголосува́ла за нови́й бюдже́т. = The city council voted for the new budget.

		зако́н = law
		pl zakon = religious order = о́рден
		> За нови́м [зако́ном] кури́ти в кафе́ заборо́нено. = Under the new law, smoking in cafes is forbidden.

		спи́сок = list
		pl spisek = conspiracy = змо́ва
		> Ось [спи́сок] проду́ктів: хліб, я́йця, сир. = Here is the shopping list: bread, eggs, cheese.

		мо́ва = language
		pl mowa =+ speech, address = промо́ва
		> Украї́нська — його́ рі́дна [мо́ва]. = Ukrainian is his native language.

		мета́ = goal, aim
		pl meta =+ finish line = фі́ніш
		> Моя́ [мета́] — ви́вчити украї́нську мо́ву. = My goal is to learn Ukrainian.

		ряд = row
		pl rząd =+ government = у́ряд
		> Ми сиді́ли в дру́гому [ряду́] і до́бре ба́чили сце́ну. = We sat in the second row and saw the stage well.

		уро́к = lesson
		pl urok = charm = чарі́вність
		> Сього́дні на [уро́ці] ми чита́ємо украї́нський текст. = In today's lesson we are reading a Ukrainian text.

		меч = sword
		pl mecz = match = матч
		> Ли́цар ви́тягнув [меч] і пішо́в у бій. = The knight drew his sword and went into battle.

		змі́на = change
		ru измена = betrayal = зра́да
		> Яка́ рі́зка [змі́на] пого́ди: ура́нці було́ со́нце, а тепе́р сніг. = What a sharp change in the weather: there was sun in the morning, and now there is snow.

		умо́ва = condition
		pl umowa = contract, agreement = до́говір
		> Я допоможу́ за одніє́ї [умо́ви]: ти розка́жеш пра́вду. = I will help on one condition: you tell the truth.

		у́ряд = government
		pl urząd = public office = устано́ва
		> Прем'є́р-міні́стр очо́лює [у́ряд]. = The prime minister heads the government.

		брак = lack, shortage
		ru брак = marriage = шлюб
		> Че́рез [брак] води́ росли́ни заги́нули. = The plants died for lack of water.

		о́браз = image
		pl obraz =+ picture, painting = карти́на
		> У рома́ні а́втор створи́в [о́браз] си́льної жі́нки. = In the novel the author created the image of a strong woman.

		виста́ва = performance, play
		pl wystawa = exhibition = ви́ставка
		> Пі́сля [виста́ви] глядачі́ до́вго аплодува́ли акто́рам. = After the performance the audience applauded the actors for a long time.

		пе́нсія = pension
		pl pensja = salary = зарпла́та
		> Діду́сь уже́ не працю́є, він отри́мує [пе́нсію]. = Grandpa no longer works, he gets a pension.

		шар = layer
		ru шар = ball, sphere = ку́ля
		> На то́рті товсти́й [шар] шокола́ду. = There is a thick layer of chocolate on the cake.

		вне́сок = contribution
		pl wniosek = conclusion = ви́сновок
		> Ко́жен зроби́в свій [вне́сок] у спі́льну спра́ву. = Everyone made their contribution to the common cause.

		держа́ва = state, country
		pl dzierżawa = lease = оре́нда
		> Украї́на — незале́жна [держа́ва]. = Ukraine is an independent state.

		ви́раз = expression
		pl wyraz =+ word = сло́во
		> У ньо́го був здиво́ваний [ви́раз] обли́ччя. = He had a surprised expression on his face.

		ку́бок = cup, trophy
		pl kubek = mug = ку́холь
		> На́ша кома́нда ви́грала [ку́бок] Украї́ни. = Our team won the Ukrainian Cup.

		табли́ця = table, chart
		pl tablica =+ blackboard = до́шка
		> [Табли́ця] на тре́тій сторі́нці пока́зує всі відмі́нки. = The table on page three shows all the cases.

		ава́нс = advance payment
		pl awans = promotion = підви́щення
		> Йому́ ви́платили [ава́нс], а ре́шта гро́шей бу́де в кінці́ мі́сяця. = He was paid an advance, and the rest of the money will come at the end of the month.

		ви́года = benefit, gain
		pl wygoda = comfort, convenience = зру́чність
		> Він нічо́го не ро́бить без [ви́годи] для се́бе, ду́має ті́льки про гро́ші. = He does nothing without some gain for himself, he thinks only of money.

		броня́ = armour
		pl broń = weapon = збро́я
		> У та́нка товста́ [броня́]. = The tank has thick armour.

		о́блік = record-keeping
		ru облик = appearance = ви́гляд
		> Бухга́лтер веде́ [о́блік] усі́х ви́трат. = The accountant keeps a record of all expenses.

		значо́к = badge
		pl znaczek = postage stamp = ма́рка
		> На його́ ку́ртці [значо́к] із пра́пором Украї́ни. = On his jacket there is a badge with the flag of Ukraine.
	`)
];

/**
 * More Russian words that are also a Ukrainian word, form or name, so a search
 * finds that and nothing said why: во́здух is a church cloth, and после is
 * "ambassador!". Some are everyday Ukrainian (Па́па is the Pope, стать is sex,
 * gender), so what is shown never calls the word itself wrong. They are not on
 * the page: too rare, or too seldom mixed up in reading. Found by looking up
 * the commonest Russian words here (2026-12-22); those that are no Ukrainian
 * word at all are in data/nonstandard.tsv. Spellings, meaning, what to say, and 'also'
 * where the Russian word has the Ukrainian meaning too: лук is a bow in both.
 */
export const RUSSIAN_SPELLINGS: readonly (readonly [string, string, string, 'also'?])[] = [
	['города городе городу', 'city', 'мі́сто'],
	['год году', 'year', 'рік'],
	['воздух', 'air', 'пові́тря'],
	['лес', 'forest', 'ліс'],
	['куча', 'pile', 'ку́па'],
	['погреб', 'cellar', 'по́гріб'],
	['шаг', 'step', 'крок'],
	['мусор', 'rubbish', 'сміття́'],
	['вечер', 'evening', 'ве́чір'],
	['письмо', 'letter', 'лист'],
	['после', 'after', 'пі́сля'],
	['мать', 'mother', 'ма́ти'],
	['адрес', 'address', 'адре́са'],
	['чуть', 'a little', 'тро́хи'],
	['стать', 'to become', 'ста́ти'],
	['папа', 'dad', 'та́то'],
	['лето', 'summer', 'лі́то'],
	['пол', 'floor', 'підло́га'],
	// Everyday words that found nothing here on 2026-12-25, or only something else:
	// как showed cocoa, часы time and неделю Sunday. Most are no Ukrainian word at all;
	// they are here and not in data/nonstandard.tsv because that waits for a new dictionary.
	['как', 'how', 'як'],
	['тогда', 'then', 'тоді́'],
	['почему-то', 'for some reason', 'чому́сь'],
	['несколько', 'several, a few', 'кі́лька'],
	['действительно', 'really, indeed', 'спра́вді'],
	['отсюда', 'from here', 'зві́дси'],
	['верно', 'right, true', 'пра́вильно'],
	['достаточно', 'enough', 'доста́тньо'],
	['сначала', 'first, at first', 'споча́тку'],
	['обычно', 'usually', 'зазвича́й'],
	['странно', 'strange', 'ди́вно'],
	['иначе', 'otherwise', 'іна́кше'],
	['приятно', 'pleasant', 'приє́мно'],
	['поздно', 'late', 'пі́зно'],
	['внимание', 'attention', 'ува́га'],
	['оружие', 'weapon', 'збро́я'],
	['ужасно', 'terribly, awful', 'жахли́во'],
	['внутри', 'inside', 'всере́дині'],
	['вокруг', 'around', 'навко́ло'],
	['сообщение', 'message', 'повідо́млення'],
	['например', 'for example', 'напри́клад'],
	['постоянно', 'constantly', 'пості́йно'],
	['полностью', 'completely', 'по́вністю'],
	['невозможно', 'impossible', 'неможли́во'],
	['особенно', 'especially', 'особли́во'],
	['свидание', 'date, meeting', 'поба́чення'],
	['обязательно', 'without fail', "обов'язко́во"],
	['возможность', 'opportunity', 'можли́вість'],
	['наконец', 'finally, at last', 'наре́шті'],
	['боль', 'pain', 'біль'],
	['сложно', 'complicated, difficult', 'скла́дно'],
	['тяжело', 'hard, heavily', 'ва́жко'],
	['вещь вещи', 'thing', 'річ'],
	['среди', 'among', 'се́ред'],
	['вероятно', 'probably', 'ймові́рно'],
	['впервые', 'for the first time', 'впе́рше'],
	['чувство', 'feeling', 'почуття́'],
	['связь', 'connection', "зв'язо́к"],
	['навсегда', 'forever', 'наза́вжди'],
	['случайно', 'by accident', 'випадко́во'],
	['осторожно', 'carefully', 'обере́жно'],
	['выход', 'exit, way out', 'ви́хід'],
	['мысль мысли', 'thought', 'ду́мка'],
	['разговор', 'conversation', 'розмо́ва'],
	['звонок', 'bell, phone call', 'дзвіно́к'],
	['очередь', 'queue, turn', 'че́рга'],
	['совет', 'advice', 'пора́да'],
	['вечеринка', 'party', 'вечі́рка'],
	['большинство', 'majority', 'бі́льшість'],
	['разница', 'difference', 'різни́ця'],
	['встреча', 'meeting', 'зу́стріч'],
	['понимаю понимаешь понимаете', 'to understand', 'розумі́ти'],
	['работаю работает', 'to work', 'працюва́ти'],
	['помогите', 'to help', 'допомогти́'],
	['подождите подожди', 'to wait', 'зачека́ти'],
	['нож', 'knife', 'ніж'],
	['живот', 'stomach, belly', 'живі́т'],
	['ухо', 'ear', 'ву́хо'],
	['свекла свёкла', 'beetroot', 'буря́к'],
	['морковь', 'carrot', 'мо́рква'],
	['огурец огурцы', 'cucumber', 'огіро́к'],
	['лук', 'onion', 'цибу́ля', 'also'],
	['чеснок', 'garlic', 'часни́к'],
	['надежда', 'hope', 'наді́я'],
	['налево', 'to the left', 'ліво́руч'],
	['часы', 'clock, watch', 'годи́нник'],
	['неделю недели недель', 'week', 'ти́ждень'],
	['врать', 'to lie, to tell lies', 'бреха́ти'],
	['ложь', 'lie', 'брехня́'],
	['одеяло', 'blanket', 'ко́вдра'],
	['полотенце', 'towel', 'рушни́к'],
	['зеркало', 'mirror', 'дзе́ркало'],
	['медведь', 'bear', 'ведмі́дь'],
	['лошадь', 'horse', 'кінь'],
	['цветы', 'flowers', 'кві́тка'],
	['сдача', 'change (money)', 'ре́шта'],
	['карандаш', 'pencil', 'оліве́ць'],
	['очки', 'glasses', 'окуля́ри', 'also'],
	['ножницы', 'scissors', 'но́жиці'],
	['тетрадь', 'exercise book', 'зо́шит'],
	['перерыв', 'break', 'пере́рва'],
	['закончить', 'to finish', 'закі́нчити'],
	['потерять', 'to lose', 'загуби́ти'],
	['уехать', 'to leave (by transport)', 'пої́хати'],
	['свадьба', 'wedding', 'весі́лля'],
	['будущее', 'future', 'майбу́тнє'],
	['прошлое', 'past', 'мину́ле'],
	['мороженое', 'ice cream', 'моро́зиво'],
	['стирать', 'to wash (clothes)', 'пра́ти', 'also'],
	['ветчина', 'ham', 'ши́нка'],
	['говядина', 'beef', 'я́ловичина'],
	['длинный', 'long', 'до́вгий'],
	['грустный', 'sad', 'сумни́й'],
	['тяжёлый тяжелый', 'heavy, hard', 'важки́й'],
	['лицо', 'face', 'обли́ччя'],
	['родители', 'parents', 'батьки́'],
	['тётя тетя', 'aunt', 'ті́тка'],
	['редко', 'rarely', 'рі́дко'],
	['животное', 'animal', 'твари́на'],
	['мышь', 'mouse', 'ми́ша'],
	['волк', 'wolf', 'вовк'],
	['заяц', 'hare', 'за́єць'],
	['рассказ', 'story', 'оповіда́ння'],
	['учёба учеба', 'studies', 'навча́ння'],
	['гражданин', 'citizen', 'громадя́нин'],
	['налог', 'tax', 'пода́ток'],
	['обязанность', 'duty', "обо́в'язок"],
	['шея', 'neck', 'ши́я'],
	['река', 'river', 'рі́чка'],
	['нос', 'nose', 'ніс'],
	['вечно', 'forever, always', 'ві́чно']
];
