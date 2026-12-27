// Which case a verb or an adjective asks of the noun after it: its
// government. дякувати asks кому? (дякую мамі), користуватися asks чим?
// (користуюся телефоном), чекати на asks на кого? на що? (чекаю на автобус).
// An English speaker cannot guess these, since "thank", "use" and "wait for"
// take no case at all, and Wiktionary notes them on only about one common
// verb in ten. So the patterns are listed here by hand, each as a whole: the
// verb with its preposition and the question its noun answers.
//
// The list is written once, in GOVERNMENT_LIST below, and read twice:
//
// - here, for the practice page (each pattern is a grammar point, points.ts,
//   practised as the prepositions are) and for the word page ("takes кому?");
// - by data/import_wiktionary.py (add_government), which finds sentences for
//   each pattern in Tatoeba and makes the rest up to twenty from the nouns
//   named here ("frames": Я дякую мамі.).
//
// A pattern whose preposition takes only one case (думати про, залежати від)
// is shown on the word page and not practised: the preposition would give the
// answer away. Patterns that are only sometimes right were left out (дзвонити
// кому?, вчитися чого?), as were verbs whose noun is usually a second object
// (давати, казати, пояснювати: дати мамі книгу), unless English has a plain
// object there and so hides the case (allow, advise, forgive: дозволяю синові).
//
// Most of [page] was added on 2026-12-24, when the page of запобігати,
// нехтувати or керувати said nothing of a case. Each verb was looked up in
// Rada_Trees (transcripts of the Verkhovna Rada with their grammar marked,
// CC BY 4.0, huggingface.co/datasets/uacorpus/Rada_Trees), a quarter of its
// files: запобігати or запобігти has a noun in the dative 194 times and in the
// genitive 22. Everyday verbs that parliament hardly says (скучати, злитися)
// rest on Wiktionary's notes and Tatoeba's sentences. A few are barely shown by
// any of the three and rest on what is commonly taught: соромитися,
// остерігатися, слухатися, милуватися, опиратися + чому?, шкодувати, страждати
// на. No sentence of a source is copied here.
// Those without a preposition could be practised too, once the dictionary has
// sentences for them (add_government).
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it.

import { nationalTranslit } from '../search/normalize.ts';

/** The cases a pattern can ask for, by the short names the point ids end in. */
export type GovernmentCase = 'gen' | 'dat' | 'acc' | 'ins' | 'loc';

export interface Pattern {
	/** The grammar point's id, and the name a learner's progress is kept under: never changed once shipped. */
	id: string;
	/** The imperfective first, then its perfective where the dictionary pairs them: дякувати, подякувати. */
	lemmas: readonly string[];
	/** The preposition, in its first spelling (у, not в), or '' for none. */
	prep: string;
	case: GovernmentCase;
	/** Whether its noun is a person (кому?), a thing (чому?) or either. */
	asks: 'who' | 'what' | 'both';
	/** What it says in English, with {} for the noun: "thank {}". "be" stands for am, is and are. */
	en: string;
	/** The nouns its made-up sentences use: names of NOUN_SETS. Empty for a pattern not practised. */
	nouns: readonly string[];
	/** A short phrase that shows it, as /learn's table prints it: дякую мамі. */
	example: string;
	/** The noun stands before the verb (Мені подобається), and the sentences made say Це подобається мамі. */
	before: boolean;
	/** The noun names what the subject is (працюю лікарем), so the sentences made have one person: я, ти, він. */
	single: boolean;
	/** Found sentences count only with one of its own nouns: грати у футбол, not грати у неділю. */
	listed: boolean;
	/** The lesson it is practised in (lessons.ts), or '' for one shown only on the word page. */
	lesson: string;
}

