// Notes on words of the stories, for the card over them, where the dictionary
// lacks the word (a name, a sound, a tale's nickname) or has no meaning that
// fits: Мишка-шкряботушка opened on nothing, and ви́лізти на де́рево, "to climb
// up", on "to get out". A reader who pressed one of 230 such words got no
// answer (every word pressed, 2026-12-25). The poems and the modern texts have
// had such notes from the start.
//
// Each has the forms it stands for as the story has them, in small letters and
// without a stress mark, the note in both languages, and the word to open in
// the dictionary, where there is one. A note stands for the form everywhere in
// its story. Written and checked by AI. Server only: a story's page gets its
// own part. tests/story-notes.test.ts finds a word that opens on nothing.

import { plain } from './search/normalize.ts';

/** Forms, English, Ukrainian, the dictionary's word. */
type Row = readonly [forms: string, en: string, uk: string, entry?: string];

export interface StoryNote {
	en: string;
	uk: string;
	entry?: string;
}

const NOTES: Readonly<Record<string, readonly Row[]>> = {
	'anansi-i-mudrist': [
		['анансі', 'Anansi: the clever spider-man of West African folk tales', 'Анансі: хитрий чоловік-павук із західноафриканських казок'],
		['н’ямі', 'Nyame: the sky god of the Akan people of Ghana', 'Н’ямі: бог неба в народу акан у Гані'],
		['мудрішим', 'wiser', 'більш мудрим', 'мудрий']
	],
	'babusyni-banany': [
		['захована', 'hidden', 'така, яку сховали', 'заховати'],
		['юки юку', 'another name for cassava, a plant with an edible root', 'інша назва маніоку, рослини з їстівним коренем', 'маніок'],
		['із', 'here: from, out of', 'тут: звідки, з якого місця', 'з'],
		['за', 'here: спостерігати за, to watch; also behind (the house)', 'тут: спостерігати за кимось, дивитися, що він робить; також: позаду (будинку)', 'за'],
		['цікаво', 'interesting; мені стало цікаво: I was curious', 'цікаво; мені стало цікаво: я захотіла дізнатися', 'цікаво']
	],
	'bidnyi-vovk': [
		['е', 'eh, oh (a doubtful or scornful exclamation)', 'вигук: так кажуть, коли не згодні'],
		['сидів-сидів', 'sat and sat, for a long time', 'сидів дуже довго', 'сидіти'],
		['вовчики-братики', 'dear brother wolves (a coaxing address)', 'так ласкаво звертаються до вовків', 'вовк'],
		['беркиць', 'tumble! head over heels', 'раз — і впав, перекинувся'],
		['аршин', 'arshin: an old measure, about 71 cm; also a rule that long', 'стара міра довжини, приблизно 71 см'],
		['аршином', 'with an arshin: an old measuring rule, about 71 cm long', 'старою лінійкою завдовжки приблизно 71 см'],
		['здорова', 'здорова була!: hello! (to one female)', 'здорова була!: добрий день!', 'здоров'],
		['стань', 'here: stand, take your place', 'тут: займи місце, стій', 'стати'],
		['став', 'here: stood, took his place', 'тут: зайняв місце', 'стати'],
		['стали', 'here: stood, took their places', 'тут: зайняли місце, стояли', 'стати'],
		['аж', 'here: and suddenly; so that even; right up to', 'тут: і раптом; так, що навіть; до самого', 'аж'],
		['все', 'here: all the time, on and on', 'тут: весь час', 'все'],
		['усе', 'here: still, on and on', 'тут: весь час, далі', 'усе'],
		['ой', 'oh! (a cry of fear)', 'вигук страху', 'ой'],
		['почулося', 'he thought he heard', 'йому здалося, що він чує', 'почутися'],
		['було', 'чому було не хапати: why didn’t I grab', 'чому було не хапати: чому я не схопив', 'бути'],
		['поки', 'while; аж поки … не: until', 'у той час, коли; аж поки … не: до того часу, коли', 'поки'],
		['стану', 'will become; also: will stand (on the ground)', 'зроблюся; також: займу місце, стоятиму', 'стати'],
		['за', 'by (the tail, the throat); also: after, chasing', 'хапати за щось; також: слідом, навздогін', 'за'],
		['його', 'him (the wolf); also: it (the salo)', 'вовка; також: сало', 'його'],
		['чи', 'whether; at the start of a question it is not translated', 'питальне слово; також з’єднує частини речення: не знає, чи живий', 'чи']
	],
	'chervona-kurochka': [
		['поспіла', 'ripened', 'достигла, стала стигла', 'поспіти'],
		['за', 'behind', 'позаду, слідом', 'за']
	],
	'choho-zh-vony-zradily': [
		['данилко', 'Danylko, a boy’s name, pet form of Данило', 'ім’я хлопчика, пестливо від Данило', 'Данило'],
		['мушка', 'Mushka, the dog’s name (the word means a little fly)', 'кличка собачки', 'мушка'],
		['шубовсть', 'splash! the sound of jumping into water', 'звук, коли хтось стрибає або падає у воду'],
		['мало', 'мало не: almost, nearly', 'мало не: майже, трохи не', 'мало'],
		['клюнула', 'here: bit, took the bait', 'тут: схопила наживку на гачку', 'клюнути'],
		['чого', 'here: why, what for', 'тут: чому, з якої причини'],
		['стала', 'here: stopped, stood still', 'тут: зупинилася', 'стати'],
		['стали', 'here: stopped, stood still', 'тут: зупинилися', 'стати']
	],
	'chomu-u-hipopotamiv-nemaie-shersti': [
		['шух', 'whoosh! the sound of fire flaring up', 'звук, з яким спалахує вогонь']
	],
	'chudova-zama': [
		['зама', 'Zama, the girl’s name', 'ім’я дівчинки']
	],
	'chuzhyi-pidzhak': [
		['годинник', 'here: a wristwatch', 'тут: годинник, який носять на руці', 'годинник'],
		['за', 'at (a table); also: in (twenty minutes)', 'біля (столу); також: через (двадцять хвилин)', 'за'],
		['у', 'in, at, on (a day); у мене: I have', 'де? коли?; у мене: я маю', 'у']
	],
	'chyi-tse-harbuz': [
		['у', 'in, into; on (a day); у мене: with me, for me', 'коли? (у липні); куди? (у двір); у мене: я маю', 'у']
	],
	'de-rudyi-kit': [
		['у', 'at (someone’s home); in (a place); on (a day)', 'у когось удома; у якомусь місці; у якийсь день', 'у'],
		['нього', 'him; у нього: he has', 'у нього: він має', 'його']
	],
	'desiat-robitnykiv': [
		['одарка одаркою одарки', 'Odarka, a woman’s name', 'жіноче ім’я']
	],
	'duzhe-vysokyi-cholovik': [
		['занизькі', 'too low', 'надто низькі', 'низький']
	],
	'dvi-kizochky': [
		['стала', 'стала на коліна: went down on her knees', 'стала на коліна: опустилася на коліна', 'стати'],
		['з', 'з одного боку: on one side', 'з одного боку: на одному боці', 'з']
	],
	'dytyna-visliuk': [
		['дитина-віслюк', 'donkey child: a child who looks like a donkey', 'дитина, схожа на віслюка'],
		['і-а', 'hee-haw! the cry of a donkey', 'так кричить віслюк'],
		['загублену', 'lost', 'ту, яку загубили', 'загубити'],
		['як', 'as, like; also: how', 'так само, як; також: яким способом', 'як'],
		['тільки', 'як тільки міг: as … as he could', 'як тільки міг: з усіх сил', 'тільки']
	],
	'ivasyk-ta-tarasyk': [
		['тарасик', 'Tarasyk: a boy’s name, pet form of Тарас', 'Тарасик: хлопчаче ім’я, пестливо від Тарас', 'Тарас'],
		['кошик', 'basket', 'плетена річ із ручкою, у якій носять продукти, гриби, рибу', 'кошик'],
		['собі', 'here: just, quietly minding his own business', 'тут: спокійно, ні на що не зважаючи', 'себе'],
		['тарасика', 'Tarasyk: a boy’s name, pet form of Тарас', 'Тарасик: хлопчаче ім’я, пестливо від Тарас', 'Тарас'],
		['як', 'how; also: suddenly, all at once (як закричить)', 'яким способом; також: раптом (як закричить)', 'як']
	],
	'kanikuly-z-babuseiu': [
		['одонго', 'Odongo, the boy’s name', 'ім’я хлопчика'],
		['апійо', 'Apiyo, the girl’s name', 'ім’я дівчинки'],
		['няр-каняда няр-каняди няр-канядою няр-каняду', 'Nyar-Kanyada, the grandmother’s name: “daughter of Kanyada” in Luo', 'ім’я бабусі: «донька Каняди» мовою луо'],
		['каняди', 'of Kanyada, the place the grandmother comes from', 'місцевість, звідки родом бабуся'],
		['луо', 'Luo, a language of western Kenya', 'мова народу луо в Кенії'],
		['скінчивши', 'having finished', 'коли закінчили', 'скінчити'],
		['угалі', 'ugali, a stiff porridge of maize flour', 'густа каша з кукурудзяного борошна'],
		['за', 'after, chasing', 'слідом, навздогін', 'за']
	],
	'korzhyk': [
		['старенька', 'old woman (affectionate, to his wife)', 'пестливо: стара, дружина', 'старенький'],
		['замісила', 'kneaded, made into dough', 'зробила тісто'],
		['розломимо', 'we will break (it) in two', 'розділимо руками на частини'],
		['стриб', 'hop! jumped', 'стрибнув', 'стрибнути'],
		['хатки', 'here: little house (affectionate form of хата)', 'тут: пестливо про хату', 'хатка'],
		['вовчику-братику', '“little brother wolf”: a tale’s friendly name for the wolf', 'ласкаве казкове звертання до вовка', 'вовк'],
		['здоровий', 'here: big and strong', 'тут: великий і дужий', 'здоровий'],
		['ведмедику', 'here: bear, said fondly', 'тут: пестливе звертання до ведмедя', 'ведмедик'],
		['лисичко-сестричко', '“little sister fox”: a tale’s friendly name for the fox', 'ласкаве казкове звертання до лисиці', 'лисичка'],
		['роззявила', 'opened wide (her mouth)', 'широко відкрила (рот)'],
		['вистромила', 'stuck out', 'висунула'],
		['хап', 'snap! grabbed suddenly', 'раптом схопила', 'хапати'],
		['трісь', 'crack! the sound of something breaking', 'звук, коли щось ламається', 'тріснути'],
		['відбіг', 'ran a little way off', 'побіг трохи далі від когось'],
		['е', 'eh, well (starting a reply)', 'вигук на початку відповіді'],
		['озвався', 'answered, spoke up', 'відповів, заговорив'],
		['його', 'it, him (the bun)', '(кого?) коржика', 'він'],
		['вбила', 'here: broke in (eggs)', 'тут: розбила й вилила (яйця)', 'вбити'],
		['за', 'for; журитися за: to miss, to grieve for', 'журитися за кимось: сумувати без нього', 'за']
	],
	'koza-dereza': [
		['гребельку', 'little dam', 'маленьку греблю', 'гребля'],
		['зайчикова', 'the little hare’s', 'яка належить зайчикові', 'зайчик'],
		['зайчиковій', 'the little hare’s', 'яка належить зайчикові', 'зайчик'],
		['бока', 'side: пів бока is half of one side', 'бік: пів бока — половина одного боку', 'бік'],
		['луплена', 'skinned, with the hide torn off', 'з обдертою шкурою', 'лупити'],
		['тупу-тупу', 'stamp, stamp! the sound of hooves', 'звук, коли тупають ногами'],
		['сколю', 'I will stab, butt with my horns', 'заколю, поб’ю рогами', 'колоти'],
		['зайчику-побігайчику', 'little hare who runs about: his nickname in tales', 'казкове прізвисько зайчика, який швидко бігає', 'зайчик'],
		['хто-хто', 'who, oh who', 'хто ж (повторено, як у казках)', 'хто'],
		['зажурився', 'grew sad', 'засумував', 'журитися'],
		['е', 'eh, oh (a doubtful or scornful exclamation)', 'вигук: так кажуть, коли не згодні'],
		['лапками', 'with (its) little paws', 'маленькими лапами', 'лапа'],
		['хвостиком', 'with (my) little tail', 'маленьким хвостом', 'хвіст'],
		['знесу', 'here: I will take off', 'тут: зніму', 'знести'],
		['хатка', 'little house', 'маленька хата', 'хата'],
		['мила', 'dear, sweet', 'люба, дорога', 'милий'],
		['піч', 'the big clay stove of a village house, warm to lie on', 'велика глиняна піч у сільській хаті', 'піч'],
		['став', 'began to; also: stood', 'почав; також: зупинився, стояв', 'стати'],
		['копи', 'an old count of money: sixty small coins', 'копа: стара назва суми грошей, шістдесят монет', 'копа'],
		['навтьоки', 'ran for it, took to his heels', 'кинувся тікати', 'тікати']
	],
	'koza-sobaka-ta-korova': [
		['відраховував', 'was counting out (the change)', 'відлічував (решту)', 'відраховувати'],
		['за', 'for', 'платити за щось; за те, що: тому що', 'за']
	],
	'kurka-i-bahatonizhka': [
		['вилізли', 'here: climbed up (a tree)', 'тут: піднялися вгору на дерево', 'вилізти']
	],
	'kurka-i-orel': [
		['позичену', 'borrowed', 'позичену: яку взяли на деякий час', 'позичити'],
		['розпростертих', 'spread wide, outstretched', 'широко розкритих'],
		['дереться', 'here: scratches about, digs with her claws', 'тут: гребе, риється лапами', 'дертися'],
		['нього', 'him; в нього: from him', 'в нього: в Орла', 'він']
	],
	'kutsa-lysytsia': [
		['от-от', 'any moment now, almost', 'ось-ось, майже'],
		['думали-гадали', 'thought and wondered (two like verbs, folk style)', 'довго думали, міркували', 'думати'],
		['думав-гадав', 'thought and wondered (two like verbs, folk style)', 'довго думав, міркував', 'думати'],
		['лисичко-сестричко', 'little sister fox: what the fox is called in folk tales', 'так у казках ласкаво звертаються до лисиці', 'лисичка'],
		['оченьки', 'dear little eyes', 'очі, пестливо', 'око'],
		['ніженьки', 'dear little legs', 'ноги, пестливо', 'ніжка'],
		['вушка', 'little ears', 'маленькі вуха, пестливо', 'вухо'],
		['хвостище', 'big old tail (a scornful form of хвіст)', 'хвіст, зневажливо', 'хвіст'],
		['вистромила', 'stuck out', 'висунула назовні'],
		['поскликала', 'called together (many at once)', 'покликала всіх разом', 'скликати'],
		['пообривали', 'tore off (all of them)', 'відірвали всі'],
		['горб', 'here: a hillock, a small hill', 'тут: невисокий пагорб', 'горб'],
		['за', 'after, behind', 'слідом, позаду', 'за'],
		['дурно', 'here: for nothing, for no good reason', 'тут: марно, без потреби'],
		['ті', 'here: they (the hares)', 'тут: вони, зайці', 'той']
	],
	'lyst-dlia-ivana': [
		['такий', 'хто такий …?: who is …?', 'хто такий …?: так питають, що це за людина', 'такий']
	],
	'lysychka-i-rak': [
		['стала', 'here: stopped; also: took her place', 'тут: зупинилася; також: зайняла місце', 'стати'],
		['давай', 'here: began to', 'тут: почала', 'давати'],
		['раче-небораче', 'poor old crayfish (teasing, in rhyme)', 'жартівливе звертання: бідний раче', 'неборак'],
		['велику', 'Велика п’ятниця, Велика субота: Good Friday, Holy Saturday', 'останні п’ятниця й субота перед Великоднем'],
		['може', 'here: maybe, perhaps', 'тут: можливо', 'може бути'],
		['об', 'битися об заклад: to bet; об has no separate meaning here', 'битися об заклад: сперечатися на щось', 'об'],
		['раче', 'crayfish! (calling him)', 'звертання до рака', 'рак'],
		['забіг', 'ran on, ran further', 'побіг далі'],
		['за', 'than (you); also: by (the tail)', 'швидше за тебе: швидше, ніж ти; також: схопити за щось', 'за'],
		['по', 'for, to fetch', 'по дріжджі: щоб принести дріжджі', 'по'],
		['ті', 'those; here: the yeast', 'тут: дріжджі', 'той']
	],
	'lysychka-i-zhuravel': [
		['гордуй', 'не гордуй: don’t turn up your nose', 'не гордуй: не відмовляйся через гордість'],
		['стук-стук', 'tap, tap! the sound of the beak', 'звук, з яким стукає дзьоб', 'стук'],
		['кумонько', 'dear friend: a fond form of кума, what friends call each other in tales', 'пестливе звертання до куми, приятельки'],
		['кумами', 'friends, almost kin: a godparent and the child’s parents call each other кум and кума', 'добрими друзями, майже родичами'],
		['припрошує', 'keeps inviting, urges to eat', 'запрошує їсти, пригощає', 'запрошувати'],
		['гості', 'в гості: on a visit, to someone’s home', 'в гості: до когось додому, з візитом', 'гість'],
		['шийкою', 'here: with a (narrow) neck, of a jug', 'тут: вузька верхня частина глечика', 'шия'],
		['за', 'for (thank you for…); also: after (piece after piece)', 'дякувати за щось; також: один після одного', 'за']
	],
	'mahozve': [
		['магозве', 'Magozwe: the boy’s name', 'Магозве: ім’я хлопчика'],
		['томас томаса', 'Thomas: here the man’s first name', 'Томас: тут це ім’я чоловіка'],
		['томасові', 'Thomas (to him): here the man’s first name', 'Томас: тут це ім’я чоловіка'],
		['сіссі', 'Cissy: the woman’s first name', 'Сіссі: ім’я жінки'],
		['навідував', 'visited, came to see', 'приходив у гості, провідував', 'навідувати'],
		['може', 'perhaps, maybe', 'мабуть, можливо'],
		['що', 'that; in questions: what', 'з’єднує частини речення; у питаннях: яка річ, про що', 'що'],
		['разом', 'together; іншим разом: another time', 'не окремо; іншим разом: колись потім', 'разом'],
		['отож', 'and so, so', 'отже, тож', 'отож']
	],
	'malenka-nasinynka-istoriia-vanhari-maatai': [
		['вангарі', 'Wangari, the woman’s first name', 'ім’я жінки, не відмінюється'],
		['маатаї', 'Maathai, her surname', 'її прізвище']
	],
	'mistse-nomer-simnadtsiat': [
		['зранку', 'in the morning', 'уранці', 'зранку'],
		['бабусі', 'here: an old lady', 'тут: стара жінка', 'бабуся']
	],
	'moia-persha-podorozh-do-velykoho-mista': [
		['рознощики-продавці', 'hawkers: people who carry goods around and sell them', 'люди, які носять товар із собою і продають його', 'рознощик'],
		['спекотніше', 'hotter', 'більш спекотно, жаркіше', 'спекотний'],
		['чим', 'чим …, тим …: the more …, the more …', 'чим …, тим …: що більше одне, то більше й інше'],
		['все', 'все ще: still; я все думав: I kept thinking', 'все ще: і досі; я все думав: весь час думав', 'все']
	],
	'nozibele-i-try-volosyny': [
		['нозібеле', 'Nozibele: the girl’s name', 'Нозібеле: ім’я дівчини']
	],
	'pan-kotskyi': [
		['коцький коцького коцьким', 'Kotsky: the grand surname the cat gives himself', 'Коцький: панське прізвище, яким назвався кіт'],
		['дурно', 'for nothing, in vain', 'даремно, без користі'],
		['хатці', 'a little house', 'маленька хата', 'хата'],
		['ото', 'so, and so: a storyteller’s word', 'отож, і от: слово оповідача'],
		['лисичко-сестричко', 'little sister fox: a tale’s friendly name for the fox', 'так у казках ласкаво звертаються до лисиці', 'лисичка'],
		['гості', 'в гості: on a visit, to visit someone', 'в гості: відвідати когось', 'гість'],
		['стали', 'began, started (to do something)', 'почали (щось робити)', 'стати'],
		['капустки', 'some cabbage (affectionate form)', 'капуста, пестливо', 'капуста'],
		['неповороткий', 'slow and clumsy', 'повільний і незграбний', 'незграбний'],
		['лисиччиної', 'the fox’s, belonging to the fox', 'яка належить лисичці', 'лисичка'],
		['чого', 'why, what for', 'чому, навіщо'],
		['риється', 'digs himself in, burrows', 'закопується, зариває себе', 'ритися'],
		['ма-у', 'mew: the sound the cat makes', 'няв: так нявчить кіт', 'няв'],
		['подерся', 'climbed, clambered up', 'поліз угору, чіпляючись', 'видертися'],
		['доліз', 'climbed as far as, got to', 'ліз і дістався'],
		['гуп', 'thump! the sound of a heavy fall', 'звук важкого падіння'],
		['просто', 'straight, right (onto)', 'прямо', 'просто'],
		['посходились', 'all came together, gathered', 'зібралися разом, зійшлися всі', 'сходитися'],
		['лапках', 'little paws', 'маленьких лапах', 'лапа'],
		['здався', 'на що він мені здався?: what do I need him for?', 'на що він мені здався?: навіщо він мені потрібний?', 'здатися'],
		['як', 'when, once; if; як би: how to; як схопиться!: up he jumped!', 'коли, щойно; якщо; як би: яким чином; як схопиться!: раптом схопився', 'як'],
		['за', 'for (to fetch); by (the tail); behind; after; about', 'по (щось); за що хапають; позаду; слідом; про (когось)', 'за']
	],
	'pisnia-sakimy': [
		['сакіма сакіми сакімі сакіму сакімо', 'Sakima: the name of the boy in this story', 'Сакіма: ім’я хлопчика в цій історії'],
		['побитого', 'beaten up, hurt by blows', 'якого побили', 'побити'],
		['став', 'here: stood, took his place', 'тут: зупинився й стояв', 'стати']
	],
	'pokarannia': [
		['рагім рагіма рагімові', 'Rahim: a boy’s name', 'Рагім: ім’я хлопчика']
	],
	'pomsta-voskoida': [
		['воскоїда воскоїд воскоїду', 'honeyguide: an African bird that leads people to bees’ nests', 'птах медовказівник: живе в Африці й веде людей до бджіл'],
		['воскоїдів', 'honeyguides: African birds that lead people to bees’ nests', 'птахи медовказівники: вони ведуть людей до бджіл'],
		['нгеде', 'Ngede: the name of the honeyguide, a bird', 'Нгеде: ім’я пташки в цій казці'],
		['гінгіле', 'Gingile: the name of the greedy young hunter', 'Гінгіле: ім’я скупого юнака, мисливця'],
		['чітік-чітік-чітік', 'the call of the little bird', 'так співає ця пташка'],
		['вік-торр', 'the bird’s angry cry', 'так сердито кричить ця пташка'],
		['перелітаючи', 'flying from one place to another', 'летячи з одного місця на інше'],
		['підстрибуючи', 'hopping, bobbing up and down as he ran', 'роблячи маленькі стрибки', 'підстрибувати'],
		['ха', 'ha! (a mocking laugh)', 'вигук: так сміються з когось'],
		['правда', 'here: isn’t that so? right?', 'тут: хіба не так?', 'правда'],
		['заклопотаних', 'here: busy (bees)', 'тут: дуже зайнятих роботою', 'заклопотаний'],
		['злазити', 'here: to climb down', 'тут: спускатися вниз', 'злазити'],
		['ніж', 'перш ніж: before', 'перш ніж: до того як', 'ніж'],
		['все', 'все ближче: closer and closer; все ще: still', 'все ближче: ближче з кожним разом; все ще: і досі', 'все'],
		['ще', 'still; ще раз: once more', 'і досі; ще раз: знову', 'ще']
	],
	'pro-dvokh-tsapiv': [
		['ну', 'та й ну + verb: and set about doing it', 'та й ну + дієслово: і взялися це робити', 'ну']
	],
	'rishennia': [
		['юма', 'Juma: a boy’s name, common in East Africa', 'Юма (Джума): хлопчаче ім’я, поширене у Східній Африці'],
		['колонки колонці', 'here: a street tap or pump where people fetch water', 'тут: вуличний кран або насос, де набирають воду', 'колонка'],
		['об', 'here: on, against (what you cut or knock yourself on)', 'тут: указує, на що натрапили, обо що поранилися', 'об']
	],
	'rukavychka': [
		['мишка-шкряботушка', 'Scratchy the mouse: her nickname in the tale', 'казкове прізвисько мишки, яка шкрябає', 'мишка'],
		['жабка-скрекотушка', 'Croaky the frog: her nickname in the tale', 'казкове прізвисько жабки, яка скрекоче', 'жабка'],
		['лисичка-сестричка', 'little sister fox: what the fox is called in folk tales', 'так у казках ласкаво називають лисицю', 'лисичка'],
		['вовчик-братик', 'little brother wolf: what the wolf is called in folk tales', 'так у казках ласкаво називають вовка', 'вовк'],
		['мишка', 'little mouse', 'маленька миша', 'миша'],
		['рукавичка', 'mitten; today also a glove', 'тут: рукавиця з одним пальцем', 'рукавичка'],
		['ото', 'so, and so: a storyteller’s word', 'отож, і от: слово оповідача'],
		['хро-хро-хро', 'oink, oink! the grunting of a boar', 'так рохкає кабан'],
		['гу-гу-гу', 'the deep growl of a bear', 'так гуде ведмідь'],
		['гав-гав-гав', 'woof, woof! the barking of a dog', 'так гавкає собака'],
		['краєчку', 'the very edge', 'самому краю', 'край'],
		['ось-ось', 'any moment now', 'от-от, зараз'],
		['порозбігалися', 'all ran away in different directions', 'розбіглися хто куди', 'розбігтися'],
		['зайчик-побігайчик', 'Speedy the hare: his nickname in the tale', 'казкове прізвисько зайчика, який швидко бігає', 'зайчик'],
		['кабан-іклан', 'Tusky the boar: his nickname in the tale', 'казкове прізвисько кабана з великими іклами', 'кабан'],
		['ведмідь-набрідь', 'the wandering bear: his nickname in the tale', 'казкове прізвисько ведмедя, який прибрів сюди', 'ведмідь']
	],
	'shcho-skazala-sestra-vuzi': [
		['вузі', 'Vusi: the boy’s name', 'Вузі: ім’я хлопчика'],
		['об', 'against: threw it against a tree', 'об дерево: так, що вдарилося в дерево', 'об'],
		['що', 'what; after a comma also: that, who', 'у питанні: яка річ; після коми: сполучник або «який»', 'що']
	],
	'shist-salativ': [
		['може', 'perhaps, maybe', 'мабуть, можливо'],
		['ішов', 'was falling (of snow)', 'падав (про сніг)', 'іти']
	],
	'simeinyi-retsept': [
		['його', 'it (the pie: пиріг is masculine)', 'пиріг', 'його']
	],
	'solomianyi-bychok': [
		['осмоли', 'cover with tar', 'обмаж смолою'],
		['осмолив', 'covered with tar', 'обмазав смолою'],
		['погнала', 'here: drove (an animal out to graze)', 'тут: повела худобу на пашу', 'погнати'],
		['горбом', 'here: hillock, small hill', 'тут: невисокий пагорб', 'горб'],
		['приказує', 'here: keeps saying as she works', 'тут: примовляє, повторює за роботою', 'приказувати'],
		['травиці', 'grass (affectionate form of трава)', 'пестливо: трава'],
		['попряду', 'spin (thread) until it is finished', 'спряду все до кінця'],
		['аж', 'here: and there, suddenly', 'тут: раптом, несподівано', 'аж'],
		['бичок-третячок', 'three-year-old bull', 'бичок, якому третій рік', 'бичок'],
		['засмолений', 'covered with tar', 'обмазаний смолою'],
		['засмолити', 'to cover with tar', 'замазати смолою'],
		['обідраний', 'torn, with the skin stripped off', 'з обдертою шкурою, подряпаний'],
		['обідрали', 'here: tore, scratched badly', 'тут: подряпали, подерли', 'обідрати'],
		['давай', 'here: set about, began to', 'тут: почав', 'давати'],
		['зав’яз', 'got stuck', 'застряг'],
		['ув’язла', 'got stuck', 'застрягла'],
		['казна-куди', 'goodness knows where', 'невідомо куди, дуже далеко'],
		['зайчика-побігайчика', 'the hare’s nickname in tales: little hare who runs about', 'казкове прізвисько зайця, бо він швидко бігає', 'зайчик'],
		['гляди', 'here: mind you do, be sure to', 'тут: не забудь, дотримай слова', 'глядіти'],
		['ой', 'oh! (a plea or a sigh)', 'вигук, коли просять або жаліються', 'ой'],
		['ведмедика', 'here: the bear, said fondly', 'тут: пестливо про ведмедя', 'ведмедик'],
		['овечок', 'sheep (affectionate form of вівця)', 'пестливо: вівці', 'овечка'],
		['виткнула', 'poked out', 'висунула назовні'],
		['дер-дер', 'scratch-scratch: the sound of claws on the door', 'звук, коли дряпають у двері', 'дерти'],
		['понаводив', 'brought in a great many', 'привів дуже багато'],
		['понаносив', 'brought a great many (things)', 'приніс дуже багато'],
		['забагатіли', 'grew rich', 'стали багатими'],
		['розтав', 'melted', 'розтанув'],
		['став', 'here: began (to do something)', 'тут: почав (щось робити)', 'стати'],
		['здався', 'навіщо він тобі здався?: what do you want it for?', 'навіщо він тобі здався?: навіщо він тобі потрібний?', 'здатися'],
		['за', 'by (the side); за те: in return', 'за що хапають; за те: у відповідь на добро', 'за']
	],
	'stara-fotohrafiia': [
		['м', 'M: a letter on the bicycle', 'літера М на велосипеді'],
		['все', 'все ще: still', 'все ще: і досі', 'все'],
		['ще', 'все ще: still; скільки ще: how much longer', 'все ще: і досі; скільки ще: як довго далі', 'ще']
	],
	'synii-velosyped': [
		['м', 'M: the first letter of a name', 'літера М, перша літера імені']
	],
	'taras-znaie-dorohu': [
		['за', 'in, after (an hour); also: behind (the rock)', 'через (годину); також: позаду (каменя)', 'за']
	],
	'telesyk': [
		['телесик телесика телесику', 'Telesyk, the boy’s name', 'ім’я хлопчика'],
		['телесикової', 'Telesyk’s, belonging to Telesyk', 'яка належить Телесикові'],
		['весельце', 'little oar, paddle', 'маленьке весло', 'весло'],
		['весельцем', 'with a little oar, with a paddle', 'маленьким веслом', 'весло'],
		['човник', 'little boat', 'маленький човен', 'човен'],
		['приплинь', 'float here, come to the shore', 'припливи до берега'],
		['скуй', 'forge, make out of metal', 'викуй, зроби з металу'],
		['товстим', 'here: deep, low (of a voice)', 'тут: низьким, грубим (про голос)', 'товстий'],
		['хап', 'snap! grabbed suddenly', 'раптом схопила', 'хапати'],
		['оленка', 'Olenka, a girl’s name, pet form of Олена', 'ім’я, пестливо від Олена', 'Олена'],
		['оленко', 'Olenka, a girl’s name, pet form of Олена', 'ім’я, пестливо від Олена', 'Олена'],
		['натопи', 'heat up (the stove)', 'розпали піч, щоб стала гаряча', 'топити'],
		['натопила', 'heated up (the stove)', 'розпалила піч, і та стала гаряча', 'топити'],
		['заслінкою', 'with the stove door, a metal cover for the mouth of the stove', 'металевими дверцятами, якими закривають піч'],
		['височенного', 'very tall', 'дуже високого', 'високий'],
		['гуси-гуси', 'geese, geese! (calling them)', 'звертання до гусей', 'гуска'],
		['напекла', 'baked a lot of', 'спекла багато', 'пекти'],
		['учувається', 'can be heard, seems to be heard', 'чується, вчувається', 'чутися'],
		['озивається', 'answers, speaks up', 'відповідає, подає голос', 'відповідати'],
		['зирк', 'glance! took a quick look', 'раптом глянула', 'глянути'],
		['носить', 'here: brings (every day)', 'тут: приносить', 'носити'],
		['приплив', 'came to the shore in the boat', 'доплив човном до берега'],
		['пристав', 'came in to the shore', 'підплив до берега', 'пристати'],
		['посадовило', 'set him down, seated him', 'посадило, допомогло сісти', 'посадити'],
		['стала', 'here: began (to do something)', 'тут: почала (щось робити)', 'стати'],
		['походити', 'хороше походити: to wear fine clothes', 'хороше походити: носити гарний одяг', 'ходити'],
		['зміючко', 'little serpent: a fond way to speak to a snake', 'ласкаве звертання до змії', 'змія']
	],
	'tinhi-ta-korovy': [
		['тінгі', 'Tingi: the boy’s name', 'Тінгі: ім’я хлопчика'],
		['схованки', 'hiding place', 'місце, де ховаються']
	],
	'tom-prodavets-bananiv': [
		['том', 'Tom: the banana seller’s name', 'Том: ім’я продавця бананів'],
		['зароблені', 'earned', 'отримані за роботу чи торгівлю', 'заробити'],
		['за', 'що це за…?: what kind of…?; за яким: behind which', 'що це за…?: який це…?; за яким: позаду якого', 'за']
	],
	'try-mishky-khytroshchiv': [
		['їжаче-небораче', 'poor old hedgehog: the fox’s teasing name for him', 'їжаче-бідолахо: так лисичка жартома кличе їжака', 'неборак'],
		['лисичко-сестричко', 'little sister fox: what the fox is called in folk tales', 'так у народних казках ласкаво звертаються до лисиці', 'лисичка'],
		['здорова', 'здорова була!: hello! (said to a woman or girl)', 'здорова була!: вітання до жінки чи дівчини', 'здоров'],
		['пробував', 'here: tasted', 'тут: куштував', 'пробувати'],
		['понаставляв', 'set (many traps) all over the place', 'наставив багато, у різних місцях'],
		['аж', 'even, so much that; аж тут: when suddenly', 'навіть, так що; аж тут: і раптом', 'аж'],
		['ой', 'oh!: a cry of pain, fear or pity', 'вигук болю, страху чи жалю', 'ой'],
		['може', 'here: maybe', 'тут: можливо', 'може бути'],
		['бач', 'look!, just see!', 'дивись!, бачиш!', 'бачити'],
		['всьому', 'та й по всьому: and that’s that', 'та й по всьому: та й край, та й годі'],
		['зашелестіло', 'there was a rustle, something rustled', 'почувся шелест', 'шелестіти'],
		['е', 'eh!, oh!: a sound that brushes the worry aside', 'вигук: пусте, не варто зважати'],
		['недодивився', 'did not look carefully enough, missed it', 'недобре дивився й не помітив'],
		['собі', 'та й собі: too, in his turn', 'та й собі: теж, так само', 'себе'],
		['ану', 'come on!, quick!: urges someone to act', 'вигук: ну ж бо, швидше!'],
		['видно', 'here: it seems, evidently', 'тут: мабуть, здається', 'видно'],
		['прощавай', 'farewell, goodbye (when parting for long or for ever)', 'кажуть, коли прощаються надовго або назавжди'],
		['за', 'by (the leg, the tail, the tongue); over (the fence)', 'за що тримають; за паркан: по той бік паркана', 'за']
	],
	'tsap-ta-baran': [
		['шкодливі', 'mischievous, always doing damage', 'такі, що весь час роблять шкоду'],
		['подай-но', 'hand it over, will you (-но softens the order)', 'дай, будь ласка; -но робить наказ м’якшим', 'подати'],
		['думати-гадати', 'to think hard, to wonder (two like verbs, folk style)', 'довго думати, міркувати', 'думати'],
		['е', 'eh, oh (a doubtful or scornful exclamation)', 'вигук: так кажуть, коли не згодні'],
		['о', 'oh! (surprise)', 'вигук подиву'],
		['сміливіший', 'braver', 'більш сміливий', 'сміливий'],
		['найстаршому', 'the oldest one (to the oldest)', 'тому, хто старший за всіх', 'старший'],
		['здорові', 'hello! welcome! (greeting several people)', 'вітання: добрий день вам!', 'здоров'],
		['стали', 'here: began (to think)', 'тут: почали', 'стати'],
		['став', 'here: began (to think)', 'тут: почав', 'стати'],
		['аж', 'here: and suddenly; right up to; so that even', 'тут: і раптом; до самого; так, що навіть', 'аж'],
		['нічим', 'there is nothing (to do it with)', 'немає чого взяти, щоб це зробити'],
		['вилізли', 'here: climbed up', 'тут: залізли вгору', 'вилізти'],
		['просто', 'here: straight, right (onto the wolf)', 'тут: прямо', 'просто'],
		['закурився', 'rose in a cloud (of dust)', 'піднявся хмарою (про пил)'],
		['як', 'how; like; once, when; як закричить!: how he shouted!', 'яким чином; наче; коли; як закричить!: раптом закричав', 'як'],
		['ради', 'нема з ними ради: there is nothing to be done with them', 'нема з ними ради: нічого з ними не вдієш', 'рада']
	],
	'vid-zaichyka': [
		['плужок', 'a small plough', 'маленький плуг', 'плуг'],
		['більшенькі', 'the slightly older, bigger children', 'трохи більші, старші діти', 'більший'],
		['івась івася івасю', 'Ivas: a boy’s name, pet form of Іван', 'Івась: ім’я хлопчика, пестливе від Іван', 'Іван'],
		['садовив', 'was seating, helping them to sit', 'саджав, допомагав сісти', 'садити'],
		['посадив', 'sat him down, gave him a seat', 'допоміг сісти, дав місце', 'посадити'],
		['роззявивши', 'having opened (his mouth) wide', 'широко відкривши (рот)'],
		['правда', 'isn’t it? isn’t that so?', 'чи не так?', 'правда'],
		['його', 'him (Ivas); it (the bread: хліб is masculine)', 'Івася; також: хліб', 'його'],
		['виглядали', 'were watching for, waiting to see', 'чекали й дивилися, чи не йде', 'виглядати']
	],
	'vorona-i-hadiuka': [
		['покрякала', 'cawed for a while', 'трохи покричала, як ворона'],
		['кумонько', 'dear friend: a fond form of кума, what friends call each other in tales', 'пестливе звертання до куми, приятельки'],
		['кумо', 'friend: how close friends speak to each other in tales', 'звертання до куми, приятельки'],
		['куми', 'of her friend, almost kin', 'приятельки, майже родички'],
		['похитала', 'shook (her head)', 'хитнула кілька разів', 'хитати'],
		['ба', 'та ба: but alas', 'та ба: та, на жаль']
	],
	'voskovi-dity': [
		['розтопленого', 'melted', 'такого, що розтанув від тепла', 'розтопити'],
		['із', 'here: of, from among (one of the sons)', 'тут: з-поміж (один з-поміж синів)', 'з']
	],
	'vovk-viitom': [
		['шукаю-шукаю', 'I look and look, I have been searching for a long time', 'довго шукаю', 'шукати'],
		['ех', 'oh! ah! a sigh of regret', 'вигук жалю'],
		['вилами', 'with a pitchfork, a long fork for lifting hay', 'знаряддя із зубцями на довгій палиці, щоб брати сіно'],
		['виліз', 'here: climbed up (onto the donkey)', 'тут: заліз угору, на осла', 'вилізти'],
		['давай', 'давай бити: started beating, all at once', 'давай бити: раптом почали бити', 'давати'],
		['забило', 'дух забило: it took his breath away', 'дух забило: стало важко дихати', 'забити'],
		['чого', 'here: why', 'тут: чому'],
		['із', 'here: from, out of', 'тут: звідки, з якого місця', 'з'],
		['по', 'по вас: to fetch you; по спині: on the back', 'по вас: щоб вас привести; по спині: у спину', 'по'],
		['за', 'behind (the bush); after (him)', 'позаду (куща); слідом (за ним)', 'за']
	],
	'yak-kalai-rozmovliaie-z-kvitamy': [
		['калай', 'Khalai, the girl’s name; it does not change its form', 'ім’я дівчинки, не відмінюється'],
		['букусу', 'Bukusu, a language of western Kenya', 'мова народу букусу в Кенії'],
		['рости-виростай', 'grow, grow up tall (two like verbs, folk style)', 'рости й виростай великою', 'рости']
	],
	'zapyska-na-dveriakh': [
		['може', 'here: maybe, perhaps', 'тут: можливо', 'може бути'],
		['зранку', 'in the morning', 'уранці', 'зранку']
	],
	'zavziatyi-zaiets': [
		['ото', 'so, well: a word that starts a story', 'ну, отож: слово, яким починають розповідь'],
		['аж', 'when suddenly', 'коли раптом', 'аж'],
		['гульк', 'suddenly, there it is! (a sudden appearance)', 'раптом! (хтось або щось несподівано з’явилося)'],
		['ну-ну', 'well, well: let’s see', 'ну що ж, побачимо'],
		['спускаю', 'не спускати очей: not to take one’s eyes off', 'не спускати очей: весь час дивитися', 'спускати'],
		['сердега', 'poor thing, poor fellow', 'бідолаха, той, кого шкода'],
		['став', 'stood up (on his hind legs)', 'підвівся (на задні лапи)', 'стати'],
		['хрр-хрр', 'the snorting sound the hare makes to frighten', 'звук, яким заєць лякає: пирхання'],
		['зо', 'from, because of: зо сміху, from laughing', 'від, через: зо сміху, від сміху'],
		['просто', 'straight, directly', 'прямо', 'просто'],
		['з', 'with (a gun); from, off (him)', 'разом із (рушницею); від (нього)', 'з']
	],
	'zimbehvire': [
		['зімбегвіре', 'Simbegwire, the girl’s name; it does not change its form', 'ім’я дівчинки, не відмінюється'],
		['аніта аніто анітою аніти', 'Anita, a woman’s name', 'жіноче ім’я'],
		['пригортаючи', 'hugging, holding close', 'коли пригортає, притискає до себе', 'пригортати'],
		['розірвану', 'torn', 'порвану, розділену на частини', 'розірвати'],
		['мамо-матусю', 'Mummy, dear Mummy: a tender way to call one’s mother', 'ніжне звертання до мами', 'матуся'],
		['вилізла', 'here: climbed up (a tree)', 'тут: піднялася вгору на дерево', 'вилізти'],
		['гості', 'в гості: on a visit, to someone’s home', 'в гості: до когось додому, з візитом', 'гість']
	]
};

/** The notes of one story, by the form as `plain()` writes it. */
export const notesOf = (slug: string): Record<string, StoryNote> =>
	Object.fromEntries((Object.hasOwn(NOTES, slug) ? NOTES[slug] : []).flatMap(([forms, en, uk, entry]) =>
		plain(forms).split(' ').map((form) => [form, entry ? { en, uk, entry } : { en, uk }])));
