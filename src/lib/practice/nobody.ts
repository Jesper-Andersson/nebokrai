// хтось and ніхто, щось and ніщо, and the words like them, for the practice
// page (/practice): somebody and nobody.
//
//   Я дзвонив, але ___ не відповів.   ніхто́        не beside the verb
//   Ніхто ___, де ключі.              не зна́є      so не is never left out
//   Він ні з ким не розмовляє.        ні з ким     the preposition goes inside
//
// The first rule asks which word, and не decides. The second turns it round:
// English says "nobody knows", with one negative, and leaving out не is the
// mistake learners' grammars warn of. The third asks the case.
//
// What the sources say (looked up 2026-12-23): Ukrainian Lessons gives both
// rules, that ніхто always comes with не and that a preposition splits it
// (Я ні на що не натякаю). The 2024 State Standard has the double negative at
// B1 (Вона нічого не зрозуміла). No study was found of practising it.
//
// Left out on purpose:
//   Хтось не прийшов           somebody did not come: good Ukrainian, so хтось
//                              is offered beside не only where it makes no sense
//   нікого / ні на кого не чекає   both are right, so "waits for" is asked with
//                              на in every choice
//   будь-хто, хто-небудь       anybody: a third kind of word, for later
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows, type Row } from './pick-rows.ts';

/** The verb with не and without it, one of which fits. */
const withNe = (why: string, ne: boolean, rows: readonly (readonly [uk: string, en: string, word: string])[]): Pick[] =>
	pickRows(why, rows.map(([uk, en, word]): Row => {
		const verb = /\[(.+)\]/.exec(uk)![1];
		return [uk, ne ? verb.replace('не ', '') : `не ${verb}`, en, word];
	}));