// One pattern a line: lemmas | preposition (- for none) | case | asks | English | nouns | example | flags.
// A line in brackets starts a lesson, in the order the lessons are met: by the
// commonest verb in each (entries.freq), a lesson to a question. [page] holds
// the patterns shown only on the word page. The nouns are sets, named with @
// and listed in NOUN_SETS below.
export const GOVERNMENT_LIST = `
[gov-na-acc]
дивитися подивитися | на | acc | both | look at {} | @views | дивлюся на море
чекати почекати | на | acc | both | wait for {} | @waited | чекаю на автобус
сподіватися | на | acc | what | hope for {} | @hopes | сподіваюся на допомогу
відповідати відповісти | на | acc | what | answer {} | @questions | відповідаю на питання
розраховувати | на | acc | both | count on {} | @people | розраховую на брата
хворіти захворіти | на | acc | what | be ill with {} | @illnesses | хворію на грип
[gov-ins]
працювати | - | ins | who | work as {} | @jobs | працюю лікарем | single
їхати поїхати | - | ins | what | go by {} | @transport | їду автобусом
займатися зайнятися | - | ins | what | do {} | @pastimes | займаюся спортом
пишатися | - | ins | both | be proud of {} | @kin | пишаюся сином
користуватися скористатися | - | ins | what | use {} | @tools | користуюся телефоном
цікавитися | - | ins | both | be interested in {} | @subjects | цікавлюся музикою
[gov-gen]
боятися | - | gen | both | be afraid of {} | @fears | боюся темряви
вимагати | - | gen | what | demand {} | @demands | вимагаю правди
потребувати | - | gen | what | need {} | @needs | потребую допомоги
дотримуватися дотриматися | - | gen | what | keep to {} | @rules | дотримуюся правил
уникати уникнути | - | gen | both | avoid {} | @troubles | уникаю конфлікту
досягати досягти | - | gen | what | reach {} | @goals | досягаю мети
[gov-dat]
подобатися сподобатися | - | dat | who | {} like it | @people | мені подобається | before
дякувати подякувати | - | dat | who | thank {} | @people | дякую мамі
вірити повірити | - | dat | who | believe {} | @people | вірю другові
писати написати | - | dat | who | write to {} | @people | пишу братові
відповідати відповісти | - | dat | who | answer {} | @people | відповідаю вчителеві
допомагати допомогти | - | dat | who | help {} | @people | допомагаю сусідові
[gov-za-acc]
дякувати подякувати | за | acc | what | say thank you for {} | @favours | дякую за допомогу
хвилюватися | за | acc | who | worry about {} | @kin | хвилююся за сина
платити заплатити | за | acc | what | pay for {} | @bought | плачу за квиток
голосувати проголосувати | за | acc | both | vote for {} | @votes | голосую за закон
[gov-u-na]
вірити повірити | у | acc | what | believe in {} | @beliefs | вірю в перемогу
грати зіграти | у | acc | what | play {} | @games | граю у футбол | listed
грати зіграти | на | loc | what | play {} | @instruments | граю на гітарі | listed
зосереджуватися зосередитися | на | loc | what | concentrate on {} | @tasks | зосереджуюся на роботі
наполягати наполягти | на | loc | what | insist on {} | @insisted | наполягаю на зустрічі
[gov-na-who]
схожий | на | acc | who | look like {} | @kin | схожий на маму
сердитися розсердитися | на | acc | who | be angry with {} | @people | серджуся на брата
скаржитися поскаржитися | на | acc | both | complain about {} | @complaints | скаржуся на шум
ображатися образитися | на | acc | who | be hurt by {} | @people | ображаюся на друга
покладатися покластися | на | acc | both | rely on {} | @people | покладаюся на друга
[gov-z-ins]
розмовляти | з | ins | who | talk to {} | @people | розмовляю з мамою
зустрічатися зустрітися | з | ins | who | meet {} | @people | зустрічаюся з другом
погоджуватися погодитися | з | ins | who | agree with {} | @people | погоджуюся з братом
сваритися посваритися | з | ins | who | quarrel with {} | @people | сварюся з сестрою
прощатися | з | ins | who | say goodbye to {} | @people | прощаюся з другом
знайомитися познайомитися | з | ins | who | get to know {} | @people | знайомлюся з сусідом
[gov-dat-more]
довіряти довірити | - | dat | who | trust {} | @people | довіряю лікареві
вдячний | - | dat | who | be grateful to {} | @people | вдячний мамі
заважати завадити | - | dat | who | disturb {} | @people | заважаю сусідові
телефонувати зателефонувати | - | dat | who | phone {} | @people | телефоную мамі
радіти зрадіти | - | dat | both | be happy about {} | @gifts | радію подарунку
заздрити позаздрити | - | dat | who | envy {} | @people | заздрю братові
[gov-za-ins]
сумувати | за | ins | both | miss {} | @missed | сумую за домом
стежити | за | ins | both | keep an eye on {} | @watched | стежу за погодою
наглядати | за | ins | both | look after {} | @cared | наглядаю за дитиною
[page]
думати подумати | про | acc | both | think about {} | - | думаю про маму
мріяти | про | acc | both | dream of {} | - | мрію про море
піклуватися | про | acc | both | take care of {} | - | піклуюся про маму
звертатися звернутися | до | gen | who | turn to {} | - | звертаюся до лікаря
готуватися | до | gen | what | prepare for {} | - | готуюся до іспиту
звикати звикнути | до | gen | both | get used to {} | - | звикаю до міста
ставитися поставитися | до | gen | both | treat {} | - | добре ставлюся до нього
залежати | від | gen | both | depend on {} | - | залежить від погоди
відрізнятися відрізнитися | від | gen | both | differ from {} | - | відрізняється від брата
готовий | до | gen | what | be ready for {} | - | готовий до роботи
керувати | - | ins | both | manage {} | - | керую командою
володіти | - | ins | what | own {} | - | володію мовою
ризикувати ризикнути | - | ins | what | risk {} | - | ризикую життям
насолоджуватися насолодитися | - | ins | what | enjoy {} | - | насолоджуюся тишею
захоплюватися захопитися | - | ins | both | be keen on {} | - | захоплююся музикою
нехтувати знехтувати | - | ins | both | neglect {} | - | нехтую порадою
торгувати | - | ins | what | trade in {} | - | торгую овочами
пахнути | - | ins | what | smell of {} | - | пахне кавою
командувати | - | ins | both | command {} | - | командую загоном
опікуватися | - | ins | both | look after {} | - | опікуюся дітьми
жертвувати пожертвувати | - | ins | both | sacrifice {} | - | жертвую часом
жертвувати пожертвувати | - | acc | what | donate {} | - | жертвую гроші
зловживати | - | ins | what | abuse {} | - | зловживає владою
обмежуватися | - | ins | what | limit oneself to {} | - | обмежуюся порадою
супроводжуватися | - | ins | what | be accompanied by {} | - | супроводжується болем
славитися | - | ins | what | be famous for {} | - | славиться вином
хвалитися | - | ins | both | boast of {} | - | хвалюся успіхом
похвалитися | - | ins | both | boast of {} | - | похвалився успіхом
милуватися | - | ins | both | admire {} | - | милуюся морем
харчуватися | - | ins | what | live on {} | - | харчуюся овочами
гордитися | - | ins | both | be proud of {} | - | горджуся сином
вважатися | - | ins | both | be considered {} | - | вважається героєм
виявлятися виявитися | - | ins | both | turn out to be {} | - | виявився другом
ставати стати | - | ins | both | become {} | - | стаю лікарем
залишатися залишитися | - | ins | both | remain {} | - | залишаюся другом
дихати | - | ins | what | breathe {} | - | дихаю повітрям
перейматися перейнятися | - | ins | both | be concerned about {} | - | переймаюся проблемою
дорожити | - | ins | both | value {} | - | дорожу дружбою
маніпулювати | - | ins | both | manipulate {} | - | маніпулює людьми
зацікавитися | - | ins | both | become interested in {} | - | зацікавився історією
тішитися | - | ins | both | delight in {} | - | тішуся перемогою
обмінюватися | - | ins | what | exchange {} | - | обмінюємося листами
обмінятися | - | ins | what | exchange {} | - | обмінялися листами
ділитися | - | ins | what | share {} | - | ділюся новиною
поділитися | - | ins | what | share {} | - | поділився новиною
ділитися | на | acc | what | be divided into {} | - | ділиться на частини
поділитися | на | acc | what | be divided into {} | - | поділився на частини
махати махнути | - | ins | what | wave {} | - | махаю рукою
оволодівати оволодіти | - | ins | what | master {} | - | оволодіваю мовою
завідувати | - | ins | what | be in charge of {} | - | завідую кафедрою
розпоряджатися розпорядитися | - | ins | what | manage {} | - | розпоряджаюся грошима
прикидатися прикинутися | - | ins | both | pretend to be {} | - | прикидаюся хворим
закінчуватися закінчитися | - | ins | what | end in {} | - | закінчується перемогою
бажати побажати | - | gen | what | wish {} | - | бажаю успіху
прагнути | - | gen | what | strive for {} | - | прагну миру
стосуватися | - | gen | both | concern {} | - | стосується роботи
торкатися торкнутися | - | gen | both | touch {} | - | торкаюся руки
позбуватися позбутися | - | gen | both | get rid of {} | - | позбуваюся боргу
зазнавати зазнати | - | gen | what | suffer {} | - | зазнаю поразки
набувати набути | - | gen | what | acquire {} | - | набуваю досвіду
завдавати завдати | - | gen | what | cause {} | - | завдаю шкоди
соромитися | - | gen | both | be ashamed of {} | - | соромлюся помилки
остерігатися | - | gen | both | beware of {} | - | остерігаюся собаки
домагатися домогтися | - | gen | what | seek {} | - | домагаюся правди
добиватися добитися | - | gen | what | strive for {} | - | добиваюся успіху
досягнути | - | gen | what | reach {} | - | досягнув мети
бракувати | - | gen | both | be short of {} | - | бракує часу
вистачати вистачити | - | gen | both | have enough {} | - | вистачає часу
дочекатися | - | gen | both | wait until {} comes | - | дочекався весни
триматися | - | gen | what | keep to {} | - | тримаюся правила
слухатися | - | gen | both | obey {} | - | слухаюся мами
очікувати | - | gen | both | expect {} | - | очікую відповіді
запобігати запобігти | - | dat | what | prevent {} | - | запобігаю пожежі
шкодити | - | dat | both | harm {} | - | шкодить здоров'ю
зашкодити | - | dat | both | harm {} | - | зашкодив здоров'ю
загрожувати | - | dat | both | threaten {} | - | загрожує місту
погрожувати | - | dat | who | threaten {} | - | погрожує сусідові
належати | - | dat | both | belong to {} | - | належить братові
сприяти | - | dat | what | promote {} | - | сприяє розвитку
протистояти | - | dat | both | withstand {} | - | протистою ворогові
протидіяти | - | dat | what | counteract {} | - | протидію злочинності
служити | - | dat | both | serve {} | - | служу народові
радити | - | dat | who | advise {} | - | раджу другові
порадити | - | dat | who | advise {} | - | порадив другові
співчувати | - | dat | who | sympathise with {} | - | співчуваю сусідові
дозволяти дозволити | - | dat | who | allow {} | - | дозволяю синові
забороняти заборонити | - | dat | who | forbid {} | - | забороняю синові
наказувати наказати | - | dat | who | order {} | - | наказую солдатові
набридати набриднути | - | dat | who | annoy {} | - | набридає мамі
пасувати | - | dat | who | suit {} | - | пасує мамі
пасувати | до | gen | what | go with {} | - | пасує до сукні
личити | - | dat | who | suit {} | - | личить мамі
лестити | - | dat | who | flatter {} | - | лестить учителеві
мститися помститися | - | dat | who | take revenge on {} | - | мщуся ворогові
поступатися поступитися | - | dat | both | give way to {} | - | поступаюся сестрі
аплодувати | - | dat | both | applaud {} | - | аплодую артистові
передувати | - | dat | what | precede {} | - | передує зустрічі
перешкоджати перешкодити | - | dat | both | hinder {} | - | перешкоджає роботі
суперечити | - | dat | both | contradict {} | - | суперечить закону
дивуватися здивуватися | - | dat | both | be surprised at {} | - | дивуюся новині
піддаватися піддатися | - | dat | what | give in to {} | - | піддаюся спокусі
підкорятися підкоритися | - | dat | both | submit to {} | - | підкоряюся наказу
підлягати | - | dat | what | be subject to {} | - | підлягає оплаті
молитися помолитися | - | dat | who | pray to {} | - | молюся Богові
усміхатися усміхнутися | - | dat | who | smile at {} | - | усміхаюся мамі
посміхатися посміхнутися | - | dat | who | smile at {} | - | посміхаюся мамі
пробачати пробачити | - | dat | who | forgive {} | - | пробачаю другові
прощати простити | - | dat | who | forgive {} | - | прощаю другові
вибачати вибачити | - | dat | who | forgive {} | - | вибачаю другові
віддячити | - | dat | who | repay {} | - | віддячив лікареві
відмовляти відмовити | - | dat | who | refuse {} | - | відмовляю сусідові
нагадувати нагадати | - | dat | who | remind {} | - | нагадую братові
нагадувати | - | acc | both | resemble {} | - | нагадує казку
опиратися | - | dat | both | resist {} | - | опираюся тиску
брехати збрехати | - | dat | who | lie to {} | - | брешу братові
слухати | - | acc | both | listen to {} | - | слухаю музику
послухати | - | acc | both | listen to {} | - | послухав музику
шукати | - | acc | both | look for {} | - | шукаю роботу
дивитися подивитися | - | acc | what | watch {} | - | дивлюся фільм
страждати | від | gen | what | suffer from {} | - | страждаю від болю
страждати | на | acc | what | suffer from {} | - | страждає на безсоння
відмовлятися відмовитися | від | gen | both | give up {} | - | відмовляюся від цукру
ховатися сховатися | від | gen | both | hide from {} | - | ховаюся від дощу
тікати | від | gen | both | run away from {} | - | тікаю від собаки
втікати втекти | від | gen | both | run away from {} | - | втікаю від собаки
утримуватися утриматися | від | gen | what | refrain from {} | - | утримуюся від коментарів
постраждати | від | gen | what | suffer from {} | - | постраждав від повені
доторкатися доторкнутися | до | gen | both | touch {} | - | доторкаюся до стіни
належати | до | gen | both | be part of {} | - | належить до групи
приєднуватися приєднатися | до | gen | both | join {} | - | приєднуюся до групи
наближатися наблизитися | до | gen | both | come near {} | - | наближаюся до міста
підходити підійти | до | gen | both | come up to {} | - | підходжу до вікна
вітати привітати | з | ins | what | congratulate on {} | - | вітаю зі святом
боротися | з | ins | both | fight {} | - | борюся з хворобою
воювати | з | ins | who | be at war with {} | - | воюю з ворогом
одружуватися одружитися | з | ins | who | marry {} | - | одружуюся з подругою
розлучатися розлучитися | з | ins | both | part from {} | - | розлучаюся з другом
домовлятися домовитися | з | ins | who | come to an agreement with {} | - | домовляюся з сусідом
спілкуватися | з | ins | who | talk with {} | - | спілкуюся з друзями
дружити | з | ins | who | be friends with {} | - | дружу з сусідом
співпрацювати | з | ins | both | work together with {} | - | співпрацюю з колегою
змагатися | з | ins | who | compete with {} | - | змагаюся з другом
миритися | з | ins | both | make peace with {} | - | мирюся з братом
помиритися | з | ins | both | make peace with {} | - | помирився з братом
справлятися справитися | з | ins | both | cope with {} | - | справляюся з роботою
впоратися | з | ins | both | cope with {} | - | впорався з роботою
стикатися зіткнутися | з | ins | both | run into {} | - | стикаюся з проблемою
сперечатися посперечатися | з | ins | who | argue with {} | - | сперечаюся з братом
попрощатися | з | ins | who | say goodbye to {} | - | попрощався з другом
говорити | з | ins | who | speak to {} | - | говорю з братом
поговорити | з | ins | who | have a talk with {} | - | поговорю з братом
вітатися привітатися | з | ins | who | say hello to {} | - | вітаюся з сусідом
битися | з | ins | who | fight with {} | - | б'юся з братом
зв'язатися | з | ins | who | get in touch with {} | - | зв'язався з лікарем
знущатися | з | gen | both | bully {} | - | знущається з брата
сміятися | з | gen | both | laugh at {} | - | сміюся з жарту
складатися | з | gen | both | consist of {} | - | складається з частин
жартувати пожартувати | з | gen | both | make fun of {} | - | жартую з брата
слідкувати | за | ins | both | keep an eye on {} | - | слідкую за новинами
доглядати | - | acc | both | look after {} | - | доглядаю бабусю
доглядати | за | ins | both | look after {} | - | доглядаю за бабусею
скучати | за | ins | both | miss {} | - | скучаю за домом
спостерігати | - | acc | what | observe {} | - | спостерігаю зміни
спостерігати | за | ins | both | watch {} | - | спостерігаю за птахами
гнатися | за | ins | both | chase {} | - | женуся за автобусом
нудьгувати | за | ins | both | miss {} | - | нудьгую за домом
триматися | за | acc | both | hold on to {} | - | тримаюся за руку
боротися | за | acc | both | fight for {} | - | борюся за свободу
братися | за | acc | what | get down to {} | - | беруся за роботу
братися | до | gen | what | get down to {} | - | беруся до роботи
взятися | за | acc | what | get down to {} | - | взявся за роботу
взятися | до | gen | what | get down to {} | - | взявся до роботи
заступатися заступитися | за | acc | both | stand up for {} | - | заступаюся за брата
відповідати | за | acc | both | be responsible for {} | - | відповідаю за безпеку
відповідати | - | dat | what | correspond to {} | - | відповідає вимогам
переживати | - | acc | what | go through {} | - | переживаю кризу
очікувати | на | acc | both | wait for {} | - | очікую на відповідь
впливати вплинути | на | acc | both | affect {} | - | впливає на здоров'я
заслуговувати | на | acc | what | deserve {} | - | заслуговую на повагу
реагувати відреагувати | на | acc | both | react to {} | - | реагую на шум
нападати напасти | на | acc | both | attack {} | - | нападає на місто
полювати | на | acc | both | hunt {} | - | полюю на качок
перетворюватися перетворитися | на | acc | both | turn into {} | - | перетворюється на лід
погоджуватися погодитися | на | acc | what | agree to {} | - | погоджуюся на зустріч
зважати | на | acc | both | take {} into account | - | зважаю на погоду
тиснути | на | acc | both | press {} | - | тисну на кнопку
спиратися | на | acc | both | lean on {} | - | спираюся на стіну
опиратися | на | acc | both | lean on {} | - | опираюся на стіну
претендувати | на | acc | what | lay claim to {} | - | претендую на посаду
натякати | на | acc | both | hint at {} | - | натякаю на проблему
злитися розізлитися | на | acc | who | be angry with {} | - | злюся на брата
запізнюватися запізнитися | на | acc | what | be late for {} | - | запізнююся на урок
натрапляти натрапити | на | acc | both | come across {} | - | натрапив на помилку
кричати | на | acc | who | shout at {} | - | кричу на собаку
надіятися | на | acc | both | hope for {} | - | надіюся на допомогу
працювати | над | ins | what | work on {} | - | працюю над текстом
замислюватися замислитися | над | ins | what | think over {} | - | замислююся над питанням
задуматися | над | ins | what | think over {} | - | задумався над питанням
знущатися | над | ins | both | bully {} | - | знущається над братом
вибачатися вибачитися | перед | ins | who | apologise to {} | - | вибачився перед сестрою
вибачатися вибачитися | за | acc | what | apologise for {} | - | вибачився за спізнення
домовлятися домовитися | про | acc | what | arrange {} | - | домовляюся про зустріч
шкодувати пошкодувати | про | acc | what | regret {} | - | шкодую про помилку
шкодувати | за | ins | both | regret {} | - | шкодую за минулим
дбати подбати | про | acc | both | take care of {} | - | дбаю про здоров'я
турбуватися | про | acc | both | care about {} | - | турбуюся про маму
забувати забути | - | acc | both | forget {} | - | забув ключі
забувати забути | про | acc | both | forget about {} | - | забуваю про час
дізнаватися дізнатися | про | acc | both | find out about {} | - | дізнаюся про новину
попереджати попередити | про | acc | what | warn about {} | - | попереджаю про небезпеку
йтися | про | acc | both | be about {} | - | йдеться про гроші
розповідати розповісти | про | acc | both | tell about {} | - | розповідаю про сестру
згадувати згадати | - | acc | both | recall {} | - | згадую літо
згадувати згадати | про | acc | both | mention {} | - | згадую про зустріч
говорити | про | acc | both | speak about {} | - | говорю про роботу
закохуватися закохатися | у | acc | both | fall in love with {} | - | закохуюся в місто
стріляти | у | acc | both | shoot at {} | - | стріляю в мішень
сумніватися | у | loc | both | doubt {} | - | сумніваюся в успіху
переконуватися переконатися | у | loc | what | make sure of {} | - | переконуюся в цьому
розбиратися розібратися | у | loc | what | know about {} | - | розбираюся в музиці
розбиратися розібратися | з | ins | both | deal with {} | - | розбираюся з проблемою
зізнаватися зізнатися | у | loc | what | confess {} | - | зізнаюся в помилці
полягати | у | loc | what | lie in {} | - | полягає в цьому
`;

