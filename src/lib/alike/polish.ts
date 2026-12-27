// Everyday Polish words, for a search. A Pole who learns Ukrainian types the
// word they have, and on 2026-12-27, of 369 everyday ones tried here, 268 gave
// no result (dziękuję, gdzie, kobieta), 79 gave another word first and 22 the
// right one. Only the look-alikes (words.ts) were answered. A word goes here
// when its own search does not find the Ukrainian one: kawa, woda and stary are
// read as Latin letters and do.
//
// Chosen by hand from the commonest words of Polish film subtitles
// (FrequencyWords). Written by an AI and read by another; no native speaker has
// read them. tests/look-alikes.test.ts holds the rules.
//
// Not sent to the visitor, as the look-alikes' notes are not. No Svelte, so
// `npm test` runs this file.
import type { Db } from '../search/db.ts';
import { plain } from '../search/normalize.ts';
import { englishWords, search, type SearchOptions } from '../search/search.ts';
import type { LookupResult } from '../search/suggest.ts';
import { unmarked, type AlikeNote } from './notes.ts';

/**
 * `the word, more of its forms = meaning = what to say`. The first is the one
 * shown: who types chcę reads of chcieć. Without Polish keys (dziekuje) is
 * understood too and needs no line. What to say is a headword of the
 * dictionary, so it can be pressed.
 */
