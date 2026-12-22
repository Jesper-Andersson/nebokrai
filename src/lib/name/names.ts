// First names and how each is written in Ukrainian, for /your-name.
//
// Written by hand, not turned letter by letter: English spelling does not say
// how a name sounds (Sean is Шон, Hugh is Г'ю), and custom settles much of the
// rest (Hanna is Ганна, Heather Гізер or Хізер). A name that is
// not here gets no guess; the page says how to write it by its sound.
//
// The Ukrainian orthography of 2019 gives a sound like the g in "go" as г and
// allows ґ beside it in people's names (§ 122), so both stand where a name has one.
// Each spelling was looked up in VESUM, the big list of Ukrainian words, whose
// licence keeps it out of this file. It lacks about twenty of them (Єспер,
// Ділан, Грейс), which follow the same rules.

export interface Name {
	/** As it is written in Latin letters, the commonest first. Accents need no spelling of their own. */
	latin: readonly string[];
	/** The name of a man, of a woman, or one that is both. */
	of: 'm' | 'f' | 'mf';
	/** In Ukrainian, the stress marked: the usual spelling, then others in use. */
	uk: readonly string[];
	/** The Ukrainian name of the same origin, where it is another name to the ear. */
	kin?: string;
}

/**
 * A name on two lines is two names spelled alike: Jean is Джин, or the French Жан.
 * "Latin spellings | m, f or mf | Ukrainian spellings | Ukrainian relative"
 */
