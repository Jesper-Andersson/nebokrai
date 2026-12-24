// Longer sentences for the verbs' patterns (government.ts), asked once a rule
// is known (askLong, round.ts).
//
// On 2026-12-24 half of the sentences for these patterns had four words or
// fewer (Я дякую мамі.), and one in twenty-five had eight. A learner who had held a
// rule for months was still asked it in the sentences of the first day. The
// rules after a preposition have some 800 sentences of eight words or more
// among those from Tatoeba, and those are used; most patterns had none, or one
// or two, so these were written: eight words or more, four to a pattern.
//
// In many of them something stands between the verb and its noun (Подякуй від
// мене сусідові), or the noun comes first, as it does in real sentences and
// never in the short ones.
//
// What the research supports (looked up 2026-12-24): in an experiment with a
// made-up language, learners did better with simple rules before complex ones
// (Antoniou, Ettlinger and Wong 2016, https://doi.org/10.1371/journal.pone.0158812;
// its abstract read, not the whole). No study was found of how long practice
// sentences should be. That longer ones wait until a rule is known, and that
// they are then half of its sentences, are guesses.
//
// Nebokrai has no native speaker to ask, so separate agents checked them.
//
// Nothing here imports from Svelte or reads the database, so `npm test` runs
// it. Only the server reads this file: the browser is sent the sentences drawn.

/** The fewest words in a sentence counted as long: twice what half of the patterns' own have. */
export const LONG = 8;

/** The verb in { } and the noun its pattern asks for in [ ]; the English; and the noun's dictionary form. */
export type LongRow = readonly [uk: string, en: string, word: string];

export interface LongSentence {
	uk: string;
	en: string;
	word: string;
	/** The noun as it stands in `uk`, and where. */
	form: string;
	start: number;
	cue_start: number;
	cue_length: number;
}

