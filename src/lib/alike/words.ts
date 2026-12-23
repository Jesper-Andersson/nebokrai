// The look-alikes (/look-alikes): Ukrainian words that a learner who knows
// Russian or Polish reads as a word of that language, and wrongly. неді́ля is
// Sunday, and Russian неделя is a week.
//
// Chosen by hand from the everyday words. Left out: pairs a learner will not
// meet for years, and words whose Ukrainian and foreign meanings overlap so far
// that no sentence tells them apart (лист, a leaf as well as a letter). Each
// foreign meaning was looked up in Wiktionary's Russian or Polish entry
// (2026-12-22), and each Ukrainian word in this site's dictionary, which
// tests/look-alikes.test.ts checks. The sentences are the site's own, written
// by an AI and read by another; no native speaker has read them.
//
// No Svelte, so `npm test` runs this file.

export type Known = 'ru' | 'pl';
export const KNOWN: readonly Known[] = ['ru', 'pl'];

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
	/** The word in a sentence that shows its meaning, in [ ]: У [неді́лю] магази́ни зачи́нені. */
	uk: string;
	en: string;
	ru?: Foreign;
	pl?: Foreign;
}

/**
 * One word: `неді́ля = Sunday`, then lines of `ru неделя = week = ти́ждень`
 * ("=+" before a meaning the word has beside the Ukrainian one), then the
 * sentence, `> … = …`.
 */
function read(block: string): LookAlike {
	const [head, ...rest] = block.trim().split('\n').map((line) => line.trim());
	const [word, means] = head.split(' = ');
	const found: LookAlike = { word, means, uk: '', en: '' };
	for (const line of rest) {
		if (line.startsWith('> ')) {
			[found.uk, found.en] = line.slice(2).split(' = ');
			continue;
		}
		const [foreign, meaning, say] = line.slice(3).split(/ =\+? /);
		found[line.slice(0, 2) as Known] = { word: foreign, means: meaning, say, also: line.includes(' =+ ') };
	}
	return found;
}

