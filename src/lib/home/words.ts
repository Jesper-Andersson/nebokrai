// Words from home (/from-home): what a person who grew up with Ukrainian in the
// family may have heard there, and the word used across Ukraine. кобіта is a
// woman in Galicia, and a search for it said "woman" and nothing more, so
// nobody could tell it from жінка (a review as such a visitor, 2026-12-22).
//
// Chosen by hand: everyday words of the family, the kitchen and the house, from
// western Ukraine above all, where most families abroad came from; words spelled
// as before 1933 (or as the diaspora went on spelling them); Russian words said
// in a Ukrainian way; and English ones said in Canada. Left out: a word that is
// standard as well (бавитися, нині, парасоля, люстро, пательня, цинамон), and склеп, which is among the
// look-alikes. The home words have no stress mark: for many of them no
// dictionary here gives one, and whoever knows the word knows how it is said.
// Written by an AI and read by others; no native speaker has read the list.
//
// No Svelte, so `npm test` runs this file.

/** What kind of word it is: regional, an older spelling, from Russian, from English. */
export const KINDS = ['region', 'older', 'russian', 'english'] as const;
export type HomeKind = (typeof KINDS)[number];

/** The parts of the list, in order; the regional words are many, so they have four. */
export const PARTS = ['family', 'food', 'house', 'everyday', 'older', 'russian', 'english'] as const;
export type HomePart = (typeof PARTS)[number];

export interface HomeWord {
	/** Without stress: вуйко */
	word: string;
	means: string;
	/** The word used across Ukraine, with stress: дя́дько */
	say: string;
	/** The entry to open for it, where `say` is a plural: ту́фля for ту́флі */
	entry?: string;
	part: HomePart;
	kind: HomeKind;
}

const kindOf = (part: HomePart): HomeKind => (KINDS.includes(part as HomeKind) ? (part as HomeKind) : 'region');

/** `вуйко = uncle = дя́дько`, a word to a line; `мешти = shoes = ту́флі < ту́фля` with an entry of its own. */
const read = (part: HomePart, block: string): HomeWord[] => block.trim().split('\n').map((line) => {
	const [front, entry] = line.trim().split(' < ');
	const [word, means, say] = front.split(' = ');
	return { word, means, say, part, kind: kindOf(part), ...(entry && { entry }) };
});

export const HOME_WORDS: readonly HomeWord[] = [
	...read('family', `
		вуйко = uncle (mother’s brother) = дя́дько
		стрийко = uncle (father’s brother) = дя́дько
		цьоця = aunt = ті́тка
		тета = aunt = ті́тка
		вуйна = aunt (mother’s brother’s wife) = ті́тка
		дзядзьо = grandfather = діду́сь
		кобіта = woman = жі́нка
		коліжанка = friend (a girl or woman) = по́друга
	`),
	...read('food', `
		бараболя = potato = карто́пля
		бульба = potato = карто́пля
		зупа = soup = суп
		гербата = tea = чай
		пляцок = cake baked in a tray = пирі́г
		трускавка = strawberry = полуни́ця
		ябко = apple = я́блуко
		андрути = wafers = ва́флі < ва́фля
		горівка = vodka = горі́лка
		фляшка = bottle = пля́шка
		лижка = spoon = ло́жка
	`),
	...read('house', `
		стрих = attic = гори́ще
		пец = stove = піч
		обрус = tablecloth = ска́терть
		коц = blanket = ко́вдра
		креденс = kitchen cupboard = буфе́т
		мешти = shoes = ту́флі < ту́фля
		маринарка = jacket = піджа́к
		нагавиці = trousers = штани́
		пулярес = wallet = гамане́ць
		ружа = rose = троя́нда
		когут = rooster = пі́вень
		ровер = bicycle = велосипе́д
		двірець = railway station = вокза́л
	`),
	...read('everyday', `
		файний = nice, pretty = га́рний
		файно = well, nicely = га́рно
		видіти = to see = ба́чити
		завше = always = за́вжди
		троха = a little = тро́хи
		тутка = here = тут
		кілько = how many, how much = скі́льки
		шпацер = a walk = прогу́лянка
		вакації = holidays = кані́кули
		бздура = nonsense = дурни́ця
		кавалок = piece = шмато́к
	`),
	...read('older', `
		кляса = class = клас
		плян = plan = план
		лямпа = lamp = ла́мпа
		клюб = club = клуб
		чоколяда = chocolate = шокола́д
		хемія = chemistry = хі́мія
		діяспора = diaspora = діа́спора
		Европа = Europe = Євро́па
	`),
	...read('russian', `
		понімати = to understand = розумі́ти
		получати = to receive = отри́мувати
		нада = need to = тре́ба
		січас = now = за́раз
		тоже = also = теж
		даже = even = на́віть
		вопше = in general, at all = взагалі́
		наоборот = the other way round = навпаки́
		канєшно = of course = звича́йно
		почті = almost = ма́йже
		дєдушка = grandfather = діду́сь
		спасіба = thank you = дя́кую
	`),
	...read('english', `
		трак = truck = вантажі́вка
		кара = car = маши́на
		рісіт = receipt = чек
		гаммер = hammer = молото́к
		денсувати = to dance = танцюва́ти
	`)
];