const LINES = `
Aaron|m|Ааро́н
Abigail|f|Е́бігейл, Е́біґейл
Adam|m|Ада́м
Adele|f|Аде́ль
Adrian|m|Е́дрієн, Адріа́н|Андріа́н
Agnes|f|А́гнес
Agnieszka|f|Агне́шка
Aidan, Aiden|m|Е́йден
Alan, Allan, Allen|m|А́лан, А́ллан
Albert|m|Альбе́рт
Alejandro|m|Алеха́ндро|Олекса́ндр
Alessandro|m|Алесса́ндро|Олекса́ндр
Alex|mf|А́лекс
Alexander|m|Алекса́ндер|Олекса́ндр
Alexandra|f|Алекса́ндра|Олекса́ндра
Alice|f|Алі́са, Е́ліс
Alina|f|Алі́на
Amanda|f|Ама́нда
Amelia|f|Аме́лія
Amy|f|Е́ймі
Ana, Anna|f|А́нна|Га́нна
Anders|m|А́ндерс|Андрі́й
Andrea|f|А́ндреа
Andrea|m|Андре́а|Андрі́й
Andreas|m|Андре́ас|Андрі́й
Andrew|m|Е́ндрю|Андрі́й
Andriy, Andrii, Andrij|m|Андрі́й
Andrzej|m|А́нджей|Андрі́й
Andy|m|Е́нді|Андрі́й
Angela|f|А́нджела, Анже́ла, А́нгела
Angelica, Angelika|f|Анжелі́ка
Anita|f|Ані́та
Ann, Anne|f|Енн|Га́нна
Annie|f|Е́нні|Га́нна
Anthony|m|Е́нтоні|Анто́н
Antonio|m|Анто́ніо|Анто́н
Anya, Ania|f|А́ня
Arthur, Artur|m|Арту́р
Ashley|f|Е́шлі
Astrid|f|А́стрід
Axel|m|А́ксель
Barbara|f|Ба́рбара|Варва́ра
Barry|m|Ба́ррі
Beatrice|f|Беатрі́че, Беатрі́с
Ben|m|Бен
Benjamin|m|Бе́нджамін|Веніамі́н
Betty|f|Бе́тті|Єлизаве́та
Bill|m|Білл
Birgitta|f|Біргі́тта
Bjorn|m|Б’єрн, Бйорн
Bob|m|Боб
Bohdan, Bogdan|m|Богда́н
Brandon|m|Бре́ндон
Brian, Bryan|m|Бра́ян
Bruce|m|Брюс
Camilla|f|Камі́лла, Камі́ла
Carl, Karl|m|Карл
Carlos|m|Ка́рлос
Carmen|f|Карме́н
Carol|f|Ке́рол
Caroline|f|Ке́ролайн, Каролі́на
Catherine, Katherine, Kathryn|f|Ке́трін|Катери́на
Charles|m|Чарльз
Charlie|mf|Ча́рлі
Charlotte|f|Шарло́тта
Chloe|f|Хло́я
Chris|mf|Кріс
Christian|m|Крістіа́н, Крі́стіан
Christina, Kristina|f|Крісті́на|Христи́на
Christine|f|Крісті́н|Христи́на
Christopher|m|Крі́стофер|Христофо́р
Claire, Clare|f|Клер
Clara, Klara|f|Кла́ра
Claudia|f|Кла́удія|Кла́вдія
Cynthia|f|Си́нтія
Daniel|m|Де́нієл, Да́нієль, Де́ніел, Да́ніель|Дани́ло
Daniela|f|Даніє́ла, Даніе́ла
Danny|m|Де́нні|Дани́ло
Daria, Dariia|f|Да́рія, Да́р’я
David|m|Де́від, Дави́д
Deborah, Debra|f|Де́бора
Denis, Dennis|m|Де́нніс, Дені́с|Дени́с
Denys|m|Дени́с
Diana|f|Діа́на
Diego|m|Діє́го
Dmytro, Dmitry, Dmitri|m|Дмитро́
Dominic, Dominik|m|Домі́нік
Donald|m|До́нальд
Dorothy|f|До́роті
Dylan|m|Ді́лан
Edward|m|Е́двард|Едуа́рд
Elena|f|Еле́на|Оле́на
Elisabeth, Elizabeth|f|Елі́забет|Єлизаве́та
Ella|f|Е́лла
Emil|m|Емі́ль
Emily|f|Е́мілі|Емі́лія
Emma|f|Е́мма
Eric, Erik|m|Е́рік
Ethan|m|І́тан
Eva|f|Є́ва
Eve|f|Ів|Є́ва
Felix|m|Фе́лікс
Fernando|m|Ферна́ндо
Filip, Philip, Phillip|m|Фі́ліп|Пили́п
Fiona|f|Фіо́на
Florence|f|Фло́ренс
Francesca|f|Франче́ска
Francesco|m|Франче́ско
Frank|m|Френк, Франк
Fredrik, Frederick|m|Фре́дрік, Фре́дерік
Gabriel|m|Габріє́ль, Ґабріє́ль, Габріе́ль|Гаври́ло
Gary|m|Ге́рі, Ґе́рі
Georg|m|Гео́рг, Ґео́рг|Гео́ргій
George|m|Джордж|Гео́ргій
Giovanni|m|Джова́нні|Іва́н
Giulia|f|Джу́лія|Ю́лія
Giuseppe|m|Джузе́ппе|Йо́сип
Grace|f|Грейс, Ґрейс
Greg|m|Грег, Ґреґ|Григо́рій
Gregory|m|Гре́горі, Ґре́ґорі|Григо́рій
Gunnar|m|Гу́ннар, Ґу́ннар
Gustav|m|Гу́став, Ґу́став
Halyna, Galina|f|Гали́на
Hanna, Hannah|f|Га́нна
Hans|m|Ганс|Іва́н
Harry|m|Га́ррі
Heather|f|Гі́зер, Хі́зер
Helen|f|Ге́лен|Оле́на
Helena|f|Геле́на|Оле́на
Henry|m|Ге́нрі
Hugo|m|Гу́го, Г’ю́го
Ian|m|І́єн, І́ан|Іва́н
Ihor, Igor|m|І́гор
Ingrid|f|І́нгрід
Irina, Iryna|f|Іри́на
Isaac|m|А́йзек|Ісаа́к
Isabel, Isabelle|f|Ізабе́ль
Isabella|f|Ізабе́лла
Ivan|m|Іва́н
Jack|m|Джек
Jacob, Jakob|m|Дже́йкоб, Я́коб|Я́ків
James|m|Джеймс
Jan|m|Ян|Іва́н
Jane|f|Джейн
Janet|f|Джа́нет, Дже́нет
Jason|m|Дже́йсон
Jean|m|Жан|Іва́н
Jean|f|Джин
Jeff|m|Джефф
Jeffrey, Geoffrey|m|Дже́ффрі
Jennifer|f|Дже́нніфер
Jenny|f|Дже́нні
Jeremy|m|Дже́ремі|Єремі́я
Jerry|m|Дже́ррі
Jesper|m|Є́спер
Jessica|f|Дже́ссіка
Jim|m|Джим
Joan|f|Джо́ан
Joanna|f|Джоа́нна, Йоа́нна
Joe|m|Джо|Йо́сип
Johan, Johann|m|Йо́ганн, Йо́ган, Ю́ган|Іва́н
Johannes|m|Йо́ганнес|Іва́н
John, Jon|m|Джон|Іва́н
Johnny|m|Джо́нні|Іва́н
Jonathan|m|Джо́натан
Jordan|m|Джо́рдан
Jorge|m|Хо́рхе|Гео́ргій
Jose|m|Хосе́|Йо́сип
Joseph|m|Джо́зеф|Йо́сип
Joshua|m|Джо́шуа
Joy|f|Джой
Juan|m|Хуа́н|Іва́н
Julia|f|Джу́лія, Ю́лія
Julian|m|Джу́ліан, Юліа́н
Julie|f|Жулі́, Джу́лі|Ю́лія
Jurgen, Juergen|m|Ю́рген|Ю́рій
Justin|m|Джа́стін
Karen|f|Ка́рен
Karin|f|Ка́рін|Катери́на
Karolina, Carolina|f|Каролі́на
Kate|f|Кейт|Катери́на
Kateryna, Katerina|f|Катери́на
Katie|f|Ке́йті|Катери́на
Keith|m|Кіт
Kelly|mf|Ке́ллі
Ken|m|Кен
Kenneth|m|Ке́ннет
Kevin|m|Ке́він
Kim|mf|Кім
Klaus, Claus|m|Кла́ус|Мико́ла
Krzysztof|m|Кши́штоф|Христофо́р
Kyle|m|Кайл
Larry|m|Ла́ррі
Lars|m|Ларс
Laura|f|Ла́ура, Ло́ра
Lauren|f|Ло́рен
Leo|m|Ле́о|Лев
Leonardo|m|Леона́рдо
Liam|m|Лі́ам
Lily|f|Лі́лі|Лі́лія
Linda|f|Лі́нда
Lisa|f|Лі́за
Logan|m|Ло́ган, Ло́ґан
Lorenzo|m|Лоре́нцо
Louis|m|Лу́їс, Луї́
Louise|f|Луї́за, Луї́з
Lucas, Lukas|m|Лу́кас|Лука́
Lucy|f|Лю́сі
Luigi|m|Луї́джі
Luis|m|Луї́с
Luke|m|Люк|Лука́
Lyudmyla, Liudmyla, Ludmila|f|Людми́ла
Magnus|m|Ма́гнус
Maksym, Maxim|m|Макси́м
Malgorzata|f|Малгожа́та|Маргари́та
Marco|m|Ма́рко|Марко́
Marcus, Markus|m|Ма́ркус|Марко́
Margaret|f|Ма́ргарет|Маргари́та
Maria|f|Марі́я
Marie|f|Марі́|Марі́я
Marina, Maryna|f|Мари́на
Mario|m|Ма́ріо
Mark, Marc|m|Марк|Марко́
Marta, Martha|f|Ма́рта
Martin|m|Ма́ртін|Марти́н
Mary|f|Ме́рі|Марі́я
Mason|m|Ме́йсон
Mateo|m|Мате́о|Матві́й
Mateusz|m|Мате́уш|Матві́й
Matt|m|Метт|Матві́й
Matteo|m|Матте́о|Матві́й
Matthew|m|Ме́ттью|Матві́й
Max|m|Макс|Макси́м
Megan|f|Ме́ган, Ме́ґан
Melissa|f|Мелі́сса
Mia|f|Мі́я
Michael|m|Майкл, Мі́хаель|Миха́йло
Michal|m|Мі́хал|Миха́йло
Michel|m|Міше́ль|Миха́йло
Michelle|f|Міше́ль
Miguel|m|Міге́ль, Міґе́ль|Миха́йло
Mikael|m|Мікае́ль|Миха́йло
Mike|m|Майк|Миха́йло
Mohamed, Mohammed, Muhammad|m|Муха́ммед, Моха́мед, Муха́ммад
Monica, Monika|f|Мо́ніка
Mykhailo|m|Миха́йло
Mykola|m|Мико́ла
Nadia, Nadiia|f|Наді́я, На́дя
Nancy|f|Не́нсі
Naomi|f|Нао́мі
Natalia, Nataliia, Natalya|f|Ната́лія
Natalie, Nathalie|f|На́талі, Наталі́|Ната́лія
Natasha|f|Ната́ша
Nathan|m|На́тан, Не́йтан
Neil, Neal|m|Ніл
Nicholas|m|Ні́колас|Мико́ла
Nick|m|Нік|Мико́ла
Nicolas|m|Ніколя́, Ні́колас|Мико́ла
Nicole|f|Ніко́ль
Niklas|m|Ні́клас|Мико́ла
Nina|f|Ні́на
Noah|m|Но́а|Ной
Oksana|f|Окса́на
Oleh, Oleg|m|Оле́г
Oleksandr|m|Олекса́ндр
Oleksandra|f|Олекса́ндра
Olena|f|Оле́на
Olga, Olha|f|О́льга
Oliver|m|О́лівер
Olivia|f|Олі́вія
Olya, Olia|f|О́ля
Oscar, Oskar|m|О́скар
Pablo|m|Па́бло|Павло́
Pamela|f|Паме́ла
Patricia|f|Патри́ція
Patrick, Patrik|m|Па́трік, Па́трик
Paul|m|Пол, Па́уль|Павло́
Paula|f|По́ла, Па́ула
Pavlo|m|Павло́
Pedro|m|Пе́дро|Петро́
Peter|m|Пі́тер, Пе́тер|Петро́
Petro|m|Петро́
Pierre|m|П’єр|Петро́
Piotr|m|Пйотр, Пьотр|Петро́
Rachel|f|Ре́йчел|Рахі́ль
Rafael, Raphael|m|Рафае́ль, Рафаї́л
Rebecca|f|Ребе́кка, Ребе́ка
Richard|m|Рі́чард
Robert|m|Ро́берт
Robin|mf|Ро́бін
Roger|m|Ро́джер
Ronald|m|Ро́нальд
Rosa|f|Ро́за
Rose|f|Ро́уз|Ро́за
Ross|m|Росс
Roy|m|Рой
Ruth|f|Рут, Руф
Ryan|m|Ра́ян
Sam|mf|Сем
Samantha|f|Сама́нта
Samuel|m|Се́мюел, Са́муель|Саму́їл
Sandra|f|Са́ндра
Sara, Sarah|f|Са́ра
Sasha|mf|Са́ша
Scott|m|Скотт
Sean, Shaun, Shawn|m|Шон|Іва́н
Sebastian|m|Себастіа́н, Себастья́н
Sergio|m|Се́рхіо, Се́рджо|Сергі́й
Serhiy, Serhii, Sergey, Sergei|m|Сергі́й
Sharon|f|Ше́рон
Simon|m|Са́ймон, Сімо́н|Семе́н
Sofia, Sofiia, Sophia|f|Софі́я
Sonia, Sonya|f|Со́ня
Sophie|f|Софі́|Софі́я
Stefan|m|Сте́фан, Стефа́н|Степа́н
Stephanie|f|Сте́фані|Стефа́нія
Stephen, Steven|m|Сті́вен|Степа́н
Steve|m|Стів|Степа́н
Susan|f|Сью́зен, Сью́зан
Susanna, Suzanna|f|Суса́нна
Sven|m|Свен
Svitlana, Svetlana|f|Світла́на
Taras|m|Тара́с
Tatiana, Tetiana|f|Тетя́на
Taylor|mf|Те́йлор
Teresa, Theresa|f|Тере́за
Thomas, Tomas|m|То́мас|Хома́
Tim|m|Тім|Тимофі́й
Timothy|m|Ті́моті|Тимофі́й
Tom|m|Том|Хома́
Tomasz|m|То́маш|Хома́
Tony|m|То́ні|Анто́н
Tyler|m|Та́йлер
Ursula|f|У́рсула
Valentina|f|Валенти́на
Valeria, Valeriia|f|Вале́рія
Vanessa|f|Ване́сса
Victor, Viktor|m|Ві́ктор
Victoria, Viktoria|f|Вікто́рія
Vincent|m|Ві́нсент
Volodymyr, Vladimir|m|Володи́мир
William|m|Ві́льям
Wojciech|m|Во́йцех
Wolfgang|m|Во́льфганг, Во́льфґанґ
Yaroslav|m|Яросла́в
Yulia, Yuliia|f|Ю́лія
Yuriy, Yurii, Yuri|m|Ю́рій
Zoe|f|Зо́я, Зо́ї
`;