export const LOOK_ALIKES: readonly LookAlike[] = `
	неді́ля = Sunday
	ru неделя = week = ти́ждень
	> У [неді́лю] магази́н зачи́нений, бо це вихідни́й день. = On Sunday the shop is closed, because it is a day off.

	час = time
	ru час = hour = годи́на
	> У ме́не за́раз нема́є [ча́су], я ду́же поспіша́ю. = I have no time now, I am in a great hurry.

	мі́сто = city, town
	ru место = place = мі́сце
	> Ки́їв — столи́ця і найбі́льше [мі́сто] Украї́ни. = Kyiv is the capital and the biggest city of Ukraine.

	роди́на = family
	ru родина = homeland = батьківщи́на
	> Уся́ [роди́на] обі́дає ра́зом: батьки́, ді́ти й бабу́ся. = The whole family is having lunch together: the parents, the children and Grandma.

	чолові́к = man, husband
	ru человек = person = люди́на
	pl człowiek = person = люди́на
	> Це мій [чолові́к], ми одружи́лися торі́к. = This is my husband, we got married last year.

	пита́ти = to ask
	ru пытать = to torture = катува́ти
	> Ді́ти за́вжди [пита́ють], чому́ не́бо си́нє. = Children always ask why the sky is blue.

	пита́ння = question
	ru питание = food, nutrition = харчува́ння
	> Студе́нт поста́вив [пита́ння], але́ ніхто́ не знав ві́дповіді. = The student asked a question, but nobody knew the answer.

	мир = peace
	ru мир =+ world = світ
	> Війна́ закі́нчилася, і наста́в [мир]. = The war ended, and peace came.

	світ = world
	ru свет =+ light = сві́тло
	> Вона́ мрі́є поба́чити весь [світ]. = She dreams of seeing the whole world.

	горо́д = vegetable garden
	ru город = city = мі́сто
	pl ogród =+ garden = сад
	> У саду́ росту́ть я́блуні, а на [горо́ді] — карто́пля. = Apple trees grow in the orchard, and potatoes in the vegetable garden.

	чу́ти = to hear
	ru чуять = to sense, to smell = відчува́ти
	pl czuć = to feel, to smell = відчува́ти
	> Говорі́ть гучні́ше, я вас не [чу́ю]. = Speak louder, I can't hear you.

	десь = somewhere
	ru здесь = here = тут
	> Я [десь] ба́чив цю люди́ну, але́ не пам'ята́ю де. = I have seen this person somewhere, but I don't remember where.

	диви́тися = to look, to watch
	ru дивиться = to be amazed = дивува́тися
	> Уве́чері ми [ди́вимося] фільм. = We are watching a film this evening.

	ди́вний = strange
	ru дивный = wonderful = чудо́вий
	> У холоди́льнику [ди́вний] за́пах: ма́буть, щось зіпсува́лося. = There is a strange smell in the fridge: something has probably gone off.

	лю́бий = dear
	ru любой = any = будь-яки́й
	> [Лю́бий] дру́же, дя́кую за твій лист! = Dear friend, thank you for your letter!

	річ = thing
	ru речь = speech = промо́ва
	> Парасо́лька — кори́сна [річ], коли́ йде дощ. = An umbrella is a useful thing when it rains.

	кори́сний = useful
	ru корыстный = self-interested = кори́сливий
	> Дя́кую, це ду́же [кори́сна] пора́да! = Thank you, that is very useful advice!

	ма́сло = butter
	ru масло =+ oil = олі́я
	> [Ма́сло] з холоди́льника тверде́, його́ ва́жко нама́зати на хліб. = Butter from the fridge is hard, it is difficult to spread on bread.

	гарбу́з = pumpkin
	ru арбуз = watermelon = каву́н
	pl arbuz = watermelon = каву́н
	> Восени́ бабу́ся ва́рить ка́шу з [гарбузо́м]. = In autumn Grandma makes porridge with pumpkin.

	вродли́вий = beautiful
	ru уродливый = ugly = потво́рний
	> Вона́ [вродли́ва], як кінозі́рка. = She is as beautiful as a film star.

	дурни́й = stupid
	ru дурной =+ bad = пога́ний
	> Він не [дурни́й]: він розв'яза́в усі́ зада́чі за п'ять хвили́н. = He is not stupid: he solved all the problems in five minutes.

	весі́лля = wedding
	ru веселье = merriment = весе́лощі
	> На [весі́ллі] нарече́на була́ в бі́лій су́кні. = At the wedding the bride wore a white dress.

	ме́шкати = to live somewhere
	ru мешкать = to dawdle = зволіка́ти
	> Ми [ме́шкаємо] в ново́му буди́нку бі́ля па́рку. = We live in a new building near the park.

	крава́тка = tie
	ru кроватка = cot, small bed = лі́жечко
	> Він прийшо́в на робо́ту в костю́мі та [крава́тці]. = He came to work in a suit and tie.

	шар = layer
	ru шар = ball, sphere = ку́ля
	> На то́рті товсти́й [шар] шокола́ду. = There is a thick layer of chocolate on the cake.

	цвіт = blossom
	ru цвет =+ colour = ко́лір
	> Ві́тер зрива́є [цвіт] з я́блунь, і він па́дає на траву́. = The wind is blowing the blossom off the apple trees, and it is falling on the grass.

	сва́рка = quarrel
	ru сварка = welding = зва́рювання
	> Пі́сля [сва́рки] вони́ два дні не розмовля́ли. = After the quarrel they did not speak for two days.

	брак = lack, shortage
	ru брак = marriage = шлюб
	> Че́рез [брак] води́ росли́ни заги́нули. = The plants died for lack of water.

	ла́яти = to scold
	ru лаять = to bark = га́вкати
	> Ма́ма [ла́є] си́на за бе́злад у кімна́ті. = Mum is scolding her son for the mess in his room.

	луна́ = echo
	ru луна = moon = мі́сяць
	> Він гукну́в у го́рах і почу́в [луну́]. = He shouted in the mountains and heard an echo.

	магази́н = shop
	pl magazyn = warehouse = склад
	> Я йду в [магази́н] по хліб і молоко́. = I am going to the shop for bread and milk.

	о́воч = vegetable
	pl owoc = fruit = фрукт
	> Капу́ста — це [о́воч], а я́блуко — ні. = Cabbage is a vegetable, and an apple is not.

	каза́ти = to say
	pl kazać = to order someone to = нака́зувати
	> Вона́ за́вжди [ка́же] пра́вду. = She always tells the truth.

	дружи́на = wife
	pl drużyna = team = кома́нда
	> Оле́г і його́ [дружи́на] ма́ють дво́є діте́й. = Oleh and his wife have two children.

	ча́шка = cup
	pl czaszka = skull = че́реп
	> Вона́ ви́пила [ча́шку] ка́ви. = She drank a cup of coffee.

	дива́н = sofa
	pl dywan = carpet = ки́лим
	> Я знайшо́в ключі́ між подушка́ми [дива́на]. = I found the keys between the sofa cushions.

	крі́сло = armchair
	pl krzesło = chair = стіле́ць
	> Бі́ля стола́ стоя́ть стільці́, а бі́ля вікна́ — м'яке́ [крі́сло]. = There are chairs by the table, and a soft armchair by the window.

	про́сто = just, simply
	pl prosto =+ straight ahead = пря́мо
	> Я не хво́рий, я [про́сто] хо́чу спа́ти. = I'm not ill, I just want to sleep.

	уро́к = lesson
	pl urok = charm = чарі́вність
	> Сього́дні на [уро́ці] ми чита́ємо украї́нський текст. = In today's lesson we are reading a Ukrainian text.

	гру́бий = rude, rough
	pl gruby =+ fat, thick = товсти́й
	> Він був [гру́бий] і на́віть не перепроси́в. = He was rude and did not even apologise.

	ди́ня = melon
	pl dynia = pumpkin = гарбу́з
	> Улі́тку ми їмо́ кавуни́ та соло́дкі [ди́ні]. = In summer we eat watermelons and sweet melons.

	ті́сто = dough
	pl ciasto =+ cake = пирі́г
	> Ма́ма мі́сить [ті́сто] на варе́ники. = Mum is kneading dough for varenyky.

	я́года = berry
	pl jagoda =+ bilberry = чорни́ця
	> Полуни́ця — моя́ улю́блена [я́года]. = The strawberry is my favourite berry.

	пе́нсія = pension
	pl pensja = salary = зарпла́та
	> Діду́сь уже́ не працю́є, він отри́мує [пе́нсію]. = Grandpa no longer works, he gets a pension.

	у́ряд = government
	pl urząd = public office = устано́ва
	> Прем'є́р-міні́стр очо́лює [у́ряд]. = The prime minister heads the government.

	заби́ти = to score, to hammer in
	pl zabić =+ to kill = уби́ти
	> На́ша кома́нда [заби́ла] гол на оста́нній хвили́ні. = Our team scored a goal in the last minute.

	лю́стра = chandelier
	pl lustro = mirror = дзе́ркало
	> Під сте́лею виси́ть вели́ка [лю́стра]. = A big chandelier hangs from the ceiling.

	пи́лка = saw
	pl piłka = ball = м'яч
	> Він розпиля́в до́шку [пи́лкою]. = He cut the board with a saw.

	меч = sword
	pl mecz = match = матч
	> Ли́цар ви́тягнув [меч] і пішо́в у бій. = The knight drew his sword and went into battle.

	броня́ = armour
	pl broń = weapon = збро́я
	> У та́нка товста́ [броня́]. = The tank has thick armour.

	склеп = burial vault
	pl sklep = shop = магази́н
	> На старо́му кладови́щі є [склеп] відо́мої роди́ни. = The old cemetery has the burial vault of a well-known family.
`.trim().split(/\n\s*\n/).map(read);

/**
 * More Russian words that are also a Ukrainian word, form or name, so a search
 * finds that and nothing said why: во́здух is a church cloth, and после is
 * "ambassador!". Some are everyday Ukrainian (Па́па is the Pope, стать is sex,
 * gender), so what is shown never calls the word itself wrong. They are not on
 * the page: too rare, or too seldom mixed up in reading. Found by looking up
 * the commonest Russian words here (2026-12-22); those that are no Ukrainian
 * word at all are in data/nonstandard.tsv. Spellings, meaning, what to say.
 */
export const RUSSIAN_SPELLINGS: readonly (readonly [string, string, string])[] = [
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
	['пол', 'floor', 'підло́га']
];
