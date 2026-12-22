// Participles, and the forms in -но and -то, for the practice page
// (/practice): написаний, "written", and написано, "it has been written".
//
//   Вікно було ___.                        відчи́нене     agrees, as an adjective does
//   Жінка, ___ цю книжку, живе у Львові.   яка́ написа́ла   she did it: no participle
//   Книжку вже ___.                        перекла́дено   книжку is accusative: -но
//
// The first rule asks the ending, which goes by the noun. The second asks who
// did it: a participle is only for the thing something was done to, and "the
// woman who wrote" needs який, as Ukrainian has no participle in everyday use
// for the one who does something (читаючий студент reads as a calque). The third is
// the form with no subject, which news and notices are full of: the thing done
// stays in the accusative, so книжку takes прочитано and книжка прочитана.
//
// What the sources say (looked up 2026-12-22): the form with -но, -то and the
// accusative is a hallmark of Ukrainian that even its students use less than the
// participle (a survey by Kyiv-Mohyla Academy: 26% against 63% for the same
// sentence); naming the doer in the instrumental beside -но is outside the norm,
// so no sentence here does it. The 2024 State Standard has participles at B1
// (екскурсії, організованої для учасників); -но and -то were not found in its
// lists up to B1. No study was found of practising either.
//
// The third rule's nouns are feminine, as only there does the accusative
// differ from the nominative for a thing: лист написано and лист написаний
// begin alike.
//
// Nothing here imports from Svelte, so `npm test` runs it.
import type { ChoiceRule, Pick } from './choice.ts';
import { pickRows } from './pick-rows.ts';