const LINES = `
	dziękuję, dziękuje, dzięki = thank you, thanks = дя́кую
	proszę = please; here you are = будь ла́ска
	przepraszam = sorry; excuse me = ви́бачте
	cześć = hi = приві́т
	dzień dobry = good morning, good afternoon = до́брий де́нь
	dobry wieczór = good evening = до́брий ве́чір
	dobranoc = good night = добра́ніч
	do widzenia = goodbye = до поба́чення
	do zobaczenia = see you = до зу́стрічі
	na razie = bye, see you = бува́й
	nie ma za co = you're welcome = нема́ за́ що
	na zdrowie = cheers = бу́дьмо
	kocham cię = I love you (to a partner) = я тебе́ коха́ю
	jak się masz = how are you = як спра́ви
	wszystkiego najlepszego = happy birthday = з днем наро́дження
	wesołych świąt = happy holidays = зі свя́том
	co = what = що
	kto = who = хто
	gdzie = where = де
	kiedy = when = коли́
	dlaczego, czemu = why = чому́
	dlatego = that is why = тому́
	ponieważ = because = тому́ що
	który, która, które = which = яки́й
	ile = how much, how many = скі́льки
	dokąd = where to = куди́
	skąd = where from = зві́дки
	czy = whether = чи
	jeśli, jeżeli = if = якщо́
	gdy = when = коли́
	żeby = so that = щоб
	albo, lub = or = або́
	więc = so, then = о́тже
	także, również = also = та́кож
	jeszcze = still, yet = ще
	już = already = вже
	teraz = now = за́раз
	dzisiaj, dziś = today = сього́дні
	jutro = tomorrow = за́втра
	wczoraj = yesterday = вчо́ра
	zawsze = always = за́вжди
	nigdy = never = ніко́ли
	często = often = ча́сто
	czasem, czasami = sometimes = і́ноді
	wcześnie = early = ра́но
	późno = late = пі́зно
	później = later = пізні́ше
	potem = then, after that = по́тім
	wtedy = then, at that time = тоді́
	wkrótce = soon = незаба́ром
	natychmiast = immediately = нега́йно
	tutaj = here = тут
	wszędzie = everywhere = скрізь
	blisko = near, close = бли́зько
	bardzo = very = ду́же
	trochę = a little = тро́хи
	dużo, wiele = much, many = бага́то
	więcej = more = бі́льше
	mniej = less = ме́нше
	dość = enough = до́сить
	tylko = only = ті́льки
	razem = together = ра́зом
	może = maybe = можли́во
	oczywiście = of course = звича́йно
	naprawdę = really = спра́вді
	właśnie = exactly, precisely = са́ме
	prawie = almost = ма́йже
	szybko = quickly, fast = шви́дко
	dobrze = well, good = до́бре
	źle = badly = пога́но
	łatwo = easily = ле́гко
	ciężko = hard, heavily = ва́жко
	wszystko = everything = все
	wszyscy = everyone = усі́
	nic = nothing = нічо́го
	nikt = nobody = ніхто́
	ktoś = someone = хтось
	coś = something = щось
	każdy, każda, każde = each, every = ко́жний
	żaden = none, no = жо́ден
	nawet = even = на́віть
	przez = through = че́рез
	przed = before, in front of = пе́ред
	między = between = між
	przeciwko = against = про́ти
	dla = for = для
	według = according to = згі́дно з
	podczas = during = під ча́с
	zamiast = instead of = за́мість
	wokół = around = навко́ло
	być, jestem, jesteś, jesteśmy, będzie, będę = to be = бу́ти
	mieć, masz = to have = ма́ти
	chcieć, chcę, chcesz = to want = хоті́ти
	móc, mogę, możesz = can, to be able to = могти́
	musieć, muszę, musisz = must, to have to = му́сити
	wiedzieć, wiem, wiesz = to know = зна́ти
	mówić, mówię, mówisz = to speak, to say = говори́ти
	powiedzieć, powiedz = to say, to tell = сказа́ти
	rozumieć = to understand = розумі́ти
	robić, robisz = to do, to make = роби́ти
	zrobić = to do, to make = зроби́ти
	iść, idę, idziesz, idź = to go = йти
	chodzić = to walk, to go = ходи́ти
	chodź = come here = ходи́ сюди́
	jechać, jadę, jedziemy = to go (by car, train) = ї́хати
	jeść = to eat = ї́сти
	pić = to drink = пи́ти
	spać = to sleep = спа́ти
	myśleć, myślę = to think = ду́мати
	widzieć, widzę, widzisz = to see = ба́чити
	zobaczyć, zobacz = to see = поба́чити
	patrzeć, patrz = to look = диви́тися
	słyszeć = to hear = чу́ти
	słuchać, słuchaj = to listen = слу́хати
	czytać = to read = чита́ти
	pisać = to write = писа́ти
	kupić = to buy = купи́ти
	kupować = to buy = купува́ти
	sprzedać = to sell = прода́ти
	płacić = to pay = плати́ти
	pracować, pracuję, pracuje = to work = працюва́ти
	mieszkać, mieszkam = to live (somewhere) = жи́ти
	żyć = to live = жи́ти
	kochać, kocham = to love = люби́ти
	lubić, lubię = to like = люби́ти
	czekać, czekaj = to wait = чека́ти
	pomóc = to help = допомогти́
	pomagać = to help = допомага́ти
	potrzebować, potrzebuję = to need = потребува́ти
	szukać, szukam = to look for = шука́ти
	znaleźć = to find = знайти́
	zacząć = to begin = поча́ти
	skończyć = to finish = закі́нчити
	otworzyć = to open (a door) = відчини́ти
	zamknąć = to close (a door) = зачини́ти
	wziąć, weź = to take = взя́ти
	dać = to give = да́ти
	dostać = to get = отри́мати
	przyjść = to come = прийти́
	wyjść = to go out = ви́йти
	wrócić = to come back = поверну́тися
	zostać = to stay = залиши́тися
	pamiętać, pamiętam = to remember = пам'ята́ти
	zapomnieć = to forget = забу́ти
	uczyć się = to learn = вчи́тися
	rozmawiać = to talk = розмовля́ти
	pytać = to ask = пита́ти
	odpowiedzieć = to answer = відповісти́
	tłumaczyć = to translate = переклада́ти
	śpiewać = to sing = співа́ти
	tańczyć = to dance = танцюва́ти
	gotować = to cook = готува́ти
	siedzieć = to sit = сиді́ти
	wierzyć = to believe = ві́рити
	umrzeć = to die = поме́рти
	urodzić się = to be born = народи́тися
	ludzie = people = лю́ди
	mężczyzna = man = чолові́к
	kobieta = woman = жі́нка
	dziecko = child = дити́на
	dzieci = children = ді́ти
	chłopak, chłopiec = boy = хло́пець
	dziewczyna = girl = ді́вчина
	dziewczynka = little girl = ді́вчинка
	ojciec = father = ба́тько
	matka = mother = ма́ти
	rodzice = parents = батьки́
	rodzina = family = сім'я́
	siostra = sister = сестра́
	córka = daughter = дочка́
	mąż = husband = чолові́к
	żona = wife = дружи́на
	babcia = grandmother = бабу́ся
	dziadek = grandfather = діду́сь
	wujek = uncle = дя́дько
	przyjaciel = friend = друг
	przyjaciółka = friend (a woman) = по́друга
	sąsiad = neighbour = сусі́д
	miasto = city, town = мі́сто
	wieś = village = село́
	ulica = street = ву́лиця
	dom = house, home = дім
	mieszkanie = flat, apartment = кварти́ра
	pokój = room = кімна́та
	kuchnia = kitchen = ку́хня
	łazienka = bathroom = ва́нна кімна́та
	drzwi = door = две́рі
	stół = table = стіл
	szafa = wardrobe = ша́фа
	szkoła = school = шко́ла
	nauczyciel = teacher = вчи́тель
	nauczycielka = teacher (a woman) = вчи́телька
	uczeń = pupil = у́чень
	książka = book = кни́га
	słowo = word = сло́во
	język = language = мо́ва
	zdanie = sentence = ре́чення
	pytanie = question = пита́ння
	odpowiedź = answer = ві́дповідь
	praca = work, job = робо́та
	pieniądze = money = гро́ші
	cena = price = ціна́
	rachunek = bill = раху́нок
	szpital = hospital = ліка́рня
	lekarz = doctor = лі́кар
	kościół = church = це́рква
	dworzec = station = вокза́л
	pociąg = train = по́їзд
	samochód = car = маши́на
	samolot = plane = літа́к
	lotnisko = airport = аеропо́рт
	rower = bicycle = велосипе́д
	droga = road, way = доро́га
	kraj = country = краї́на
	Polska = Poland = По́льща
	granica = border = кордо́н
	świat = world = світ
	ziemia = earth, land = земля́
	niebo = sky = не́бо
	słońce = sun = со́нце
	księżyc = moon = мі́сяць
	gwiazda = star = зі́рка
	morze = sea = мо́ре
	rzeka = river = рі́чка
	las = forest = ліс
	drzewo = tree = де́рево
	kwiat = flower = кві́тка
	deszcz = rain = дощ
	śnieg = snow = сніг
	wiatr = wind = ві́тер
	ciepło = warm = те́пло
	zimno = cold = хо́лодно
	wiosna = spring = весна́
	lato = summer = лі́то
	jesień = autumn = о́сінь
	dzień = day = день
	noc = night = ніч
	wieczór = evening = ве́чір
	tydzień = week = ти́ждень
	miesiąc = month = мі́сяць
	rok = year = рік
	czas = time = час
	godzina = hour = годи́на
	święto = holiday = свя́то
	Boże Narodzenie = Christmas = Різдво́
	Wielkanoc = Easter = Вели́кдень
	poniedziałek = Monday = понеді́лок
	wtorek = Tuesday = вівто́рок
	środa = Wednesday = середа́
	czwartek = Thursday = четве́р
	piątek = Friday = п'я́тниця
	sobota = Saturday = субо́та
	niedziela = Sunday = неді́ля
	styczeń = January = сі́чень
	luty = February = лю́тий
	marzec = March = бе́резень
	kwiecień = April = кві́тень
	maj = May = тра́вень
	czerwiec = June = че́рвень
	lipiec = July = ли́пень
	sierpień = August = се́рпень
	wrzesień = September = ве́ресень
	październik = October = жо́втень
	grudzień = December = гру́день
	jeden = one = оди́н
	trzy = three = три
	cztery = four = чоти́ри
	pięć = five = п'ять
	sześć = six = шість
	siedem = seven = сім
	osiem = eight = ві́сім
	dziewięć = nine = де́в'ять
	dziesięć = ten = де́сять
	tysiąc = thousand = ти́сяча
	pierwszy = first = пе́рший
	ostatni = last = оста́нній
	jedzenie = food = ї́жа
	śniadanie = breakfast = сніда́нок
	obiad = lunch, dinner = обі́д
	kolacja = supper, dinner = вече́ря
	chleb = bread = хліб
	mięso = meat = м'я́со
	ser = cheese = сир
	masło = butter = ма́сло
	mleko = milk = молоко́
	jajko = egg = яйце́
	ziemniak, ziemniaki = potato = карто́пля
	warzywo, warzywa = vegetable = о́воч
	owoce = fruit = фрукт
	jabłko = apple = я́блуко
	herbata = tea = чай
	cukier = sugar = цу́кор
	sól = salt = сіль
	pierogi = filled dumplings = варе́ник
	zupa = soup = суп
	głowa = head = голова́
	ręka = hand, arm = рука́
	twarz = face = обли́ччя
	zdrowie = health = здоро́в'я
	życie = life = життя́
	śmierć = death = смерть
	miłość = love = любо́в
	szczęście = happiness, luck = ща́стя
	nadzieja = hope = наді́я
	wojna = war = війна́
	wolność = freedom = свобо́да
	pomoc = help = допомо́га
	rzecz = thing = річ
	miejsce = place = мі́сце
	imię = first name = ім'я́
	nazwisko = surname = прі́звище
	pies = dog = соба́ка
	kot = cat = кіт
	ptak = bird = птах
	koń = horse = кінь
	krowa = cow = коро́ва
	duży, wielki = big = вели́кий
	mały = small = мали́й
	młody = young = молоди́й
	piękny = beautiful = прекра́сний
	ładny = pretty, nice = га́рний
	zły = bad = пога́ний
	łatwy = easy = легки́й
	trudny = difficult = важки́й
	szczęśliwy = happy = щасли́вий
	smutny = sad = сумни́й
	zmęczony = tired = вто́млений
	głodny = hungry = голо́дний
	chory = ill = хво́рий
	zdrowy = healthy = здоро́вий
	biały = white = бі́лий
	czarny = black = чо́рний
	czerwony = red = черво́ний
	niebieski = blue = си́ній
	zielony = green = зеле́ний
	żółty = yellow = жо́втий
	brązowy = brown = кори́чневий
	różowy = pink = роже́вий
	szary = grey = сі́рий
	drogi = expensive; dear = дороги́й
	tani = cheap = деше́вий
`;