// The nouns of the made-up sentences, with the English each is said with. A
// noun named in the plural (шахи) has no singular in use.
export const NOUN_SETS = `
@people = мама: my mother, тато: my father, брат: my brother, сестра: my sister, друг: my friend,
  подруга: my friend, лікар: the doctor, учитель: the teacher, сусід: the neighbour, бабуся: my grandmother,
  дідусь: my grandfather, син: my son, дочка: my daughter, колега: my colleague
@kin = мама: my mother, тато: my father, брат: my brother, сестра: my sister, син: my son, дочка: my daughter,
  бабуся: my grandmother, дідусь: my grandfather
@views = море: the sea, небо: the sky, гора: the mountain, картина: the picture, сонце: the sun,
  місто: the town, годинник: the clock, дорога: the road, мама: my mother, річка: the river
@waited = автобус: the bus, потяг: the train, відповідь: an answer, лист: a letter, мама: my mother,
  друг: my friend, сестра: my sister, лікар: the doctor, весна: spring, трамвай: the tram
@hopes = допомога: help, перемога: victory, успіх: success, мир: peace, підтримка: support,
  відповідь: an answer, диво: a miracle, удача: luck
@questions = питання: the question, запитання: the question, лист: the letter, повідомлення: the message,
  дзвінок: the call, запит: the request
@illnesses = грип: flu, ангіна: tonsillitis, діабет: diabetes, пневмонія: pneumonia, бронхіт: bronchitis
@jobs = лікар: a doctor, учитель: a teacher, інженер: an engineer, водій: a driver, кухар: a cook,
  журналіст: a journalist, програміст: a programmer, перекладач: a translator, офіціант: a waiter,
  бухгалтер: an accountant
@transport = автобус: bus, потяг: train, поїзд: train, трамвай: tram, тролейбус: trolleybus, машина: car
@pastimes = спорт: sport, музика: music, йога: yoga, плавання: swimming, бокс: boxing, теніс: tennis,
  бізнес: business, танці: dancing
@tools = телефон: the phone, комп'ютер: the computer, словник: a dictionary, ліфт: the lift, карта: the map,
  інтернет: the internet, ніж: a knife, ключ: a key, калькулятор: a calculator
@subjects = музика: music, історія: history, спорт: sport, політика: politics, мистецтво: art, наука: science,
  література: literature, мода: fashion, архітектура: architecture
@fears = темрява: the dark, висота: heights, гроза: the storm, блискавка: lightning, собака: the dog,
  самотність: loneliness, смерть: death, війна: war
@demands = правда: the truth, справедливість: justice, відповідь: an answer, пояснення: an explanation,
  повага: respect, увага: attention, тиша: silence
@needs = допомога: help, порада: advice, відпочинок: rest, підтримка: support, увага: attention, час: time,
  лікування: treatment, гроші: money
@rules = правило: the rule, закон: the law, дієта: a diet, план: the plan, порада: the advice,
  традиція: tradition, розклад: the timetable
@troubles = конфлікт: conflict, помилка: a mistake, ризик: risk, сусід: the neighbour, розмова: the conversation,
  суперечка: an argument, спека: the heat
@goals = мета: the goal, успіх: success, результат: a result, вершина: the summit, мир: peace, згода: agreement,
  перемога: victory
@favours = допомога: the help, подарунок: the present, порада: the advice, увага: your attention,
  вечеря: dinner, підтримка: the support, запрошення: the invitation, квіти: the flowers
@bought = квиток: the ticket, кава: the coffee, обід: lunch, квартира: the flat, світло: electricity,
  вода: water, газ: gas, навчання: tuition
@votes = кандидат: the candidate, закон: the law, план: the plan, партія: the party, президент: the president,
  зміни: change
@beliefs = любов: love, перемога: victory, успіх: success, доля: fate, справедливість: justice,
  дружба: friendship
@games = футбол: football, теніс: tennis, шахи: chess, карти: cards, хокей: hockey, баскетбол: basketball,
  волейбол: volleyball, гольф: golf
@instruments = гітара: the guitar, скрипка: the violin, барабан: the drum, флейта: the flute,
  бандура: the bandura, труба: the trumpet, віолончель: the cello, акордеон: the accordion,
  саксофон: the saxophone, арфа: the harp
@tasks = робота: my work, навчання: my studies, мета: the goal, завдання: the task, проблема: the problem,
  розмова: the conversation, текст: the text
@insisted = зустріч: a meeting, відповідь: an answer, пояснення: an explanation, перевірка: a check,
  правда: the truth, лікування: treatment
@complaints = шум: the noise, погода: the weather, сусід: the neighbour, біль: pain, холод: the cold,
  спека: the heat, лікар: the doctor
@gifts = подарунок: the present, весна: spring, сонце: the sun, сніг: the snow, перемога: the victory,
  новина: the news, зустріч: the meeting
@missed = мама: my mother, дім: home, брат: my brother, друг: my friend, сестра: my sister, море: the sea,
  літо: summer, село: the village, батьківщина: my homeland
@watched = дитина: the child, погода: the weather, новини: the news, здоров'я: my health, час: the time,
  політика: politics, дорога: the road
@cared = дитина: the child, будинок: the house, собака: the dog, сад: the garden, брат: my brother, кіт: the cat,
  порядок: order
`;