const ROWS: Readonly<Record<string, readonly LongRow[]>> = {
	'dyvytysia-na-acc': [
		['Діти довго стояли біля вікна й {дивилися} на [річку].', 'The children stood by the window for a long time and looked at the river.', 'річка'],
		['Не {дивися} так часто на [годинник], ми ще встигнемо.', 'Don’t look at the clock so often, we’ll still make it.', 'годинник'],
		['Коли бабуся {дивиться} на цю [картину], вона згадує молодість.', 'When Grandma looks at this picture, she remembers her youth.', 'картина'],
		['Ми сіли на березі й мовчки {дивилися} на [воду].', 'We sat down on the bank and looked at the water in silence.', 'вода']
	],
	'chekaty-na-acc': [
		['Ми вже пів години {чекаємо} на [сестру] біля театру.', 'We have been waiting for my sister outside the theatre for half an hour.', 'сестра'],
		['Вона щодня {чекала} на [відповідь], але ніхто не писав.', 'She waited for an answer every day, but nobody wrote.', 'відповідь'],
		['Потяг запізнювався, і ми довго стояли на пероні й {чекали} на [бабусю].', 'The train was late, and we stood on the platform for a long time waiting for Grandma.', 'бабуся'],
		['Після такої довгої зими всі {чекають} на [весну].', 'After such a long winter everyone is waiting for spring.', 'весна']
	],
	'spodivatysia-na-acc': [
		['Команда грала добре й до кінця {сподівалася} на [перемогу].', 'The team played well and hoped for victory until the very end.', 'перемога'],
		['Коли стало важко, вона {сподівалася} лише на [допомогу] друзів.', 'When things got hard, she hoped only for her friends’ help.', 'допомога'],
		['Лікарі зробили все, а тепер ми {сподіваємося} на [диво].', 'The doctors have done everything, and now we are hoping for a miracle.', 'диво'],
		['Він багато працював і тому {сподівався} на [підтримку] директора.', 'He worked hard and so he hoped for the director’s support.', 'підтримка']
	],
	'vidpovidaty-na-acc': [
		['Учень довго думав, але так і не {відповів} на [запитання].', 'The pupil thought for a long time but never answered the question.', 'запитання'],
		['Вибач, що я так пізно {відповідаю} на твою [записку].', 'Sorry that I’m answering your note so late.', 'записка'],
		['Директор обіцяв до п’ятниці {відповісти} на нашу [скаргу].', 'The director promised to answer our complaint by Friday.', 'скарга'],
		['Чому ти досі не {відповів} на моє вчорашнє [повідомлення]?', 'Why haven’t you answered the message I sent you yesterday?', 'повідомлення']
	],
	'rozrakhovuvaty-na-acc': [
		['Якщо треба буде перевезти меблі, {розраховуй} на мого [брата].', 'If you need to move the furniture, count on my brother.', 'брат'],
		['Вона знала, що завжди може {розраховувати} на [подругу].', 'She knew that she could always count on her friend.', 'подруга'],
		['Ми не {розраховували} на таку [погоду] й не взяли парасольок.', 'We hadn’t counted on such weather and didn’t take umbrellas.', 'погода'],
		['На [допомогу] сусідів він не {розраховував}, тому все зробив сам.', 'He wasn’t counting on the neighbours’ help, so he did everything himself.', 'допомога']
	],
	'khvority-na-acc': [
		['Моя колега вже другий тиждень {хворіє} на [ангіну].', 'My colleague has been ill with tonsillitis for over a week.', 'ангіна'],
		['Щозими хтось із наших дітей {хворіє} на [застуду].', 'Every winter one of our children comes down with a cold.', 'застуда'],
		['Дідусь двічі {хворів} на [пневмонію], але щоразу одужував.', 'Grandad was ill with pneumonia twice, but he got well each time.', 'пневмонія'],
		['Мій дядько {захворів} на [малярію], коли працював у Кенії.', 'My uncle fell ill with malaria when he was working in Kenya.', 'малярія']
	],
	'pratsiuvaty-ins': [
		['Після університету вона три роки {працювала} [вчителькою] в селі.', 'After university she worked as a teacher in a village for three years.', 'вчителька'],
		['Мій дідусь майже сорок років {працював} [водієм] автобуса.', 'My grandfather worked as a bus driver for almost forty years.', 'водій'],
		['Її чоловік удень навчається, а ввечері {працює} [офіціантом].', 'Her husband studies during the day and works as a waiter in the evening.', 'офіціант'],
		['Він мріяв про сцену, але все життя {працював} [інженером].', 'He dreamed of the stage but worked as an engineer all his life.', 'інженер']
	],
	'yikhaty-ins': [
		['Улітку на море ми зазвичай {їздимо} [потягом], а не машиною.', 'In summer we usually go to the seaside by train, not by car.', 'потяг'],
		['Якщо йде сніг, я {їду} на роботу [автобусом].', 'If it’s snowing, I go to work by bus.', 'автобус'],
		['До центру міста краще {їхати} [трамваєм], бо там затори.', 'It’s better to go to the city centre by tram, because there are traffic jams there.', 'трамвай'],
		['Вони вирішили {поїхати} до бабусі [машиною] рано-вранці в суботу.', 'They decided to go to Grandma’s by car early on Saturday morning.', 'машина']
	],
	'zaimatysia-ins': [
		['Моя сестра з дитинства {займається} [музикою] і добре співає.', 'My sister has done music since childhood and sings well.', 'музика'],
		['Лікар порадив татові більше гуляти й {зайнятися} [плаванням].', 'The doctor advised Dad to walk more and take up swimming.', 'плавання'],
		['Після роботи вона двічі на тиждень {займається} [йогою].', 'She does yoga twice a week after work.', 'йога'],
		['Поки діти були малі, він не мав часу {займатися} [спортом].', 'While the children were small, he had no time to do sport.', 'спорт']
	],
	'pyshatysia-ins': [
		['Батьки ніколи не казали, як сильно вони {пишаються} [сином].', 'His parents never said how proud they were of their son.', 'син'],
		['Уся школа {пишалася} [командою], хоч вона й не виграла.', 'The whole school was proud of the team, even though it didn’t win.', 'команда'],
		['Бабуся дуже {пишається} своєю [онукою], яка стала лікаркою.', 'Grandma is very proud of her granddaughter, who has become a doctor.', 'онука'],
		['Він сам збудував цей дім і дуже {пишається} своєю [роботою].', 'He built this house himself and is very proud of his work.', 'робота']
	],
	'korystuvatysia-ins': [
		['Моя бабуся навчилася {користуватися} [телефоном] лише минулого року.', 'My grandmother learned to use a phone only last year.', 'телефон'],
		['Під час іспиту не можна {користуватися} ні книжкою, ні [словником].', 'During the exam you may use neither a book nor a dictionary.', 'словник'],
		['Якщо в будинку пожежа, у жодному разі не {користуйтеся} [ліфтом].', 'If there is a fire in the building, on no account use the lift.', 'ліфт'],
		['Ми заблукали в горах, бо ніхто не вмів {користуватися} [картою].', 'We got lost in the mountains because nobody knew how to use a map.', 'карта']
	],
	'tsikavytysia-ins': [
		['Мій син змалку {цікавиться} [наукою] і читає про космос.', 'My son has been interested in science since he was little and reads about space.', 'наука'],
		['Раніше вона зовсім не {цікавилася} [політикою], а тепер дивиться новини.', 'She used not to be interested in politics at all, but now she watches the news.', 'політика'],
		['Туристи, які {цікавляться} [історією], часто приїжджають до нашого міста.', 'Tourists who are interested in history often come to our town.', 'історія'],
		['Якщо ти {цікавишся} [музикою], ходімо зі мною на концерт.', 'If you’re interested in music, come to the concert with me.', 'музика']
	],
	'boiatysia-gen': [
		['Моя молодша сестра досі {боїться} [темряви] й спить зі світлом.', 'My younger sister is still afraid of the dark and sleeps with the light on.', 'темрява'],
		['Він {боїться} [висоти], тому живе на першому поверсі.', 'He is afraid of heights, so he lives on the ground floor.', 'висота'],
		['Наш собака нікого не кусає, але дуже {боявся} вчорашньої [грози].', 'Our dog doesn’t bite anyone, but he was very afraid of yesterday’s thunderstorm.', 'гроза'],
		['Багато людей на старості {бояться} не хвороби, а [самотності].', 'In old age many people are afraid not of illness but of loneliness.', 'самотність']
	],
	'vymahaty-gen': [
		['Учителька {вимагала} від усіх учнів [тиші] під час уроку.', 'The teacher demanded silence from all the pupils during the lesson.', 'тиша'],
		['Люди вийшли на площу й {вимагали} від влади [справедливості].', 'People came out onto the square and demanded justice from the authorities.', 'справедливість'],
		['Ця робота нескладна, але {вимагає} від працівника великої [уваги].', 'This work isn’t difficult, but it demands great attention from the worker.', 'увага'],
		['Покупець двічі писав скаргу й {вимагав} від магазину [відповіді].', 'The customer wrote a complaint twice and demanded an answer from the shop.', 'відповідь']
	],
	'potrebuvaty-gen': [
		['Після операції дідусь ще довго {потребував} нашої [допомоги].', 'After the operation Grandad needed our help for a long time.', 'допомога'],
		['Маленькі діти {потребують} від батьків не грошей, а [уваги].', 'Small children need attention from their parents, not money.', 'увага'],
		['Ти багато працюєш і, мабуть, {потребуєш} [відпочинку] більше за всіх.', 'You work a lot and probably need rest more than anyone.', 'відпочинок'],
		['Коли він утратив роботу, він {потребував} [підтримки] друзів.', 'When he lost his job, he needed his friends’ support.', 'підтримка']
	],
	'dotrymuvatysia-gen': [
		['Лікар сказав, що мамі треба суворо {дотримуватися} [дієти].', 'The doctor said that Mum has to keep strictly to a diet.', 'дієта'],
		['Наша родина щороку на Різдво {дотримується} цієї давньої [традиції].', 'Our family keeps to this old tradition every year at Christmas.', 'традиція'],
		['Якби всі водії {дотримувалися} [закону], аварій було б менше.', 'If all drivers kept to the law, there would be fewer accidents.', 'закон'],
		['Поїзди тут старі, але майже завжди {дотримуються} [розкладу].', 'The trains here are old, but they almost always keep to the timetable.', 'розклад']
	],
	'unykaty-gen': [
		['Щоб {уникнути} [сварки], він мовчки вийшов з кімнати.', 'To avoid a quarrel, he left the room without a word.', 'сварка'],
		['Після того випадку вона {уникає} будь-якої [розмови] про гроші.', 'Since that incident she has avoided any conversation about money.', 'розмова'],
		['Улітку ми гуляємо лише зранку, щоб {уникнути} [спеки].', 'In summer we go for walks only in the morning, to avoid the heat.', 'спека'],
		['Якби ти слухав уважно, то {уникнув} би цієї [помилки].', 'If you had listened carefully, you would have avoided this mistake.', 'помилка']
	],
	'dosiahaty-gen': [
		['Вона багато років тренувалася й нарешті {досягла} своєї [мети].', 'She trained for many years and finally reached her goal.', 'мета'],
		['Альпіністи {досягли} [вершини] лише пізно ввечері третього дня.', 'The climbers reached the summit only late in the evening of the third day.', 'вершина'],
		['Без щоденної праці важко {досягти} справжнього [успіху] в музиці.', 'Without daily work it is hard to achieve real success in music.', 'успіх'],
		['Сторони вели переговори всю ніч, але так і не {досягли} [згоди].', 'The two sides negotiated all night but never reached an agreement.', 'згода']
	],
	'podobatysia-dat': [
		['Діти сміялися весь фільм, а [мамі] він зовсім не {сподобався}.', 'The children laughed all through the film, but Mum didn’t like it at all.', 'мама'],
		['Моїй [сестрі] дуже {подобається} квартира, яку ми дивилися вчора.', 'My sister really likes the flat we looked at yesterday.', 'сестра'],
		['[Дідусеві] не {подобається}, коли хтось сидить у його кріслі.', 'Grandad doesn’t like it when someone sits in his armchair.', 'дідусь'],
		['Думаю, що твоєму [братові] {сподобається} подарунок, який ми купили.', 'I think your brother will like the present we bought.', 'брат']
	],
	'diakuvaty-dat': [
		['Після концерту всі підійшли й {подякували} [вчительці] за вечір.', 'After the concert everyone came up and thanked the teacher for the evening.', 'вчителька'],
		['Коли побачиш батьків, {подякуй} від мене [мамі] за вечерю.', 'When you see your parents, thank your mum for dinner from me.', 'мама'],
		['Я досі {дякую} [лікареві], який урятував мені життя.', 'I still thank the doctor who saved my life.', 'лікар'],
		['Він так поспішав, що навіть не {подякував} [сусідові] за допомогу.', 'He was in such a hurry that he didn’t even thank the neighbour for his help.', 'сусід']
	],
	'viryty-dat': [
		['Після стількох обманів уже ніхто в класі не {вірить} цьому [хлопцеві].', 'After so many lies nobody in the class believes this boy any more.', 'хлопець'],
		['Не знаю чому, але я відразу {повірила} цій [жінці].', 'I don’t know why, but I believed this woman at once.', 'жінка'],
		['Мама завжди {вірила} [синові], навіть коли він помилявся.', 'Mum always believed her son, even when he was wrong.', 'син'],
		['Я не можу {повірити} [сестрі], бо вона часто жартує.', 'I can’t believe my sister, because she often jokes.', 'сестра']
	],
	'pysaty-dat': [
		['Щороку перед Різдвом ми всією родиною {пишемо} [бабусі] листа.', 'Every year before Christmas our whole family writes Grandma a letter.', 'бабуся'],
		['Якщо не зможеш прийти, обов’язково {напиши} про це [вчительці].', 'If you can’t come, be sure to write to the teacher about it.', 'вчителька'],
		['Він соромився подзвонити, тому {написав} [дівчині] довге повідомлення.', 'He was too shy to call, so he wrote the girl a long message.', 'дівчина'],
		['Коли я жив за кордоном, я часто {писав} [другові].', 'When I lived abroad, I often wrote to my friend.', 'друг']
	],
	'vidpovidaty-dat': [
		['Хлопчик почервонів і тихо {відповів} [учительці], що забув зошит.', 'The boy blushed and quietly told the teacher that he had forgotten his exercise book.', 'учителька'],
		['Чому ти не {відповідаєш} [мамі], коли вона тебе кличе?', 'Why don’t you answer your mum when she calls you?', 'мама'],
		['Вона подумала хвилину й спокійно {відповіла} [журналістові] на всі запитання.', 'She thought for a minute and calmly answered all the journalist’s questions.', 'журналіст'],
		['Я ще не {відповіла} [братові], бо не знаю, що сказати.', 'I haven’t answered my brother yet, because I don’t know what to say.', 'брат']
	],
	'dopomahaty-dat': [
		['Щосуботи хлопці {допомагають} [дідусеві] працювати в саду за будинком.', 'Every Saturday the boys help Grandad work in the garden behind the house.', 'дідусь'],
		['Будь ласка, {допоможи} [сестрі] з уроками, поки я готую.', 'Please help your sister with her homework while I’m cooking.', 'сестра'],
		['Незнайомий чоловік зупинився й {допоміг} [жінці] донести важку сумку.', 'A man she didn’t know stopped and helped the woman carry her heavy bag.', 'жінка'],
		['Ми всі разом {допомогли} [сусідові] полагодити дах після бурі.', 'All of us together helped our neighbour mend the roof after the storm.', 'сусід']
	],
	'diakuvaty-za-acc': [
		['Гості ще раз {подякували} господарям за смачну [вечерю] й пішли.', 'The guests thanked their hosts once more for the tasty dinner and left.', 'вечеря'],
		['Я хочу щиро {подякувати} вам за [підтримку] в цей складний час.', 'I want to thank you sincerely for your support at this difficult time.', 'підтримка'],
		['Вона {подякувала} лікареві за [пораду] й вийшла з кабінету.', 'She thanked the doctor for the advice and left the office.', 'порада'],
		['{Дякуємо} всім, хто сьогодні прийшов, за [увагу] й підтримку.', 'We thank everyone who came today for their attention and support.', 'увага']
	],
	'khvyliuvatysia-za-acc': [
		['Уже пізно, і мама дуже {хвилюється} за [дочку].', 'It’s late already, and Mum is very worried about her daughter.', 'дочка'],
		['Не треба так {хвилюватися} за [брата], він уже дорослий.', 'You don’t need to worry about your brother so much, he’s grown up now.', 'брат'],
		['Коли почалася гроза, ми стали {хвилюватися} за [тата].', 'When the storm began, we started to worry about Dad.', 'тато'],
		['Вона живе далеко й щодня {хвилюється} за стару [бабусю].', 'She lives far away and worries about her old grandmother every day.', 'бабуся']
	],
	'platyty-za-acc': [
		['За цю [сумку] я {заплатила} вдвічі менше, ніж за стару.', 'I paid half as much for this bag as for my old one.', 'сумка'],
		['Вони щомісяця {платять} за [квартиру] більше, ніж ми.', 'They pay more for their flat every month than we do.', 'квартира'],
		['Він забув гаманець, тож мені довелося {заплатити} за його [книжку].', 'He forgot his wallet, so I had to pay for his book.', 'книжка'],
		['Скільки ви зазвичай {платите} взимку за [воду] і світло?', 'How much do you usually pay for water and electricity in winter?', 'вода']
	],
	'holosuvaty-za-acc': [
		['На минулих виборах майже все село {голосувало} за цю [партію].', 'At the last election almost the whole village voted for this party.', 'партія'],
		['Депутати сперечалися до пізньої ночі, але все-таки {проголосували} за [програму].', 'The MPs argued late into the night but voted for the programme after all.', 'програма'],
		['Мій тато ще не вирішив, чи {голосувати} за цю [людину].', 'My dad hasn’t decided yet whether to vote for this person.', 'людина'],
		['Якщо більшість {проголосує} за [пропозицію], парк відкриють уже навесні.', 'If the majority votes for the proposal, the park will open as early as spring.', 'пропозиція']
	],
	'viryty-u-acc': [
		['Навіть у найважчі дні ці люди {вірили} в [перемогу].', 'Even on the hardest days these people believed in victory.', 'перемога'],
		['Моя бабуся {вірить} у [долю] і каже, що випадковостей немає.', 'My grandmother believes in fate and says that there are no coincidences.', 'доля'],
		['Після двох розлучень він більше не {вірить} у [любов].', 'After two divorces he no longer believes in love.', 'любов'],
		['Друг її обманув, але вона не перестала {вірити} в [дружбу].', 'A friend deceived her, but she didn’t stop believing in friendship.', 'дружба']
	],
	'hraty-u-acc': [
		['Щонеділі мій тато із сусідом {грають} у парку в [шахи].', 'Every Sunday my dad and our neighbour play chess in the park.', 'шахи'],
		['Коли йде дощ, ми сидимо вдома й {граємо} в [карти].', 'When it rains, we stay at home and play cards.', 'карта'],
		['Діти {грали} у [футбол] у дворі, доки не стемніло.', 'The children played football in the yard until it got dark.', 'футбол'],
		['Моя подруга навчилася {грати} в [теніс], коли їй було сорок.', 'My friend learned to play tennis when she was forty.', 'теніс']
	],
	'hraty-na-loc': [
		['Мій сусід щовечора {грає} на [скрипці], і це чудово.', 'My neighbour plays the violin every evening, and it’s wonderful.', 'скрипка'],
		['Поки всі співали біля багаття, Андрій {грав} на [гітарі].', 'While everyone sang by the campfire, Andrii played the guitar.', 'гітара'],
		['Вона вміє {грати} на [флейті], але соромиться виступати на сцені.', 'She can play the flute but is shy about performing on stage.', 'флейта'],
		['Старий музикант {грав} на [бандурі] й розповідав про козаків.', 'An old musician played the bandura and told stories about the Cossacks.', 'бандура']
	],
	'zoseredzhuvatysia-na-loc': [
		['Вимкни, будь ласка, телевізор, я не можу {зосередитися} на [роботі].', 'Please turn off the television, I can’t concentrate on my work.', 'робота'],
		['Цього тижня нам треба {зосередитися} лише на одній [проблемі].', 'This week we need to concentrate on just one problem.', 'проблема'],
		['У кафе було так гучно, що вона не могла {зосередитися} на [книжці].', 'It was so loud in the café that she couldn’t concentrate on her book.', 'книжка'],
		['Водій повинен {зосереджуватися} на [дорозі], а не на телефоні.', 'A driver must concentrate on the road, not on the phone.', 'дорога']
	],
	'napoliahaty-na-loc': [
		['Адвокат {наполягав} на [зустрічі] з директором уже цього тижня.', 'The lawyer insisted on a meeting with the director this very week.', 'зустріч'],
		['Лікарка {наполягає} на [операції], хоча дідусь почувається краще.', 'The doctor insists on an operation, although Grandad is feeling better.', 'операція'],
		['Батьки не довіряють школі й {наполягають} на [перевірці] їдальні.', 'The parents don’t trust the school and insist on an inspection of the canteen.', 'перевірка'],
		['Якщо ти впевнений, що маєш рацію, {наполягай} на своїй [думці].', 'If you’re sure you’re right, stand by your opinion.', 'думка']
	],
	'skhozhyi-na-acc': [
		['Усі кажуть, що моя дочка дуже {схожа} на [бабусю].', 'Everyone says that my daughter looks very much like her grandmother.', 'бабуся'],
		['Хлопчик, який стоїть біля дверей, {схожий} на твого [брата].', 'The boy standing by the door looks like your brother.', 'брат'],
		['На цій старій фотографії тато зовсім не {схожий} на [дідуся].', 'In this old photograph Dad doesn’t look like Grandad at all.', 'дідусь'],
		['Вона {схожа} на [маму], але характер у неї татів.', 'She looks like her mum, but she has her father’s character.', 'мама']
	],
	'serdytysia-na-acc': [
		['Він зрозумів, що даремно {сердився} на [сестру], і вибачився.', 'He realised that he had been angry with his sister for nothing and apologised.', 'сестра'],
		['Не {сердься} на [маму], вона просто дуже втомилася на роботі.', 'Don’t be angry with Mum, she’s just very tired from work.', 'мама'],
		['Сусідка {розсердилася} на мого [собаку], бо він уночі гавкав.', 'The neighbour got angry with my dog because he was barking at night.', 'собака'],
		['Вона цілий день {сердилася} на [подругу] й не брала слухавки.', 'She was angry with her friend all day and didn’t answer the phone.', 'подруга']
	],
	'skarzhytysia-na-acc': [
		['Мешканці будинку вже втретє {скаржаться} міській владі на [дорогу].', 'The residents of the building are complaining to the city authorities about the road for the third time.', 'дорога'],
		['Дідусь рідко {скаржиться} на [здоров’я], хоча йому майже дев’яносто.', 'Grandad rarely complains about his health, although he is almost ninety.', 'здоров’я'],
		['Туристи {скаржилися} на [погоду], але все одно гуляли містом.', 'The tourists complained about the weather but walked around the city all the same.', 'погода'],
		['Щоліта в офісі хтось обов’язково {скаржиться} на [спеку].', 'Every summer someone in the office is sure to complain about the heat.', 'спека']
	],
	'obrazhatysia-na-acc': [
		['Мій брат {образився} на [сестру], бо вона забула про його день народження.', 'My brother was upset with my sister because she had forgotten his birthday.', 'сестра'],
		['Не варто {ображатися} на [вчителя]: він хотів тобі допомогти.', 'There’s no point in being offended by the teacher; he wanted to help you.', 'вчитель'],
		['Вона так сильно {образилася} на [подругу], що перестала їй дзвонити.', 'She was so hurt by her friend that she stopped calling her.', 'подруга'],
		['Чому ти досі {ображаєшся} на [тата], якщо він уже вибачився?', 'Why are you still upset with Dad if he has already apologised?', 'тато']
	],
	'pokladatysia-na-acc': [
		['У таких важливих справах я {покладаюся} лише на свою [сестру].', 'In such important matters I rely only on my sister.', 'сестра'],
		['Не {покладайся} на [пам’ять], краще запиши адресу на папері.', 'Don’t rely on your memory; it’s better to write the address down on paper.', 'пам’ять'],
		['У горах треба {покладатися} не на удачу, а на [карту].', 'In the mountains you should rely not on luck but on a map.', 'карта'],
		['Він знає, що завжди може {покластися} на старого [друга].', 'He knows that he can always rely on his old friend.', 'друг']
	],
	'rozmovliaty-z-ins': [
		['Коли я ввійшов, мама {розмовляла} із [сусідкою] про погоду.', 'When I came in, Mum was talking to the neighbour about the weather.', 'сусідка'],
		['Учора ввечері ми довго {розмовляли} телефоном з [бабусею].', 'Yesterday evening we talked to Grandma on the phone for a long time.', 'бабуся'],
		['Мої діти {розмовляють} з [дідусем] українською, а зі мною — англійською.', 'My children speak Ukrainian with their grandfather and English with me.', 'дідусь'],
		['Не заважай, будь ласка, тато {розмовляє} з [лікарем].', 'Please don’t interrupt, Dad is talking to the doctor.', 'лікар']
	],
	'zustrichatysia-z-ins': [
		['Завтра після роботи я {зустрічаюся} біля метро з [подругою].', 'Tomorrow after work I’m meeting my friend near the metro.', 'подруга'],
		['Перед від’їздом він хотів ще раз {зустрітися} з [братом].', 'Before leaving he wanted to meet his brother once more.', 'брат'],
		['Минулого тижня батьки {зустрілися} в школі з новою [вчителькою].', 'Last week the parents met the new teacher at school.', 'вчителька'],
		['Ми {зустрінемося} з [друзями] на вокзалі й разом поїдемо в Карпати.', 'We’ll meet our friends at the station and go to the Carpathians together.', 'друг']
	],
	'pohodzhuvatysia-z-ins': [
		['Я тебе розумію, але цього разу {погоджуюся} з твоєю [сестрою].', 'I understand you, but this time I agree with your sister.', 'сестра'],
		['Спочатку ми сперечалися, а потім усі {погодилися} з [лікарем].', 'At first we argued, and then everyone agreed with the doctor.', 'лікар'],
		['Мама рідко {погоджується} з [бабусею], коли вони говорять про виховання.', 'Mum rarely agrees with Grandma when they talk about bringing up children.', 'бабуся'],
		['Директор вислухав усіх і нарешті {погодився} з [інженером].', 'The director listened to everyone and finally agreed with the engineer.', 'інженер']
	],
	'svarytysia-z-ins': [
		['У дитинстві я часто {сварилася} з [братом] через іграшки.', 'As a child I often quarrelled with my brother over toys.', 'брат'],
		['Він знову {посварився} із [сусідом], бо той голосно слухає музику.', 'He has quarrelled with the neighbour again because the neighbour plays loud music.', 'сусід'],
		['Мені не подобається, що ти щодня {сваришся} з [мамою].', 'I don’t like it that you quarrel with your mum every day.', 'мама'],
		['Вона {посварилася} з найкращою [подругою] і тепер не знає, що робити.', 'She has quarrelled with her best friend and now doesn’t know what to do.', 'подруга']
	],
	'proshchatysia-z-ins': [
		['Поїзд уже рушав, а він усе {прощався} з [дівчиною].', 'The train was already moving off, and he was still saying goodbye to his girlfriend.', 'дівчина'],
		['Діти завжди плачуть, коли в кінці літа {прощаються} з [бабусею].', 'The children always cry when they say goodbye to Grandma at the end of summer.', 'бабуся'],
		['Поки ти {прощаєшся} з [друзями], я замовлю нам таксі.', 'While you’re saying goodbye to your friends, I’ll order us a taxi.', 'друг'],
		['Вона не любить {прощатися} з [мамою] на вокзалі, бо щоразу плаче.', 'She doesn’t like saying goodbye to her mum at the station, because she cries every time.', 'мама']
	],
	'znaiomytysia-z-ins': [
		['На дні народження колеги я {познайомився} зі своєю майбутньою [дружиною].', 'At a colleague’s birthday party I met my future wife.', 'дружина'],
		['Ходи сюди, я хочу, щоб ти {познайомилася} з моїм [братом].', 'Come here, I want you to meet my brother.', 'брат'],
		['Ми переїхали сюди влітку й відразу {познайомилися} із [сусідкою].', 'We moved here in the summer and met our neighbour straight away.', 'сусідка'],
		['Першого дня діти довго {знайомилися} з новою [вчителькою].', 'On the first day the children took a long time getting to know the new teacher.', 'вчителька']
	],
	'doviriaty-dat': [
		['Я не {довіряю} цьому [чоловікові], хоча він завжди усміхається.', 'I don’t trust this man, although he is always smiling.', 'чоловік'],
		['Наша родина вже двадцять років {довіряє} цій [лікарці].', 'Our family has trusted this doctor for twenty years.', 'лікарка'],
		['Якщо ти не {довіряєш} [другові], то навіщо просиш у нього поради?', 'If you don’t trust your friend, why do you ask him for advice?', 'друг'],
		['Вона {довіряє} [сестрі] більше, ніж будь-кому іншому на світі.', 'She trusts her sister more than anyone else in the world.', 'сестра']
	],
	'vdiachnyi-dat': [
		['Я дуже {вдячний} [учителеві], який навчив мене любити книжки.', 'I am very grateful to the teacher who taught me to love books.', 'учитель'],
		['Вона й досі {вдячна} [сусідці], яка доглядала її під час хвороби.', 'She is still grateful to the neighbour who looked after her when she was ill.', 'сусідка'],
		['Ми {вдячні} [бабусі], бо вона зберегла всі ці листи.', 'We are grateful to Grandma, because she kept all these letters.', 'бабуся'],
		['Хворий був щиро {вдячний} [лікареві], але не знав, як це сказати.', 'The patient was truly grateful to the doctor but didn’t know how to say it.', 'лікар']
	],
	'zavazhaty-dat': [
		['Грайтеся тихіше, бо ви {заважаєте} [татові] працювати вдома.', 'Play more quietly, because you’re disturbing Dad while he works at home.', 'тато'],
		['Гучна музика з вулиці всю ніч {заважала} [дитині] спати.', 'Loud music from the street kept the child awake all night.', 'дитина'],
		['Я вимкнув радіо, щоб воно не {заважало} [сестрі] читати.', 'I turned the radio off so that it wouldn’t disturb my sister while she was reading.', 'сестра'],
		['Розмови пасажирів і дзвінки телефонів {заважають} [водієві] стежити за дорогою.', 'Passengers’ conversations and ringing phones keep the driver from watching the road.', 'водій']
	],
	'telefonuvaty-dat': [
		['Щойно літак сів, вона {зателефонувала} [мамі] й сказала, що все добре.', 'As soon as the plane landed, she phoned her mum and said that all was well.', 'мама'],
		['Якщо температура не спаде до вечора, {зателефонуй} [лікареві].', 'If the temperature doesn’t go down by evening, phone the doctor.', 'лікар'],
		['Мій брат живе в Канаді й щонеділі {телефонує} [бабусі].', 'My brother lives in Canada and phones Grandma every Sunday.', 'бабуся'],
		['Він забув ключі й мусив {телефонувати} [сусідові] посеред ночі.', 'He forgot his keys and had to phone the neighbour in the middle of the night.', 'сусід']
	],
	'radity-dat': [
		['Після довгої темної зими всі {радіють} [весні] й теплу.', 'After a long dark winter everyone is happy about spring and the warm weather.', 'весна'],
		['Діти вибігли на подвір’я й голосно {раділи} першому [снігові].', 'The children ran out into the yard and shouted with joy at the first snow.', 'сніг'],
		['Уся родина {зраділа} [новині] про те, що Олена приїде.', 'The whole family was happy about the news that Olena was coming.', 'новина'],
		['Бабуся {радіє} кожній [зустрічі] з онуками, хоч і втомлюється.', 'Grandma is happy about every meeting with her grandchildren, though she gets tired.', 'зустріч']
	],
	'zazdryty-dat': [
		['Я трохи {заздрю} [сестрі], бо вона живе біля моря.', 'I envy my sister a little, because she lives by the sea.', 'сестра'],
		['Усі в класі {заздрили} [хлопцеві], який мав власного коня.', 'Everyone in the class envied the boy who had a horse of his own.', 'хлопець'],
		['Не треба {заздрити} [сусідові], ти не знаєш, як він живе.', 'You shouldn’t envy the neighbour, you don’t know how he lives.', 'сусід'],
		['Вона ніколи не {заздрила} [подрузі], хоча та була багатша.', 'She never envied her friend, although her friend was richer.', 'подруга']
	],
	'sumuvaty-za-ins': [
		['Він уже два роки живе за кордоном і {сумує} за [родиною].', 'He has been living abroad for two years now and misses his family.', 'родина'],
		['Коли ми переїхали до міста, я довго {сумувала} за [селом].', 'When we moved to the city, I missed the village for a long time.', 'село'],
		['Узимку, коли рано темніє, я особливо {сумую} за [морем].', 'In winter, when it gets dark early, I especially miss the sea.', 'море'],
		['Собака лежить біля дверей, бо {сумує} за своїм [господарем].', 'The dog is lying by the door because he misses his master.', 'господар']
	],
	'stezhyty-za-ins': [
		['Поки я готую обід, {стеж}, будь ласка, за [дитиною].', 'While I’m making lunch, please keep an eye on the child.', 'дитина'],
		['Моряки весь час {стежили} за [погодою], бо чекали на шторм.', 'The sailors kept an eye on the weather all the time, because they were expecting a storm.', 'погода'],
		['Під час іспиту {стежте} за [часом], щоб усе встигнути.', 'During the exam keep an eye on the time, so that you get everything done.', 'час'],
		['Водій утомився й погано {стежив} за [дорогою], тому сталася аварія.', 'The driver was tired and wasn’t watching the road properly, so there was an accident.', 'дорога']
	],
	'nahliadaty-za-ins': [
		['Коли ми їдемо у відпустку, сусідка {наглядає} за нашою [квартирою].', 'When we go on holiday, our neighbour looks after our flat.', 'квартира'],
		['Старша сестра {наглядала} за [братом], поки батьки були на роботі.', 'The older sister looked after her brother while their parents were at work.', 'брат'],
		['Хто буде {наглядати} за [собакою], якщо ти поїдеш у відрядження?', 'Who will look after the dog if you go on a business trip?', 'собака'],
		['Після смерті господаря за [садом] уже ніхто не {наглядав}.', 'After the owner’s death nobody looked after the garden any more.', 'сад']
	]
};

/** A sentence without its marks, and where its verb and its noun stand. */
export function readLong([marked, en, word]: LongRow): LongSentence {
	let uk = '';
	const found = { form: '', start: 0, cue_start: 0, cue_length: 0 };
	for (const bit of marked.split(/(\[[^\]]*\]|\{[^}]*\})/)) {
		const text = /^[[{]/.test(bit) ? bit.slice(1, -1) : bit;
		if (bit.startsWith('[')) Object.assign(found, { form: text, start: uk.length });
		else if (bit.startsWith('{')) Object.assign(found, { cue_start: uk.length, cue_length: text.length });
		uk += text;
	}
	return { uk, en, word, ...found };
}

/** The patterns that have sentences here, by id. */
export const LONG_POINTS: readonly string[] = Object.keys(ROWS);

/** The longer sentences written for a point; none for a rule after a preposition alone. */
export const longOf = (point: string): readonly LongSentence[] => (ROWS[point] ?? []).map(readLong);