export const PARTICIPLE_PICKS: Readonly<Record<string, readonly Pick[]>> = {
	'participle-ending': [
		...pickRows('participle-subject', [
			['{Вікно} в кімнаті було [відчи́нене], і ми чули спів птахів.', 'відчи́нений / відчи́нена / відчи́нені', 'The window in the room was open, and we could hear the birds singing.', 'відчини́ти'],
			['{Двері} музею були вже [зачи́нені], коли ми прийшли.', 'зачи́нений / зачи́нена / зачи́нене', 'The doors of the museum were already closed when we came.', 'зачини́ти'],
			['{Картина}, [намальо́вана] моїм дідусем, висить над каміном.', 'намальо́ваний / намальо́ване / намальо́вані', 'The picture painted by my grandfather hangs above the fireplace.', 'намалюва́ти'],
			['{Усі квитки} на цей концерт були [про́дані] ще минулого місяця.', 'про́даний / про́дана / про́дане', 'All the tickets for this concert were sold last month.', 'прода́ти'],
			['{Лист}, [напи́саний] від руки, завжди тішить більше за електронний.', 'напи́сана / напи́сане / напи́сані', 'A letter written by hand is always nicer than an email.', 'написа́ти'],
			['{Стіл} у вітальні був [накри́тий] на дванадцять осіб.', 'накри́та / накри́те / накри́ті', 'The table in the living room was laid for twelve people.', 'накри́ти'],
			['{Місто}, [засно́ване] в тринадцятому столітті, досі має старі мури.', 'засно́ваний / засно́вана / засно́вані', 'The town, founded in the thirteenth century, still has its old walls.', 'заснува́ти'],
			['{Ця церква} [збудо́вана] без жодного цвяха.', 'збудо́ваний / збудо́ване / збудо́вані', 'This church was built without a single nail.', 'збудува́ти'],
			['{Помилки}, [зро́блені] поспіхом, іноді дорого коштують.', 'зро́блений / зро́блена / зро́блене', 'Mistakes made in a hurry sometimes cost a lot.', 'зроби́ти'],
			['{Вечеря} вже [пригото́вана], залишилося тільки покликати дітей.', 'пригото́ваний / пригото́ване / пригото́вані', 'Dinner is ready, all that’s left is to call the children.', 'приготува́ти']
		]),
		...pickRows('participle-case', [
			['Вона досі зберігає {записку}, [напи́сану] рукою батька.', 'напи́сана / напи́саної / напи́саною', 'She still keeps a note written in her father’s hand.', 'написа́ти'],
			['Вони живуть у {будинку}, [збудо́ваному] сто років тому.', 'збудо́ваний / збудо́ваного / збудо́ваним', 'They live in a house built a hundred years ago.', 'збудува́ти'],
			['Ми повернулися з {подорожі}, [організо́ваної] нашим університетом.', 'організо́вана / організо́вану / організо́ваною', 'We’re back from a trip organised by our university.', 'організува́ти'],
			['Він дуже пишається {книжкою}, [ви́даною] за власні гроші.', 'ви́дана / ви́дану / ви́даної', 'He is very proud of his book, published with his own money.', 'ви́дати'],
			['На {столі}, [накри́тому] білою скатертиною, стояли свіжі квіти.', 'накри́тий / накри́того / накри́тим', 'On the table, covered with a white tablecloth, stood fresh flowers.', 'накри́ти'],
			['Поліція знайшла {машину}, [вкра́дену] тиждень тому.', 'вкра́дена / вкра́деної / вкра́деною', 'The police have found a car stolen a week ago.', 'вкра́сти'],
			['Щиро дякую вам за {допомогу}, [на́дану] моїй родині.', 'на́дана / на́даної / на́даною', 'Thank you very much for the help given to my family.', 'нада́ти'],
			['Діти бавилися біля {паркану}, [пофарбо́ваного] в зелений колір.', 'пофарбо́ваний / пофарбо́ваному / пофарбо́ваним', 'The children were playing by a fence painted green.', 'пофарбува́ти'],
			['Гості захоплювалися {тортом}, [прикра́шеним] свіжими ягодами.', 'прикра́шений / прикра́шеного / прикра́шеному', 'The guests admired the cake, decorated with fresh berries.', 'прикра́сити'],
			['Я ніколи не довіряю {новинам}, [зна́йденим] у соцмережах.', 'зна́йдені / зна́йдених / зна́йденими', 'I never trust news found on social media.', 'знайти́']
		])
	],
	'participle-who': [
		...pickRows('participle-done-to', [
			['Книжка, [напи́сана] {цим лікарем}, стала дуже популярною.', 'яка́ написа́ла', 'The book written by this doctor became very popular.', 'написа́ти'],
			['Суп, [зва́рений] {бабусею}, завжди найсмачніший.', 'яки́й звари́в', 'The soup made by Grandma is always the tastiest.', 'звари́ти'],
			['Пісня, [запи́сана] {друзями} в гаражі, потрапила на радіо.', 'яка́ записа́ла', 'The song recorded by the friends in a garage got onto the radio.', 'записа́ти'],
			['Дім, [збудо́ваний] {моїм прадідом}, стоїть і досі.', 'яки́й збудува́в', 'The house built by my great-grandfather is still standing.', 'збудува́ти'],
			['Фотографії, [зро́блені] {туристами}, допомогли знайти зниклого хлопчика.', 'які́ зроби́ли', 'Photos taken by tourists helped to find the missing boy.', 'зроби́ти'],
			['Закон, [ухва́лений] {парламентом}, набуде чинності в січні.', 'яки́й ухвали́в', 'The law passed by parliament will come into force in January.', 'ухвали́ти'],
			['Переклад, [переві́рений] {двома редакторами}, майже не мав помилок.', 'яки́й переві́рив', 'The translation checked by two editors had almost no mistakes.', 'переві́рити'],
			['Подарунок, [ку́плений] {дітьми}, ми сховали в шафі.', 'яки́й купи́в', 'We hid the present bought by the children in the wardrobe.', 'купи́ти'],
			['Маршрут, [о́браний] {провідником}, виявився надто важким.', 'яки́й обра́в', 'The route chosen by the guide turned out to be too hard.', 'обра́ти'],
			['Стаття, [перекла́дена] {студенткою}, з’явилася в журналі.', 'яка́ перекла́ла', 'The article translated by a student appeared in a magazine.', 'перекла́сти']
		]),
		...pickRows('participle-doer', [
			['Лікар, [яки́й написа́в] {цю книжку}, працює в сільській лікарні.', 'напи́саний', 'The doctor who wrote this book works in a village hospital.', 'написа́ти'],
			['Бабуся, [яка́ звари́ла] {цей борщ}, нікому не каже рецепта.', 'зва́рена', 'The grandmother who made this borshch won’t tell anyone the recipe.', 'звари́ти'],
			['Друзі, [які́ записа́ли] {цю пісню}, ніколи не вчилися музики.', 'запи́сані', 'The friends who recorded this song never studied music.', 'записа́ти'],
			['Інженер, [яки́й збудува́в] {цей міст}, народився в нашому місті.', 'збудо́ваний', 'The engineer who built this bridge was born in our town.', 'збудува́ти'],
			['Туристка, [яка́ зроби́ла] {ці фотографії}, подарувала їх музею.', 'зро́блена', 'The tourist who took these photos gave them to the museum.', 'зроби́ти'],
			['Чоловік, [яки́й купи́в] {нашу машину}, живе в сусідньому будинку.', 'ку́плений', 'The man who bought our car lives in the building next door.', 'купи́ти'],
			['Жінка, [яка́ знайшла́] {мій гаманець}, не взяла жодної винагороди.', 'зна́йдена', 'The woman who found my wallet didn’t take any reward.', 'знайти́'],
			['Хлопець, [яки́й розби́в] {вікно}, сам прийшов вибачитися.', 'розби́тий', 'The boy who broke the window came to apologise of his own accord.', 'розби́ти'],
			['Студентка, [яка́ перекла́ла] {цю статтю}, знає п’ять мов.', 'перекла́дена', 'The student who translated this article knows five languages.', 'перекла́сти'],
			['Кухар, [яки́й приготува́в] {вечерю}, вийшов привітатися з гостями.', 'пригото́ваний', 'The cook who made the dinner came out to greet the guests.', 'приготува́ти']
		])
	],
	'participle-no': [
		...pickRows('no-accusative', [
			['{Цю книжку} вже [перекла́дено] багатьма мовами.', 'перекла́дена / перекла́дений', 'This book has already been translated into many languages.', 'перекла́сти'],
			['{Нову лікарню} [збудо́вано] менш ніж за два роки.', 'збудо́вана / збудо́ваний', 'The new hospital was built in less than two years.', 'збудува́ти'],
			['{Стару церкву} нарешті [відно́влено] на гроші громади.', 'відно́влена / відно́влений', 'The old church has finally been restored with the community’s money.', 'віднови́ти'],
			['{Машину} [пофарбо́вано] в чорний колір ще на заводі.', 'пофарбо́вана / пофарбо́ваний', 'The car was painted black at the factory.', 'пофарбува́ти'],
			['{Помилку} [ви́правлено], тепер сайт працює як слід.', 'ви́правлена / ви́правлений', 'The error has been fixed, and the site now works as it should.', 'ви́правити'],
			['У місті [відкри́то] {першу безкоштовну клініку} для тварин.', 'відкри́та / відкри́тий', 'The first free clinic for animals has been opened in the city.', 'відкри́ти'],
			['{Роботу} [закі́нчено], тож можна йти додому.', 'закі́нчена / закі́нчений', 'The work is finished, so we can go home.', 'закі́нчити'],
			['{Вулицю} [перекри́то] через ремонт до кінця тижня.', 'перекри́та / перекри́тий', 'The street is closed for repairs until the end of the week.', 'перекри́ти'],
			['На зборах [обгово́рено] {важливу проблему}, яка хвилює всіх мешканців.', 'обгово́рена / обгово́рений', 'An important problem that worries all the residents was discussed at the meeting.', 'обговори́ти'],
			['{Дорогу} до села [розчи́щено] від снігу ще вдосвіта.', 'розчи́щена / розчи́щений', 'The road to the village was cleared of snow before dawn.', 'розчи́стити']
		]),
		...pickRows('no-agree', [
			['{Ця книжка} [напи́сана] простою мовою, тому її люблять діти.', 'напи́сано / напи́саний', 'This book is written in simple language, so children love it.', 'написа́ти'],
			['{Нова школа} [збудо́вана] поруч із великим парком.', 'збудо́вано / збудо́ваний', 'The new school is built next to a big park.', 'збудува́ти'],
			['Коли ми приїхали, {церква} вже була [відно́влена].', 'відно́влено / відно́влений', 'When we arrived, the church had already been restored.', 'віднови́ти'],
			['{Його машина} була [пофарбо́вана] в яскраво-жовтий колір.', 'пофарбо́вано / пофарбо́ваний', 'His car was painted bright yellow.', 'пофарбува́ти'],
			['{Ваша робота} ще не [переві́рена], зачекайте до завтра.', 'переві́рено / переві́рений', 'Your work hasn’t been marked yet, wait until tomorrow.', 'переві́рити'],
			['{Кімната} була [при́брана], а на столі стояли свіжі квіти.', 'при́брано / при́браний', 'The room was tidy, and there were fresh flowers on the table.', 'прибра́ти'],
			['{Вечірка} була так добре [організо́вана], що ніхто не хотів іти додому.', 'організо́вано / організо́ваний', 'The party was so well organised that nobody wanted to go home.', 'організува́ти'],
			['{Стіна} в його кімнаті [прикра́шена] старими фотографіями.', 'прикра́шено / прикра́шений', 'The wall in his room is decorated with old photos.', 'прикра́сити'],
			['{Пошта} сьогодні [зачи́нена], бо свято.', 'зачи́нено / зачи́нений', 'The post office is closed today because it’s a holiday.', 'зачини́ти'],
			['{Ця сукня} [поши́та] вручну з натурального льону.', 'поши́то / поши́тий', 'This dress is sewn by hand from natural linen.', 'поши́ти']
		])
	]
};

export const PARTICIPLE_RULES: Readonly<Record<string, readonly ChoiceRule[]>> = {
	'participle-ending': [
		{ when: 'participle-subject', clues: 'вікно, двері', example: 'вікно [відчи́нене]' },
		{ when: 'participle-case', clues: 'у будинку, книжкою', example: 'у домі, [збудо́ваному] давно' }
	],
	'participle-who': [
		{ when: 'participle-done-to', clues: 'цим лікарем', example: 'книжка, [напи́сана] ним' },
		{ when: 'participle-doer', clues: 'цю книжку', example: 'лікар, [яки́й написа́в] її' }
	],
	'participle-no': [
		{ when: 'no-accusative', clues: 'книжку, роботу', example: 'книжку [напи́сано]' },
		{ when: 'no-agree', clues: 'книжка, робота', example: 'книжка [напи́сана]' }
	]
};
