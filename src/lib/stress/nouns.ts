// What the stress practice (/stress) asks besides the learner's own words:
// nouns whose stress moves to another syllable in the plural or the
// accusative (рука́, but ру́ки and ру́ку), nouns like them whose stress stays,
// so that "it moves" is not always the answer, and spellings that are two
// words told apart by stress alone (за́мок, замо́к).
//
// Picked by hand among the 2,600 commonest nouns. Left out: those with two
// accepted stresses in the form asked (та́нці, танці́), and those where
// dictionaries disagree (дочка́, до́чка; во́ду, воду́). tests/stress-round.test.ts checks
// every form against the dictionary.

export type FormName = 'plural' | 'accusative';

export interface NounForm {
	/** The dictionary form, with stress: рука́ */
	base: string;
	/** The form asked, with stress: ру́ки */
	text: string;
	form: FormName;
	/** What the form means: hands */
	meaning: string;
}

const list = (form: FormName, rows: string): NounForm[] =>
	rows.trim().split('\n').map((row) => {
		const [base, text, ...meaning] = row.trim().split(' ');
		return { base, text, form, meaning: meaning.join(' ') };
	});

export const NOUN_FORMS: readonly NounForm[] = [
	// From the ending to the stem
	...list('plural', `
		рука́ ру́ки hands
		нога́ но́ги legs
		голова́ го́лови heads
		сестра́ се́стри sisters
		гора́ го́ри mountains
		стіна́ сті́ни walls
		ціна́ ці́ни prices
		сторона́ сто́рони sides
		вікно́ ві́кна windows
		село́ се́ла villages
		вино́ ви́на wines
		число́ чи́сла numbers
		крило́ кри́ла wings
		яйце́ я́йця eggs
		плече́ пле́чі shoulders
		джерело́ джере́ла springs, sources`),
	// From the stem to the ending
	...list('plural', `
		мі́сто міста́ cities
		сло́во слова́ words
		мі́сце місця́ places
		мо́ре моря́ seas
		по́ле поля́ fields
		се́рце серця́ hearts
		ті́ло тіла́ bodies
		пра́во права́ rights
		жі́нка жінки́ women
		кни́жка книжки́ books
		ду́мка думки́ thoughts
		зі́рка зірки́ stars
		ча́шка чашки́ cups
		сторі́нка сторінки́ pages
		пі́сня пісні́ songs
		чолові́к чоловіки́ men
		ба́тько батьки́ parents
		лі́кар лікарі́ doctors
		го́лос голоси́ voices
		ве́чір вечори́ evenings
		мі́сяць місяці́ months
		о́стрів острови́ islands
		бе́рег береги́ shores
		ко́лір кольори́ colours
		літа́к літаки́ aeroplanes
		по́їзд поїзди́ trains`),
	// One syllable on
	...list('plural', `
		де́рево дере́ва trees
		о́зеро озе́ра lakes
		ко́лесо коле́са wheels
		дзе́ркало дзерка́ла mirrors`),
	// It stays
	...list('plural', `
		маши́на маши́ни cars
		кни́га кни́ги books
		шко́ла шко́ли schools
		доро́га доро́ги roads
		кімна́та кімна́ти rooms
		годи́на годи́ни hours
		краї́на краї́ни countries
		ву́лиця ву́лиці streets
		пробле́ма пробле́ми problems
		кварти́ра кварти́ри flats
		причи́на причи́ни reasons
		буди́нок буди́нки buildings
		магази́н магази́ни shops
		телефо́н телефо́ни telephones
		ти́ждень ти́жні weeks
		пра́вило пра́вила rules
		лі́жко лі́жка beds`),
	// The accusative of a noun in -а́ or -я́: some move, some do not
	...list('accusative', `
		рука́ ру́ку hand
		нога́ но́гу leg
		голова́ го́лову head
		гора́ го́ру mountain
		земля́ зе́млю earth, land
		душа́ ду́шу soul
		сторона́ сто́рону side
		сестра́ сестру́ sister
		війна́ війну́ war
		стіна́ стіну́ wall
		ціна́ ціну́ price
		трава́ траву́ grass
		мета́ мету́ goal`)
];

export interface Reading {
	text: string;
	meaning: string;
}

/** Two words of one spelling, each asked by its meaning. */
export const PAIRS: readonly (readonly [Reading, Reading])[] = [
	[{ text: 'за́мок', meaning: 'castle' }, { text: 'замо́к', meaning: 'lock' }],
	[{ text: 'му́ка', meaning: 'torment' }, { text: 'мука́', meaning: 'flour' }],
	[{ text: 'о́рган', meaning: 'organ of the body' }, { text: 'орга́н', meaning: 'organ, the instrument' }],
	[{ text: 'пла́чу', meaning: 'I cry' }, { text: 'плачу́', meaning: 'I pay' }],
	[{ text: 'му́зика', meaning: 'music' }, { text: 'музи́ка', meaning: 'musician' }],
	[{ text: "сім'я́", meaning: 'family' }, { text: "сі́м'я", meaning: 'seed' }]
];
