// якщо or якби, and що or щоб, for the practice page (/practice). English has
// one "if" and one "that" where Ukrainian has two.
//
//   ___ завтра буде дощ, ми лишимося вдома.   якщо́    it may well happen
//   ___ я мав час, я б пішов з вами.          якби́    but I have none
//   Я знаю, ___ ти прийшов.                   що      a fact
//   Я хочу, ___ ти прийшов.                   щоб     a wish
//
// Each lesson first asks for the little word, which the verbs decide, and then
// for the verb, which the little word decides. якби and щоб have би in them,
// and like би they take the past form, whatever time is meant.
//
// What the sources say (looked up 2026-12-22): Read Ukrainian! 14.4 teaches
// the two "if"s side by side, as here. The mistakes offered as wrong answers
// are the ones a learners' grammar names (elon.io, якщо vs якби): якщо for
// something imagined, якби with a future verb, and би left out. No study was
// found of practising either for Ukrainian; the order is our guess. The 2024
// State Standard has якби, and щоб after "said" and "want", at B1.
//
// Left out, because both words are good Ukrainian:
//   Важливо, що / щоб усі прочитали   it matters that they did, or that they do
//   не думаю, що / щоб
//   розповів, як / що
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

type Bare = readonly [uk: string, en: string];

/** Two little words to choose from: every sentence of a reason wants the first, and is offered the second. */
const between = (why: string, fits: string, other: string, rows: readonly Bare[]): Pick[] =>
	pickRows(why, rows.map(([uk, en]) => [uk, other, en, `${fits} / ${other}`]));