export const NOBODY_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'nobody-word': [
		...pickRows('nobody-with-ne', [
			['Я дзвонив тричі, але [ніхто́] {не відповів}.', 'хтось', 'I phoned three times, but nobody answered.', 'ніхто́ / хтось'],
			['У холодильнику [нічо́го] {немає}, ходімо в магазин.', 'щось', 'There’s nothing in the fridge, let’s go to the shop.', 'ніщо́ / щось'],
			['Вона [ніко́ли] {не була} в Карпатах, але дуже хоче поїхати.', 'коли́сь', 'She has never been to the Carpathians, but she really wants to go.', 'ніко́ли / коли́сь'],
			['Я щойно переїхала й [ніко́го] тут {не знаю}.', 'ко́гось', 'I’ve just moved and I don’t know anybody here.', 'ніхто́ / хтось'],
			['Сьогодні неділя, тому ми [ніку́ди] {не поспішаємо}.', 'куди́сь', 'It’s Sunday, so we’re not hurrying anywhere.', 'ніку́ди / куди́сь'],
			['Я шукав ключі по всій квартирі, але [ніде́] {не знайшов}.', 'десь', 'I looked for the keys all over the flat but didn’t find them anywhere.', 'ніде́ / десь'],
			['Він образився і [ніко́му] {не сказав} до побачення.', 'кому́сь', 'He took offence and didn’t say goodbye to anybody.', 'ніхто́ / хтось'],
			['Дякую, мені [нічо́го] {не потрібно}.', 'щось', 'Thank you, I don’t need anything.', 'ніщо́ / щось'],
			['[Ніхто́] з нас {не хоче} йти додому так рано.', 'хтось', 'None of us wants to go home so early.', 'ніхто́ / хтось'],
			['На вулиці темно й порожньо, [ніко́го] {не видно}.', 'ко́гось', 'It’s dark and empty outside, there’s nobody to be seen.', 'ніхто́ / хтось']
		]),
		...pickRows('nobody-without-ne', [
			['[Хтось] {стукає} у двері, відчини, будь ласка.', 'ніхто́', 'Somebody is knocking at the door, please open it.', 'хтось / ніхто́'],
			['Я {чую} [щось] за стіною, послухай.', 'нічо́го', 'I can hear something behind the wall, listen.', 'щось / ніщо́'],
			['[Хтось] {забув} парасольку в коридорі.', 'ніхто́', 'Somebody has left an umbrella in the corridor.', 'хтось / ніхто́'],
			['Ти такий сумний, [щось] {сталося}?', 'ніщо́', 'You look so sad, has something happened?', 'щось / ніщо́'],
			['Ваше обличчя знайоме, ми [десь] уже {зустрічалися}.', 'ніде́', 'Your face is familiar, we’ve met somewhere before.', 'десь / ніде́'],
			['Він [куди́сь] {поклав} окуляри й тепер шукає їх.', 'ніку́ди', 'He put his glasses somewhere, and now he’s looking for them.', 'куди́сь / ніку́ди'],
			['[Коли́сь] тут {був} ліс, а тепер стоять будинки.', 'ніко́ли', 'Once there was a forest here, and now there are houses.', 'коли́сь / ніко́ли'],
			['Дідусь [кому́сь] {пише} листа, не заважай йому.', 'ніко́му', 'Grandpa is writing a letter to somebody, don’t disturb him.', 'хтось / ніхто́'],
			['Заплющ очі, я {купив} тобі [щось] до чаю.', 'нічо́го', 'Close your eyes, I’ve bought you something to go with your tea.', 'щось / ніщо́'],
			['{Поклич} [ко́гось] на допомогу, ця шафа дуже важка.', 'ніко́го', 'Call somebody to help, this wardrobe is very heavy.', 'хтось / ніхто́']
		])
	],
	'nobody-verb': [
		...withNe('nobody-needs-ne', true, [
			['{Ніхто} [не зна́є], коли приїде автобус.', 'Nobody knows when the bus will come.', 'зна́ти'],
			['Я {нічого} [не розумі́ю] в цій інструкції.', 'I don’t understand anything in these instructions.', 'розумі́ти'],
			['Ми {ніколи} [не сні́даємо] раніше сьомої.', 'We never have breakfast before seven.', 'сні́дати'],
			['Вона {нікому} [не розповіла́] про свій план.', 'She told nobody about her plan.', 'розповісти́'],
			['Учора діти {нікуди} [не ходи́ли], бо йшов дощ.', 'The children went nowhere yesterday because it was raining.', 'ходи́ти'],
			['{Ніщо} [не ті́шить] мене більше, ніж добра книжка.', 'Nothing pleases me more than a good book.', 'ті́шити'],
			['Цієї книжки {ніде} [не продаю́ть].', 'This book isn’t sold anywhere.', 'продава́ти'],
			['Він {нікого} [не бої́ться], навіть великих собак.', 'He is afraid of nobody, not even big dogs.', 'боя́тися'],
			['Дівчинка сьогодні {нічого} [не ї́ла], бо в неї болів живіт.', 'The girl has eaten nothing today because she had a stomach ache.', 'ї́сти'],
			['{Ніхто} нам [не допомі́г] нести валізи.', 'Nobody helped us carry the suitcases.', 'допомогти́']
		]),
		...withNe('somebody-no-ne', false, [
			['{Хтось} [подзвони́в] у двері, і собака загавкав.', 'Somebody rang the doorbell, and the dog started barking.', 'подзвони́ти'],
			['Вона {щось} [ка́же] братові на вухо.', 'She is saying something in her brother’s ear.', 'каза́ти'],
			['Сусід {кудись} [поспіша́є], тому йде дуже швидко.', 'Our neighbour is hurrying somewhere, so he’s walking very fast.', 'поспіша́ти'],
			['Я {десь} [загуби́ла] рукавичку, і тепер мерзне рука.', 'I’ve lost a glove somewhere, and now my hand is cold.', 'загуби́ти'],
			['{Колись} тут [стоя́ла] стара церква, я бачила її на фотографії.', 'An old church once stood here, I’ve seen it in a photo.', 'стоя́ти'],
			['{Хтось} [з’їв] весь торт, лишилися самі крихти.', 'Somebody has eaten the whole cake, there are only crumbs left.', 'з’ї́сти'],
			['Він {комусь} [пози́чив] свій велосипед і тепер ходить пішки.', 'He has lent his bike to somebody and now goes on foot.', 'пози́чити'],
			['Дідусь {щось} [шука́є] в шухляді, допоможи йому.', 'Grandpa is looking for something in the drawer, help him.', 'шука́ти'],
			['Вона {когось} [чека́є] біля входу й дивиться на годинник.', 'She is waiting for somebody at the entrance and looking at her watch.', 'чека́ти'],
			['{Щось} дуже смачно [па́хне] на кухні, мабуть, пиріг.', 'Something smells delicious in the kitchen, it must be a pie.', 'па́хнути']
		])
	],
	'nobody-form': [
		...pickRows('nobody-case', [
			['Я [нічо́го] {не бачу} без окулярів.', 'ніщо́ / нічи́м', 'I can’t see anything without my glasses.', 'ніщо́'],
			['Він {не довіряє} [ніко́му], крім старого друга.', 'ніко́го / ніхто́', 'He trusts nobody except an old friend.', 'ніхто́'],
			['Вона [ніко́го] {не слухає}, навіть батьків.', 'ніхто́ / ніко́му', 'She listens to nobody, not even her parents.', 'ніхто́'],
			['Цей хлопець [нічи́м] {не цікавиться}, крім футболу.', 'нічо́го / нічо́му', 'This boy isn’t interested in anything except football.', 'ніщо́'],
			['У коридорі темно, там [ніко́го] {немає}.', 'ніхто́ / ніко́му', 'It’s dark in the corridor, there’s nobody there.', 'ніхто́'],
			['Обіцяю, я [ніко́му] {не скажу} про це.', 'ніко́го / ніхто́', 'I promise I won’t tell anybody about this.', 'ніхто́'],
			['Діти вже виросли й [нічо́го] {не бояться}.', 'ніщо́ / нічо́му', 'The children have grown up and aren’t afraid of anything.', 'ніщо́'],
			['[Ніхто́] {не приходив}, поки тебе не було вдома.', 'ніко́го / ніко́му', 'Nobody came while you were out.', 'ніхто́'],
			['Вона [ніки́м] {не захоплюється} так, як своєю бабусею.', 'ніко́го / ніко́му', 'She admires nobody as much as her grandmother.', 'ніхто́'],
			['Ми [нічо́му] {не здивувалися}, бо знали все заздалегідь.', 'ніщо́ / нічо́го', 'Nothing surprised us, because we knew everything in advance.', 'ніщо́']
		]),
		...pickRows('nobody-split', [
			['Сьогодні він [ні з ким] {не розмовляє}.', 'з ніки́м / ніки́м', 'He isn’t talking to anybody today.', 'ніхто́'],
			['Ми довго сперечалися, але [ні про що] {не домовилися}.', 'про ніщо́ / ніщо́', 'We argued for a long time but didn’t agree on anything.', 'ніщо́'],
			['Вона вже [ні на ко́го] {не чекає}.', 'на ніко́го / на ніхто́', 'She isn’t waiting for anybody any more.', 'ніхто́'],
			['Туристи [ні до ко́го] {не зверталися} по допомогу.', 'до ніко́го / до ніко́му', 'The tourists didn’t ask anybody for help.', 'ніхто́'],
			['Повір мені, він [ні в чо́му] {не винен}.', 'в нічо́му / нічо́му', 'Believe me, he isn’t to blame for anything.', 'ніщо́'],
			['Дівчинка [ні від ко́го] {не отримала} листа.', 'від ніко́го / від ніхто́', 'The girl didn’t get a letter from anybody.', 'ніхто́'],
			['Я [ні до чо́го] тут {не торкалася}.', 'до нічо́го / до ніщо́', 'I didn’t touch anything here.', 'ніщо́'],
			['Він живе сам і [ні про ко́го] {не думає}.', 'про ніко́го / про ніхто́', 'He lives alone and doesn’t think about anybody.', 'ніхто́'],
			['Ця стара пісня [ні на що] {не схожа}.', 'на ніщо́ / на нічо́го', 'This old song isn’t like anything else.', 'ніщо́'],
			['У нашій групі [ні в ко́го] {немає} словника.', 'в ніко́го / в ніхто́', 'Nobody in our group has a dictionary.', 'ніхто́']
		])
	]
};

export const NOBODY_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'nobody-word': [
		{ when: 'nobody-with-ne', clues: 'не, немає', example: '[ніхто́] не відповів' },
		{ when: 'nobody-without-ne', clues: 'стукає, забув', example: '[хтось] стукає' }
	],
	'nobody-verb': [
		{ when: 'nobody-needs-ne', clues: 'ніхто, нічого, ніколи', example: 'ніхто [не зна́є]' },
		{ when: 'somebody-no-ne', clues: 'хтось, щось, колись', example: 'хтось [зна́є]' }
	],
	'nobody-form': [
		{ when: 'nobody-case', clues: 'бачу кого? кажу кому?', example: '[ніко́го] не бачу' },
		{ when: 'nobody-split', clues: 'з, про, до, у', example: '[ні з ким] не говорю' }
	]
};
