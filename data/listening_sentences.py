#!/usr/bin/env python3
"""Make the sentences of "Listen and fill in" (/listening): a sentence is heard, one word is missing.

Usage:
    python3 data/listening_sentences.py nebokrai.db --freq data/raw/uk_full.txt [--propose N]

Needs the whole dictionary (data/README.md), not the small one of the tests,
and the word counts it is built with. Nothing is shown that nobody has read:

1. --propose N prints up to N more sentences a level that would do, each with
   its stress marks, its missing word and its choices. Read them, and add a line
   for each to data/listening-sentences.tsv: `ok`, or why not.
2. Without it, the script writes src/lib/listen/sentences.ts from the lines
   marked ok. It stops if one of them no longer passes.
3. data/spoken_lines.py --listening then has the computer voice read them.

What a sentence must be. From Tatoeba, shown as it is there, with the top score
for natural Ukrainian and no flag (docs/sentence-rating.md), 3 to 9 words, no
figures. Every word of two syllables or more has one stress in the dictionary,
since the voice says what the marks say; SETTLED and `stressed` below decide a
few very common words by hand, and any other word with two (руки, слова) leaves
its sentence out. The level is that of its least common word.

The choices. Clozemaster offers any four words, and three of them can be
dismissed without listening. Here a wrong choice is another form of the same
word or a word that sounds like it, a little shorter or longer, and about as
common. No two may be told apart by spelling alone: they are compared by sound
(`sound`), where unstressed е and и are one, as are с and з before a voiceless
consonant, and a soft consonant and its hard one.

Only the Python standard library is used.
"""
import argparse
import csv
import json
import re
import sqlite3
from collections import Counter, defaultdict
from functools import cache
from pathlib import Path

from import_wiktionary import text_hash
from spoken_lines import name_of

ROOT = Path(__file__).resolve().parent.parent
RATINGS = ROOT / "data" / "sentence-ratings.tsv"
READ = ROOT / "data" / "listening-sentences.tsv"
MODULE = ROOT / "src" / "lib" / "listen" / "sentences.ts"

# The least common word of a sentence is among the first so many
LEVELS = (500, 1000, 2000)
VOICES = ("mykyta", "tetiana")

ACUTE = "\u0301"
VOWELS = "аеєиіїоуюя"
WORD = re.compile(r"[а-яіїєґ]+(?:['’ʼ-][а-яіїєґ]+)*", re.I)
# Tatoeba's stock characters, and a tone that a learner did not come for
STOCK = re.compile(r"\b(?:Том|Мері|Марі|Джон|Аліс|Джейн|Білл?|Боб|Кен)[а-яіїєґ]{0,3}\b")
TONE = re.compile(
    r"вби|убив|уби[йт]|мерт|смерт|помер|помир|помр|вмер|вмир|умер|похорон|труп|кров|війн|воєн|зброя|зброї|зброю|бомб|"
    r"солдат|армі|ворог|президент|політи|парті[їя]|путін|росі|сталін|секс|наркот|п['’]ян|горіл|дурн|дурен|ідіот|"
    r"ненавид|тюрм|в['’]язниц|поліц|вкра|украв|злоді|самогуб|бог|церкв|бит[иь]|б['’]є|вдари|ударив|рак\b|голий|гол[аі]\b|\bгеї|до біса|чорт|диявол|"
    r"\b(?:kill|dead|die[ds]?|dying|death|war|guns?|weapon|sex|gay|drunk|beer|wine|hell|devil|damn|god|stupid|idiot|fool|police|"
    r"prison|jail|steal|stole|stolen|hate|blood|murder|thief|army|president|russia|putin|cancer|suicide|naked)\b", re.I)