/** Whose it is by who does it, where the Ukrainian leaves it unsaid. */
const OWNER: Readonly<Record<string, string>> = { ти: 'your', ви: 'your', ми: 'our', він: 'his', вона: 'her', вони: 'their' };

/**
 * The English of a made-up sentence, with the mother of whoever it is about.
 * The nouns above are put in as they stand, "my mother", so that Вони
 * сваряться з татом read "They quarrel with my father"; without мій in it, it is
 * their own. Mended as it is read, so that the dictionary need not be loaded anew.
 */
export function ownersEnglish(uk: string, en: string): string {
	const owner = OWNER[uk.split(' ')[0].toLocaleLowerCase('uk')];
	if (!owner || /(^|[^а-яіїєґ])м(ій|о(я|є|ї|го|му|єму|єю|їм|їх|їми|ю|єї|їй))(?![а-яіїєґ])/i.test(uk)) return en;
	return en.replace(/\bmy\b/g, owner);
}

/**
 * Other verbs with the same spelling, by how their first meaning begins: ті́кати
 * is what a clock does, and займа́тися can be to catch fire. A stress mark tells
 * some pairs apart and not others, a meaning all of them. A test goes through
 * every spelling with two entries.
 */
export const OTHER_WORDS: Readonly<Record<string, readonly string[]>> = {
	чекати: ['to check'],
	займатися: ['to catch fire'],
	зайнятися: ['to catch fire'],
	повірити: ['to confide'],
	схожий: ['germinable'],
	погодитися: ['to be reconciled'],
	пахнути: ['to blow'],
	прикидатися: ['to appear'],
	прикинутися: ['to appear'],
	позбуватися: ['to come true'],
	набувати: ['to shoe'],
	набути: ['to shoe'],
	бракувати: ['to consider defective'],
	належати: ['to make (a body part) numb'],
	наказати: ['to say a lot'],
	передувати: ['to blow'],
	тікати: ['to tick'],
	втікати: ['to flow in'],
	утримуватися: ['to sustain oneself'],
	впливати: ['to swim in'],
	нападати: ['to fall (in some quantity)'],
	напасти: ['to graze'],
	злитися: ['to flow together'],
	полягати: ['to bend flat', 'to lie down']
};