export const CONDITION_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'if-word': [
		...between('if-real', 'якщо́', 'якби́', [
			['[Якщо́] завтра {буде} гарна погода, ми {поїдемо} на озеро.', 'If the weather is nice tomorrow, we’ll go to the lake.'],
			['[Якщо́] ти {поспішаєш}, {візьми} таксі біля вокзалу.', 'If you’re in a hurry, take a taxi by the station.'],
			['Я {подзвоню} тобі, [якщо́] поїзд {запізниться}.', 'I’ll call you if the train is late.'],
			['[Якщо́] вам {не подобається} ця кімната, ми {знайдемо} іншу.', 'If you don’t like this room, we’ll find another one.'],
			['Діти {підуть} гуляти, [якщо́] {встигнуть} зробити всі уроки до вечора.', 'The children will go out to play if they manage to do all their homework by evening.'],
			['[Якщо́] в тебе {болить} голова, {відчини} вікно й трохи відпочинь.', 'If you have a headache, open the window and rest a little.'],
			['Магазин {поверне} вам гроші, [якщо́] ви {збережете} чек.', 'The shop will give you your money back if you keep the receipt.'],
			['[Якщо́] ніхто {не заперечує}, {почнемо} збори на пів години раніше.', 'If nobody objects, we’ll start the meeting half an hour early.'],
			['{Скажи} мені, [якщо́] тобі {знадобиться} допомога з перекладом.', 'Tell me if you need help with the translation.'],
			['[Якщо́] ми {вийдемо} зараз, то {встигнемо} на останній автобус.', 'If we leave now, we’ll catch the last bus.']
		]),
		...between('if-unreal', 'якби́', 'якщо́', [
			['[Якби́] я {мав} більше вільного часу, я {б вивчив} ще одну мову.', 'If I had more free time, I’d learn another language.'],
			['[Якби́] ти {подзвонила} раніше, ми {б зустріли} тебе на вокзалі.', 'If you had called earlier, we would have met you at the station.'],
			['Вона {б купила} цей будинок, [якби́] {мала} достатньо грошей.', 'She would buy this house if she had enough money.'],
			['[Якби́] вчора {не йшов} дощ, ми {б поїхали} в гори.', 'If it hadn’t been raining yesterday, we would have gone to the mountains.'],
			['Що {б ти зробив}, [якби́] {виграв} мільйон гривень?', 'What would you do if you won a million hryvnias?'],
			['[Якби́] я {була} на твоєму місці, я {б} нічого йому {не казала}.', 'If I were you, I wouldn’t tell him anything.'],
			['Ми {б не запізнилися}, [якби́] автобус {приїхав} вчасно.', 'We wouldn’t have been late if the bus had come on time.'],
			['[Якби́] собаки {вміли} говорити, вони {розповіли б} нам багато цікавого.', 'If dogs could talk, they would tell us a lot of interesting things.'],
			['Я {б} із задоволенням {пішов} з вами, [якби́] {не був} таким утомленим.', 'I’d gladly go with you if I weren’t so tired.'],
			['[Якби́] {не твоя порада}, я {б} досі {шукав} роботу.', 'If it weren’t for your advice, I would still be looking for a job.']
		])
	],
	'if-verb': [
		...pickRows('would-main', [
			['{Якби} я знав твою адресу, я [б надісла́в] тобі листівку з відпустки.', 'надішлю́ / надісла́в', 'If I knew your address, I would send you a postcard from my holiday.', 'надісла́ти'],
			['{Якби} в нас був собака, ми [б гуля́ли] з ним щоранку.', 'гуля́ємо / бу́демо гуля́ти', 'If we had a dog, we would walk it every morning.', 'гуля́ти'],
			['{Якби} квитки були дешевші, вона [літа́ла б] додому щомісяця.', 'літа́є / літа́тиме', 'If tickets were cheaper, she would fly home every month.', 'літа́ти'],
			['{Якби} ти мене послухав, ми вже [були́ б] удома.', 'бу́демо / були́', 'If you had listened to me, we would be home by now.', 'бу́ти'],
			['{Якби} дідусь був живий, він [пиша́вся б] тобою сьогодні.', 'пиша́ється / пиша́тиметься', 'If Grandpa were alive, he would be proud of you today.', 'пиша́тися'],
			['{Якби} я вмів малювати, я [б намалюва́в] твій портрет.', 'намалю́ю / намалюва́в', 'If I could draw, I would draw your portrait.', 'намалюва́ти'],
			['{Якби} вони жили ближче, ми [б ба́чилися] частіше.', 'ба́чимося / ба́читимемося', 'If they lived closer, we would see each other more often.', 'ба́читися']
		]),
		...pickRows('will-main', [
			['{Якщо} я знайду твою адресу, то [надішлю́] тобі листівку з відпустки.', 'надісла́в би / надісла́в', 'If I find your address, I’ll send you a postcard from my holiday.', 'надісла́ти'],
			['{Якщо} погода зіпсується, ми [пове́рнемося] додому раніше.', 'поверну́лися б / поверну́лися', 'If the weather turns bad, we’ll come home earlier.', 'поверну́тися'],
			['{Якщо} ти не вимкнеш музику, сусіди [поска́ржаться] хазяїну квартири.', 'поска́ржилися б / поска́ржилися', 'If you don’t turn off the music, the neighbours will complain to the landlord.', 'поска́ржитися'],
			['{Якщо} вона складе іспит, батьки [ку́плять] їй велосипед.', 'купи́ли б / купи́ли', 'If she passes the exam, her parents will buy her a bike.', 'купи́ти'],
			['{Якщо} автобус не приїде, ми [ви́кличемо] таксі до вокзалу.', 'ви́кликали б / ви́кликали', 'If the bus doesn’t come, we’ll call a taxi to the station.', 'ви́кликати'],
			['{Якщо} мені сподобається цей курс, я [запишу́ся] й на наступний.', 'записа́вся б / записа́вся', 'If I like this course, I’ll sign up for the next one too.', 'записа́тися'],
			['{Якщо} ти поставиш чайник, я [нарі́жу] пиріг.', 'нарі́зав би / нарі́зав', 'If you put the kettle on, I’ll cut the pie.', 'нарі́зати']
		]),
		...pickRows('past-after-yakby', [
			['{Якби} я [знав] про твій день народження, {купив би} подарунок заздалегідь.', 'зна́ю / зна́тиму', 'If I had known about your birthday, I would have bought a present in advance.', 'зна́ти'],
			['{Якби} вона [жила́] у Львові, ми {б ходили} до театру разом.', 'живе́ / жи́тиме', 'If she lived in Lviv, we would go to the theatre together.', 'жи́ти'],
			['{Якби} в мене [був] час, я {б прочитав} усі ці книжки.', 'є / бу́де', 'If I had time, I would read all these books.', 'бу́ти'],
			['Я {б допоміг} тобі, {якби} краще [розумі́в] математику.', 'розумі́ю / розумі́тиму', 'I would help you if I understood maths better.', 'розумі́ти'],
			['Діти {б залюбки грали} надворі, {якби} там [було́] тепліше.', 'є / бу́де', 'The children would happily play outside if it were warmer there.', 'бу́ти'],
			['{Якби} ми [ви́йшли] раніше, то вже {сиділи б} у поїзді.', 'ви́йдемо', 'If we had left earlier, we would already be sitting on the train.', 'ви́йти'],
			['{Якби} ти [сказа́в] мені правду, я {б не сердилася}.', 'ска́жеш', 'If you had told me the truth, I wouldn’t be angry.', 'сказа́ти']
		])
	],
	'shchob-word': [
		...between('shcho-fact', 'що', 'щоб', [
			['Я {знаю}, [що] ти вчора {пізно прийшов} додому.', 'I know that you came home late yesterday.'],
			['Вона {сказала}, [що] {прийде} о сьомій і принесе торт.', 'She said that she would come at seven and bring a cake.'],
			['Усі {помітили}, [що] він {змінив} зачіску.', 'Everyone noticed that he had changed his hairstyle.'],
			['Мені {здається}, [що] ми вже {бачили} цей фільм.', 'I think we’ve already seen this film.'],
			['Лікар {пояснив}, [що] ці ліки {треба} приймати після їжі.', 'The doctor explained that this medicine has to be taken after food.'],
			['Я {рада}, [що] ти {знайшла} роботу, про яку мріяла.', 'I’m glad that you’ve found the job you dreamed of.'],
			['Сусіди {кажуть}, [що] на нашій вулиці {відкриють} нову пекарню.', 'The neighbours say that a new bakery will open on our street.'],
			['Він {упевнений}, [що] його команда {виграє} наступний матч.', 'He is sure that his team will win the next match.'],
			['Ми {чули}, [що] цей музей {працює} навіть у понеділок.', 'We’ve heard that this museum is open even on Mondays.'],
			['{Виявилося}, [що] ключі весь час {лежали} в його кишені.', 'It turned out that the keys had been in his pocket all along.']
		]),
		...between('shchob-wish', 'щоб', 'що', [
			['Я {хочу}, [щоб] ти {прийшов} на мій концерт у суботу.', 'I want you to come to my concert on Saturday.'],
			['Мама {просить}, [щоб] ми {зателефонували} їй увечері.', 'Mum is asking us to phone her in the evening.'],
			['Учитель {вимагає}, [щоб] учні {вимикали} телефони на уроці.', 'The teacher demands that pupils switch off their phones in class.'],
			['Вони {мріють}, [щоб] їхня донька {стала} лікаркою.', 'They dream of their daughter becoming a doctor.'],
			['Лікар {радить}, [щоб] я {більше ходила} пішки й менше сиділа.', 'The doctor advises me to walk more and sit less.'],
			['{Треба}, [щоб] усі {прочитали} договір до понеділка.', 'Everyone needs to read the contract by Monday.'],
			['Вона говорить тихо, [щоб] {не розбудити} дитину.', 'She’s speaking quietly so as not to wake the child.'],
			['Я записав адресу, [щоб] {не забути} її дорогою.', 'I wrote down the address so as not to forget it on the way.'],
			['Ми вчимо українську, [щоб] {розмовляти} з родичами чоловіка.', 'We’re learning Ukrainian to talk to my husband’s relatives.'],
			['{Скажи} братові, [щоб] він {купив} хліба й молока.', 'Tell your brother to buy some bread and milk.']
		])
	],
	'shchob-verb': [
		...pickRows('shchob-same', [
			['Я прийшов раніше, {щоб} [допомогти́] вам з ремонтом.', 'допоможу́ / допомі́г', 'I came early to help you with the repairs.', 'допомогти́'],
			['Вона ввімкнула лампу, {щоб} [прочита́ти] інструкцію.', 'прочита́є / прочита́ла', 'She turned on the lamp to read the instructions.', 'прочита́ти'],
			['Ми поїхали до Львова, {щоб} [поба́чити] старих друзів.', 'поба́чимо / поба́чили', 'We went to Lviv to see old friends.', 'поба́чити'],
			['Він учиться ночами, {щоб} [скла́сти] всі іспити на відмінно.', 'складе́ / склав', 'He studies at night to pass all his exams with top marks.', 'скла́сти'],
			['Туристи прокинулися о четвертій, {щоб} [зустрі́ти] схід сонця на вершині.', 'зустрі́нуть / зустрі́ли', 'The tourists woke up at four to greet the sunrise at the summit.', 'зустрі́ти'],
			['Я купила квиток заздалегідь, {щоб} [заоща́дити] трохи грошей.', 'заоща́джу / заоща́дила', 'I bought the ticket in advance to save a little money.', 'заоща́дити'],
			['Бабуся наділа окуляри, {щоб} [розгле́діти] обличчя на старій фотографії.', 'розгле́дить / розгле́діла', 'Grandma put on her glasses to make out the faces in the old photo.', 'розгле́діти'],
			['{Щоб} [вступи́ти] до університету, він готувався цілий рік.', 'всту́пить / вступи́в', 'To get into university, he prepared for a whole year.', 'вступи́ти'],
			['Вони продали машину, {щоб} [купи́ти] маленький будинок у селі.', 'ку́плять / купи́ли', 'They sold their car to buy a small house in a village.', 'купи́ти'],
			['Діти сховалися за диваном, {щоб} [наляка́ти] старшого брата.', 'наляка́ють / наляка́ли', 'The children hid behind the sofa to scare their older brother.', 'наляка́ти']
		]),
		...pickRows('shchob-other', [
			['Я прийшов раніше, {щоб ти} [показа́в] мені новий проєкт.', 'показа́ти / пока́жеш', 'I came early so that you could show me the new project.', 'показа́ти'],
			['Вона ввімкнула лампу, {щоб діти} [ба́чили] сходи.', 'ба́чити / ба́чать', 'She turned on the lamp so that the children could see the stairs.', 'ба́чити'],
			['Батьки хочуть, {щоб син} спочатку [закі́нчив] університет, а потім одружився.', 'закі́нчити / закі́нчить', 'His parents want their son to finish university first and then get married.', 'закі́нчити'],
			['Я прошу, {щоб ви} [говори́ли] трохи повільніше.', 'говори́ти / гово́рите', 'I’m asking you to speak a little more slowly.', 'говори́ти'],
			['Він зачинив двері, {щоб кіт} не [ви́біг] на вулицю.', 'ви́бігти / ви́біжить', 'He closed the door so that the cat wouldn’t run out into the street.', 'ви́бігти'],
			['Ми залишили ключ сусідці, {щоб вона} [полива́ла] наші квіти.', 'полива́ти / полива́є', 'We left the key with our neighbour so that she would water our plants.', 'полива́ти'],
			['Тренер хоче, {щоб ми} [прихо́дили] на стадіон о сьомій ранку.', 'прихо́дити / прихо́димо', 'The coach wants us to come to the stadium at seven in the morning.', 'прихо́дити'],
			['Я поклала гроші на стіл, {щоб ти} не [забу́в] заплатити за інтернет.', 'забу́ти / забу́деш', 'I put the money on the table so that you wouldn’t forget to pay for the internet.', 'забу́ти'],
			['Дідусь розповідає ці історії, {щоб онуки} [зна́ли] минуле своєї родини.', 'зна́ти / зна́ють', 'Grandpa tells these stories so that his grandchildren know their family’s past.', 'зна́ти'],
			['Директорка попросила, {щоб усі} [прийшли́] на збори в понеділок.', 'прийти́ / при́йдуть', 'The director asked everyone to come to the meeting on Monday.', 'прийти́']
		])
	]
};

export const CONDITION_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'if-word': [
		{ when: 'if-real', clues: 'буде, поїдемо, візьми', example: '[якщо́] буде дощ' },
		{ when: 'if-unreal', clues: 'мав, поїхали б', example: '[якби́] я мав час' }
	],
	'if-verb': [
		{ when: 'would-main', clues: 'якби …', example: 'я [б прийшо́в]' },
		{ when: 'past-after-yakby', clues: 'якби', example: 'якби я [знав]' },
		{ when: 'will-main', clues: 'якщо …', example: 'я [прийду́]' }
	],
	'shchob-word': [
		{ when: 'shcho-fact', clues: 'знаю, чули, рада', example: 'знаю, [що] він прийшов' },
		{ when: 'shchob-wish', clues: 'хочу, прошу, треба', example: 'хочу, [щоб] він прийшов' }
	],
	'shchob-verb': [
		{ when: 'shchob-same', clues: 'щоб', example: 'прийшов, щоб [допомогти́]' },
		{ when: 'shchob-other', clues: 'щоб ти, щоб діти', example: 'щоб ти [допомі́г]' }
	]
};