# Words with two stresses in the dictionary, where a sentence has only one of
# them: the other is a rarer word (за́раз and зара́з "of infections"), a
# regional form, or as right (рокі́в, ро́ків).
SETTLED = {word.replace(ACUTE, ""): word for word in """
    мені́ його́ пе́ред за́раз коли́ яка́ са́ме гро́ші робо́ту робо́та робо́тою по́руч рокі́в ди́виться ді́вчина ді́вчину ді́вчиною
    ді́вчині чека́ти чека́ю чека́є чека́ємо чека́ли чека́в чека́ла батькі́в обере́жно гото́ві гово́рить поми́лку поми́лка чого́сь лю́бить
    ї́ду ко́штує лю́бий кого́сь дзво́нить пла́тить ло́вить ро́бить шко́да му́зика твари́на дава́йте закі́нчив закі́нчити
    взяла́ відповісти́ по́тяг
""".split()}
# After a preposition the stress of these moves to the front: без ме́не, на цьо́му
FRONTED = {"мене": "ме́не", "тебе": "те́бе", "себе": "се́бе"}
LAST = {"мене": "мене́", "тебе": "тебе́", "себе": "себе́", "цього": "цього́", "того": "того́", "чого": "чого́", "кого": "кого́",
        "цьому": "цьому́", "тому": "тому́", "чому": "чому́", "кому": "кому́"}
PREPOSITIONS = set("""без біля в від для до за з зі із крім між на над о об окрім перед під після по при про проти серед у через щодо
    замість навколо завдяки""".split())

# Not worth listening for: the words every sentence has
PLAIN_WORDS = set("бути мати могти хотіти це є був немає можна треба".split())
CONTENT = {"noun", "verb", "adj", "adv"}
# Real forms that a choice should still not be: seldom used, or said of few words
ODD = {"vocative", "dialectal", "dated", "archaic", "rare", "colloquial", "proscribed", "nonstandard", "adverbial", "impersonal", "short-form",
       "poetic", "passive", "active"}
COARSE = {"vulgar", "derogatory", "offensive", "slang", "dialectal", "archaic", "obsolete", "dated", "rare", "letter", "abbreviation", "initialism"}
# Forms that came up as a choice and are odd or out of tone there
NOT_CHOICES = set("""
    потому чоловіче мать геї гей зараза біса бісів суд суду мет загине повія вбивця явилися заарештувати просим наробила вечер дідько руди
""".split())


# Another word for the same: a learner who knows both would call the miss unfair
SAME = [{"дома", "вдома"}, {"теж", "тож"}, {"знову", "знов"}, {"лишилося", "залишилося"}, {"лишилося", "залишилось"},
        {"скінчився", "закінчився"}]


def syllables(word: str) -> int:
    return sum(letter in VOWELS for letter in word.lower())


@cache
def sound(word: str) -> str:
    """Roughly how a stressed word is said, to tell what differs only on paper."""
    text = word.lower().replace("’", "'").replace("ʼ", "'").replace("-", "")
    # One word said two ways, as the words around it ask: усе and все, іти and йти, вчуся and вчусь
    text = re.sub("сь$", "ся", re.sub(f"^і(?=[^{VOWELS}{ACUTE}])", "й", re.sub(f"^у(?=[^{VOWELS}{ACUTE}])", "в", text)))
    alone = syllables(text) < 2
    out: list[str] = []
    for i, letter in enumerate(text):
        if letter in ACUTE + "'":
            continue
        before = text[i - 1] if i else ""
        stressed = alone or text[i + 1:i + 2] == ACUTE
        iotated = {"я": "а", "ю": "у", "є": "е", "ї": "і"}.get(letter)
        if iotated:
            if letter == "ї" or not before or before in VOWELS + ACUTE + "'йь":
                out.append("й")
            letter = iotated
        if letter in "еи" and not stressed:
            letter = "И"
        if letter == "ь":
            continue
        out.append("шч" if letter == "щ" else letter)
    said = "".join(out)
    for written, heard in (
        ("тсИ", "цИ"), ("тса", "ца"), ("шса", "са"), ("стн", "сн"), ("ждн", "жн"), ("здн", "зн"), ("тч", "ч"), ("тц", "ц"),
        ("чц", "ц"), ("жц", "ц"), ("шц", "ц"), ("сш", "ш"), ("зш", "ш"), ("зж", "ж")):
        said = said.replace(written, heard)
    said = re.sub(r"з(?=[пткфсцчшх])", "с", said)
    for voiceless, voiced in zip("пткш", "бдґж"):
        said = re.sub(voiceless + "(?=[бдґзж])", voiced, said)
    said = re.sub(r"с(?=[бдґ])", "з", said).replace("г", "х")
    return re.sub(r"(.)\1", r"\1", said)