/** What stands between two bars, at its commas. */
const parts = (list: string) => list.split(',').map((each) => each.trim());

export const NAMES: readonly Name[] = LINES.trim().split('\n').map((line) => {
	const [latin, of, uk, kin] = line.split('|');
	return { latin: parts(latin), of: of as Name['of'], uk: parts(uk), ...(kin ? { kin } : {}) };
});

/** A name as it is looked up: small letters, no accents, spaces or signs. José and Jose are one. */
export const nameKey = (text: string): string => text
	.toLowerCase()
	.replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/æ/g, 'ae').replace(/ß/g, 'ss')
	// й and ї come apart into a letter and a mark too, and must stay what they are
	.replace(/[^\u0400-\u04ff]+/gu, (part) => part.normalize('NFD').replace(/[^a-z]/g, ''));

const byKey = new Map<string, Name[]>();
for (const name of NAMES) {
	// The Ukrainian spellings as well: someone may type Оксана
	const keys = new Set([...name.latin, ...name.uk].map((each) => nameKey(each.replaceAll('\u0301', ''))));
	for (const key of keys) byKey.set(key, [...(byKey.get(key) ?? []), name]);
}

/** The names spelled so: none, one, or two that look alike. */
export const findNames = (typed: string): readonly Name[] => byKey.get(nameKey(typed)) ?? [];