/** The questions of each case: who (a person) and what (a thing), as Ukrainian schools teach them. */
const QUESTIONS: Record<GovernmentCase, readonly [who: string, what: string]> = {
	gen: ['кого', 'чого'],
	dat: ['кому', 'чому'],
	acc: ['кого', 'що'],
	ins: ['ким', 'чим'],
	loc: ['кому', 'чому']
};

/** The full name of each case, as the grammar terms and the case pages have it (grammar.ts). */
export const CASE_NAMES = {
	gen: 'genitive', dat: 'dative', acc: 'accusative', ins: 'instrumental', loc: 'locative'
} as const satisfies Record<GovernmentCase, string>;

/** The prepositions after which the noun could be in either of two cases, so practice can ask which. */
const TWO_CASES = new Set(['на', 'у', 'з', 'за', 'під']);

function parse(): Pattern[] {
	const out: Pattern[] = [];
	let lesson = '';
	for (const raw of GOVERNMENT_LIST.split('\n')) {
		const line = raw.trim();
		if (!line) continue;
		if (line.startsWith('[')) {
			lesson = line.slice(1, -1);
			continue;
		}
		const [lemmas, prep, kase, asks, en, nouns, example, flags = ''] = line.split('|').map((part) => part.trim());
		const words = lemmas.split(' ');
		const p = prep === '-' ? '' : prep;
		// відповідати + чому? (correspond to) beside відповідати + кому? (answer),
		// whose id was there first and keeps a learner's progress
		const id = [nationalTranslit(words[0]), ...(p ? [nationalTranslit(p)] : []), kase].join('-');
		out.push({
			id: out.some((pattern) => pattern.id === id) ? `${id}-${asks}` : id,
			lemmas: words,
			prep: p,
			case: kase as GovernmentCase,
			asks: asks as Pattern['asks'],
			en,
			nouns: nouns === '-' ? [] : nouns.split(' ').map((name) => name.slice(1)),
			example,
			before: flags.split(' ').includes('before'),
			single: flags.split(' ').includes('single'),
			listed: flags.split(' ').includes('listed'),
			lesson: lesson === 'page' ? '' : lesson
		});
	}
	return out;
}