def apart(one: str, other: str) -> int:
    """How many sounds to change to make one of the other."""
    row = list(range(len(other) + 1))
    for i, a in enumerate(one, 1):
        last, row[0] = row[0], i
        for j, b in enumerate(other, 1):
            last, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, last + (a != b))
    return row[-1]


class Dictionary:
    def __init__(self, db: Path, freq: Path):
        connection = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        self.count = Counter()
        for line in freq.read_text(encoding="utf-8").splitlines():
            word, _, n = line.rpartition(" ")
            self.count[word] = int(n)
        coarse = {entry for entry, tags in connection.execute("SELECT entry_id, tags FROM senses WHERE n = 1") if COARSE & set(json.loads(tags))}
        # word, headword, part of speech, rank
        self.entries = {row[0]: row[1:] for row in connection.execute("SELECT id, word, pos, freq_rank, offensive FROM entries")}
        self.of: dict[str, dict[str, set[int]]] = defaultdict(lambda: defaultdict(set))
        self.forms: dict[int, dict[str, str]] = defaultdict(dict)
        odd = set()
        for entry, form, tags in [
            *connection.execute("SELECT id, headword, '[]' FROM entries"), *connection.execute("SELECT entry_id, form, tags FROM forms")]:
            plain = form.lower().replace(ACUTE, "").replace("’", "'")
            self.of[plain][form.lower()].add(entry)
            word, pos, rank, offensive = self.entries[entry]
            if entry in coarse or offensive or pos == "name":
                continue
            # A form counts as odd only if it is nothing else as well: книго is, ма́мо is not
            # The short infinitive (сказать) is seldom written, and looks Russian
            if ODD & set(json.loads(tags)) or ("infinitive" in tags and not re.search("(?:ти|тися|тись)$", plain)):
                odd.add((entry, plain))
            else:
                self.forms[entry][plain] = form.lower()
        self.examples = {}
        for table in ("examples", "cloze"):
            for uk, en, tatoeba, adapted in connection.execute(f"SELECT uk, en, tatoeba_id, adapted FROM {table}"):
                if not adapted:
                    self.examples.setdefault(tatoeba, (uk, en))
        # What may be offered: by form, every way it is stressed
        self.offered: dict[str, set[str]] = {}
        for entry, forms in self.forms.items():
            _, pos, rank, _ = self.entries[entry]
            if pos not in CONTENT | {"pron", "det", "num", "conj", "prep"} or not rank or rank > 4000:
                continue
            for plain in forms:
                if len(plain) > 1 and self.count[plain] >= 25 and plain not in NOT_CHOICES and WORD.fullmatch(plain):
                    self.offered[plain] = set(self.of[plain])

    def rank(self, plain: str) -> int:
        return min((self.entries[entry][2] or 10**6 for entries in self.of[plain].values() for entry in entries), default=10**6)

    def stressed(self, words: list[str], i: int) -> str | None:
        """The word with its stress mark, or None where the sentence does not settle it."""
        plain = words[i].lower().replace("’", "'").replace("ʼ", "'")
        if plain not in self.of:
            return None
        if syllables(plain) < 2:
            return plain
        after_preposition = i > 0 and words[i - 1].lower() in PREPOSITIONS
        if plain == "ніколи":
            # Ні́коли is "there is no time": мені ні́коли
            return "ніко́ли" if any(word.lower() in ("не", "нічого", "ніхто", "нікого") for word in words) else None
        if plain == "сама":
            # "Herself"; та са́ма is "the same"
            return "сама́" if i == 0 or words[i - 1].lower() not in ("та", "така") else None
        if plain in LAST:
            if not after_preposition:
                return LAST[plain]
            if plain in FRONTED:
                return FRONTED[plain]
            # цьо́му after a preposition is always so; до цього́ дня and до цьо́го are not
            return "цьо́му" if plain == "цьому" and words[i - 1].lower() in ("в", "у", "на", "по", "при") else None
        if plain in SETTLED:
            return SETTLED[plain]
        ways = [form for form in self.of[plain] if form.count(ACUTE) == 1]
        return ways[0] if len(ways) == 1 and len(self.of[plain]) == 1 else None


