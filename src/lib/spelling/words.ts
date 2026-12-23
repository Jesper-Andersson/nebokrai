// "Hear it, write it" (/spelling): the words it plays, by what makes them hard
// to spell for someone who knows them by ear. The rule of each group is told in
// i18n.ts (spelling.rule), after a miss and on the page before a round.
//
// Each word has a recording by a person on Wikimedia Commons (checked against
// the whole dictionary, 2026-12-22), is said in the dictionary form, and is
// spelled one way only. Left out: words that sound just like another, and
// вчитель, which is as often written учитель.
//
// No Svelte, so `npm test` runs this file.

export const GROUPS = ['apostrophe', 'vowels', 'soft', 'double', 'changed', 'breath', 'joined'] as const;
export type SpellingGroup = (typeof GROUPS)[number];

export interface SpellingWord {
	/** With stress: м’я́со */
	word: string;
	means: string;
	group: SpellingGroup;
	/** A word of the same family in which the letter is heard: зе́млі, for земля́ */
	hear?: string;
}

/** `земля́ = earth, land < зе́млі`, a word to a line. */
const read = (group: SpellingGroup, block: string): SpellingWord[] => block.trim().split('\n').map((line) => {
	const [front, hear] = line.trim().split(' < ');
	const [word, means] = front.split(' = ');
	return { word, means, group, ...(hear && { hear }) };
});

export const SPELLING_WORDS: readonly SpellingWord[] = [
	...read('apostrophe', `
		м’я́со = meat
		п’ять = five
		де́в’ять = nine
		здоро́в’я = health
		ім’я́ = first name
		па́м’ять = memory
		комп’ю́тер = computer
		м’яки́й = soft
		п’я́тниця = Friday
		м’яч = ball
		об’є́кт = object
	`),
	...read('vowels', `
		земля́ = earth, land < зе́млі
		сестра́ = sister < се́стри
		село́ = village < се́ла
		весна́ = spring < ве́сни
		зима́ = winter < зи́ми
		писа́ти = to write < пи́ше
		вели́кий = big < ве́лич
		зеле́ний = green < зе́лень
		весе́лий = merry, cheerful < ве́село
		середа́ = Wednesday < се́реду
		вече́ря = supper < ве́чір
		живи́й = alive < жи́ти
		широ́кий = wide < ши́рший
		висо́кий = tall, high < ви́ще
	`),
	...read('soft', `
		день = day
		о́сінь = autumn
		сього́дні = today
		сіль = salt
		ба́тько = father
		дя́дько = uncle
		мале́нький = small
		пальто́ = coat
		кінь = horse
		гість = guest
		до́нька = daughter
		украї́нський = Ukrainian
	`),
	...read('double', `
		життя́ = life
		весі́лля = wedding
		воло́сся = hair
		обли́ччя = face
		знання́ = knowledge
		пита́ння = question
		навча́ння = studying
		стаття́ = article
		насі́ння = seeds
		камі́ння = stones
		взуття́ = footwear
	`),
	...read('changed', `
		боротьба́ = fight, struggle < боро́тися
		про́сьба = request < проси́ти
		ле́гко = easily < леге́нький
		вокза́л = railway station
		футбо́л = football, soccer
		рюкза́к = backpack
		шістна́дцять = sixteen < шо́стий
		шістдеся́т = sixty < шо́стий
		п’ятдеся́т = fifty < п’я́тий
		о́тже = so, therefore
	`),
	...read('breath', `
		ґа́нок = porch
		ґу́дзик = button
		ґрунт = soil
		гро́ші = money
		голова́ = head
		годи́на = hour
		го́лод = hunger
		нога́ = leg
		хліб = bread
		ха́та = house, home
		хвили́на = minute
		ву́хо = ear
		хо́лод = cold
	`),
	...read('joined', `
		ща́стя = happiness
		борщ = borshch
		дощ = rain
		пло́ща = square, area
		щока́ = cheek
		ще́дрий = generous
		джерело́ = spring, source
		бджола́ = bee
		джміль = bumblebee
		дзвін = bell
		дзе́ркало = mirror
		кукуру́дза = corn, maize
	`)
];