export const POLISH_WORDS = LINES.trim().split('\n').map((line) => {
	const [spelled, means, say] = line.trim().split(' = ');
	const spellings = spelled.split(', ');
	return { spellings, means: means.replaceAll("'", '’'), say };
});

const noted = (key: (spelling: string) => string) => new Map(POLISH_WORDS.toReversed().flatMap(({ spellings, means, say }) =>
	spellings.map((spelling): [string, AlikeNote] => [key(spelling), { lang: 'pl', word: spellings[0], means, say, also: false }])));
/** As Poles write them: pomoc is the noun "help". */
const WRITTEN = noted((spelling) => spelling.toLowerCase());
/** And without the Polish keys, or with some of them (dziekuję), where that is not another word: pomóc typed plainly is pomoc. */
const PLAINLY = noted(unmarked);

const keyOf = (query: string) => query.normalize('NFC').toLowerCase().replace(/[\s.,…!?]+$/, '').trim();

/** The Polish word typed, as a note. */
export const polishTyped = (query: string): AlikeNote | null =>
	WRITTEN.get(keyOf(query)) ?? PLAINLY.get(unmarked(keyOf(query))) ?? null;

const LOOSE = new Set<string | undefined>(['prefix', 'english_mention']);
/** Read as Latin letters, and then as another form or by ear: wojna is war, and gave во́їн, a warrior. */
const BY_EAR = new Set<string | undefined>(['latin_form', 'latin_loose']);