/** Every pattern, practised or not, in the order of the list. */
export const GOVERNMENT: readonly Pattern[] = parse();

/** The patterns practised on /practice, in the order of their lessons. */
export const PRACTISED: readonly Pattern[] = GOVERNMENT.filter((pattern) => pattern.lesson);

/** The lessons of the practised patterns, in order: id and its patterns' ids. */
export const GOVERNMENT_LESSONS: readonly { id: string; points: readonly string[] }[] = [
	...new Set(PRACTISED.map((pattern) => pattern.lesson))
].map((id) => ({ id, points: PRACTISED.filter((pattern) => pattern.lesson === id).map((pattern) => pattern.id) }));

/** Whether a pattern can be practised: its preposition, if any, takes more than one case. */
export const isPractisable = (pattern: Pattern): boolean => !pattern.prep || TWO_CASES.has(pattern.prep);

/**
 * The question the noun answers, with the preposition: кому?, на кого? на що?
 * Made from the case, the preposition and `asks`, so no Ukrainian is written by hand.
 */
export function askOf(pattern: Pattern): string {
	const [who, what] = QUESTIONS[pattern.case];
	const words = pattern.asks === 'who' ? [who] : pattern.asks === 'what' ? [what] : [who, what];
	const prep = pattern.prep === 'у' ? 'у' : pattern.prep;
	return words.map((word) => `${prep ? prep + ' ' : ''}${word}?`).join(' ');
}