def marked(text: str, words: list[str], stressed: list[str]) -> str:
    """The sentence with the marks put in, its capitals and apostrophes kept."""
    out, at = [], 0
    for word, form in zip(words, stressed):
        start = text.index(word, at)
        out.append(text[at:start])
        mark = form.find(ACUTE)
        out.append(word if mark < 0 else word[:mark] + ACUTE + word[mark:])
        at = start + len(word)
    return "".join(out) + text[at:]


def choices(book: Dictionary, form: str, plain: str) -> list[str]:
    """Three to offer beside the word: two other forms of it, then what sounds like it, or a third form where nothing does."""
    own = {entry for entries in book.of[plain].values() for entry in entries if entry in book.forms}
    said, limit = sound(form), max(2, len(sound(form)) * 2 // 5)
    of_word = {other for entry in own for other in book.forms[entry]}

    def order(other: str):
        ways = [sound(way) for way in book.of[other]]
        return (min(apart(said, way) for way in ways), -min(book.count[other], 2000), other)

    picked: list[str] = []
    heard = {said}
    own_forms = sorted((w for w in of_word if w in book.offered), key=order)
    for group, most in (
        (own_forms, 2),
        (sorted((w for w in book.offered if w not in of_word and abs(syllables(w) - syllables(plain)) <= 1 and abs(len(w) - len(plain)) <= 2
                 and book.rank(w) <= 2500), key=order), 3),
        (own_forms, 3)):
        for other in group:
            ways = {sound(way) for way in book.of[other]}
            if len(picked) >= most or other == plain or {other, plain} in SAME or other in picked or ways & heard or min(apart(said, way) for way in ways) > limit:
                continue
            picked.append(other)
            heard |= ways
    return picked


def judged(book: Dictionary, tatoeba: int, rating: dict[str, str] | None) -> dict | None:
    """The sentence with all that is asked of it, or None if it will not do."""
    uk, en = book.examples[tatoeba]
    words = WORD.findall(uk)
    if not rating or rating["natural"] != "5" or rating["flags"] or rating["use"] == "rare" or rating["hash"] != text_hash(uk):
        return None
    if not 3 <= len(words) <= 9 or re.search(r"\d|[a-z]", uk, re.I) or STOCK.search(uk) or TONE.search(f"{uk} {en}"):
        return None
    forms = [book.stressed(words, i) for i in range(len(words))]
    if None in forms:
        return None
    hardest = max(book.rank(form.replace(ACUTE, "")) for form in forms)
    level = next((n for n, most in enumerate(LEVELS, 1) if hardest <= most), None)
    if not level:
        return None
    return {"id": tatoeba, "level": level, "uk": marked(uk, words, forms), "en": en, "words": words, "forms": forms}


def gaps(book: Dictionary, sentence: dict) -> list[int]:
    """The words that may be left out: neither the first, whose capital would show, nor one that is there twice."""
    out = []
    for i, (word, form) in enumerate(zip(sentence["words"], sentence["forms"])):
        plain = form.replace(ACUTE, "")
        kinds = {book.entries[entry][:2] for entries in book.of[plain].values() for entry in entries}
        best = min(kinds, key=lambda kind: min(
            book.entries[e][2] or 10**6 for es in book.of[plain].values() for e in es if book.entries[e][:2] == kind))
        if i and word == word.lower() and len(plain) > 2 and best[1] in CONTENT and best[0] not in PLAIN_WORDS and sentence["forms"].count(form) == 1:
            out.append(i)
    return out


def table(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader((line for line in file if not line.startswith("#")), delimiter="\t"))


def lemma(book: Dictionary, plain: str) -> str:
    return min(((book.entries[e][2] or 10**6, book.entries[e][0]) for es in book.of[plain].values() for e in es))[1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("db", type=Path)
    parser.add_argument("--freq", type=Path, required=True)
    parser.add_argument("--propose", type=int, default=0, metavar="N")
    args = parser.parse_args()
    book = Dictionary(args.db, args.freq)
    ratings = {int(row["tatoeba_id"]): row for row in table(RATINGS)}
    read = {int(row["tatoeba_id"]): row for row in table(READ)} if READ.exists() else {}

    kept, used = [], Counter()
    for tatoeba, row in read.items():
        if row["verdict"] != "ok":
            continue
        sentence = judged(book, tatoeba, ratings.get(tatoeba)) if tatoeba in book.examples else None
        if not sentence or row["word"] not in sentence["words"]:
            raise SystemExit(f"{tatoeba} no longer passes: read it again, or take it out of {READ.name}")
        gap = sentence["words"].index(row["word"])
        plain = sentence["forms"][gap].replace(ACUTE, "")
        others = choices(book, sentence["forms"][gap], plain)
        if len(others) != 3:
            raise SystemExit(f"{tatoeba} has {len(others)} choices beside «{plain}»")
        kept.append({**sentence, "gap": gap, "others": others})
        used[lemma(book, plain)] += 1

    if args.propose:
        ready = [sentence for tatoeba in sorted(book.examples, key=lambda one: text_hash(str(one)))
                 if tatoeba not in read and (sentence := judged(book, tatoeba, ratings.get(tatoeba)))]
        # Words met seldom so far go first, so that the sentences are not all about the same few
        met = Counter(form for sentence in kept for form in sentence["forms"])
        for level in range(1, len(LEVELS) + 1):
            pool, found = [one for one in ready if one["level"] == level], 0
            while pool and found < args.propose:
                sentence = min(pool, key=lambda one: sum(met[form] for form in one["forms"]) / len(one["forms"]))
                pool.remove(sentence)
                able = [i for i in gaps(book, sentence) if not used[lemma(book, sentence["forms"][i].replace(ACUTE, ""))]]
                able = [(i, picked) for i in able if len(picked := choices(book, sentence["forms"][i], sentence["forms"][i].replace(ACUTE, ""))) == 3]
                if not able:
                    continue
                gap, others = max(able, key=lambda one: len(sentence["forms"][one[0]]))
                met.update(sentence["forms"])
                used[lemma(book, sentence["forms"][gap].replace(ACUTE, ""))] += 1
                found += 1
                print(f"{level}\t{sentence['id']}\t{sentence['words'][gap]}\t{' '.join(others)}\t{sentence['uk']}\t{sentence['en']}")
        return

    kept.sort(key=lambda one: (one["level"], one["id"]))
    lines = []
    for one in kept:
        voice = VOICES[one["id"] % len(VOICES)]
        shown = {key: one[key] for key in ("id", "level", "uk", "en", "gap", "others")} | {"sound": name_of(one["uk"], voice)}
        lines.append("\t{ " + ", ".join(f"{key}: {json.dumps(value, ensure_ascii=False)}" for key, value in shown.items()) + " }")
    MODULE.write_text("""// The sentences of "Listen and fill in" (/listening), from Tatoeba (CC BY 2.0 FR),
// each with its author named at tatoeba.org/sentences/show/<id>. The stress marks
// are ours, and the voice is a computer's (../spoken.ts).
//
// Made by data/listening_sentences.py from the sentences read and kept in
// data/listening-sentences.tsv; do not edit by hand.

export interface ListeningSentence {
	/** Tatoeba's number of it. */
	readonly id: number;
	/** By its least common word: among the first 500, 1,000 or 2,000. */
	readonly level: 1 | 2 | 3;
	/** With its stress marks. */
	readonly uk: string;
	readonly en: string;
	/** Which of its words is left out, counted from 0. */
	readonly gap: number;
	/** What is offered beside that word. */
	readonly others: readonly string[];
	/** Its file in /audio/listening/. */
	readonly sound: string;
}

export const LISTENING_SENTENCES: readonly ListeningSentence[] = [
""" + ",\n".join(lines) + "\n];\n", encoding="utf-8")
    print(f"{len(kept)} sentences: " + ", ".join(f"{sum(one['level'] == n for one in kept)} of level {n}" for n in range(1, len(LEVELS) + 1)))


if __name__ == "__main__":
    main()