/**
 * A search's answer for a Polish word: the note, and the Ukrainian word's card.
 * The card takes the place of what was found only by its first letters or a
 * guess (miasto gave "meat" among its guesses), and of anything found for a
 * word typed with its Polish letters, which nobody writes Ukrainian with: mąż
 * showed ointment. What a plain spelling found by its first letters or by ear
 * stays under the card: dom is also the start of до́ма, and morze may be морж.
 * Where a plain spelling finds something for certain, that stays first and the
 * note is under it (pies is English too), and without its Polish letters (zona,
 * for żona) it is taken for the English or Ukrainian word alone.
 */
export async function withPolish(db: Db, answer: LookupResult, options: SearchOptions = {}): Promise<LookupResult> {
	const alike = answer.alike ?? (answer.home ? null : polishTyped(answer.query));
	if (alike?.lang !== 'pl') return answer;
	const typed = keyOf(answer.query);
	const [first] = answer.results;
	const sure = first && !LOOSE.has(first.match);
	// A look-alike (sklep) keeps the word it looks like, with its note under it
	if (sure && answer.alike) return answer;
	const plainly = unmarked(typed) === typed;
	if (sure && plainly && (!BY_EAR.has(first.match) || plain(first.word) === plain(alike.say))) {
		// jestes found the joke by "jest", whose meaning does not have the word
		const itself = first.match === 'latin' ||
			(first.match === 'english' && first.glosses.some((gloss) => englishWords(gloss.toLowerCase()).includes(typed)));
		const answered = plain(first.word) === plain(alike.say) || (itself && !WRITTEN.has(typed));
		return answered ? answer : { ...answer, alike };
	}
	// The entry with the meaning first: luty is лю́тий "February" and not "fierce"
	const meant = new Set(englishWords(alike.means.toLowerCase()).filter((word) => word !== 'to' && word !== 'a'));
	const other = (glosses: string[]) => Number(!glosses.some((gloss) => englishWords(gloss.toLowerCase()).some((word) => meant.has(word))));
	const cards = (await search(db, plain(alike.say), options)).filter((r) => r.match === 'word')
		.sort((a, b) => other(a.glosses) - other(b.glosses));
	if (!cards.length) return { ...answer, alike };
	const kept = plainly ? answer.results.filter((r) => (r.match === 'prefix' || BY_EAR.has(r.match)) && !cards.some(({ id }) => id === r.id)) : [];
	const results = [...cards, ...kept].slice(0, options.limit ?? 20);
	const { corrected: _, sentences: __, taught: ___, ...rest } = answer;
	return { ...rest, results, suggestions: [], alike };
}