/** What comes before the question: the verb, with its preposition (чекати на), as the rule card prints it. */
export const cueOfPattern = (pattern: Pattern): string => pattern.lemmas[0];

/** What it says in English, the noun as "someone" or "something": to thank someone. */
export function meaningOf(pattern: Pattern): string {
	const noun = pattern.asks === 'who' ? 'someone' : pattern.asks === 'what' ? 'something' : 'someone or something';
	const said = pattern.en.replace('{}', noun);
	return pattern.before ? said.replace(' like it', ' likes it') : `to ${said}`;
}

const BY_ID = new Map(GOVERNMENT.map((pattern) => [pattern.id, pattern]));

export const patternOf = (id: string): Pattern | undefined => BY_ID.get(id);

/** Whether a point's id is a government pattern's. */
export const isGovernmentPoint = (id: string): boolean => BY_ID.has(id);

/**
 * The patterns a word takes part in, by its dictionary form, either aspect:
 * подякувати finds дякувати + кому? and дякувати за + що? With an entry's
 * first meaning, another verb of the same spelling finds none.
 */
export function governmentOf(word: string, gloss = ''): Pattern[] {
	if (OTHER_WORDS[word]?.some((start) => gloss.startsWith(start))) return [];
	return GOVERNMENT.filter((pattern) => pattern.lemmas.includes(word));
}

/**
 * у or в, з, із or зі, as the sounds around it ask: в between vowels (граю в
 * теніс), у between consonants and before в or ф (граємо у футбол); зі before
 * з, с, ш, ж, ч, щ and a consonant (зі школи), із between two such sounds,
 * else з. The same rule is in data/import_wiktionary.py, which makes the
 * sentences; a test checks them against this.
 */
export function euphonic(before: string, prep: string, after: string): string {
	const vowel = (ch: string) => 'аеєиіїоуюя'.includes(ch);
	const end = [...before.toLowerCase()].at(-1) ?? '';
	const [first = '', second = ''] = [...after.toLowerCase()];
	if (prep === 'у' || prep === 'в') {
		if ('вф'.includes(first) || second === 'в') return 'у';
		if (!vowel(end) && !vowel(first)) return 'у';
		return 'в';
	}
	if (prep === 'з' || prep === 'із' || prep === 'зі') {
		const hiss = (ch: string) => 'зсцчшжщ'.includes(ch);
		if (hiss(first) && second && !vowel(second)) return 'зі';
		if (hiss(first) || (!vowel(end) && !vowel(first))) return 'із';
		return 'з';
	}
	return prep;
}
