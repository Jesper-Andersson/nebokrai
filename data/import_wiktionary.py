#!/usr/bin/env python3
"""Build the Nebokrai dictionary database from the kaikki.org Ukrainian extract.

Usage:
    python3 import_wiktionary.py raw/uk.jsonl nebokrai.db [--freq FILE] [--tatoeba DIR]
        [--abbreviations FILE] [--own-meanings FILE] [--translations FILE]
        [--ukwiktionary FILE]

    --freq FILE           word frequency list, one "word count" per line
                          (FrequencyWords uk_full.txt, built from film subtitles)
    --tatoeba DIR         folder holding ukr_sentences.tsv.bz2, ukr-eng_links.tsv.bz2
                          and eng_sentences.tsv.bz2 from downloads.tatoeba.org
    --abbreviations FILE  abbreviations.tsv, Nebokrai's own entries
    --own-meanings FILE   own-meanings.tsv, Nebokrai's own meanings for common
                          words that Wiktionary has no page for
    --translations FILE   the Ukrainian translations from English Wiktionary's
                          translation tables, as extract_translations.py writes them
    --ukwiktionary FILE   the Wikimedia dump of Ukrainian Wiktionary (.xml.bz2), for
                          words the others lack (import_ukwiktionary.py)

Input:  kaikki.org-dictionary-Ukrainian.jsonl (English Wiktionary, CC BY-SA)
Output: a SQLite database with seven tables:

    entries      one row per dictionary word (lemma) and part of speech
    senses       the English meanings of an entry
    forms        every inflected form of an entry (declension / conjugation)
    relations    the other words an entry names: synonyms, antonyms, derived
                 and related words
    search_keys  normalised lookup keys pointing at entries
    examples     example sentences with translations (from Tatoeba)
    cloze        Tatoeba sentences with one noun to fill in after a
                 preposition, for grammar practice

Only the Python standard library is used.
"""
import bz2
import collections
import hashlib
import json
import os
import random
import re
import sqlite3
import sys
import unicodedata

import new_words

STRESS = "́"

SCHEMA = """
CREATE TABLE entries (
    id          INTEGER PRIMARY KEY,
    word        TEXT NOT NULL,      -- plain spelling, no stress mark: калина
    headword    TEXT NOT NULL,      -- with stress mark: кали́на
    pos         TEXT NOT NULL,      -- noun, verb, adj, ...
    tags        TEXT NOT NULL,      -- JSON list: ["feminine","inanimate"]
    head_forms  TEXT NOT NULL,      -- JSON list of key forms shown next to the headword
    roman       TEXT,               -- Wiktionary romanisation: kalýna
    ipa         TEXT,
    audio_url   TEXT,
    etymology   TEXT,
    freq        REAL NOT NULL DEFAULT 0,  -- occurrences per million words, all forms together
    freq_rank   INTEGER,                  -- 1 = most common word; NULL = not seen in the corpus
    offensive   INTEGER,                  -- 1 = marked highly offensive (marked-offensive.tsv); NULL = not
    -- wiktionary, or nebokrai for an entry written for this dictionary (abbreviations.tsv,
    -- own-meanings.tsv). No DEFAULT:
    -- export_sql.py cannot carry a quoted value in a CREATE statement to D1.
    source      TEXT NOT NULL
);
CREATE TABLE senses (
    id        INTEGER PRIMARY KEY,
    entry_id  INTEGER NOT NULL REFERENCES entries(id),
    n         INTEGER NOT NULL,     -- order within the entry, from 1
    gloss     TEXT NOT NULL,
    tags      TEXT NOT NULL,        -- JSON list: ["uncountable"]
    examples  TEXT NOT NULL         -- JSON list of {"text","english"}
);
CREATE TABLE forms (
    id        INTEGER PRIMARY KEY,
    entry_id  INTEGER NOT NULL REFERENCES entries(id),
    form      TEXT NOT NULL,        -- with stress: кали́ни
    plain     TEXT NOT NULL,        -- without stress, lowercase: калини
    tags      TEXT NOT NULL         -- JSON list: ["genitive","singular"]
);
CREATE TABLE relations (
    id        INTEGER PRIMARY KEY,
    entry_id  INTEGER NOT NULL REFERENCES entries(id),
    sense_n   INTEGER,              -- the meaning it belongs to (senses.n); NULL = the whole entry
    kind      TEXT NOT NULL,        -- synonym | antonym | derived | related | phrase
    word      TEXT NOT NULL,        -- the other word, with stress where it is known: мали́й
    plain     TEXT NOT NULL,        -- its lookup form: малий
    tags      TEXT NOT NULL         -- JSON list: ["colloquial"]
);
CREATE TABLE examples (
    id          INTEGER PRIMARY KEY,
    entry_id    INTEGER NOT NULL REFERENCES entries(id),
    uk          TEXT NOT NULL,
    en          TEXT NOT NULL,
    tatoeba_id  INTEGER NOT NULL,     -- https://tatoeba.org/sentences/show/<id>, for attribution
    adapted     INTEGER NOT NULL DEFAULT 0, -- 1 when a correction changed the sentence or its English
    original    TEXT                  -- Tatoeba's Ukrainian when a correction changed it, else NULL
);
CREATE TABLE search_keys (
    key       TEXT NOT NULL,
    entry_id  INTEGER NOT NULL REFERENCES entries(id),
    kind      TEXT NOT NULL         -- word | form | head | latin | latin_form | english | sound | sound_form | typo
);
-- Spellings that are not standard Ukrainian, from data/nonstandard.tsv, and what to say instead.
-- Written for Nebokrai, so it may live here; VESUM's own suggestions stay in vesum.db.
CREATE TABLE nonstandard (
    word  TEXT NOT NULL,            -- plain spelling: криша
    n     INTEGER NOT NULL,         -- order of the suggestion from 1; 0 = nothing to suggest
    use   TEXT NOT NULL,            -- plain Ukrainian word: дах ('' when n = 0)
    PRIMARY KEY (word, n)
);
"""

# Kept apart from SCHEMA so that add_cloze.py can make this one table again
# in a database already built, without giving every entry a new id.
CLOZE_SCHEMA = """
CREATE TABLE cloze (
    id          INTEGER PRIMARY KEY,
    point       TEXT NOT NULL,      -- the grammar point practised: bez-gen (без + genitive)
    n           INTEGER NOT NULL,   -- 0, 1, 2, ... within the point, so that one can be drawn at random
    entry_id    INTEGER NOT NULL REFERENCES entries(id),  -- the noun to fill in
    uk          TEXT NOT NULL,      -- the whole sentence: Кава без цукру.
    en          TEXT NOT NULL,
    start       INTEGER NOT NULL,   -- where the noun begins in `uk`, counted in characters
    length      INTEGER NOT NULL,
    form        TEXT NOT NULL,      -- the noun as it stands there, with stress: цу́кру
    number      TEXT NOT NULL,      -- singular | plural
    tatoeba_id  INTEGER NOT NULL,   -- https://tatoeba.org/sentences/show/<id>, for attribution; 0 for a
                                    -- sentence made from a frame (Я дякую мамі.), which has no author
    adapted     INTEGER NOT NULL DEFAULT 0,  -- 1 when data/tatoeba-corrections.tsv changed the sentence
    cue_start   INTEGER,            -- where the verb that asks for the case begins (дякую), for a
    cue_length  INTEGER             -- government point (add_government); NULL for a preposition's
);
CREATE UNIQUE INDEX cloze_point ON cloze(point, n);
"""

INDEXES = """
CREATE INDEX entries_word ON entries(word);
CREATE INDEX senses_entry ON senses(entry_id, n);
CREATE INDEX forms_entry ON forms(entry_id);
CREATE INDEX forms_plain ON forms(plain);
CREATE INDEX relations_entry ON relations(entry_id);
CREATE INDEX search_key ON search_keys(key, kind);
-- suggest() asks for the sound key of each typo guess by entry; without this
-- index that reads all 1.5 million keys, 540 million rows on 2026-11-15.
CREATE INDEX search_keys_entry ON search_keys(entry_id, kind);
CREATE INDEX examples_entry ON examples(entry_id);
CREATE INDEX entries_rank ON entries(freq_rank);
"""

# Ukrainian national transliteration (Cabinet of Ministers resolution 55, 2010).
# Each letter maps to (word-initial, elsewhere).
NATIONAL = {
    "а": ("a", "a"), "б": ("b", "b"), "в": ("v", "v"), "г": ("h", "h"),
    "ґ": ("g", "g"), "д": ("d", "d"), "е": ("e", "e"), "є": ("ye", "ie"),
    "ж": ("zh", "zh"), "з": ("z", "z"), "и": ("y", "y"), "і": ("i", "i"),
    "ї": ("yi", "i"), "й": ("y", "i"), "к": ("k", "k"), "л": ("l", "l"),
    "м": ("m", "m"), "н": ("n", "n"), "о": ("o", "o"), "п": ("p", "p"),
    "р": ("r", "r"), "с": ("s", "s"), "т": ("t", "t"), "у": ("u", "u"),
    "ф": ("f", "f"), "х": ("kh", "kh"), "ц": ("ts", "ts"), "ч": ("ch", "ch"),
    "ш": ("sh", "sh"), "щ": ("shch", "shch"), "ю": ("yu", "iu"),
    "я": ("ya", "ia"), "ь": ("", ""), "'": ("", ""), "’": ("", ""), "ʼ": ("", ""),
}


def strip_stress(text):
    """Remove the acute stress mark but keep й and ї intact."""
    return unicodedata.normalize("NFC", text).replace(STRESS, "")


# Characters people and dictionaries use for the Ukrainian apostrophe (п'ять):
# typewriter ', curly ‘ ’, modifier letter ʼ, and the backtick ` and acute ´
# that turn up in quick typing.
APOSTROPHES = re.compile("['‘’ʼ`´]")


def plain(text):
    """Lookup form of a Ukrainian word: no stress, lowercase, one apostrophe style."""
    text = strip_stress(text).lower()
    return APOSTROPHES.sub("'", text)


def wiktionary_text(text):
    """A spelling as Wiktionary's extract gives it, with its slips put right.

    When the stress falls on the last letter after an apostrophe or in a phrase,
    the extract puts a space before the stress mark: "ім'я ́", "все одно ́",
    "хай живе ́!" for ім'я́, все одно́, хай живе́! The mark belongs to the
    letter before the space. A letter typed on a Latin keyboard, cтрива́ти with
    a Latin c, is made Cyrillic (cyrillic_only), and a mark typed twice is one.
    """
    return cyrillic_only(re.sub(rf"\s+(?={STRESS})|(?<={STRESS}){STRESS}", "", unicodedata.normalize("NFC", text)))


# Latin letters that look like Cyrillic ones. Some Tatoeba sentences were typed with them: "допомiг" with a
# Latin i was read as допом and г, and stood as the example for г., "hour". So were 60 spellings on
# Wiktionary (cтрива́ти, шу́мнo, Тóня with a Latin ó): they look right and match nothing.
LOOK_ALIKE = str.maketrans("aceiopxyïABCEHIKMOPTX", "асеіорхуїАВСЕНІКМОРТХ")
LOOK_ALIKE.update({ord(latin): cyrillic + STRESS for latin, cyrillic in zip("áéíóýÁÉÍÓ", "аеіоуАЕІО")})
FROM_CYRILLIC = str.maketrans("асеіорхуАВСЕНІКМОРТХ", "aceiopxyABCEHIKMOPTX")
LATIN_LETTER = re.compile("[A-Za-zïÏáéíóýÁÉÍÓ]")
UKRAINIAN_LETTER = re.compile("[А-Яа-яІіЇїЄєҐґ]")
WORD_OF_LETTERS = re.compile("(?:[^\\W\\d_]" + STRESS + "?)+")


def cyrillic_only(text):
    """The text with Latin look-alikes made Cyrillic, in words that have a Cyrillic letter already.

    A word that holds any other Latin letter (СD) is left as it is, and so is
    a word all in Latin letters (Tom).
    """
    def mend(match):
        word = match.group()
        if not UKRAINIAN_LETTER.search(word) and "ï" not in word.lower():  # ïï is її typed whole with them
            return word
        mended = word.translate(LOOK_ALIKE)
        return word if LATIN_LETTER.search(mended) else mended
    return WORD_OF_LETTERS.sub(mend, unicodedata.normalize("NFC", text)) if LATIN_LETTER.search(text) else text


def mended_gloss(gloss):
    """A meaning without what its editor left in it, "" when nothing is left.

    Wiki and HTML marks (барс was a "large feline mammal, ''Panthera uncia''",
    and міродайний meant "<br>"), a verb's "(''transitive'')", a comma or a
    semicolon at the end, and a Cyrillic letter in an English word ("сrass"
    with a Cyrillic с, which no search for crass found).
    """
    gloss = re.sub(r"<!--.*?-->|<[a-z]+ ?/?>", " ", gloss)
    gloss = re.sub(r"\(''[a-z]+''\) |^\(\) ", "", gloss).replace("''", "")
    gloss = re.sub(r"[;, ]+$", "", re.sub(r" {2,}", " ", gloss)).strip()

    def english(match):
        word = match.group().translate(FROM_CYRILLIC)
        return match.group() if CYRILLIC.search(word) else word
    gloss = re.sub(r"[^\W\d_]*(?:[A-Za-z][Ѐ-ӿ]|[Ѐ-ӿ][A-Za-z])[^\W\d_]*", english, cyrillic_only(gloss))
    return gloss if re.search(r"[^\W_]", gloss) else ""


def tidy_headword(headword, word):
    """A headword as the page's head line has it, without what is no part of the word:
    "к (k)", "а !", "бо́рзий m animal .", "Па́пуа -Нова́ Гвіне́я". The dots of
    "мене́ зва́ти ..." stay as they are: search knows such a headword by them."""
    headword = re.sub(r"(?:\s+(?:[a-z]+|\([a-z]+\)|\.(?!\.)))+$", "", headword)
    headword = re.sub(r"\s+!$", "!", headword)
    return headword.replace(" -", "-") if "-" in word and " -" not in word else headword


CYRILLIC = re.compile("[\u0400-\u04FF]")
LATIN = re.compile("[A-Za-z\u00C0-\u024F]")


def latin_only(text):
    """True for a spelling in the Latin alphabet alone: voný, dva, Pôlšča.

    English Wiktionary files Podlachian (a West Polesian speech of Poland,
    written in Latin letters) under Ukrainian, and lists Latin spellings of
    Ukrainian words among their alternative forms. Neither is a Ukrainian
    spelling a learner can use.
    """
    return bool(LATIN.search(text)) and not CYRILLIC.search(text)


def national_translit(word):
    """калина -> kalyna (official Ukrainian romanisation)."""
    out = []
    start = True
    for ch in plain(word):
        pair = NATIONAL.get(ch)
        if pair is None:
            out.append(ch)
            start = not ch.isalpha()
            continue
        out.append(pair[0] if start else pair[1])
        start = False
    return "".join(out)


def loose_latin(text):
    """Collapse Latin spelling variants so that different romanisation habits meet.

    kalyna, kalina and kalýna all become "kalina"; khata, xata -> "hata".
    The same function is applied to the stored key and to what the user types.
    """
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-z]", "", text)
    for old, new in (
        ("zgh", "z"),  # згода as the site shows it, zghoda; its key comes from "zhoda"
        ("shch", "sc"), ("sch", "sc"), ("šč", "sc"),
        ("kh", "h"), ("ch", "c"), ("zh", "z"), ("sh", "s"), ("ts", "c"),
        ("x", "h"), ("g", "h"), ("w", "v"), ("j", "i"), ("y", "i"),
    ):
        text = text.replace(old, new)
    return re.sub(r"(.)\1+", r"\1", text)  # collapse doubled letters


def sound_key(loose):
    """Collapse a loose Latin key further, merging sounds learners mix up.

    е/и/і all become "i" and щ joins ш, so превіт meets привіт, shastya meets
    щастя and kiev meets Київ. Input is the output of loose_latin().
    """
    text = loose.replace("e", "i").replace("sc", "s")
    return re.sub(r"(.)\1+", r"\1", text)


def deletes(key):
    """Every way of removing one letter. Two keys within one typo of each other
    (a wrong, missing, extra or swapped letter) always share one of these, or
    one contains the other, which is what lets an ordinary index find typos."""
    return {key[:i] + key[i + 1:] for i in range(len(key))}


TYPO_MIN = 4  # shorter keys are one typo away from far too many words

# What the keys of a Latin (QWERTY) keyboard type on the Ukrainian layout, for
# people who forgot to switch: "ghbdsn" -> "привіт".
KEYBOARD = str.maketrans(
    "qwertyuiop[]asdfghjkl;'zxcvbnm,.`\\",
    "йцукенгшщзхїфівапролджєячсмитьбю'ґ")

# Letters from a Russian keyboard and their nearest Ukrainian spelling.
RUSSIAN_LETTERS = {"ы": "и", "э": "е", "ё": "йо", "ъ": "'"}


def from_russian_letters(text):
    return "".join(RUSSIAN_LETTERS.get(ch, ch) for ch in text)


def edits_apart(a, b):
    """True if a and b differ by at most one typo: one letter wrong, missing,
    extra, or two neighbours swapped."""
    if a == b:
        return True
    if abs(len(a) - len(b)) > 1:
        return False
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]:
        i += 1
    if len(a) == len(b):
        return a[i + 1:] == b[i + 1:] or (a[i:i + 2] == b[i:i + 2][::-1] and a[i + 2:] == b[i + 2:])
    longer, shorter = (a, b) if len(a) > len(b) else (b, a)
    return longer[i + 1:] == shorter[i:]


def is_form_of(entry):
    """True for pages that only say 'genitive singular of X'."""
    senses = entry.get("senses") or []
    return bool(senses) and all("form_of" in s or "alt_of" in s or names_a_cell(s) for s in senses)


# Tags that say a "form of" page names one cell of another word's table:
# "genitive singular of калина". Gender is not among them: авторка is the
# female equivalent of автор and a word of its own.
INFLECTION_TAGS = {"nominative", "genitive", "dative", "accusative", "instrumental", "locative", "vocative",
                   "singular", "plural", "first-person", "second-person", "third-person",
                   "present", "past", "future", "imperative", "infinitive", "participle", "adverbial",
                   "short-form"}  # not "impersonal": немає is impersonal and no cell of a table


# Words of such a gloss that are no tag of ours: "neuter nominative/ac/vocative
# singular", "first-person plural synthetic future indicative imperfective".
CELL_WORDS = INFLECTION_TAGS | {"ac", "masculine", "feminine", "neuter", "animate", "inanimate", "synthetic",
                                "indicative", "imperfective", "perfective", "short"}
CELL_GLOSS = re.compile(r"([a-z/ -]+) of [Ѐ-ӿ́'ʼ’ -]+(?: (?:m|f|n|pl|pf|impf))*(?: \([^()]*\))?")


def names_a_cell(sense):
    """True for a meaning that names one cell of another word's table where
    Wiktionary's extract did not mark it "form_of".

    The extract misses a gloss with a slash in it or a term it does not know:
    "genitive/vocative singular of шлях", "short infinitive of мити", "first-
    person plural synthetic future indicative imperfective of робити". 471
    such pages were kept as words (2026-12), each with that line as its only
    meaning, and the common ones stood above the real word in a search: дуже,
    "neuter singular of дужий", shared the top of the page with дуже, "very".
    Their spellings are found through the word's own table all the same.
    """
    glosses = sense.get("glosses") or []
    found = CELL_GLOSS.fullmatch(glosses[0]) if len(glosses) == 1 else None
    if not found:
        return False
    words = set(re.split(r"[ /]", found.group(1)))
    return words <= CELL_WORDS and bool(words & INFLECTION_TAGS)


def is_word_like(entry):
    """True for a "form of" page that is a word in its own right and is kept:
    більший (comparative degree of великий), утворення (verbal noun of
    утворити), окрім (alternative form of крім), авторка, створений.

    Such a page either has an inflection table of its own, so its cases can be
    found (більшого), or names no cell of anybody's table. A verb without a
    table is a stray spelling (ходить for ходити), and affixes are not
    vocabulary; both stay skipped.
    """
    if entry.get("pos") in NOT_VOCABULARY:
        return False
    # A misspelling as an entry would be offered as a correction: "did you
    # mean будь-ласка?" for будьласка, when будь ласка is what is meant.
    if any({"misspelling", "misconstruction"} & set(s.get("tags") or []) for s in entry.get("senses") or []):
        return False
    if any(f.get("source") in ("declension", "conjugation") for f in entry.get("forms") or []):
        return True
    if entry.get("pos") == "verb" and any("form_of" in s or names_a_cell(s) for s in entry.get("senses") or []):
        return False  # немає, an alternative form of нема, is no such stray and is kept
    return not any(INFLECTION_TAGS & set(s.get("tags") or []) or names_a_cell(s) for s in entry.get("senses") or [])


# "comparative degree of вели́кий (velýkyj)": the romanisation after the word
# the page points at says nothing a reader of Cyrillic needs.
# Where a meaning follows it, "напри́клад (naprýklad, “for example”)", the
# meaning stays: "напри́клад (“for example”)". A gender or aspect mark may
# stand between the two: "постели́ти pf (postelýty)".
GLOSS_ROMAN = re.compile(r"(?<=[Ѐ-ӿ́])((?: (?:m|f|n|pl|pf|impf))?) "
                         r"\([A-Za-zÀ-ſʹʺ' -]+(\)|, )")


# Ukrainian in Latin letters as the site shows it, one spelling everywhere:
# src/lib/latin.ts has the same function and says why. Not for search keys,
# which are made with national_translit.
BEGINNER = {
    "а": "a", "б": "b", "в": "v", "г": "h", "ґ": "g", "д": "d", "е": "e", "є": "ye", "ж": "zh", "з": "z", "и": "y",
    "і": "i", "ї": "yi", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o", "п": "p", "р": "r", "с": "s",
    "т": "t", "у": "u", "ф": "f", "х": "kh", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "shch", "ю": "yu", "я": "ya",
    "ь": "’",
}


def beginner_latin(text):
    """дя́кую -> dyákuyu, день -> den’, Ки́їв -> Kýyiv."""
    text = unicodedata.normalize("NFC", text)
    text = re.sub(r"(?<=[Ѐ-ӿ])(\u0301?)['‘’ʼ`´](?=[Ѐ-ӿ])", r"\1", text)
    out = []
    for i, ch in enumerate(text):
        before, after = text[i - 1:i], text[i + 1:i + 2]
        spelt = "gh" if ch in "гГ" and before in ("з", "З") else BEGINNER.get(ch.lower())
        if spelt is None:
            out.append(ch)
        elif not ch.isupper():
            out.append(spelt)
        elif before.isupper() or after.isupper():
            out.append(spelt.upper())
        else:
            out.append(spelt[0].upper() + spelt[1:])
    return unicodedata.normalize("NFC", "".join(out))


# "Kyiv: Ки́їв (Kýjiv, “…”)": a Ukrainian word inside a meaning, and Wiktionary's
# scholarly spelling of it.
QUOTED_ROMAN = re.compile(r"(-?[Ѐ-ӿ][Ѐ-ӿ\u0301'’ʼ -]*) \((-?[A-Za-zÀ-ſʹʺ][A-Za-zÀ-ſʹʺ\u0301' ’-]*)(?=[),])")


def respell_quoted(gloss):
    """Ки́їв (Kýjiv) -> Ки́їв (Kýyiv), the spelling the word's own page shows.

    Only what is that word in Latin letters is touched: in "дя́кувати (dative)"
    the brackets hold grammar.
    """
    def one(m):
        said = loose_latin(m.group(2))
        words = m.group(1).split(" ")
        # The brackets may spell only the last of the Ukrainian words before them
        for start in range(len(words)):
            named = " ".join(words[start:])
            if said and loose_latin(national_translit(named)) == said:
                return f"{m.group(1)} ({beginner_latin(named)}"
        return m.group(0)
    return QUOTED_ROMAN.sub(one, gloss)


def without_roman(gloss):
    return GLOSS_ROMAN.sub(lambda m: m.group(1) + ("" if m.group(2) == ")" else " ("), gloss)


def form_of_kind(gloss):
    """What a kept page says it is: 'comparative degree', 'verbal noun'."""
    found = re.match(r"(.+?) of\b", gloss.lower())
    return found.group(1) if found else "other"


def word_keys(word, roman=None):
    """The search keys of a dictionary word, apart from its forms and meanings."""
    keys = {(plain(word), "word")}
    # An abbreviation is typed with and without its full stop: ст for ст.
    if word.endswith(".") and plain(word).rstrip(". "):
        keys.add((plain(word).rstrip(". "), "word"))
    keys.add((loose_latin(national_translit(word)), "latin"))
    if roman:
        keys.add((loose_latin(roman), "latin"))
    # Looser keys for "did you mean": sounds-alike, and one typo away.
    for k, kind in list(keys):
        if kind == "latin" and k:
            sk = sound_key(k)
            keys.add((sk, "sound"))
            if len(sk) >= TYPO_MIN:
                keys.update((d, "typo") for d in deletes(sk))
    return keys


def add_abbreviations(db, path):
    """Entries for the abbreviations in abbreviations.tsv, which Wiktionary has
    no page for: км, англ., ЗМІ. They are shaped like the kept "form of" pages,
    "abbreviation of кіломе́тр (“kilometre”)" with the full word as a related
    word, and marked as Nebokrai's own. A spelling that already has an entry is
    left alone. Returns the (entry id, full word) pairs for `link_kept_pages`.
    """
    links, added = [], 0
    with open(path, encoding="utf-8") as rows:
        for line in rows:
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            word, pos, kind, full, english = (cell.strip() for cell in line.split("\t"))
            if db.execute("SELECT 1 FROM search_keys WHERE key=? AND kind='word'", (plain(word),)).fetchone():
                continue
            eid = db.execute(
                "INSERT INTO entries(word, headword, pos, tags, head_forms, source) VALUES (?,?,?,'[]','[]','nebokrai')",
                (word, word, pos)).lastrowid
            # The full word takes its stress from the dictionary, where it is there.
            found = db.execute("SELECT headword FROM entries WHERE word=?", (full,)).fetchall()
            shown = found[0][0] if len(found) == 1 else full
            db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples) VALUES (?,1,?,?,'[]')",
                       (eid, f"{kind} of {shown} (“{english}”)", json.dumps([kind, "alt-of"])))
            db.execute("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags) VALUES (?,1,'related',?,?,'[]')",
                       (eid, shown, plain(full)))
            keys = word_keys(word)
            keys.update((w, "english") for w in re.findall(r"[a-z]+(?:[-'][a-z]+)*", english.lower()) if len(w) > 1)
            db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)",
                           [(k, eid, kind_) for k, kind_ in keys if k])
            links.append((eid, plain(full)))
            added += 1
    return links, added


def add_own_meanings(db, path):
    """Entries for common words that Wiktionary has no page for, with English
    meanings written for Nebokrai (own-meanings.tsv): one meaning per
    `; `-separated gloss, "to look after; to take care of". Marked as
    Nebokrai's own, like the abbreviations. A spelling that already has an
    entry is left alone, so a row stops counting once Wiktionary gets the
    page. The note column says what a reader of the file should know; of it
    only the grammar a translation would carry (GRAMMAR_TAGS: a verb's aspect,
    a noun's gender) is stored, as the entry's tags. The checked column is
    `person` when a person has read the row; a row nobody has read yet gets
    the entry tag UNCHECKED, which the word page shows as a muted note.
    Returns how many entries were added and how many meanings they have.
    """
    added = senses = 0
    with open(path, encoding="utf-8") as rows:
        for number, line in enumerate(rows, 1):
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            cells = [cell.strip() for cell in line.split("\t")]
            # Rows written before the checked column came in have five cells
            if len(cells) == 5:
                cells.append("")
            if len(cells) != 6:
                raise ValueError(f"{path}:{number}: {len(cells)} columns, not 6")
            word, headword, pos, glosses, note, checked = cells
            if checked not in CHECKED:
                raise ValueError(f"{path}:{number}: checked is {checked!r}, not one of {sorted(CHECKED)}")
            # A headword that is not the word with stress marks is a typing slip.
            if plain(headword) != plain(word):
                raise ValueError(f"{path}:{number}: headword {headword} is not {word}")
            if db.execute("SELECT 1 FROM search_keys WHERE key=? AND kind='word'", (plain(word),)).fetchone():
                continue
            tags = sorted(set(re.findall(r"[a-z]+", note)) & GRAMMAR_TAGS.get(pos, set()))
            if checked != "person":
                tags.append(UNCHECKED)
            eid = db.execute(
                "INSERT INTO entries(word, headword, pos, tags, head_forms, source) VALUES (?,?,?,?,'[]','nebokrai')",
                (word, headword, pos, json.dumps(tags))).lastrowid
            keys = word_keys(word)
            # Not at a semicolon in brackets: "bridge (of a ship; in gymnastics)" is one meaning
            for n, gloss in enumerate((g.strip() for g in re.split(r";(?![^(]*\))", glosses) if g.strip()), 1):
                db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples) VALUES (?,?,?,'[]','[]')",
                           (eid, n, gloss))
                senses += 1
                # What stands in brackets says which meaning is meant: "to sit (of clothes)"
                said = re.sub(r"\([^)]*\)", " ", gloss.lower())
                keys.update((w, "english") for w in ENGLISH_WORD.findall(said) if len(w) > 1)
            db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)",
                           [(k, eid, kind) for k, kind in keys if k])
            added += 1
    return added, senses


# Parts of speech a phrase is not looked for under: на of мати на увазі
PHRASE_FILLERS = ("prep", "conj", "particle", "pron", "det", "intj", "name", "character", "symbol", "punct",
                  "suffix", "prefix", "interfix", "combining_form", "phrase", "prep_phrase")
# Entries of several words that are no phrase to learn a word by: Річ Посполита, двадцять один
NOT_PHRASES = ("name", "num")
# Words in so many phrases that a list of them says nothing: будь ласка is no phrase to learn бути by
IN_EVERY_PHRASE = ("бути",)
# Two to four words with nothing but spaces between them: not the notice «увага - слизька підлога»,
# and not a whole proverb, which would be learnt for itself
PHRASE = re.compile(r"[Ѐ-ӿ'’-]*[Ѐ-ӿ](?: [Ѐ-ӿ][Ѐ-ӿ'’-]*){1,3}")


def add_phrase_links(db):
    """Name each phrase that has an entry on the pages of the words in it.

    мати на увазі and звертати увагу had entries, and the page of увага named
    neither: of 1,077 such entries 895 were on no page of a word they contain
    (2026-12-22). Rows of `relations` of kind 'phrase'. A word of the phrase is
    one entry, the commonest with the form; in a verb phrase the first word is
    the verb and the others are not, so мати рацію is on мати "to have" and
    not on "mother". A phrase the entry already names is left out, and so is a
    vulgar one, which nobody asked for. Run after the frequency ranks, which
    choose the entry. Returns how many were added.
    """
    fillers = ",".join("?" * len(PHRASE_FILLERS))
    rows = []
    for headword, word, pos, tags in db.execute(
            f"SELECT headword, word, pos, (SELECT group_concat(tags) FROM senses WHERE entry_id = entries.id)"
            f" FROM entries WHERE instr(word, ' ') > 0 AND offensive IS NULL AND pos NOT IN ({','.join('?' * len(NOT_PHRASES))}) ORDER BY id", NOT_PHRASES).fetchall():
        key = plain(word)
        if not PHRASE.fullmatch(key) or plain(headword) != key or re.search('"(vulgar|offensive|derogatory|slur)"', tags or ""):
            continue
        for at, part in enumerate(re.findall(r"[Ѐ-ӿ'’-]{2,}", key)):
            found = db.execute(
                "SELECT DISTINCT e.id, e.pos, e.freq_rank, e.word FROM search_keys k JOIN entries e ON e.id = k.entry_id"
                " WHERE k.key = ? AND k.kind IN ('word', 'form') AND e.freq_rank IS NOT NULL"
                " AND instr(e.word, ' ') = 0 ORDER BY e.freq_rank, e.id", (part,)).fetchall()
            # до of до речі is the preposition, though a noun has the spelling too
            if not found or found[0][1] in PHRASE_FILLERS:
                continue
            found = [row for row in found if row[1] not in PHRASE_FILLERS and row[3] not in IN_EVERY_PHRASE]
            if not found:
                continue
            if pos == "verb":
                verb = [row for row in found if (row[1] == "verb") == (at == 0)]
                found = verb or found
            rows.append((found[0][0], headword, key))
    have = set(db.execute("SELECT entry_id, plain FROM relations"))
    fresh = [row for row in dict.fromkeys(rows) if (row[0], row[2]) not in have]
    db.executemany("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags)"
                   " VALUES (?, NULL, 'phrase', ?, ?, '[]')", fresh)
    return len(fresh)


EXTRA_MEANINGS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "extra-meanings.tsv")


def extra_meanings(path=EXTRA_MEANINGS):
    """Meanings an entry lacks, written for Nebokrai: [(word, pos, meaning)]."""
    rows = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 3 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos and meaning, tab-separated")
            rows.append(tuple(cols))
    return rows


def add_meanings(db, rows):
    """Add each meaning after the last of the one entry with its word and part of speech.

    зарядка had only its older meaning, morning exercise, and not a phone's
    charger. first-meanings.tsv says which of them leads. A word with no such
    entry, or several, is left alone, and so is a meaning the entry has. Where
    several share the spelling, the row has the stress and names the entry of
    that headword which has no meaning yet: переходи́ти beside перехо́дити; or
    else the only entry of that headword.
    Returns how many were added, and the words of the rows left alone.
    """
    added, unmatched = 0, []
    for word, pos, gloss in rows:
        entries = db.execute("SELECT id FROM entries WHERE word = ? AND pos = ?", (strip_stress(word), pos)).fetchall()
        if STRESS in word:
            entries = db.execute(
                "SELECT id FROM entries e WHERE headword = ? AND pos = ? AND NOT EXISTS (SELECT 1 FROM senses WHERE"
                " entry_id = e.id AND gloss NOT IN (SELECT value FROM json_each(?)))",
                (word, pos, json.dumps([g for w, p, g in rows if (w, p) == (word, pos)], ensure_ascii=False))).fetchall()
            # коса́ has meanings, and is the only entry with that stress (ко́са is another word)
            entries = entries or db.execute("SELECT id FROM entries WHERE headword = ? AND pos = ?", (word, pos)).fetchall()
        if len(entries) != 1 or db.execute("SELECT 1 FROM senses WHERE entry_id = ? AND gloss = ?",
                                           (entries[0][0], gloss)).fetchone():
            unmatched.append(word)
            continue
        eid = entries[0][0]
        db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples)"
                   " SELECT ?, coalesce(max(n), 0) + 1, ?, '[]', '[]' FROM senses WHERE entry_id = ?", (eid, gloss, eid))
        said = re.sub(r"\([^)]*\)", " ", gloss.lower())
        for key in sorted({w for w in ENGLISH_WORD.findall(said) if len(w) > 1}):
            if not db.execute("SELECT 1 FROM search_keys WHERE entry_id = ? AND kind = 'english' AND key = ?",
                              (eid, key)).fetchone():
                db.execute("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,'english')", (key, eid))
        added += 1
    return added, unmatched


def drop_meaningless(db):
    """Take out the entries that have no meaning at all, once extra-meanings.tsv has given its own.

    Wiktionary has pages that only ask for a translation, and empty twins of a
    real page: search showed a second card for Росія and Україна with nothing
    on it (2026-12-23). Returns how many went.
    """
    empty = db.execute("SELECT id FROM entries e WHERE NOT EXISTS (SELECT 1 FROM senses WHERE entry_id = e.id)").fetchall()
    for table, column in (("search_keys", "entry_id"), ("forms", "entry_id"), ("relations", "entry_id"), ("entries", "id")):
        db.executemany(f"DELETE FROM {table} WHERE {column} = ?", empty)
    return len(empty)


# own-meanings.tsv's checked column: empty until a person has read the row
CHECKED = {"", "person"}
# The entry tag on an own meaning no person has checked yet. It is not grammar:
# grammar.ts entryParts() leaves it out, and the word page says it in words.
UNCHECKED = "unchecked"
ENGLISH_WORD = re.compile(r"[a-z]+(?:[-'][a-z]+)*")
# Words that say nothing about a meaning, so two words sharing one of them do
# not share a meaning: "to go out" and "to put out"
COMMON_ENGLISH = frozenset("to the of an be in on at for with by up out off from into as or and one "
                           "get make put go take give have do".split())
# A translation written in the letters of the Ukrainian alphabet and nothing
# else. The tables also hold whole questions ("як тебе́ зову́ть?"), notes,
# mixed scripts, and now and then a word in Russian or Belarusian letters
# (ы, э, ў), which the site's list of words by letter has no place for.
UKRAINIAN_ONLY = re.compile("[а-щьюяєіїґА-ЩЬЮЯЄІЇҐ́'’ʼ -]+")
# The `source` of an entry made from translation tables, not from a page of the
# word's own. The word page says so above its meanings.
FROM_TRANSLATIONS = "wiktionary-translations"
# The `source` of an entry made from Ukrainian Wiktionary (import_ukwiktionary.py)
FROM_UK_WIKTIONARY = "ukwiktionary"
# Entries thinner than a page of English Wiktionary's own: no table of forms,
# no frequency rank, after the others in search-as-you-type (THIN in search.py)
THIN_SOURCES = (FROM_TRANSLATIONS, FROM_UK_WIKTIONARY)
# What a translation says about the word itself. Anything else among its tags
# ("usually", "also") is left out. A gender is kept for a noun only and an
# aspect for a verb only: the tables also put "masculine" on adjectives, which
# have every gender.
GRAMMAR_TAGS = {
    "noun": {"masculine", "feminine", "neuter", "animate", "inanimate", "plural"},
    "name": {"masculine", "feminine", "neuter", "animate", "inanimate", "plural"},
    "verb": {"imperfective", "perfective"},
}
GENDERS = {"masculine", "feminine", "neuter"}
# English verbs that take no "to": повинно is "should", not "to should"
NO_TO = {"can", "could", "may", "might", "must", "ought", "shall", "should", "will", "would"}
# A translation's remarks on usage, kept on the meaning as Wiktionary's own are.
USAGE_TAGS = {"rare", "colloquial", "dated", "informal", "dialectal", "formal", "slang", "vulgar",
              "poetic", "obsolete", "archaic", "historical", "regional", "neologism", "derogatory",
              "nonstandard", "literary", "diminutive", "collective"}
# Words a person has read and found not to be standard Ukrainian, most of them
# Russian words or surzhyk (check_russianisms.py lists the candidates), with
# the Ukrainian word to say instead where one is known. Written by hand.
NONSTANDARD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "nonstandard.tsv")


def nonstandard(path=NONSTANDARD):
    """The rows of nonstandard.tsv: [(plain spelling, part of speech or None,
    [Ukrainian words])]. A row with no part of speech holds for every one."""
    rows = []
    if not os.path.exists(path):
        return rows
    with open(path, encoding="utf-8") as lines:
        for line in lines:
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cells = [c.strip() for c in line.split("\t")] + ["", ""]
            use = [w.strip() for w in cells[2].split("|") if w.strip()]
            rows.append((plain(cells[0]), cells[1] or None, use))
    return rows


def add_nonstandard(db, rows):
    """Store what search says instead of a non-standard word: криша -> дах.
    One row per suggested word, in the file's order; a word with nothing to
    suggest gets a row with n = 0 and no word, so search still knows it."""
    seen, out = set(), []
    for word, _, use in rows:
        if word in seen:
            continue
        seen.add(word)
        out += [(word, n, plain(u)) for n, u in enumerate(use, 1)] or [(word, 0, "")]
    db.executemany("INSERT INTO nonstandard(word, n, use) VALUES (?,?,?)", out)
    return len(seen)


def add_translations(db, path, skip: "set | frozenset" = frozenset(), review=None):
    """Use the Ukrainian translations listed on English Wiktionary's entries
    (data/extract_translations.py writes the file).

    Under "ashtray" the English Wiktionary gives попільни́чка, a word with no
    entry of its own. Such a word gets an entry made of what the tables say:
    its stress, its gender or aspect, and one meaning per English word,
    "ashtray (receptacle for ashes)". Its `source` is FROM_TRANSLATIONS,
    because it is thinner than a real entry: it has no table of forms, and it
    shows the meanings somebody happened to translate, which need not include
    the main one. Such an entry gets no frequency rank either (add_frequency).

    For a word that has an entry, the tables only add English search keys:
    комітет is listed under "board (managing committee)", so "board" finds it,
    after the words whose own entry says "board". The part of speech must
    agree, which keeps "voting" (verb) away from голосування (noun). The same
    holds for another spelling of a word that has an entry (new_words.py):
    удома gives its meanings to вдома instead of an entry of its own.

    Left out: anything not written in Ukrainian letters alone, inflected forms
    of words that have entries (зачинений is in the table of зачинити),
    affixes, the words in `skip` (nonstandard.tsv), and nouns and names of several words, most
    of which are ordinary word combinations (соціа́льна справедли́вість, "social
    justice") rather than dictionary words. Set phrases of other kinds are
    kept: про вся́к ви́падок, "just in case".

    `review`, a list, gets one row per spelling turned away or let in, for
    new_words.write_review().
    """
    words = {}                              # entry id -> plain spelling, for the review
    entry_rows = []
    for eid, word, pos in db.execute("SELECT id, word, pos FROM entries"):
        words[eid] = plain(word)
        entry_rows.append((plain(word), eid, pos))
    known = new_words.Known(entry_rows, db.execute(
        "SELECT k.key, k.entry_id, e.pos FROM search_keys k JOIN entries e ON e.id = k.entry_id"
        " WHERE k.kind = 'form'").fetchall())
    english = set(db.execute("SELECT entry_id, key FROM search_keys WHERE kind='english'"))
    reviewed = set()

    def note(key, pos, verdict, reason, ids):
        if review is not None and (key, pos) not in reviewed:
            reviewed.add((key, pos))
            review.append(("wiktionary-translations", key, pos, verdict, reason,
                           " ".join(sorted({words.get(eid, "") for eid in ids}))))

    stats = collections.Counter(translations=0, translations_not_ukrainian=0, translations_left_out=0,
                                translations_noun_phrases=0, translations_turned_down=0,
                                translations_other_pos=0)
    more_keys = []
    new = collections.defaultdict(list)    # (plain spelling, pos) -> its translations
    for line in open(path, encoding="utf-8"):
        t = json.loads(line)
        stats["translations"] += 1
        uk = unicodedata.normalize("NFC", t["uk"].strip())
        key, pos = plain(uk), t.get("pos") or ""
        # Starting with a letter: "’наєш" (y'know) is in the tables too
        if not UKRAINIAN_ONLY.fullmatch(uk) or not uk[0].isalpha():
            stats["translations_not_ukrainian"] += 1
            continue
        if (key, None) in skip or (key, pos) in skip:
            stats["translations_turned_down"] += 1
            continue
        # Other spellings are checked below, once all of a word's meanings are in
        verdict, reason, ids = known.check(key, pos, spellings=False)
        if reason in ("same-word", "other-pos"):
            note(key, pos, verdict, reason, ids)
            if reason == "other-pos":
                stats["translations_other_pos"] += 1
                continue
            for eid in ids:
                for w in set(ENGLISH_WORD.findall(t["en"].lower())):
                    if len(w) > 1 and (eid, w) not in english:
                        english.add((eid, w))
                        more_keys.append((w, eid, "english"))
            continue
        if verdict == "known" or pos in NOT_VOCABULARY or key.startswith("-") or key.endswith("-"):
            note(key, pos, "known", reason or "affix", ids)
            stats["translations_left_out"] += 1
            continue
        if pos in ("noun", "name") and " " in key.strip():
            stats["translations_noun_phrases"] += 1
            continue
        # One Ukrainian word for an English phrase is most often an adverb:
        # напа́м'ять for "by heart", гла́дко for "without a hitch"
        if pos == "prep_phrase" and " " not in key:
            pos = "adv"
        new[(key, pos)].append((uk, t))
    db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)", more_keys)
    stats["english_keys_from_translations"] = len(more_keys)

    stats["entries_from_translations"] = stats["senses_from_translations"] = 0
    # Another spelling of a word with an entry (удома for вдома) gives that
    # entry its meanings as search keys instead of an entry of its own, if
    # the two share an English word. Of two such spellings that both lack an
    # entry, the one first in alphabetical order gets it.
    meanings_of = collections.defaultdict(set)
    for eid, w in english:
        meanings_of[eid].add(w)
    twin_keys = []
    for (key, pos), rows in sorted(new.items()):
        meanings = {w for _, t in rows for w in ENGLISH_WORD.findall(t["en"].lower())
                    if len(w) > 1 and w not in COMMON_ENGLISH}
        verdict, reason, ids = known.check(key, pos, meanings, meanings_of)
        if verdict == "known":
            note(key, pos, verdict, reason, ids)
            stats["translations_spelling_twins"] += 1
            if reason == "spelling":
                for eid in ids:
                    # Found as itself, as a spelling on a head line is (add_head_keys)
                    twin_keys.append((key, eid, "head"))
                    for w in sorted(meanings):
                        if (eid, w) not in english:
                            english.add((eid, w))
                            meanings_of[eid].add(w)
                            twin_keys.append((w, eid, "english"))
            continue
        if reason:
            note(key, pos, verdict, reason, ids)
            stats["translations_spelling_differs"] += 1
        # The stressed spelling, and among those the one most tables use
        spellings = collections.Counter(uk for uk, _ in rows)
        headword = max(spellings, key=lambda s: (STRESS in s, spellings[s]))
        word = strip_stress(headword)
        roman = next((t["roman"] for uk, t in rows if uk == headword and t.get("roman")), None)
        tags = {tag for _, t in rows for tag in t.get("tags") or [] if tag in GRAMMAR_TAGS.get(pos, ())}
        # Two tables that disagree on the gender (відкрива́чка, feminine and
        # masculine) say nothing sure about it. Both aspects together are a
        # real answer: such a verb is both.
        if len(tags & GENDERS) > 1:
            tags -= GENDERS
        tags = sorted(tags)
        eid = db.execute(
            "INSERT INTO entries(word, headword, pos, tags, head_forms, roman, source) VALUES (?,?,?,?,'[]',?,?)",
            (word, headword, pos, json.dumps(tags, ensure_ascii=False), roman, FROM_TRANSLATIONS)).lastrowid
        stats["entries_from_translations"] += 1
        known.add_word(key, eid, pos)
        meanings_of[eid] |= meanings
        words[eid] = key
        note(key, pos, "new", "", [])

        keys = word_keys(word, roman)
        glosses = {}                       # gloss -> its remarks on usage, in the order of the file
        for _, t in rows:
            english_word = t["en"].strip()
            # Wiktionary's verbs are "to read"; the tables list them under "read"
            gloss = english_word
            if pos == "verb" and not gloss.startswith("to ") and gloss not in NO_TO:
                gloss = "to " + gloss
            said = [p for p in (t.get("sense"), t.get("note")) if p and p != "Translations"
                    and p.lower() != english_word.lower()]
            if said:
                gloss += f" ({'; '.join(said)})"
            gloss = mended_gloss(gloss)
            glosses.setdefault(gloss, set()).update(tag for tag in t.get("tags") or [] if tag in USAGE_TAGS)
            # The English word alone: the words that explain which "board" is
            # meant ("managing committee") are not meanings of the Ukrainian
            keys.update((w, "english") for w in ENGLISH_WORD.findall(english_word.lower()) if len(w) > 1)
        for n, (gloss, usage) in enumerate(glosses.items(), 1):
            db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples) VALUES (?,?,?,?,'[]')",
                       (eid, n, gloss, json.dumps(sorted(usage), ensure_ascii=False)))
            stats["senses_from_translations"] += 1
        db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)",
                       [(k, eid, kind) for k, kind in keys if k])
    db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)", twin_keys)
    stats["english_keys_from_translations"] += sum(kind == "english" for _, _, kind in twin_keys)
    stats["head_keys_from_spellings"] = sum(kind == "head" for _, _, kind in twin_keys)
    return dict(stats)


def link_kept_pages(db, kept):
    """Give the word a kept page points at a link back: великий lists більший
    among its related words. Only where the spelling has exactly one entry;
    with two there is no telling which was meant."""
    entries = collections.defaultdict(list)
    own = {}
    for eid, word, headword in db.execute("SELECT id, word, headword FROM entries"):
        entries[plain(word)].append(eid)
        own[eid] = (plain(word), headword)
    have = set(db.execute("SELECT entry_id, plain FROM relations"))
    back = []
    for eid, target in kept:
        source, headword = own[eid]
        targets = entries.get(target, ())
        if len(targets) != 1 or targets[0] == eid or (targets[0], source) in have:
            continue
        have.add((targets[0], source))
        back.append((targets[0], None, "related", headword, source, "[]"))
    db.executemany("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags) VALUES (?,?,?,?,?,?)", back)
    return len(back)


def add_head_keys(db):
    """Make the words on a head line findable: істори́чний names істори́чно as
    its adverb, впе́рше names упе́рше as another spelling, but neither has an
    entry or a table row of its own, so a search for them found nothing.

    Each such spelling becomes a 'head' key pointing at the entry that names
    it. Only spellings no entry and no inflected form already has: those are
    found as themselves. Run after every entry is in, so a word that has an
    entry further down the file is not keyed twice.

    An entry made from translation tables or Ukrainian Wiktionary does not
    count: it is too thin to stand alone, so істори́чно finds both its own
    entry and істори́чний."""
    known = {k for (k,) in db.execute(
        "SELECT k.key FROM search_keys k JOIN entries e ON e.id = k.entry_id"
        " WHERE k.kind IN ('word','form') AND e.source NOT IN (?, ?)", THIN_SOURCES)}
    rows = set()
    for eid, head_forms in db.execute("SELECT id, head_forms FROM entries"):
        for f in json.loads(head_forms):
            p = plain(f["form"])
            if TOKEN.fullmatch(p) and p not in known:
                rows.add((p, eid))
    # add_translations may have keyed a spelling already (указати for вказати)
    rows -= set(db.execute("SELECT key, entry_id FROM search_keys WHERE kind='head'"))
    db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,'head')", sorted(rows))
    return len(rows)


SKIP_FORM_TAGS = {"table-tags", "inflection-template", "class", "romanization",
                  # Rows wiktextract could not parse: table notes such as
                  # "Future conjugation of бути + infinitive", not real forms.
                  "error-unrecognized-form"}
NOISE_TAGS = {"error-unknown-tag"}

# Labels wiktextract leaves in the gloss text without turning them into tags:
# канєшно has raw_glosses ["(Surzhyk) of course, certainly"] and tags [], so
# the word would look like plain standard Ukrainian. Each label here becomes
# tags the site already names; "surzhyk" and "highly-offensive" are the only
# new ones. Only usage labels are listed: topic labels ("military", "law")
# and grammar notes ("rarely transitive") stay out on purpose.
GLOSS_LABELS = {
    "surzhyk": ["surzhyk"],
    "highly offensive": ["highly-offensive"],
    **{label: ["offensive"] for label in (
        "potentially offensive", "now offensive", "now usually offensive",
        "somewhat offensive", "mildly offensive")},
    **{label: ["slang"] for label in (
        "internet slang", "chiefly internet slang", "school slang", "university slang",
        "student slang", "youth slang", "criminal slang", "prison slang", "army slang",
        "military slang", "fandom slang", "gaming slang")},
    "taboo slang": ["slang", "vulgar"],
    "chiefly taboo slang": ["slang", "vulgar"],
    "low colloquial": ["colloquial"],
    "rarely": ["rare"],
    "rare in this sense": ["rare"],
    "dialect": ["dialectal"],
    "now dialectal": ["dialectal"],
    "chiefly dialectal": ["dialectal"],
    **{label: ["derogatory"] for label in (
        "chiefly derogatory", "usually derogatory", "sometimes derogatory")},
    **{label: ["vulgar"] for label in ("somewhat vulgar", "chiefly vulgar", "slightly vulgar")},
    "somewhat proscribed": ["proscribed"],
}
GLOSS_LABEL = re.compile(r"\(([^()]*)\)")


def sense_tags(sense):
    """A sense's tags: wiktextract's own, then the usage labels it left in the
    gloss text (GLOSS_LABELS). "(Surzhyk) of course" on канєшно gives ["surzhyk"];
    "(derogatory, ethnic slur, highly offensive)" on хохол adds "highly-offensive"
    to the derogatory, ethnic and slur tags it already has."""
    tags = list(sense.get("tags") or [])
    raw = (sense.get("raw_glosses") or [""])[0]
    found = GLOSS_LABEL.match(raw)
    if found:
        for label in re.split(r",\s*|\s+or\s+", found.group(1)):
            for tag in GLOSS_LABELS.get(label.strip().lower(), []):
                if tag not in tags:
                    tags.append(tag)
    return tags


# Words the site marks as highly offensive: a slur on a people or a faith, or
# Wiktionary's "highly offensive". Written by hand, because a sense's tags say
# a word is a slur but not on whom; slurs on Russians are left unmarked. See
# the file's header for the format.
MARKED_OFFENSIVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "marked-offensive.tsv")
MARK_CANDIDATE_TAGS = ("slur", "highly-offensive")


def marked_offensive(path=MARKED_OFFENSIVE):
    """The rows of marked-offensive.tsv: {(spelling, part of speech or None): True to mark}."""
    rows = {}
    if not os.path.exists(path):
        return rows
    with open(path, encoding="utf-8") as lines:
        for line in lines:
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cells = [c.strip() for c in line.split("\t")] + ["", ""]
            if cells[2] not in ("mark", "leave"):
                raise ValueError(f"marked-offensive.tsv: '{cells[2]}' for {cells[0]} is neither mark nor leave")
            rows[(cells[0], cells[1] or None)] = cells[2] == "mark"
    return rows


def mark_offensive(db, rows):
    """Set entries.offensive = 1 on the entries the list marks, and return the
    words whose senses carry a slur or highly-offensive tag that the list does
    not mention either way, so a rebuild shows each new one for a decision."""
    def listed(word, pos):
        return rows.get((word, pos), rows.get((word, None)))
    marked = 0
    for (word, pos), mark in rows.items():
        if mark:
            marked += db.execute(
                "UPDATE entries SET offensive = 1 WHERE word = ? AND (? IS NULL OR pos = ?)",
                (word, pos, pos)).rowcount
    like = " OR ".join(f"s.tags LIKE '%\"{tag}\"%'" for tag in MARK_CANDIDATE_TAGS)
    unreviewed = sorted({f"{word} ({pos})" for word, pos in db.execute(
        f"SELECT DISTINCT e.word, e.pos FROM entries e JOIN senses s ON s.entry_id = e.id WHERE {like}")
        if listed(word, pos) is None})
    return marked, unreviewed


TOKEN = re.compile(r"[\u0400-\u04FF]+(?:['’ʼ-][\u0400-\u04FF]+)*")


# Letters of the alphabet, affixes and symbols are dictionary entries too, but
# they are not vocabulary, so they get no frequency rank and no examples.
NOT_VOCABULARY = ("character", "symbol", "punct", "suffix", "prefix", "interfix", "combining_form")


# Wiktionary's lists of other words, on an entry or on one of its meanings, and
# what each is called in `relations`. Coordinate terms are left out: a few
# hundred entries carry tens of thousands of them (every month under січень,
# every country under Україна), which is a list to browse, not a word's kin.
RELATIONS = {"synonyms": "synonym", "antonyms": "antonym", "derived": "derived", "related": "related"}
BOTH_WAYS = ("synonym", "antonym")
RELATION_NOISE = {"synonym", "synonym-of"}  # says again what `kind` says
# Links Wiktionary gives that are wrong, as (word, kind, linked word): its автострада (a motorway) names
# манівець and манівці (roundabout byways), nearly the opposite, and the link was then shown both ways.
WRONG_RELATIONS = (("автострада", "synonym", "манівець"), ("автострада", "synonym", "манівці"))


# Russian words Wiktionary gives as plain synonyms of a common Ukrainian one. Their own pages say what they
# are, but on the page of їсти a learner read кушати first, with nothing to tell the two apart (seen on the
# live site 2026-12-22). Written by hand; a word in nonstandard.tsv need not be here.
RUSSIAN_SYNONYMS = {"кушати", "канєшно", "бувший", "год", "супруг", "мужчина", "кофе", "оп'ять", "сахар",
                    "лапша", "дарити", "бодрий", "ложити", "захоплюючий", "співпадіння", "учбовий"}


# Pairs of verbs Wiktionary gives that are no pair, as (word, the partner it names): зазнати is "to undergo",
# the partner of зазнавати, and stood on знати (to know) as its perfective.
WRONG_PARTNERS = (("знати", "зазнати"), ("зазнати", "знати"))
# Wiktionary's own examples that are misspelt, wrongly stressed or not standard: what they say -> what they
# should say, or None to leave the example out (не робе for не працює).
EXAMPLE_FIXES = {
    "Мій телефо́н не ро́бе": None,
    "то наша хата, бо вже білана сіном нактрито": "то на́ша ха́та, бо вже бі́лена, сі́ном накри́та",
    "це єди́на річ, яка́ мене́ трима́тає від...": "це єди́на річ, яка́ мене́ трима́є від...",
    "Я хочу́ поміня́ти гро́ші на до́лари.": "Я хо́чу поміня́ти гро́ші на до́лари.",
    "Дава́й поміня́ємося мі́сцями.": "Дава́й поміня́ємося місця́ми.",
    "мі́сячне світло́": "мі́сячне сві́тло",
}


def fix_partners_and_examples(db):
    """Apply WRONG_PARTNERS and EXAMPLE_FIXES. Returns how many entries and meanings changed."""
    changed = 0
    for word, partner in WRONG_PARTNERS:
        for eid, forms in db.execute("SELECT id, head_forms FROM entries WHERE word = ? AND pos = 'verb'", (word,)).fetchall():
            kept = [f for f in json.loads(forms) if plain(f["form"]) != partner]
            db.execute("UPDATE entries SET head_forms = ? WHERE id = ?", (json.dumps(kept, ensure_ascii=False), eid))
            changed += 1
    for wrong, right in EXAMPLE_FIXES.items():
        for sid, examples in db.execute("SELECT id, examples FROM senses WHERE instr(examples, ?)",
                                        (json.dumps(wrong, ensure_ascii=False),)).fetchall():
            fixed = [{**e, "text": right} if e["text"] == wrong else e
                     for e in json.loads(examples) if e["text"] != wrong or right]
            db.execute("UPDATE senses SET examples = ? WHERE id = ?", (json.dumps(fixed, ensure_ascii=False), sid))
            changed += 1
    return changed


def drop_unfit_synonyms(db, turned_down):
    """Take out synonyms a learner should not pick up from an ordinary word's page.

    Two kinds: a vulgar word (хуйовий led the synonyms of поганий), unless the
    page's own word is vulgar too, and a word that is not standard Ukrainian
    (RUSSIAN_SYNONYMS and nonstandard.tsv). One way only: the page of кушати
    still names їсти. Run last, after finish_relations has added the links
    back. Returns how many went.
    """
    tags = collections.defaultdict(list)  # plain spelling -> the tags of each of its meanings
    own = {}                              # entry id -> (plain spelling, whether any meaning is vulgar)
    for eid, word, entry_tags, sense_tags in db.execute(
            "SELECT e.id, e.word, e.tags, s.tags FROM entries e JOIN senses s ON s.entry_id = e.id"):
        both = {*json.loads(entry_tags), *json.loads(sense_tags)}
        tags[plain(word)].append(both)
        own[eid] = (plain(word), own.get(eid, ("", False))[1] or "vulgar" in both)
    vulgar = {word for word, senses in tags.items() if all("vulgar" in t for t in senses)}
    russian = RUSSIAN_SYNONYMS | {word for word, _, _ in turned_down}
    gone = []
    for rid, eid, key in db.execute("SELECT id, entry_id, plain FROM relations WHERE kind = 'synonym'"):
        word, is_vulgar = own.get(eid, ("", False))
        if (key in vulgar and not is_vulgar) or (key in russian and word not in russian):
            gone.append((rid,))
    db.executemany("DELETE FROM relations WHERE id = ?", gone)
    return len(gone)


# Letters no Ukrainian word has: Дніпро named eight old spellings (Днѣпровая) among its derived words
OLD_LETTER = re.compile("[ѣъыэёѪѫѢЪЫЭЁҏ]")
# "натика́тися impf нашто́вхуватися", "млин m and моло́ти", "випро́шувати impf прохати випро́хувати"
BETWEEN_WORDS = re.compile(r"\s+(?:(?:m|f|n|pf|impf)\s+)?and\s+|\s+(?:m|f|n|pf|impf)\s+(?=[Ѐ-ӿ])")


def words_named(text, page=None):
    """The words in one item of Wiktionary's lists, which now and then holds two, or a note beside the word.

    "боло́тна пропа́сниця[marsh fever]]>" is one word and the rest of a broken
    link, "plural: лю́ди" and "synonyms at багатовікови́й" have a note before it.
    `page` is the word whose list it is: "випро́шувати impf прохати випро́хувати"
    on прохати has it between the two.
    """
    # Romanisation attached, "мольфар (molʹfar)"
    text = re.sub(r"\s*\([^)]*\)$", "", wiktionary_text(text.strip()))
    text = re.sub(r"\[[^\]]*(?:\]\][^>]*>|$)|<$", "", text)
    if ">" in text:
        return []
    found = []
    for word in BETWEEN_WORDS.split(text):
        word = re.sub(r"^(?:[A-Z]?[a-z]+:?\s+)+(?=[Ѐ-ӿ])", "", word)
        if page and word != text:
            word = word.removeprefix(page + " ")
        # A gender or aspect mark in Latin letters: "не́бо n", "сі́яти impf"
        word = re.sub(r":?(?:\s+[A-Za-z.:-]+)*:?$", "", word)
        # A note or a Latin-letter term is not a Ukrainian word
        if TOKEN.search(word) and not OLD_LETTER.search(word):
            found.append(word)
    return found


def related_words(source, sense_n, page=None):
    """Rows for `relations` from the lists on an entry (sense_n None) or on one
    of its meanings: (sense_n, kind, word, plain, tags)."""
    rows = []
    for field, kind in RELATIONS.items():
        for item in source.get(field) or []:
            tags = [t for t in item.get("tags") or [] if t not in NOISE_TAGS and t not in RELATION_NOISE]
            for word in words_named(item.get("word") or "", page):
                rows.append((sense_n, kind, word, plain(word), json.dumps(tags, ensure_ascii=False)))
    return rows


def finish_relations(db):
    """Two passes over `relations` that need every entry to be there.

    Stress: Wiktionary writes some related words without a stress mark
    (красивий). Where exactly one headword has that spelling, the word takes
    its stress (краси́вий).

    Both ways: a synonym or an antonym holds in both directions, but often only
    one side says so: великий names малий as its antonym, and малий should name
    великий. The other side gets the link too, when the spelling it points at
    has exactly one entry of the same part of speech; with two, there is no
    telling which was meant. Such a link belongs to the whole entry, since the
    meaning it would hang on is not known.
    """
    headwords = collections.defaultdict(set)   # plain spelling -> its headwords
    entries = collections.defaultdict(list)    # plain spelling -> (id, pos)
    own = {}                                    # id -> (plain spelling, pos, headword)
    for eid, word, headword, pos in db.execute("SELECT id, word, headword, pos FROM entries"):
        key = plain(word)
        headwords[key].add(headword)
        entries[key].append((eid, pos))
        own[eid] = (key, pos, headword)

    stressed = []
    for rid, word, key in db.execute("SELECT id, word, plain FROM relations"):
        if STRESS in word:
            continue
        found = headwords.get(key, ())
        if len(found) == 1:
            (headword,) = found
            # The same letters and capitals, with the stress added
            if STRESS in headword and strip_stress(headword) == word:
                stressed.append((headword, rid))
    db.executemany("UPDATE relations SET word=? WHERE id=?", stressed)

    db.executemany("DELETE FROM relations WHERE kind=? AND plain=?"
                   " AND entry_id IN (SELECT id FROM entries WHERE word=?)",
                   [(kind, linked, word) for word, kind, linked in WRONG_RELATIONS])

    marks = ",".join("?" * len(BOTH_WAYS))
    have = set(db.execute(f"SELECT entry_id, kind, plain FROM relations WHERE kind IN ({marks})", BOTH_WAYS))
    back = []
    for eid, kind, key in db.execute(
            f"SELECT entry_id, kind, plain FROM relations WHERE kind IN ({marks}) ORDER BY id", BOTH_WAYS).fetchall():
        source, pos, headword = own[eid]
        targets = [t for t, target_pos in entries.get(key, ()) if target_pos == pos]
        if len(targets) != 1 or targets[0] == eid or (targets[0], kind, source) in have:
            continue
        have.add((targets[0], kind, source))
        back.append((targets[0], None, kind, headword, source, "[]"))
    db.executemany("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags) VALUES (?,?,?,?,?,?)", back)

    stats = {f"relations_{kind}": n for kind, n in db.execute(
        "SELECT kind, COUNT(*) FROM relations GROUP BY kind ORDER BY kind")}
    stats.update(relations_stress_added=len(stressed), relations_backward=len(back))
    return stats


def own_rows(word, table):
    """The rows of a word's table of forms that are its own.

    Wiktionary gives every personal pronoun the table of them all: я, ти, він,
    вона, воно, ми, ви, вони, себе, його, її and їх each list ним, нею, вас and
    мене, so a search for ним found я first. A pronoun's own rows are those
    whose tags, the case left aside, are the tags of a row spelled as the word
    itself: for я the first person singular (я, мене, мені, мною); for він
    the masculine third person, нього and ним included. Any other table is
    left as it is (the same rule as ownForms in src/lib/review/recall.ts).
    """
    def row(f):
        return frozenset(t for t in f.get("tags", []) if t not in CASES and t not in NOISE_TAGS)
    key = plain(word)
    own = {row(f) for f in table
           if plain(f.get("form", "")) == key and {"personal", "pronoun"} <= set(f.get("tags", []))}
    return [f for f in table if row(f) in own] if own else table


def fitting_head_forms(word, head_forms, table):
    """The forms beside a corrected headword that are the word's own: its cases only where its table
    (`table`, plain spellings) has them, and an adjective made from it only where it starts the same way."""
    def fits(form):
        key, tags = plain(form["form"]), set(form["tags"])
        if key in table:
            return True
        if "adjective" in tags and key[:5] != plain(word)[:5]:
            return False
        return not latin_only(key) and not {"canonical", *INFLECTION_TAGS} & tags
    return [form for form in head_forms if fits(form)]


def is_own_table(word, table):
    """Whether a table of forms is the word's own: one of its forms is the word.

    A whole table always holds the word itself, as the nominative or the
    infinitive. Some Wiktionary pages call the template with another word:
    домо́влений's page declines спрямо́ваний, рясний's черво́ний, озимина's
    ма́ма, сода's ро́дій, and some a different spelling (бизнес declines бі́знес,
    Прищепа Прише́па). Such a table would show and find another word's forms,
    so the entry gets none. A bound stem keeps its own (тикати is -тика́ти), and
    so does a table with a secondary stress (а̀втостра́да).
    """
    def bare(text):
        return unicodedata.normalize("NFC", plain(text).replace("\u0300", "")).strip("-")
    key = bare(word)
    return any(bare(f.get("form", "")) == key for f in table)


def form_index(db, leading: "set | frozenset" = frozenset()):
    """Map every known spelling (dictionary word or inflected form) to its entries.

    A kept "form of" page owns a spelling only where no ordinary entry does.
    створений is such a page and also a form of створити; його is one ("genitive
    of він") and a form of він; ванна is one (short for ванна кімната) beside
    the noun ванна. Counts, example sentences and practice sentences for those
    spellings stay with the entries that had them before such pages were kept,
    and the pages get what is theirs alone: створена, більший.

    Not so for the pages in `leading` (leading_entries), which are the word
    itself: Wiktionary has вбити "to kill" as another spelling of убити, and
    вбити "to hammer in" as the ordinary entry.
    """
    index = collections.defaultdict(set)
    marks = ",".join("?" * len(NOT_VOCABULARY))
    for key, eid in db.execute(
            "SELECT k.key, k.entry_id FROM search_keys k JOIN entries e ON e.id = k.entry_id"
            f" WHERE k.kind IN ('word','form') AND e.pos NOT IN ({marks})", NOT_VOCABULARY):
        index[key].add(eid)
    kept = {eid for (eid,) in db.execute(
        "SELECT e.id FROM entries e WHERE EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id)"
        " AND NOT EXISTS (SELECT 1 FROM senses s WHERE s.entry_id = e.id"
        "  AND s.tags NOT LIKE '%\"form-of\"%' AND s.tags NOT LIKE '%\"alt-of\"%')")} - leading
    for key, owners in index.items():
        if owners & kept and owners - kept:
            index[key] = owners - kept
    return index


def ukrainian_counts(folder):
    """How often each spelling occurs in Tatoeba's Ukrainian sentences."""
    counts = collections.Counter()
    with bz2.open(os.path.join(folder, "ukr_sentences.tsv.bz2"), "rt", encoding="utf-8") as f:
        for line in f:
            counts.update(plain(t) for t in TOKEN.findall(line.split("\t")[-1]))
    return counts


def rejoin_apostrophes(counts, keys, words, reference=None, corpus=None, rounds=60):
    """Count the words the frequency list split at the apostrophe.

    FrequencyWords cuts a word at every apostrophe and counts the pieces as
    words: п'ять is in the list as "п" and "ять", пам'ять as "пам" and "ять",
    сім'я as "сім" and "я". Only a backtick survives (п`ять, 5 times against
    388 for "ять"'s share). Each spelling with an apostrophe must have been
    counted once under each of its pieces, so this sets the pieces against
    each other: a piece that belongs to one word alone, "ясо" of м'ясо, gives
    that word's count, and a shared one, "п" of п'ять, п'ю and п'ятниця, or
    "ять" of п'ять and пам'ять, is shared out by how often each word occurs in
    `reference` (a clean Ukrainian corpus) until every piece adds up
    (proportional fitting). A piece that is also a word of its own keeps what
    the apostrophe words leave of it: "сім" (seven) and "я" (I) lose what
    belonged to сім'я.

    The spelling with the apostrophe left out is no help: "пять", "память" and
    "мясо" are Russian, while "компютер" (2) and "сімя" (1) show that
    Ukrainian text seldom drops it.

    counts: spelling -> count in the list; keys: spellings with an apostrophe;
    words: every spelling that is a word or form in the dictionary.
    Returns (joined, kept): apostrophe spelling -> estimated count, and piece ->
    the count it keeps for itself.
    """
    ref_total = sum(reference.values()) if reference else 0

    def prior(key, smooth):
        if not ref_total:
            return smooth
        return (reference.get(key, 0) + smooth) / ref_total * corpus

    pieces = {}
    for key in keys:
        if " " not in key:
            found = collections.Counter(p for p in key.split("'") if p)
            if found:
                pieces[key] = found
    claims = collections.defaultdict(list)  # piece -> [(apostrophe spelling, times in it)]
    for key, found in pieces.items():
        for piece, times in found.items():
            claims[piece].append((key, times))
    joined = {key: prior(key, 0.5) for key in pieces}
    # A piece that is no word of its own ("ясо", "п") seldom stands alone
    alone = {piece: prior(piece, 0.5 if piece in words else 0.01) for piece in claims}
    for _ in range(rounds):
        scale = {}
        for piece, owners in claims.items():
            expected = alone[piece] + sum(joined[k] * t for k, t in owners)
            scale[piece] = counts.get(piece, 0) / expected if expected else 0.0
        for key, found in pieces.items():
            joined[key] *= min(scale[p] for p in found)  # a word needs every one of its pieces
        for piece in claims:
            alone[piece] *= scale[piece]
    for _ in range(5):  # never give out more of a piece than the list holds
        for piece, owners in claims.items():
            used, have = sum(joined[k] * t for k, t in owners), counts.get(piece, 0)
            if used > have:
                for key, _ in owners:
                    joined[key] *= have / used
    kept = {piece: max(0.0, counts.get(piece, 0) - sum(joined[k] * t for k, t in owners))
            for piece, owners in claims.items()}
    return joined, kept


def add_frequency(db, index, path, reference=None, max_ratio=20, lemma_weight=4, unranked: "set | frozenset" = frozenset(),
                  rare: "dict | None" = None):
    """Rank entries by how often any of their forms occurs in the frequency list.

    The list counts spellings, not dictionary words, so each count is added to
    the entry the spelling belongs to. When several entries share a spelling,
    the entry whose dictionary form it is gets `lemma_weight` shares and the
    others less, by how much each is met on its own: "зараз" counts mostly for the adverb зараз ("now"), not
    for the noun зараза ("infection"), which merely has it as a plural form.
    A pronoun's own form never counts as another word's inflected form.

    The subtitle list is about one third Russian. Most Russian words match no
    Ukrainian form and drop out, but some collide: Russian "мне" (to me) is
    also a form of Ukrainian м'яти (to crumple). `reference` holds counts from
    a clean Ukrainian corpus; a spelling may count for at most `max_ratio`
    times its relative frequency there, which deflates the collisions.

    The entries in `unranked` get no rank: those made from translation tables.
    With no table of forms only their dictionary form could be counted, and
    without one nothing tells a Ukrainian word from a Russian one spelled the
    same: он ("yonder") came out as the 39th most common word, on the strength
    of Russian "он" (he), and пока and меньше stood among the first 1,500.

    `rare` is rare_words(): entries whose own spelling is mostly another
    word's, and how often each is really met.
    """
    lines = []
    for line in open(path, encoding="utf-8"):
        parts = line.split()
        if len(parts) == 2 and parts[1].isdigit():
            lines.append((plain(parts[0]), int(parts[1])))
    corpus = sum(c for _, c in lines)
    # Put the words split at the apostrophe back together (rejoin_apostrophes):
    # each piece keeps its share of what it had, and each spelling with an
    # apostrophe comes in as a line of its own.
    counts = collections.Counter()
    for key, count in lines:
        counts[key] += count
    joined, kept = rejoin_apostrophes(counts, [k for k in index if "'" in k], set(index), reference, corpus)
    lines = [(key, count * kept[key] / counts[key] if counts[key] and key in kept else count) for key, count in lines]
    lines += [(key, count) for key, count in joined.items() if count >= 0.5]
    ref_total = sum(reference.values()) if reference else 0
    lemmas = collections.defaultdict(set)
    for key, eid in db.execute("SELECT key, entry_id FROM search_keys WHERE kind='word'"):
        lemmas[key].add(eid)

    names, pronouns, lemma, times_met = set(), set(), {}, {}
    for eid, word, pos in db.execute("SELECT id, word, pos FROM entries"):
        lemma[eid] = plain(word)
        if rare and (word, pos) in rare and eid not in unranked:
            times_met[eid] = rare[word, pos] * corpus / 1e6
        if pos == "name":
            names.add(eid)
        elif pos == "pron":
            pronouns.add(eid)
    # What the clean corpus says of each entry by itself: the spellings no other
    # word has, and its dictionary form where no other word is headed by it.
    # Entries of one spelling (голова́ twice) count as one word here.
    evidence, seen = collections.Counter(), collections.Counter()
    for key, count in (reference or {}).items():
        owners = index.get(key, set()) - unranked
        heads = {lemma[e] for e in owners if e in lemmas.get(key, ())}
        for eid in owners:
            seen[eid] += count
            if len({lemma[e] for e in owners}) == 1 or heads == {lemma[eid]}:
                evidence[eid] += count
    totals = collections.Counter()
    matched = capped = moved = 0
    for key, count in lines:
        owners = index.get(key, set()) - unranked
        if not owners:
            continue
        matched += count
        if reference:
            limit = max_ratio * (reference.get(key, 0) + 1) / ref_total * corpus
            if count > limit:
                count, capped = limit, capped + 1
        # A pronoun's own spelling is the pronoun, not an inflected form of
        # another word: він is "he", not the genitive plural of віна (veena),
        # which had come out 104th on a fifth of він's count, and його is not
        # the vocative of йога. A word spelled the same in its dictionary form
        # keeps its share (що the conjunction beside що the pronoun). Pronouns
        # keep only their own forms (own_rows), so every pronoun owner has it.
        if owners & pronouns:
            owners = {e for e in owners if e in pronouns or e in lemmas.get(key, ())}
        # стала is стати's "became", not the noun for a constant (rare-words.tsv)
        owners = (owners - times_met.keys()) or owners
        weights = {eid: lemma_weight if eid in lemmas.get(key, ()) else 1 for eid in owners}
        # An inflected form goes mostly to the word that is clearly in use: буду
        # is бути's, for бути has hundreds of sentences of its own and буда
        # (doghouse) hardly one. At an equal share each буда came out 243rd,
        # кіл (stake) 460th on the coattails of коли, and хтіти 61st on хотіти's.
        # The power softens it for a word whose forms are nearly all another's
        # too, as зрозумілий beside зрозуміти: by the plain ratio such words
        # sank too far. Of the powers tried, 0.7 came nearest to a corpus tagged
        # by hand (Ukrainian-IU) without bringing the odd words back.
        if reference and len(owners) > 1:
            most = max(evidence[e] for e in owners)
            weights = {eid: w if w == lemma_weight else ((evidence[eid] + 1) / (most + 1)) ** 0.7 for eid, w in weights.items()}
        # The list is lower case, so a name's inflected form tells nothing
        # when it is also the form of another word: мене is я's, not the
        # vocative of Мен (Maine), which had come out 131st. A name keeps its
        # share of its own dictionary form, of spellings no ordinary word has,
        # and of those it shares with its own lower-case twin (Україна and
        # україна, Віра and віра), which are one word to the list.
        others = {lemma[e] for e in owners - names}
        drop = {e for e in owners & names if weights[e] != lemma_weight and others - {lemma[e]}}
        if drop:
            weights = {eid: w for eid, w in weights.items() if eid not in drop}
            moved += 1
        share = count / sum(weights.values())
        for eid, w in weights.items():
            totals[eid] += share * w
    # The same limit for a word as for a spelling. Russian который, которая and
    # которую each kept to theirs, and together made которий 796th.
    overrun = 0
    if reference:
        for eid, count in totals.items():
            limit = max_ratio * (seen[eid] + 1) / ref_total * corpus
            if count > limit:
                totals[eid], overrun = limit, overrun + 1
    for eid, count in times_met.items():
        totals[eid] = count  # not update(), which adds in a Counter
    ranked = sorted(totals.items(), key=lambda kv: -kv[1])
    db.executemany("UPDATE entries SET freq=?, freq_rank=? WHERE id=?",
                   [(round(c * 1e6 / corpus, 3), rank, eid)
                    for rank, (eid, c) in enumerate(ranked, 1)])
    return dict(freq_entries_ranked=len(ranked),
                freq_corpus_coverage=round(matched / corpus, 3),
                freq_spellings_capped=capped,
                freq_words_capped=overrun,
                freq_apostrophe_spellings=sum(1 for c in joined.values() if c >= 0.5),
                freq_name_forms_left_to_words=moved)


# English words that tell nothing about which meaning a translation has: they
# stand in nearly every sentence, or in the wording of a gloss rather than its
# sense ("to have", "someone who…"). A pronoun in a gloss ("here you go!", the
# interjection на) must not match the "you" of "Do you speak Shanghainese?".
ENGLISH_NOISE = frozenset("""
    a an the to of and or as not so if then than but
    i you he she it we they me him her us them my your his its our their
    this that these those who whom whose which what
    be am is are was were been being do does did will would can could shall should may might must
    one someone something somebody anyone anything person thing used etc e g
""".split())
# English prepositions are the meaning of a preposition's gloss (на: "on, at")
# but only wording in any other ("band of warriors in Rus" must not meet "my
# in-laws"), so they count for prepositions alone.
ENGLISH_PREPOSITIONS = frozenset("""
    in on at for with from by into onto about over under after before between
    through toward towards against without within among near off out up down
""".split())


def english_words(text, prepositions=True):
    """The words of an English gloss or sentence that can say which meaning is
    meant: lowercase, with a final s dropped so that wasps meets wasp, and with
    the notes in brackets left out ("[with accusative]")."""
    text = re.sub(r"\[[^]]*\]|\([^)]*\)", " ", text.lower())
    words = {w[:-1] if len(w) > 3 and w.endswith("s") else w for w in re.findall(r"[a-z]+", text)}
    return words - ENGLISH_NOISE - (frozenset() if prepositions else ENGLISH_PREPOSITIONS)


def starts_sentence(text, at):
    """Whether the word at `at` begins a sentence of `text`, which Tatoeba
    entries sometimes hold two of: «Іди сюди! Так, саме ти.»"""
    before = re.sub(r"[\s\"'«„“(—–-]+$", "", text[:at])
    return not before or before[-1] in ".!?…"


NAMES_A_WORD = re.compile(r"[a-z -]+ of [\u0400-\u04ff\u0301]")


def sentence_readings(db, index):
    """Return a function that says which entries a word of a Tatoeba sentence
    shows, given the word as written and the sentence's English translation.

    Many spellings belong to more than one entry: осі is a form of вісь
    ("axis") and of оса ("wasp"), мати is both the noun "mother" and the verb
    "to have". A sentence is shown only for the entry it is about, decided in
    this order; when nothing decides, it is shown for none of them.

    1. A word written in lower case is no proper name: земля is not Земля.
       One written with a capital away from the start of a sentence is
       nothing but a name: «ти подобаєшся Тому» is "Tom likes you", not the
       adverb тому, and Том has no entry.
    2. A spelling left with one entry is that entry's.
    3. The translation names one meaning: "The Earth rotates on its axis"
       has "axis", which is in вісь's glosses and not in оса's. Each entry's
       first meaning is asked first: голова "head" and голова "chairman"
       both have "head" among their meanings, but only the first has it first.
       An interjection's gloss is no meaning to match ("here you go! take
       it!" for на would claim every "go to the party").
    4. The spelling is the dictionary form of exactly one of them, and that
       one is the commonest word of them: зараз is the adverb "now", not a
       plural of зараза. Being the dictionary form alone is not enough: став
       is the noun "pond" and the past tense of стати, and «він став
       знаменитим» is the verb.
    """
    lemmas = collections.defaultdict(set)
    for key, eid in db.execute("SELECT key, entry_id FROM search_keys WHERE kind='word'"):
        lemmas[key].add(eid)
    capital, freq = {}, {}
    for eid, word, f in db.execute("SELECT id, word, freq FROM entries"):
        capital[eid], freq[eid] = word[:1].isupper(), f
    first = collections.defaultdict(set)  # entry id -> words of its first gloss
    every = collections.defaultdict(set)  # entry id -> words of all its glosses
    for eid, n, gloss, pos in db.execute(
            "SELECT s.entry_id, s.n, s.gloss, e.pos FROM senses s JOIN entries e ON e.id = s.entry_id"
            " WHERE e.pos <> 'intj'"):
        # A pointer page's meaning stands in the quotation marks: "alternative form
        # of уби́ти (“to kill”)" is shown by "kill" and not by "alternative".
        pointed = re.findall(r"“([^”]*)”", gloss) if NAMES_A_WORD.match(gloss) else None
        words = english_words(" ".join(pointed) if pointed else gloss, prepositions=pos == "prep")
        every[eid] |= words
        if n == 1:
            first[eid] = words

    def readings(token, english, starts=True):
        """`starts`: the word begins its sentence, so a capital says nothing."""
        key = plain(token)
        owners = index.get(key, set())
        if not token[:1].isupper():
            owners = {e for e in owners if not capital[e]}
        elif not starts:
            owners = {e for e in owners if capital[e]}
        if len(owners) <= 1:
            return owners
        said = english_words(english)
        for glosses in (first, every):
            named = {e for e in owners if glosses[e] & said}
            if len(named) == 1:
                return named
        heads = owners & lemmas.get(key, set())
        if len(heads) == 1 and all(freq[e] <= freq[h] for h in heads for e in owners):
            return heads
        return set()

    return readings


def add_tatoeba(db, index, pairs, per_entry=3, ratings=None, fixes=None):
    """Attach up to `per_entry` short translated sentences to each entry, each
    only to the entries `sentence_readings` finds it to be about, the most
    natural first (see short_first). At most one of an entry's sentences is
    about Tom, Mary or another of Tatoeba's stock characters. A corrected
    sentence keeps Tatoeba's text in `original`, so the page can mark it."""
    readings = sentence_readings(db, index)
    candidates = collections.defaultdict(list)
    named = collections.Counter()  # entry id -> sentences about a stock character
    for sid, text, english, rating, adapted, original in short_first(pairs, ratings, fixes):
        # Without its stress mark, which cuts a word in two: замо́к "lock" stood as an example of к, "to"
        bare = strip_stress(text)
        found = {e for m in TOKEN.finditer(bare)
                 for e in readings(m.group(), english, starts_sentence(bare, m.start()))}
        names = bool(STOCK_NAMES.search(text)) or bool(rating and "names" in rating[2])
        for eid in found:
            if len(candidates[eid]) < per_entry and not (names and named[eid]):
                candidates[eid].append((eid, text, english, sid, int(adapted), original))
                named[eid] += names
    ensure_examples_original(db)
    db.executemany("INSERT INTO examples(entry_id, uk, en, tatoeba_id, adapted, original) VALUES (?,?,?,?,?,?)",
                   [row for rows_ in candidates.values() for row in rows_])
    return dict(tatoeba_pairs=len(pairs),
                entries_with_tatoeba=len(candidates),
                tatoeba_examples=sum(len(v) for v in candidates.values()),
                corrected_examples=sum(1 for v in candidates.values() for row in v if row[4]))


CHOSEN_EXAMPLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chosen-examples.tsv")
OWN_EXAMPLES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "own-examples.tsv")


def picked_examples(chosen=CHOSEN_EXAMPLES, own=OWN_EXAMPLES):
    """The sentences named by hand for one entry each: (word, pos, meaning, Tatoeba id, None) from
    chosen-examples.tsv, then (word, pos, meaning, 0, (Ukrainian, English)) from own-examples.tsv."""
    rows = []
    for path, width in ((chosen, 4), (own, 5)):
        with open(path, encoding="utf-8") as f:
            for n, line in enumerate(f, 1):
                line = line.rstrip("\n")
                if not line.strip() or line.startswith("#"):
                    continue
                cols = line.split("\t")
                if len(cols) != width or not all(cols):
                    raise ValueError(f"{path}:{n}: want {width} columns, tab-separated")
                rows.append((*cols[:3], int(cols[3]), None) if width == 4 else (*cols[:3], 0, (cols[3], cols[4])))
    return rows


def add_picked(db, pairs, rows=None, per_entry=3):
    """Add the sentences of picked_examples after those add_tatoeba found, up to `per_entry` to an entry.

    They fill a gap and displace nothing: зуб had no sentence at all, since it has two entries that
    mean "tooth" and the matching shows a sentence only where one can be meant. An own sentence has
    tatoeba_id 0. Of two entries with the meaning named the commoner takes it. Returns the counts and
    the words whose row names no entry, or a sentence that is gone from Tatoeba.
    """
    ensure_examples_original(db)
    added, unmatched = collections.Counter(), []
    for word, pos, meaning, sid, own in picked_examples() if rows is None else rows:
        found = None
        for test in ("s.gloss = ?", "substr(s.gloss, 1, length(?)) = ?"):
            found = found or db.execute(
                "SELECT e.id FROM entries e JOIN senses s ON s.entry_id = e.id WHERE e.word = ? AND e.pos = ? "
                f"AND {test} ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id LIMIT 1",
                (word, pos) + (meaning,) * test.count("?")).fetchone()
        sentence = (*own, False, None) if own else pairs.get(sid)
        if not found or not sentence:
            unmatched.append(word)
            continue
        text, english, adapted, original = sentence
        have = {uk for (uk,) in db.execute("SELECT uk FROM examples WHERE entry_id = ?", found)}
        if text in have or len(have) >= per_entry:
            continue
        db.execute("INSERT INTO examples(entry_id, uk, en, tatoeba_id, adapted, original) VALUES (?,?,?,?,?,?)",
                   (found[0], text, english, sid, int(adapted), original))
        added["own_examples" if own else "chosen_examples"] += 1
    return dict(chosen_examples=added["chosen_examples"], own_examples=added["own_examples"],
                picked_unmatched=unmatched)


# --- Sentences with a gap, for grammar practice -----------------------------
#
# A grammar point here is a preposition with the case it asks for: без takes
# the genitive (без цукру), на the accusative for where to (на стіл) and the
# locative for where (на столі). The table is written by hand; the sentences
# that show each point are found in Tatoeba by it.
#
# The Tatoeba files are read here a second time, apart from add_tatoeba: a few
# seconds, and the two steps can then change without minding each other.
#
# Each preposition: the name its points go by, the cases practised, and the
# cases it also takes that are not practised. Those are named so that a noun
# standing in one of them is recognised and left out: у брата ("at my
# brother's") is у with the genitive, and must not be taken for the
# accusative that брата also is.
PREPOSITIONS = {
    "без": ("bez", ["genitive"], []),
    "для": ("dlia", ["genitive"], []),
    "до": ("do", ["genitive"], []),
    "від": ("vid", ["genitive"], []),
    "біля": ("bilia", ["genitive"], []),
    "після": ("pislia", ["genitive"], []),
    "крім": ("krim", ["genitive"], []),
    "серед": ("sered", ["genitive"], []),
    "проти": ("proty", ["genitive"], []),
    "замість": ("zamist", ["genitive"], []),
    "навколо": ("navkolo", ["genitive"], []),
    "через": ("cherez", ["accusative"], []),
    "про": ("pro", ["accusative"], []),
    "крізь": ("kriz", ["accusative"], []),
    "з": ("z", ["genitive", "instrumental"], []),
    "із": ("z", ["genitive", "instrumental"], []),
    "зі": ("z", ["genitive", "instrumental"], []),
    "на": ("na", ["accusative", "locative"], []),
    "у": ("u", ["accusative", "locative"], ["genitive"]),
    "в": ("u", ["accusative", "locative"], ["genitive"]),
    "за": ("za", ["accusative", "instrumental"], ["genitive"]),
    "під": ("pid", ["accusative", "instrumental"], []),
    "над": ("nad", ["instrumental"], []),
    "перед": ("pered", ["instrumental"], []),
    "між": ("mizh", ["instrumental"], ["genitive"]),
    "по": ("po", ["locative"], ["accusative"]),
    "при": ("pry", ["locative"], []),
    "завдяки": ("zavdiaky", ["dative"], []),
}
CASE_SHORT = {"genitive": "gen", "dative": "dat", "accusative": "acc", "instrumental": "ins", "locative": "loc"}
CASES = {"nominative", "genitive", "dative", "accusative", "instrumental", "locative", "vocative"}
# A point with fewer sentences than this is not offered: the same few would come round too soon.
CLOZE_MIN = 20


GLOSS_CORRECTIONS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gloss-corrections.tsv")


def gloss_corrections(path=GLOSS_CORRECTIONS):
    """The hand-written corrections to Wiktionary's meanings: (word, pos) -> [(wrong, right)].

    Wiktionary's text is fixed here rather than in the database, which every
    build makes again: по́перек "wait, loins" becomes "waist, loins". A row
    whose wrong text the extract no longer has changes nothing, and the build
    counts how many did (`glosses_corrected` in meta.stats).
    """
    fixes = collections.defaultdict(list)
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 5 or not all(cols[:4]):
                raise ValueError(f"{path}:{n}: want word, pos, wrong, right and source, tab-separated")
            word, pos, wrong, right, _source = cols
            fixes[(word, pos)].append((wrong, right))
    return fixes


HEADWORDS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "headword-corrections.tsv")


def headword_corrections(path=HEADWORDS):
    """The hand-written headwords for pages whose head line is wrong: (word, pos) -> the
    headword with its stress, or None for a page to leave out."""
    fixes = {}
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos, headword and source, tab-separated")
            fixes[(cols[0], cols[1])] = None if cols[2] == "-" else unicodedata.normalize("NFC", cols[2])
    return fixes


STRESSES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "stress-corrections.tsv")
SYLLABIC = "аеєиіїоуюяaeyiou"
IPA_VOWELS = "ɑɐɛeɪiɔoʊuɨaəɒʌ"


def stress_corrections(path=STRESSES):
    """Words with the stress on the wrong syllable: [(word, pos, wrong, right)]."""
    rows = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = [unicodedata.normalize("NFC", c) for c in line.split("\t")]
            if len(cols) != 5 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos, wrong, right and source, tab-separated")
            # The wrong mark may stand on a consonant (тал́арії), so only the right one is checked. * for the
            # wrong spelling is a table of another verb: every form has the stress where the right one has it
            if not (cols[2] == "*" and cols[1] == "verb" or strip_stress(cols[2]) == cols[0]) \
                    or strip_stress(cols[3]) != cols[0] or cols[2] == cols[3] \
                    or stressed_vowel(cols[3]) is None:
                raise ValueError(f"{path}:{n}: {cols[2]} and {cols[3]} are not two stresses of {cols[0]}")
            rows.append(tuple(cols[:4]))
    return rows


def stressed_letters(text):
    """Each letter without its stress mark, and whether it had one: й stays й, and the ó of molokó gives o."""
    out = []
    for letter in unicodedata.normalize("NFC", text):
        if letter == STRESS:
            if out:
                out[-1] = (out[-1][0], True)
            continue
        apart = unicodedata.normalize("NFD", letter)
        out.append((unicodedata.normalize("NFC", apart.replace(STRESS, "")), STRESS in apart))
    return out


def stressed_vowel(text):
    """Which vowel has the stress mark, counted from 0, or None: молоко́ -> 2, molokó -> 2."""
    count = -1
    for letter, stressed in stressed_letters(text):
        count += letter.lower() in SYLLABIC
        if stressed:
            return count if count >= 0 else None
    return None


def stress_moved(text, wrong, right):
    """The text with its stress on vowel `right` if it was on vowel `wrong`, else as it is."""
    if stressed_vowel(text) != wrong:
        return text
    out, count = [], -1
    for letter, _ in stressed_letters(text):
        count += letter.lower() in SYLLABIC
        out.append(letter + STRESS if letter.lower() in SYLLABIC and count == right else letter)
    return unicodedata.normalize("NFC", "".join(out))


def correct_stress(db, rows):
    """Move the stress of the words in stress-corrections.tsv, wherever the entry or another page shows it.

    Every form with the stress on the wrong vowel gets it on the right one:
    поба́жанням -> побажа́нням. The passive participle of a verb keeps its own,
    for it steps back from the ending: вишива́ти, but виши́ваний. A verb in
    -увати stressed before that ending is so in every form, wherever the wrong
    table had it: звірствува́ти, звірству́ю -> зві́рствувати, зві́рствую. So is
    a verb whose row has * for the wrong spelling: the table of пово́дити was
    that of поводи́ти, "to lead around".
    Returns how many entries changed, and the words of the rows that named none.
    """
    changed, unmatched = 0, []
    for word, pos, wrong, right in rows:
        entries = db.execute("SELECT id, headword, head_forms, roman FROM entries WHERE word = ? AND pos = ?",
                             (word, pos)).fetchall()
        # Every form where the headword has it; only the table is wrong then
        everywhere = wrong == "*"
        named = [e for e in entries if e[1] == right] or [e for e in entries if e[1] == wrong]
        if not named:
            unmatched.append(word)
            continue
        old, new = stressed_vowel(wrong), stressed_vowel(right)
        fixed = everywhere or pos == "verb" and re.search("[ую]вати(ся)?$", word) and right.find(STRESS) < right.rfind("вати") - 1
        for eid, headword, head_forms, roman in named:
            changed += 1
            if headword == wrong:
                # The най- of a superlative comes before the count: хиря́вий, найхиря́віший
                moved = [{**f, "form": stress_moved(f["form"], old + most, new + most)}
                         for f in json.loads(head_forms)
                         for most in [f["form"].startswith("най") and not word.startswith("най")]]
                db.execute("UPDATE entries SET headword = ?, head_forms = ?, roman = ? WHERE id = ?",
                           (right, json.dumps(moved, ensure_ascii=False), roman and stress_moved(roman, old, new), eid))
            for fid, form, tags in db.execute("SELECT id, form, tags FROM forms WHERE entry_id = ?", (eid,)).fetchall():
                at = stressed_vowel(form)
                if at is None or not fixed and pos == "verb" and "passive" in json.loads(tags):
                    continue
                moved = stress_moved(form, at if fixed else old, new)
                if moved != form:
                    db.execute("UPDATE forms SET form = ? WHERE id = ?", (moved, fid))
        # What other pages call it. Not where the other stress is a word too: нати́скати beside натиска́ти
        if not everywhere and (not any(e[1] == wrong for e in entries) or named[0][1] == wrong):
            db.execute("UPDATE relations SET word = ? WHERE word = ?", (right, wrong))
            for eid, text in db.execute("SELECT id, head_forms FROM entries WHERE instr(head_forms, ?)",
                                        (f'"{wrong}"',)).fetchall():
                db.execute("UPDATE entries SET head_forms = ? WHERE id = ?",
                           (text.replace(f'"{wrong}"', f'"{right}"'), eid))
            for sid, gloss in db.execute("SELECT id, gloss FROM senses WHERE instr(gloss, ?)", (wrong,)).fetchall():
                # The whole word alone: "verbal noun of пока́зувати" names another than пока́з
                fixed = re.sub(rf"(?<![\w{STRESS}]){wrong}(?![\w{STRESS}])", right, gloss)
                db.execute("UPDATE senses SET gloss = ? WHERE id = ?", (fixed, sid))
    return changed, unmatched


# Verbs whose table keeps the stress of ворушу́ through the present: воруши́ш, ворушимо́ for вору́шиш,
# вору́шимо. The table of the same verb with or without -ся has it right (нахи́лиш beside нахили́шся), or
# another edition of Wiktionary has, and «Словники України» agrees (2026-12-27). Not світити, котити and
# кінчитися: dictionaries give both сві́тить and світи́ть, ко́тить and коти́ть, and «Словники України» has
# кі́нчиться only for "will die".
STRESS_STEPS_BACK = ("ворушити", "ворушитися", "нахилитися", "відхилитися", "гноїти", "двоїти")


def step_stress_back(db, words=STRESS_STEPS_BACK):
    """Put the stress one vowel before the infinitive's in the present, or the future of a perfective verb.

    The first person singular keeps it on the ending (ворушу́), and so do the
    infinitive, the past, the command and the future with -иму. A twin
    stressed on another vowel is another verb, so only -и́ти and -ї́ти count.
    Returns how many forms changed.
    """
    changed = 0
    for word in words:
        for eid, headword in db.execute("SELECT id, headword FROM entries WHERE word = ? AND pos = 'verb'",
                                        (word,)).fetchall():
            at = stressed_vowel(headword)
            if not at or not re.search(f"[иї]{STRESS}ти(ся)?$", headword):
                continue
            for fid, form, tags in db.execute("SELECT id, form, tags FROM forms WHERE entry_id = ?", (eid,)).fetchall():
                tags = set(json.loads(tags))
                now = "present" in tags or ("future" in tags and "perfective" in tags)
                if not now or tags & {"imperative", "active", "passive"} or {"first-person", "singular"} <= tags:
                    continue
                was = stressed_vowel(form)
                moved = form if was is None else stress_moved(form, was, at - 1)
                if moved != form:
                    changed += 1
                    db.execute("UPDATE forms SET form = ? WHERE id = ?", (moved, fid))
    return changed


# Forms a table has wrong in more than the stress: (word, headword) -> {wrong: right}. пово́дити's table is
# another verb's, whose command is поводи́, and the page of двоїти has двой. As прово́дити's прово́дь and дої́ти's дій.
WRONG_FORMS = {
    ("поводити", "пово́дити"): {"пово́ди": "пово́дь", "пово́дімо": "пово́дьмо", "пово́дім": None,
                                "пово́діть": "пово́дьте", "пово́діте": None},
    ("двоїти", "двої́ти"): {"двой": "двій", "дво́ймо": "дві́ймо", "дво́йте": "дві́йте"},
}


def correct_forms(db, wrong_forms=WRONG_FORMS):
    """Put WRONG_FORMS right, None taking the form out, and let search find the new spelling and not the old.

    Runs after correct_stress, whose stresses it names. Returns how many forms changed.
    """
    def keys(eid):
        """What build() keys an entry's one-word forms by."""
        found = set()
        for (p,) in db.execute("SELECT plain FROM forms WHERE entry_id = ?", (eid,)):
            if " " not in p:
                latin = loose_latin(national_translit(p))
                found |= {(p, "form"), (latin, "latin_form"), (sound_key(latin), "sound_form")}
        return found
    changed = 0
    for (word, headword), forms in wrong_forms.items():
        for (eid,) in db.execute("SELECT id FROM entries WHERE word = ? AND headword = ?", (word, headword)).fetchall():
            before = keys(eid)
            for wrong, right in forms.items():
                if right:
                    done = db.execute("UPDATE forms SET form = ?, plain = ? WHERE entry_id = ? AND form = ?",
                                      (right, plain(right), eid, wrong))
                else:
                    done = db.execute("DELETE FROM forms WHERE entry_id = ? AND form = ?", (eid, wrong))
                changed += done.rowcount
            after = keys(eid)
            db.executemany("DELETE FROM search_keys WHERE key = ? AND kind = ? AND entry_id = ?",
                           [(key, kind, eid) for key, kind in before - after])
            db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)",
                           [(key, eid, kind) for key, kind in sorted(after - before)])
    return changed


MISSING_STRESSES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "missing-stress.tsv")


def missing_stresses(path=MISSING_STRESSES):
    """The headwords written with their stress by hand, for pages that leave it out: rows of (word, pos, headword)."""
    rows = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos, headword and source, tab-separated")
            word, pos, headword, _source = cols
            if STRESS not in headword or strip_stress(headword) != word:
                raise ValueError(f"{path}:{n}: {headword} is not {word} with its stress")
            rows.append((word, pos, headword))
    return rows


def stress_as(headword, latin):
    """A Latin spelling with the stress of the headword: зра́нку, zranku -> zránku. A mark it has elsewhere goes
    (е́ллінський, ellíns'kyj). As it was where the two differ in their vowels: "buduvaty" for a whole phrase."""
    vowels = [stressed for letter, stressed in stressed_letters(headword) if letter.lower() in SYLLABIC]
    letters = [c for c, _ in stressed_letters(latin)]
    if sum(c.lower() in SYLLABIC for c in letters) != len(vowels):
        return latin
    marks = iter(vowels)
    return unicodedata.normalize("NFC", "".join(c + (STRESS if c.lower() in SYLLABIC and next(marks) else "") for c in letters))


def add_stress(db, rows):
    """Give each entry of missing-stress.tsv its headword with the stress, and its Latin spelling too.

    An entry whose page has the mark by now is left alone, and so is one of
    several entries of a spelling: паки is two words. Where other pages name
    the word, finish_relations() takes the stress from here.
    Returns how many were marked, and the words of the rows that named no entry.
    """
    added, unmatched = 0, []
    for word, pos, headword in rows:
        entries = db.execute("SELECT id, headword, roman FROM entries WHERE word = ? AND pos = ?", (word, pos)).fetchall()
        if len(entries) != 1:
            unmatched.append(word)
            continue
        (eid, was, roman), = entries
        if was.count(STRESS) >= headword.count(STRESS):
            continue
        db.execute("UPDATE entries SET headword = ?, roman = ? WHERE id = ?",
                   (headword, roman and stress_as(headword, roman), eid))
        added += 1
    return added, unmatched


def ipa_stress(ipa):
    """Which vowels an IPA spelling stresses, counted from 0, and how many it has: [ˈspɔu̯ˈna] -> {0, 1}, 2."""
    count, marked, at = 0, False, set()
    for n, letter in enumerate(ipa):
        if letter == "ˈ":
            marked = True
        elif letter in IPA_VOWELS and ipa[n + 1:n + 2] != "\u032f":  # the u̯ of a diphthong is no vowel
            if marked:
                at.add(count)
                marked = False
            count += 1
    return frozenset(at), count


def own_sound(headword, sounds):
    """The IPA and the recording of a page's list that belong to this headword, each None if none does.

    A page with two words of one spelling lists the sounds of both for each:
    горо́д ("garden") was shown, and read aloud, as го́род ("town"). An IPA
    spelling says which it is by its stress. A recording belongs to the IPA
    before it where another IPA follows ([rɔˈman], recording, [ˈrɔmɐn]);
    where it comes after them all the page does not say, and
    share_recordings() decides. A headword with two accepted stresses
    (за́три́мка) takes the first IPA that has either.
    """
    ipas = [s["ipa"] for s in sounds if "ipa" in s]
    recording = lambda s: s.get("mp3_url") or s.get("ogg_url")
    audio = next((recording(s) for s in sounds if recording(s)), None)
    letters = [stressed for letter, stressed in stressed_letters(headword) if letter.lower() in SYLLABIC]
    at, vowels = {n for n, stressed in enumerate(letters) if stressed}, len(letters)
    stresses = [ipa_stress(i) for i in ipas]
    # Another count of vowels is a slip of the page, and two words (Ко́ста-Ри́ка) have a stress each
    if not at or vowels < 2 or re.search("[ -]", headword) or any(count != vowels or not s for s, count in stresses):
        return next(iter(ipas), None), audio
    ipa = next((i for i, (s, _) in zip(ipas, stresses) if s & at), None)
    kinds = ["ipa" if "ipa" in s else "audio" for s in sounds if "ipa" in s or recording(s)]
    if "audio" in kinds[1:] and "ipa" in kinds[kinds.index("audio"):] and kinds[0] == "ipa":
        if not stresses[kinds.index("audio") - 1][0] & at:
            audio = None
    return ipa, audio


def share_recordings(db):
    """Leave a recording that two words of one spelling share with one of them, where the stress tells them apart.

    The one whose stress the page's IPA has keeps it (баго́р, not ба́гор), and
    where the page has both, the commoner. That is a guess: nobody has listened.
    The other is then read by the visitor's own device, which is better than
    hearing го́род on the page of горо́д. Returns how many entries lost one.
    """
    leader, lost = {}, []
    for eid, word, headword, audio in db.execute(
            "SELECT id, word, headword, audio_url FROM entries WHERE audio_url IS NOT NULL"
            " ORDER BY ipa IS NULL, freq_rank IS NULL, freq_rank, id"):
        at = stressed_vowel(headword)
        if at is None:
            continue
        if leader.setdefault((word, audio), at) != at:
            lost.append((eid,))
    db.executemany("UPDATE entries SET audio_url = NULL WHERE id = ?", lost)
    return len(lost)


def marked_by_ipa(headword, sounds):
    """A headword without a stress mark, with the one all the page's own IPA spellings agree on: капкан -> капка́н."""
    vowels = sum(c in SYLLABIC for c in headword.lower())
    stresses = {ipa_stress(s["ipa"]) for s in sounds if "ipa" in s}
    if STRESS in headword or vowels < 2 or not re.fullmatch("[а-яіїєґА-ЯІЇЄҐ'’]+", headword) or len(stresses) != 1:
        return headword
    (marks, count), = stresses
    if len(marks) != 1 or count != vowels:
        return headword
    at, = marks
    ends = [n for n, c in enumerate(headword) if c.lower() in SYLLABIC]
    return headword[:ends[at] + 1] + STRESS + headword[ends[at] + 1:]


RARE_WORDS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rare-words.tsv")


def rare_words(path=RARE_WORDS):
    """Words ranked too high by another word's spelling: (word, pos) -> times met in a million words."""
    rows = {}
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos, times and source, tab-separated")
            rows[cols[0], cols[1]] = float(cols[2])
    return rows


FIRST_ENTRIES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "first-entries.tsv")


def first_entries(path=FIRST_ENTRIES):
    """Which entry of a spelling comes first, chosen by hand: [(word, pos, start of a meaning)].

    first-meanings.tsv has the same columns, for the meanings within an entry.
    """
    rows = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not all(cols):
                raise ValueError(f"{path}:{n}: want word, pos, meaning and source, tab-separated")
            rows.append(tuple(cols[:3]))
    return rows


def leading_entries(db, rows):
    """The ids of the entries first-entries.tsv names, ranked or not, where a row names one alone."""
    ids = set()
    for word, pos, meaning in rows:
        named = {eid for (eid,) in db.execute(
            "SELECT e.id FROM entries e JOIN senses s ON s.entry_id = e.id"
            " WHERE e.word = ? AND e.pos = ? AND substr(s.gloss, 1, ?) = ?", (word, pos, len(meaning), meaning))}
        if len(named) == 1:
            ids |= named
    return ids


def put_first(db, rows):
    """Give the entry each row names the best rank among the entries of its spelling.

    The list counts spellings, so entries that share one share its count, and
    what is left to order them says nothing of how common each is: тут the
    mulberry came before тут "here" on the few counts of its case forms, як the
    yak before як "how", and entries that decline alike (голова́ the chairman and
    голова́ the head) stood in Wiktionary's order. A flashcard, the alphabet's
    words and the list of common words show the first entry alone, so a learner
    was told that тут means "mulberry" (2026-12-21).

    Only the entries of one spelling change places, handing their counts and
    ranks round among themselves: no other word moves, and the spelling's total
    stays. A row that names no ranked entry, or several, changes nothing.
    Returns how many rows named one entry, and the words of those that did not.
    """
    placed, unmatched = 0, []
    for word, pos, meaning in rows:
        ranked = db.execute("SELECT id, freq, freq_rank FROM entries WHERE word = ? AND freq_rank IS NOT NULL"
                            " ORDER BY freq_rank", (word,)).fetchall()
        senses = db.execute("SELECT e.id, s.gloss FROM entries e JOIN senses s ON s.entry_id = e.id"
                            " WHERE e.word = ? AND e.pos = ? AND e.freq_rank IS NOT NULL", (word, pos)).fetchall()
        # The whole meaning before the start of one: "music" is му́зика, not музи́ка "musician"
        named = ({eid for eid, gloss in senses if gloss == meaning}
                 or {eid for eid, gloss in senses if gloss.startswith(meaning)})
        first = [eid for eid, _, _ in ranked if eid in named]
        if len(first) != 1:
            unmatched.append(word)
            continue
        placed += 1
        order = first + [eid for eid, _, _ in ranked if eid not in named]
        db.executemany("UPDATE entries SET freq = ?, freq_rank = ? WHERE id = ?",
                       [(freq, rank, eid) for eid, (_, freq, rank) in zip(order, ranked)])
    return placed, unmatched


POS_CORRECTIONS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pos-corrections.tsv")


def pos_corrections(path=POS_CORRECTIONS):
    """The hand-written parts of speech for entries that have a wrong one: rows of (word, wrong, right)."""
    rows = []
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not all(cols) or cols[1] == cols[2]:
                raise ValueError(f"{path}:{n}: want word, wrong and right part of speech and source, tab-separated")
            rows.append(tuple(cols[:3]))
    return rows


def correct_pos(db, rows):
    """Call a noun a noun: the tables of an English verb's page list домовласник, "to landlord".

    The "to " that add_translations gave each meaning of a verb goes with it,
    or comes. Where the word has an entry of the right kind already, nothing changes.
    Returns how many entries changed, and the words of the rows that named none.
    """
    changed, unmatched = 0, []
    for word, wrong, right in rows:
        entries = db.execute("SELECT id FROM entries WHERE word = ? AND pos = ?", (word, wrong)).fetchall()
        if len(entries) != 1 or db.execute("SELECT 1 FROM entries WHERE word = ? AND pos = ?", (word, right)).fetchone():
            unmatched.append(word)
            continue
        (eid,), = entries
        db.execute("UPDATE entries SET pos = ? WHERE id = ?", (right, eid))
        if wrong == "verb":
            db.execute("UPDATE senses SET gloss = substr(gloss, 4) WHERE entry_id = ? AND gloss LIKE 'to %'", (eid,))
        elif right == "verb":
            db.execute("UPDATE senses SET gloss = 'to ' || gloss WHERE entry_id = ? AND gloss NOT LIKE 'to %'", (eid,))
        changed += 1
    return changed, unmatched


def said_in(gloss):
    """The English words of a meaning, without its remarks in brackets, as search lists an entry under."""
    return {w for w in ENGLISH_WORD.findall(re.sub(r"\([^()]*(?:\([^()]*\)[^()]*)*\)", " ", gloss.lower())) if len(w) > 1}


def correct_thin_glosses(db, fixes):
    """gloss-corrections.tsv for the entries made from translation tables, which build() does not read as pages.

    зранку was "ack emma", a word of the wireless for "in the morning". The
    English that search finds the entry by changes with the meaning.
    Returns how many meanings changed.
    """
    changed = 0
    for (word, pos), pairs in fixes.items():
        for (eid,) in db.execute("SELECT id FROM entries WHERE word = ? AND pos = ? AND source IN (?, ?)",
                                 (word, pos, *THIN_SOURCES)).fetchall():
            glosses = dict(db.execute("SELECT id, gloss FROM senses WHERE entry_id = ?", (eid,)))
            before = set().union(*map(said_in, glosses.values()))
            for wrong, right in pairs:
                for sid, gloss in glosses.items():
                    if wrong in gloss:
                        glosses[sid] = gloss.replace(wrong, right)
                        db.execute("UPDATE senses SET gloss = ? WHERE id = ?", (glosses[sid], sid))
                        changed += 1
            after = set().union(*map(said_in, glosses.values()))
            db.executemany("DELETE FROM search_keys WHERE entry_id = ? AND kind = 'english' AND key = ?",
                           [(eid, w) for w in before - after])
            db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,'english')",
                           [(w, eid) for w in sorted(after - before)])
    return changed


FIRST_MEANINGS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "first-meanings.tsv")
# A meaning out of use goes below the living ones. "historical" marks the thing as past as often as the
# meaning (рейх, остарбайтер), so it gives way only to a meaning without any of the tags after it.
OLD_TAGS = {"obsolete", "archaic"}
ODD_TAGS = {"derogatory", "offensive", "ironic", "figuratively", "rare", "dated", "colloquial", "dialectal", "slang",
            "broadly", "humorous"}


def order_meanings(db, rows):
    """Put each entry's everyday meaning first: rows of (word, pos, start of a meaning) from first-meanings.tsv.

    Meanings out of use go below the living ones in every entry (OLD_TAGS);
    then the meaning a row names goes to the top. The rest keep Wiktionary's order, and
    the synonyms and antonyms of a meaning follow it. A row that names no
    meaning, or meanings of several entries, changes nothing.
    Returns how many entries changed, and the words of the rows that named none.
    """
    senses = collections.defaultdict(list)
    for eid, sid, n, gloss, tags in db.execute("SELECT entry_id, id, n, gloss, tags FROM senses ORDER BY entry_id, n"):
        tags = set(json.loads(tags))
        senses[eid].append((sid, n, gloss, 2 if OLD_TAGS & tags else 1 if "historical" in tags else 0,
                            bool(ODD_TAGS & tags)))
    top, unmatched = {}, []
    for word, pos, meaning in rows:
        entries = [eid for (eid,) in db.execute("SELECT id FROM entries WHERE word = ? AND pos = ?", (word, pos))]
        # The whole meaning before the start of one, as in put_first
        named = ([(eid, s[0]) for eid in entries for s in senses[eid] if s[2] == meaning]
                 or [(eid, s[0]) for eid in entries for s in senses[eid] if s[2].startswith(meaning)])
        if len({eid for eid, _ in named}) != 1:
            unmatched.append(word)
            continue
        top[named[0][0]] = named[0][1]
    moved = 0
    for eid, own in senses.items():
        # With no plain meaning to lead, a historical one keeps its place
        plain_one = any(not age and not odd for _, _, _, age, odd in own)
        order = sorted(own, key=lambda s: (s[0] != top.get(eid), s[3] if plain_one or s[3] == 2 else 0))
        if order == own:
            continue
        moved += 1
        place = {old: new for new, (_, old, *_) in enumerate(order, 1)}
        db.executemany("UPDATE senses SET n = ? WHERE id = ?", [(place[n], sid) for sid, n, *_ in own])
        links = db.execute("SELECT id, sense_n FROM relations WHERE entry_id = ? AND sense_n IS NOT NULL",
                           (eid,)).fetchall()
        db.executemany("UPDATE relations SET sense_n = ? WHERE id = ?", [(place[n], rid) for rid, n in links])
    return moved, unmatched


CORRECTIONS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tatoeba-corrections.tsv")


def tatoeba_corrections(path=CORRECTIONS):
    """The hand-written corrections: id -> (Ukrainian or None to leave it out, English or None to keep it).

    A teacher's fix goes here rather than into the database, which every
    build makes again: Він пише на правильній англійській becomes Він пише
    правильною англійською.
    """
    corrections = {}
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 4 or not cols[0].isdigit() or not cols[1]:
                raise ValueError(f"{path}:{n}: want id, uk (or -), en (or empty) and source, tab-separated")
            sid, uk, en, _source = cols
            corrections[int(sid)] = (None if uk == "-" else uk, en or None)
    return corrections


EXCLUDED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "excluded-sentences.tsv")


def excluded_sentences(path=EXCLUDED):
    """The Tatoeba ids the site never shows, decided by hand: id -> group.

    No native speaker reads the sentences before they are shown, so a sentence
    that is political in a way a dictionary should not be (Путін у новорічну
    ніч подякував росіянам...) is listed here by id, with its group and why.
    `rate_sentences.py screen` lists the candidates by keyword; nothing is left
    out by keyword alone, so a neutral or critical sentence stays.
    """
    excluded = {}
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            if len(cols) != 3 or not cols[0].isdigit() or not cols[1] or not cols[2]:
                raise ValueError(f"{path}:{n}: want id, group and reason, tab-separated")
            if int(cols[0]) in excluded:
                raise ValueError(f"{path}:{n}: {cols[0]} is listed twice")
            excluded[int(cols[0])] = cols[1]
    return excluded


def tatoeba_pairs(folder, corrections=None, excluded=None):
    """Tatoeba's Ukrainian sentences that have an English translation, with the
    corrections applied and the excluded sentences left out: id -> (Ukrainian,
    English, adapted, original), where `original` is Tatoeba's Ukrainian when
    the correction changed it, else None."""
    def rows(name):
        with bz2.open(os.path.join(folder, name), "rt", encoding="utf-8") as f:
            for line in f:
                yield line.rstrip("\n").split("\t")

    uk = {int(r[0]): r[2] for r in rows("ukr_sentences.tsv.bz2") if len(r) == 3}
    link = {}
    for r in rows("ukr-eng_links.tsv.bz2"):
        link.setdefault(int(r[0]), int(r[1]))
    wanted = set(link.values())
    en = {int(r[0]): r[2] for r in rows("eng_sentences.tsv.bz2")
          if len(r) == 3 and int(r[0]) in wanted}
    pairs = {}
    for sid, text in uk.items():
        if link.get(sid) in en:
            mended = cyrillic_only(text)
            pairs[sid] = (mended, en[link[sid]], mended != text, text if mended != text else None)
    if corrections is None:
        corrections = tatoeba_corrections()
    for sid, (new_uk, new_en) in corrections.items():
        if sid not in pairs:
            continue  # gone from Tatoeba, or never had an English translation
        if new_uk is None:
            del pairs[sid]
        else:
            text, english, _, original = pairs[sid]
            text = original or text
            pairs[sid] = (new_uk, new_en or english, new_uk != text or bool(new_en and new_en != english),
                          text if new_uk != text else None)
    # Here rather than in add_tatoeba and add_cloze, so that neither can show
    # an excluded sentence and rate_sentences.py does not spend on rating one.
    for sid in excluded_sentences() if excluded is None else excluded:
        pairs.pop(sid, None)
    return pairs


# --- Sentence ratings (docs/sentence-rating.md) ------------------------------
# data/sentence-ratings.tsv says how natural each Tatoeba sentence sounds, 1 to
# 5, as rated by data/rate_sentences.py. It holds ids and a hash of the text,
# never the text, and survives a rebuild of the database.

RATINGS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sentence-ratings.tsv")
RATING_COLUMNS = ("tatoeba_id", "hash", "natural", "use", "flags", "owner_level", "translated",
                  "reviews", "model", "rubric")
UNRATED = 3            # what a sentence with no rating counts as, so a build before rating still works
USE_ORDER = {"common": 0, "neutral": 1, "rare": 2}
# Flags that hide a sentence whatever its score. A Russianism (на протязі, слідкувати) is hidden even when the
# rest of the sentence is fine: a learner copies the whole sentence. rejected: a native speaker reviewed it -1.
NEVER_SHOWN = {"offensive", "mistranslation", "proverb", "russianism", "rejected"}
# Tatoeba's stock characters: a quarter of the short sentences are about Tom or Mary.
STOCK_NAMES = re.compile(r"(?<![\w'’ʼ])(?:Том(?:а|у|ом|ові|е)?|Мері|Джон\w*|Аліс\w*)(?![\w'’ʼ])")


# data/sentence-fix-checks.tsv: each fix of data/sentence-fixes.tsv checked against Горох, slovnyk.ua
# and VESUM, and each meaning fix against its English (2026-11-17). "unneeded" means Tatoeba's sentence
# was right after all (спражній is a СУМ word, -сь is as good as -ся, «Ми з ним посварилися» says "I had
# a quarrel with him"): the fix is dropped and the original shown. Every other verdict keeps it.
FIX_CHECKS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sentence-fix-checks.tsv")
# Flags the check can refute. offensive and proverb are not about mistakes, so they stay.
REFUTED = {"error", "russianism", "calque", "mistranslation"}


def unneeded_fixes(path=FIX_CHECKS):
    """tatoeba id -> hash of Tatoeba's text, for each fix the dictionary check found unneeded."""
    if not path or not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8", newline="") as f:
        rows = f.read().splitlines()[1:]
    out = {}
    for line in rows:
        sid, digest, verdict = line.split("\t")[:3]
        if verdict == "unneeded":
            out[int(sid)] = digest
    return out


def text_hash(text):
    """Short hash of a sentence, so that a rating is dropped when Tatoeba edits the sentence."""
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def load_ratings(path=RATINGS, checks=None):
    """tatoeba id -> row of data/sentence-ratings.tsv as a dict; empty when there is no file.

    A sentence whose fix a dictionary check found unneeded (data/sentence-fix-checks.tsv)
    was hidden for a mistake it does not have: its error, russianism, calque and mistranslation flags
    are dropped and it counts as at least a 3, so Tatoeba's own text is shown again."""
    if not path or not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8", newline="") as f:
        lines = f.read().splitlines()
    if not lines:
        return {}
    head = lines[0].split("\t")
    rows = {}
    for line in lines[1:]:
        row = dict(zip(head, line.split("\t")))
        rows[int(row["tatoeba_id"])] = row
    for sid, digest in unneeded_fixes(FIX_CHECKS if checks is None else checks).items():
        row = rows.get(sid)
        if row and row.get("hash") == digest and row.get("natural"):
            row["natural"] = str(max(int(row["natural"]), UNRATED))
            row["flags"] = ",".join(f for f in row.get("flags", "").split(",") if f and f not in REFUTED)
    return rows


def rating_of(ratings, sid, text):
    """(natural, use, flags) of a sentence, or None when it has no rating for this exact text."""
    row = ratings.get(sid)
    if not row or row.get("hash") != text_hash(text) or not row.get("natural"):
        return None
    flags = frozenset(f for f in row.get("flags", "").split(",") if f)
    return int(row["natural"]), row.get("use") or "neutral", flags


# data/sentence-fixes.tsv: our corrections of hidden sentences, each checked by a second model
# (docs/sentence-rating.md, section 7). Keyed by Tatoeba id and the hash of Tatoeba's text, so a
# fix lapses when Tatoeba edits the sentence. A fix is our edit of a CC BY sentence: the site marks it.
FIXES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sentence-fixes.tsv")


def load_fixes(path=FIXES, checks=None):
    """tatoeba id -> (hash of Tatoeba's text, corrected text, naturalness of the correction),
    leaving out the fixes data/sentence-fix-checks.tsv found unneeded."""
    if not path or not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8", newline="") as f:
        rows = f.read().splitlines()[1:]
    unneeded = unneeded_fixes(FIX_CHECKS if checks is None else checks)
    out = {}
    for line in rows:
        sid, digest, fixed, natural = line.split("\t")[:4]
        if unneeded.get(int(sid)) != digest:
            out[int(sid)] = (digest, fixed, int(natural))
    return out


def short_first(pairs, ratings=None, fixes=None):
    """Sentences of 3 to 12 words that may be shown, the most natural first, then the
    commonest, then those of about five words, as add_tatoeba takes them:
    (id, Ukrainian, English, rating, adapted, original). `rating` is None for a
    sentence not rated yet; `original` is Tatoeba's Ukrainian where a correction
    changed it, else None.

    A hand-written correction (data/tatoeba-corrections.tsv) is already applied in
    `pairs` and wins over everything here. A rated sentence below 3, or flagged
    offensive, mistranslated, a Russianism or a proverb (whose English is an
    equivalent, not a translation of its words), is left out. Such a sentence with
    a checked fix (data/sentence-fixes.tsv) comes back corrected, after every
    sentence that needs none, so a fix only fills a gap and never displaces a
    real sentence."""
    ratings, fixes = ratings or {}, fixes or {}
    candidates = []  # (tier, rating, sid, text, english, adapted, original): tier 1 is a gap-filling fix
    for sid, (text, english, adapted, original) in pairs.items():
        rating = rating_of(ratings, sid, text)
        if adapted and rating is None:
            rating = (5, "neutral", frozenset())  # a teacher read and corrected it: the best evidence there is
        if rating and (rating[0] < UNRATED or rating[2] & NEVER_SHOWN):
            fix = fixes.get(sid)
            if fix and not adapted and fix[0] == text_hash(text):
                candidates.append((1, (fix[2], rating[1], frozenset()), sid, fix[1], english, True, text))
            continue
        candidates.append((0, rating, sid, text, english, adapted, original))

    def order(c):
        tier, rating, sid, text = c[:4]
        natural, use, _ = rating or (UNRATED, "neutral", ())
        return tier, -natural, USE_ORDER.get(use, 1), abs(len(TOKEN.findall(text)) - 5), sid

    for tier, rating, sid, text, english, adapted, original in sorted(candidates, key=order):
        if english and 3 <= len(TOKEN.findall(text)) <= 12:
            yield sid, text, english, rating, adapted, original


def ensure_examples_original(db):
    """Give an older database's `examples` the `original` column (added November 2026)."""
    if "original" not in {r[1] for r in db.execute("PRAGMA table_info(examples)")}:
        db.execute("ALTER TABLE examples ADD COLUMN original TEXT")


# The де/куди sentences of grammar practice were read and picked by hand
# (src/lib/practice/where.ts, by Tatoeba id). A person's choice outranks the
# automated rating and the per-noun limit, so add_cloze always keeps them.
WHERE_TS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "practice", "where.ts")


def hand_picked_cloze(path=WHERE_TS):
    """The Tatoeba ids listed in where.ts's WHERE table; empty when the file is not there."""
    if not os.path.exists(path):
        return set()
    with open(path, encoding="utf-8") as f:
        text = f.read()
    start = text.find("export const WHERE")
    if start < 0:
        return set()
    block = text[start:text.find("\n};", start)]
    return {int(n) for n in re.findall(r"^\s*(\d+),", block, re.M)}


# Sentences whose noun was read as another word, or in another case, that no rule finds. Each is a fine
# sentence and may stay an example; only the gap would teach something untrue.
NOT_CLOZE = {
    10579171,          # Я знаю, що в кульку: the locative of кульок (a bag), read as the accusative of кулька
    471220, 7806585,   # з Тоні: a name that never changes, read as the genitive of Тоня
    5763844,           # по Цельсію: said за Цельсієм
}
# Що це за торт? asks "what kind of"; за takes no case there, and the noun is in the nominative.
WHAT_KIND = re.compile(r"\bщо\s+(?:це\s+|то\s+)?за$", re.I)
# "Similar to" has a rule of its own (skhozhyi-na-acc). Under на with the accusative, which a lesson
# teaches as where something goes, one sentence in ten was "Ти схожа на маму".
SIMILAR_TO = re.compile(r"\bсхож", re.I)


def add_cloze(db, index, pairs, per_noun=5, ratings=None):
    """Fill `cloze`: sentences where a preposition is followed by a noun in a case only it explains.

    A sentence is kept only when nothing about the gap is in doubt:

    - the word after the preposition is a form of exactly one entry, a noun
      (п'яти after біля is the numeral five far oftener than the heel п'ята);
    - of the cases the preposition takes, that spelling is only one (сестри
      after у could be genitive singular or accusative plural, so it is left);
    - the noun changes at all (метро has one spelling for every case);
    - it is written with a capital only if the dictionary's word is (Томом is
      the name Том, which has no entry, and not the noun том, "volume").

    Up to `per_noun` sentences are kept for one noun at one point, so that no
    point is mostly about Том. Returns the counts, with the sentences of each
    point under "cloze_points".
    """
    nouns = {}    # entry id -> spelling -> [(case, number, form with stress)]
    capital = {}  # entry id -> whether its word is written with a capital
    for eid, word, form, key, tags in db.execute(
            "SELECT e.id, e.word, f.form, f.plain, f.tags FROM forms f JOIN entries e ON e.id = f.entry_id"
            " WHERE e.pos IN ('noun', 'name')"):
        capital[eid] = word[:1].isupper()
        tags = json.loads(tags)
        number = "plural" if "plural" in tags else "singular" if "singular" in tags else None
        spellings = nouns.setdefault(eid, {})
        for case in CASES.intersection(tags):
            if number:
                spellings.setdefault(key, []).append((case, number, form))

    picked = hand_picked_cloze()
    kept = collections.defaultdict(list)       # point -> rows
    per = collections.Counter()                # (point, entry) -> sentences kept
    # No `fixes` here: practice keeps to Tatoeba's sentences and the hand-written corrections
    for sid, text, english, rating, adapted, original in short_first(pairs, ratings):
        if rating and rating[0] < 4 and sid not in picked:
            continue  # practice wants sentences worth copying; unrated ones pass until rated
        if any(ord(ch) > 0xFFFF for ch in text):
            continue  # `start` must mean the same to Python and to JavaScript
        if sid in NOT_CLOZE:
            continue
        found = list(TOKEN.finditer(text))
        for before, word in zip(found, found[1:]):
            preposition = PREPOSITIONS.get(plain(before.group()))
            if WHAT_KIND.search(text[:before.end()]):
                continue
            if not preposition or text[before.end():word.start()] != " ":
                continue
            name, practised, also = preposition
            key = plain(word.group())
            owners = index.get(key, ())
            if len(owners) != 1:
                continue
            (eid,) = owners
            spellings = nouns.get(eid)
            if not spellings or len(spellings) < 2 or word.group()[:1].isupper() != capital[eid]:
                continue
            here = [(case, number, form) for case, number, form in spellings.get(key, ())
                    if case in practised or case in also]
            cases = {case for case, _, _ in here}
            numbers = {number for _, number, _ in here}
            if len(cases) != 1 or len(numbers) != 1 or not cases <= set(practised):
                continue
            case, number, form = here[0]
            point = f"{name}-{CASE_SHORT[case]}"
            if point == "na-acc" and SIMILAR_TO.search(text):
                continue
            if per[point, eid] >= per_noun and sid not in picked:
                continue
            per[point, eid] += 1
            kept[point].append((eid, text, english, word.start(), len(word.group()), form, number, sid, adapted))

    points = {point: len(rows) for point, rows in sorted(kept.items()) if len(rows) >= CLOZE_MIN}
    db.executemany(
        "INSERT INTO cloze(point, n, entry_id, uk, en, start, length, form, number, tatoeba_id, adapted)"
        " VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [(point, n, *row) for point in points for n, row in enumerate(kept[point])])
    return dict(cloze_sentences=sum(points.values()), cloze_points=points,
                cloze_points_too_small=sorted(set(kept) - set(points)))


# --- Case government: the case a verb asks for --------------------------------
#
# дякувати asks for the dative (дякую мамі), користуватися for the
# instrumental (користуюся телефоном), чекати на for the accusative (чекаю на
# автобус). The patterns are listed by hand in src/lib/practice/government.ts,
# which the practice page reads too; here each gets sentences in `cloze`, under
# its id, as a preposition's point does: first Tatoeba's, then sentences made
# from a frame (subject, verb, preposition, noun: Ми дякуємо сусідові.) up to
# CLOZE_MIN. A frame's nouns are named in the same file.

GOVERNMENT_TS = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                             "..", "src", "lib", "practice", "government.ts")
GOV_CASES = {"gen": "genitive", "dat": "dative", "acc": "accusative", "ins": "instrumental", "loc": "locative"}
# Prepositions after which the noun could stand in either of two cases, so the case can be practised
GOV_TWO_CASES = {"на", "у", "з", "за", "під"}
# Every spelling of a preposition
GOV_SPELLINGS = {"у": {"у", "в"}, "з": {"з", "із", "зі"}}
# Words that end the stretch after a verb: what follows them belongs to another phrase
GOV_CONJUNCTIONS = {"і", "й", "та", "а", "але", "що", "щоб", "як", "бо", "чи", "або", "ні", "коли", "якщо",
                    "поки", "ніж", "аби", "хоч", "хоча", "де", "куди", "звідки", "тому", "тоді"}
# Words that may stand between a verb and its noun without changing anything: мені це подобається
GOV_FILLERS = {"не", "ні", "це", "дуже", "теж", "також", "ще", "вже", "так", "ж", "же", "б", "би", "лише",
               "тільки", "справді", "завжди", "ніколи", "часто", "зараз", "сьогодні", "тут", "там"}
# Pronouns that are modifiers and not the noun: мій брат, цей потяг
GOV_MODIFIER_PRONOUNS = {"мій", "твій", "свій", "наш", "ваш", "їхній", "його", "її", "їх", "цей", "той",
                         "весь", "увесь", "кожен", "кожний", "якийсь", "інший", "сам", "самий", "такий"}
GOV_SUBJECTS = {  # the subject of a frame: its forms' tags, and its English
    "я": ({"first-person", "singular"}, "I"), "ти": ({"second-person", "singular"}, "you"),
    "він": ({"third-person", "singular"}, "he"), "ми": ({"first-person", "plural"}, "we"),
    "ви": ({"second-person", "plural"}, "you"), "вони": ({"third-person", "plural"}, "they"),
}
GOV_WINDOW = 3  # words looked at past the verb
# Nouns of time, passed over as the noun of a pattern: у неділю, на хвилину, за годину say when, not what
GOV_TIME = {"понеділок", "вівторок", "середа", "четвер", "п'ятниця", "субота", "неділя", "січень", "лютий",
            "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень",
            "листопад", "грудень", "ранок", "вечір", "ніч", "день", "тиждень", "місяць", "рік", "година",
            "хвилина", "секунда", "час", "момент", "мить", "раз", "вихідні", "хвилинка", "годинка"}


def government_patterns(path=GOVERNMENT_TS):
    """The patterns of government.ts and its noun sets: ([pattern dict], {set name: [(word, English)]}).

    Read from the TypeScript source, as hand_picked_cloze reads where.ts, so the
    list is written once. Ids are made as government.ts makes them."""
    if not os.path.exists(path):
        return [], {}
    with open(path, encoding="utf-8") as f:
        text = f.read()

    def block(name):
        start = text.index(f"export const {name} = `") + len(f"export const {name} = `")
        return text[start:text.index("`", start)]

    patterns, lesson = [], ""
    for line in block("GOVERNMENT_LIST").splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("["):
            lesson = line[1:-1]
            continue
        cols = [c.strip() for c in line.split("|")]
        lemmas, prep, case, asks, en, nouns, example = cols[:7]
        flags = cols[7].split() if len(cols) > 7 else []
        prep = "" if prep == "-" else prep
        words = lemmas.split()
        patterns.append(dict(
            id="-".join([national_translit(words[0])] + ([national_translit(prep)] if prep else []) + [case]),
            lemmas=words, prep=prep, case=case, asks=asks, en=en,
            nouns=[] if nouns == "-" else [n[1:] for n in nouns.split()],
            example=example, before="before" in flags, single="single" in flags, listed="listed" in flags,
            lesson="" if lesson == "page" else lesson))

    sets, name = {}, None
    for line in block("NOUN_SETS").splitlines():
        line = line.strip()
        if not line:
            continue
        if line.startswith("@"):
            name, line = line[1:].split(" = ", 1)
            sets[name] = []
        for item in line.split(","):
            if item.strip():
                word, english = item.split(":", 1)
                sets[name].append((word.strip(), english.strip()))
    return patterns, sets


def euphonic(before, prep, after):
    """у or в, з, із or зі as the sounds around it ask; the same rule as euphonic() in government.ts."""
    vowels = "аеєиіїоуюя"
    end = before.lower()[-1:] if before else ""
    first, second = (after.lower() + "  ")[:2]
    second = second.strip()
    if prep in ("у", "в"):
        if first in "вф" or second == "в":
            return "у"
        if end not in vowels and first not in vowels:
            return "у"
        return "в"
    if prep in ("з", "із", "зі"):
        hiss = "зсцчшжщ"
        if first in hiss and second and second not in vowels:
            return "зі"
        if first in hiss or (end not in vowels and first not in vowels):
            return "із"
        return "з"
    return prep


def english_verb(en, subject):
    """The English of a pattern said by `subject`: be grateful -> we are grateful; work -> he works."""
    head, _, rest = en.partition(" ")
    if head == "be":
        head = {"I": "am", "he": "is"}.get(subject, "are")
    elif subject == "he":
        head = head + ("es" if head.endswith(("s", "sh", "ch", "x", "o")) else "s")
    return f"{head} {rest}".strip()


def add_government(db, index, pairs, per_noun=5, ratings=None):
    """Fill `cloze` with the sentences of each case-government pattern (government.ts).

    A Tatoeba sentence is kept for a pattern when:

    - one of its words is a form of the pattern's verb or adjective that no other
      word has (дати is also the plural of дата, so its forms are passed over);
    - within the next three words, with nothing between them but words that
      describe the noun (мою, цю, дуже), comes the pattern's preposition, if it
      has one, and then a noun or a personal pronoun; a comma, a conjunction
      or another preposition ends the search (дякую за допомогу is not дякувати
      + кому?);
    - that noun's case is certain among the cases that could stand there, and
      is the one the pattern asks for (мамі after дякую: the locative needs a
      preposition, so only the dative is left).

    For a pattern whose noun comes first (Мені подобається), the three words
    before the verb are looked at instead.

    Then made-up sentences fill each pattern up to CLOZE_MIN, from the nouns
    government.ts names for it. Returns per pattern how many were found and
    how many made, and `government_points`, the sentence counts.
    """
    patterns, sets = government_patterns()
    practised = [p for p in patterns if p["lesson"] and (not p["prep"] or p["prep"] in GOV_TWO_CASES)]
    if not practised:
        return dict(government_points={}, government_found={}, government_made={})

    pos = {}
    for eid, p in db.execute("SELECT id, pos FROM entries"):
        pos[eid] = p
    words = collections.defaultdict(list)  # dictionary word -> entry ids (verbs and adjectives)
    for eid, word in db.execute("SELECT id, word FROM entries WHERE pos IN ('verb', 'adj')"):
        words[word].append(eid)
    noun_ids = collections.defaultdict(list)  # word -> noun entry ids, the most frequent first
    capital = {}
    word_of = {}
    for eid, word in db.execute("SELECT id, word FROM entries WHERE pos IN ('noun', 'name') ORDER BY freq DESC, id"):
        noun_ids[word].append(eid)
        capital[eid] = word[:1].isupper()
        word_of[eid] = word
    # The nouns a pattern marked `listed` may take: грати у is a game only among its own nouns (у неділю is a day)
    listed = {p["id"]: {w for name in p["nouns"] for w, _ in sets.get(name, [])} for p in practised if p["listed"]}

    # The spellings of every noun: entry -> spelling -> [(case, number, form)], as add_cloze has them
    nouns = collections.defaultdict(dict)
    for eid, form, key, tags in db.execute(
            "SELECT e.id, f.form, f.plain, f.tags FROM forms f JOIN entries e ON e.id = f.entry_id"
            " WHERE e.pos IN ('noun', 'name')"):
        tags = json.loads(tags)
        number = "plural" if "plural" in tags else "singular" if "singular" in tags else None
        for case in CASES.intersection(tags):
            if number:
                nouns[eid].setdefault(key, []).append((case, number, form))

    # The personal pronouns. Each one's page holds the table of all of them (мені is
    # under ти as well), so a form is given to the pronoun whose row it is in: the
    # one with the same person, number and gender. spelling -> [(case, number, form, entry)]
    pronouns = collections.defaultdict(list)
    pron_ids = {word: eid for eid, word in db.execute("SELECT id, word FROM entries WHERE pos = 'pron'")}
    rows = collections.defaultdict(list)  # (pronoun entry, row) -> [(case, number, form, spelling)]
    for eid, form, key, tags in db.execute(
            "SELECT e.id, f.form, f.plain, f.tags FROM forms f JOIN entries e ON e.id = f.entry_id"
            " WHERE e.pos = 'pron' AND f.tags LIKE '%\"personal\"%'"):
        tags = set(json.loads(tags))
        case = CASES & tags
        if len(case) != 1:
            continue
        row = frozenset(tags - CASES)
        rows[eid, row].append((next(iter(case)), "plural" if "plural" in row else "singular", form, key))
    seen = set()
    for (eid, row), forms in rows.items():
        nominative = [key for case, _, _, key in forms if case == "nominative"]
        owner = pron_ids.get(nominative[0]) if nominative else None
        if owner is None or (owner, row) in seen:
            continue
        seen.add((owner, row))
        for case, number, form, key in forms:
            if (case, number, form, owner) not in pronouns[key]:
                pronouns[key].append((case, number, form, owner))

    def readings(key, eid):
        """The (case, number, form) a spelling can be, as a noun or as a personal pronoun."""
        if eid is None:
            return [(c, n, f) for c, n, f, _ in pronouns[key]]
        return nouns[eid].get(key, [])

    def noun_at(token):
        """(entry, spelling) of a noun or personal pronoun, None for a word that describes a noun, False otherwise."""
        key = plain(token)
        if key in GOV_FILLERS or key in GOV_MODIFIER_PRONOUNS:
            return None
        if key in pronouns:
            owners = {o for _, _, _, o in pronouns[key]}
            if len(owners) == 1:
                return next(iter(owners)), key, True
            return False
        owners = index.get(key, set())
        if len(owners) == 1:
            (eid,) = owners
            if pos.get(eid) in ("noun", "name") and len(nouns.get(eid, {})) > 1:
                if token[:1].isupper() != capital.get(eid, False):
                    return False  # Томом is the name, not том
                return eid, key, False
        if owners and all(pos.get(o) in ("adj", "det", "adv", "particle", "num") for o in owners):
            return None
        return False

    prepositions = set(PREPOSITIONS) | {w for (w,) in db.execute("SELECT word FROM entries WHERE pos = 'prep'")}
    verb_tokens = {}  # pattern id -> spellings of its verb
    for p in practised:
        own = {eid for lemma in p["lemmas"] for eid in words.get(lemma, [])}
        others = {eid for p2 in practised for lemma in p2["lemmas"] if lemma in p["lemmas"]
                  for eid in words.get(lemma, [])}
        keys = set()
        for eid in own:
            for key, tags in db.execute("SELECT plain, tags FROM forms WHERE entry_id = ?", (eid,)):
                if " " in key or "passive" in json.loads(tags):
                    continue
                if index.get(key, set()) <= (own | others):
                    keys.add(key)
        verb_tokens[p["id"]] = keys
    by_token = collections.defaultdict(list)
    for p in practised:
        for key in verb_tokens[p["id"]]:
            by_token[key].append(p)

    kept = collections.defaultdict(list)
    per = collections.Counter()
    for sid, text, english, rating, adapted, original in short_first(pairs, ratings):
        if rating and rating[0] < 4:
            continue
        if any(ord(ch) > 0xFFFF for ch in text):
            continue
        found = list(TOKEN.finditer(text))
        done = set()
        for i, verb in enumerate(found):
            for p in by_token.get(plain(verb.group()), ()):
                if p["id"] in done:
                    continue
                spellings = GOV_SPELLINGS.get(p["prep"], {p["prep"]}) if p["prep"] else set()
                wanted = GOV_CASES[p["case"]]
                # What could stand there: after a preposition the cases it takes; else any case
                # a noun has without one, the nominative only before the verb (Мама подобається)
                if p["prep"]:
                    taken, also = PREPOSITIONS[p["prep"]][1], PREPOSITIONS[p["prep"]][2]
                    possible = set(taken) | set(also)
                else:
                    possible = {"genitive", "dative", "accusative", "instrumental"} | (
                        {"nominative"} if p["before"] else set())
                step = -1 if p["before"] else 1
                at, seen_prep, hit = i, False, None
                for _ in range(GOV_WINDOW):
                    nxt = at + step
                    if nxt < 0 or nxt >= len(found):
                        break
                    a, b = (found[nxt], found[at]) if step < 0 else (found[at], found[nxt])
                    if text[a.end():b.start()] != " ":
                        break  # a comma, a dash or a full stop between
                    at = nxt
                    token = found[at].group()
                    key = plain(token)
                    if step > 0 and key in spellings and not seen_prep:
                        seen_prep = True
                        continue
                    if key in prepositions or key in GOV_CONJUNCTIONS:
                        break
                    noun = noun_at(token)
                    if noun is None:
                        continue
                    if noun is not False:
                        eid, nkey, is_pronoun = noun
                        if token[:1].isupper() and is_pronoun and not starts_sentence(text, found[at].start()):
                            break
                        hit = (found[at], eid if not is_pronoun else None, nkey, eid)
                    break
                if not hit or bool(spellings) != seen_prep:
                    continue
                word, lookup, nkey, eid = hit
                if lookup is not None and (word_of.get(eid) in GOV_TIME
                                           or (p["id"] in listed and word_of.get(eid) not in listed[p["id"]])):
                    continue
                here = [(c, n, f) for c, n, f in readings(nkey, lookup) if c in possible]
                if {c for c, _, _ in here} != {wanted} or len({n for _, n, _ in here}) != 1:
                    continue
                if per[p["id"], eid] >= per_noun:
                    continue
                per[p["id"], eid] += 1
                done.add(p["id"])
                case, number, form = here[0]
                kept[p["id"]].append((eid, text, english, word.start(), len(word.group()), form, number, sid,
                                      adapted, verb.start(), len(verb.group())))

    found_counts = {p["id"]: len(kept[p["id"]]) for p in practised}
    made = {p["id"]: 0 for p in practised}
    for p in practised:
        need = CLOZE_MIN - len(kept[p["id"]])
        if need <= 0:
            continue
        frames = government_frames(db, p, sets, noun_ids, per, per_noun)
        random.Random(p["id"]).shuffle(frames)
        for row in frames[:need]:
            kept[p["id"]].append(row)
            made[p["id"]] += 1

    points = {pid: len(rows) for pid, rows in sorted(kept.items()) if len(rows) >= CLOZE_MIN}
    db.executemany(
        "INSERT INTO cloze(point, n, entry_id, uk, en, start, length, form, number, tatoeba_id, adapted,"
        " cue_start, cue_length) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [(pid, n, *row) for pid in points for n, row in enumerate(kept[pid])])
    return dict(government_points=points, government_found=found_counts, government_made=made)


def government_frames(db, p, sets, noun_ids, per, per_noun):
    """The sentences a pattern's frame makes, one per subject and noun, each a cloze row.

    Я дякую мамі. Ми чекаємо на автобус. Ми вдячні сусідові. Це подобається мамі.
    The verb is in the present tense of the imperfective; an adjective is in the
    plural, after ми, ви or вони. A noun already in `per_noun` found sentences is
    left out, so that no noun takes over a pattern."""
    lemma = p["lemmas"][0]
    head = db.execute("SELECT id, pos FROM entries WHERE word = ? AND pos IN ('verb', 'adj') ORDER BY freq DESC, id",
                      (lemma,)).fetchone()
    if not head:
        return []
    eid, kind = head
    forms = [(f, k, set(json.loads(t))) for f, k, t in db.execute(
        "SELECT form, plain, tags FROM forms WHERE entry_id = ?", (eid,))]

    def form_with(*tags):
        """The longest spelling with all `tags` (користуюся over користуюсь, дякуємо over дякуєм)."""
        found = [k for _, k, t in forms if set(tags) <= t and " " not in k]
        return max(found, key=len) if found else None

    case = GOV_CASES[p["case"]]
    subjects = ["я", "ти", "він"] if p["single"] else ["ми", "ви", "вони"] if kind == "adj" else ["я", "ми", "ви", "вони"]
    rows = []
    for word, english in (w for name in p["nouns"] for w in sets.get(name, [])):
        noun = None
        # A noun named in the plural (карти, шахи) is looked up by that form
        ids = noun_ids.get(word) or [nid for (nid,) in db.execute(
            "SELECT DISTINCT f.entry_id FROM forms f JOIN entries e ON e.id = f.entry_id"
            " WHERE f.plain = ? AND e.pos = 'noun' AND f.tags LIKE '%\"nominative\"%' AND f.tags LIKE '%\"plural\"%'",
            (word,))]
        numbers = ("plural",) if word not in noun_ids else ("singular", "plural")
        for nid in ids:
            noun_forms = [(f, k, set(json.loads(t))) for f, k, t in db.execute(
                "SELECT form, plain, tags FROM forms WHERE entry_id = ?", (nid,))]
            for number in numbers:
                hit = [(f, k) for f, k, t in noun_forms if {case, number} <= t and "vocative" not in t]
                # A locative that is not also the dative where there is one: поясненні, not поясненню
                other = {k for _, k, t in noun_forms if "dative" in t} if case == "locative" else set()
                hit.sort(key=lambda h: h[1] in other)
                if hit:
                    noun = (nid, hit[0][0], hit[0][1], number)
                    break
            if noun:
                break
        if not noun or per[p["id"], noun[0]] >= per_noun:
            continue
        nid, form, key, number = noun
        shown = key
        if p["before"]:
            verb = form_with("present", "third-person", "singular")
            for neg, en in (("", "likes it"), ("не ", "doesn't like it")):
                uk = f"Це {neg}{verb} {shown}."
                start = uk.index(shown, len("Це "))
                rows.append((nid, uk, f"{english[:1].upper()}{english[1:]} {en}.", start, len(shown), form, number,
                             0, 0, len(f"Це {neg}"), len(verb)))
            continue
        for subject in subjects:
            tags, en_subject = GOV_SUBJECTS[subject]
            if kind == "adj":
                verb = form_with("nominative", "plural")
            else:
                verb = form_with("present", *tags)
            if not verb:
                continue
            head_uk = f"{subject[:1].upper()}{subject[1:]} {verb}"
            prep = euphonic(verb, p["prep"], key) if p["prep"] else ""
            uk = f"{head_uk} {prep + ' ' if prep else ''}{shown}."
            start = len(uk) - 1 - len(shown)
            en_said = english_verb(p["en"], en_subject).replace("{}", english)
            rows.append((nid, uk, f"{en_subject[:1].upper()}{en_subject[1:]} {en_said}.", start, len(shown), form,
                         number, 0, 0, len(subject) + 1, len(verb)))
    return rows


# Made-up words for the placement test (src/lib/placement.ts): a common noun,
# verb or adjective with one letter inside it changed for another of its kind,
# so the word still looks Ukrainian and can be said: книжка is not, but кнашка
# might be. Saying "I know it" to one is a false alarm, which corrects the
# score. Kept as a meta row; GET /api/placement draws 20 of them and drops any
# that VESUM knows, at the time it serves the test, so nothing from VESUM is
# ever written here.
PSEUDO_COUNT = 300
PSEUDO_SEED = 20261117
PSEUDO_RANKS = (500, 5000)
PSEUDO_LENGTH = (5, 9)
PSEUDO_POS = ("noun", "verb", "adj")
PSEUDO_VOWELS = "аеиіоу"
PSEUDO_CONSONANTS = "бвгдзклмнпрстх"
VOWELS = "аеєиіїоуюя"
# Letters never swapped for each other: the pair sounds alike to a learner, or
# one is the other's spelling elsewhere (и/і, е/є, г/ґ)
PSEUDO_NEVER = {frozenset("иі"), frozenset("еє"), frozenset("гґ")}
PSEUDO_ENDING = re.compile("(ти|ть)(ся|сь)?$|(ий|ій|ою|ня|ка|ок|ець|ина|ння|ство)$")


def pseudo_candidates(db, count=PSEUDO_COUNT, seed=PSEUDO_SEED):
    """`count` made-up words, the same ones for the same database and seed.

    The word's first letter and its ending are kept (a verb's -тися, a noun's
    -ння, or else the last two letters), and one letter between them is
    changed for another vowel or consonant. Anything found among the
    dictionary's forms or search keys is a real word, or a typo of one, and
    is dropped.
    """
    rng = random.Random(seed)
    low, high = PSEUDO_RANKS
    shortest, longest = PSEUDO_LENGTH
    words = sorted({word for (word,) in db.execute(
        f"SELECT word FROM entries WHERE freq_rank BETWEEN ? AND ? AND pos IN ({','.join('?' * len(PSEUDO_POS))})",
        (low, high, *PSEUDO_POS))
        if shortest <= len(word) <= longest and re.fullmatch("[а-щьюяєіїґ]+", word)})
    rng.shuffle(words)

    def real(word):
        return (db.execute("SELECT 1 FROM forms WHERE plain = ? LIMIT 1", (word,)).fetchone()
                or db.execute("SELECT 1 FROM search_keys WHERE key = ? LIMIT 1", (word,)).fetchone())

    made = []
    seen = set(words)
    for word in words:
        if len(made) >= count:
            break
        match = PSEUDO_ENDING.search(word)
        end = len(word) - (len(match.group(0)) if match else 2)
        places = list(range(1, end))
        rng.shuffle(places)
        for i in places:
            letter = word[i]
            # A consonant only between two vowels, so no cluster nobody could say (кбієнт)
            between_vowels = word[i - 1] in VOWELS and word[i + 1] in VOWELS
            kind = (PSEUDO_VOWELS if letter in PSEUDO_VOWELS
                    else PSEUDO_CONSONANTS if letter in PSEUDO_CONSONANTS and between_vowels else "")
            options = [other for other in kind if other != letter and frozenset((letter, other)) not in PSEUDO_NEVER]
            if not options:
                continue
            candidate = word[:i] + rng.choice(options) + word[i + 1:]
            if candidate in seen or real(candidate):
                continue
            seen.add(candidate)
            made.append(candidate)
            break
    return sorted(made)


def build(src, dst, freq=None, tatoeba=None, abbreviations=None, translations=None, own_meanings=None,
          ukwiktionary=None):
    db = sqlite3.connect(dst)
    db.executescript("DROP TABLE IF EXISTS search_keys; DROP TABLE IF EXISTS forms;"
                     "DROP TABLE IF EXISTS relations;"
                     "DROP TABLE IF EXISTS senses; DROP TABLE IF EXISTS examples;"
                     "DROP TABLE IF EXISTS cloze; DROP TABLE IF EXISTS nonstandard;"
                     "DROP TABLE IF EXISTS meta; DROP TABLE IF EXISTS entries;")
    db.executescript(SCHEMA + CLOZE_SCHEMA)
    stats = dict(lines=0, skipped_form_of=0, kept_form_of=0, entries=0, senses=0, forms=0,
                 with_table=0, other_words_table=0, with_audio=0, with_examples=0, latin_script_skipped=0, glosses_corrected=0,
                 headwords_corrected=0, pages_left_out=0)
    gloss_fixes = gloss_corrections()
    headword_fixes = headword_corrections()
    stress_fixes = stress_corrections()
    right_stress = {(word, pos, wrong): right for word, pos, wrong, right in stress_fixes}
    kept_kinds = collections.Counter()
    kept_links = []  # (entry id, plain spelling of the word its page points at)

    for line in open(src, encoding="utf-8"):
        stats["lines"] += 1
        e = json.loads(line)
        kept = False
        if is_form_of(e):
            if not is_word_like(e):
                stats["skipped_form_of"] += 1
                continue
            kept = True
            stats["kept_form_of"] += 1

        word = page = cyrillic_only(e["word"])
        if headword_fixes.get((word, e["pos"]), word) is None:
            stats["pages_left_out"] += 1
            continue
        forms = e.get("forms") or []
        canonical = next((f for f in forms if "canonical" in f.get("tags", [])), None)
        headword = wiktionary_text(canonical["form"]) if canonical else word
        # A gender and animacy can stick to it as well: "голуб'я ́ n animal"
        bare = re.sub(r"(?:\s+[A-Za-z\[\]]+)+$", "", headword)
        if bare != headword and plain(bare) == plain(word):
            headword = bare
        headword = tidy_headword(headword, word)
        if (word, e["pos"]) in headword_fixes:
            headword = headword_fixes[(word, e["pos"])]
            # The page's own title is misspelt too: авіяціяний for авіяці́йний
            if plain(headword) != plain(word):
                word = strip_stress(headword)
            stats["headwords_corrected"] += 1
        if latin_only(headword) and e["pos"] not in NOT_VOCABULARY:
            stats["latin_script_skipped"] += 1  # Podlachian: voný, ja nazyvájusie
            continue
        tags = [t for t in (canonical or {}).get("tags", []) if t != "canonical"]
        roman = next((f["form"] for f in forms if "romanization" in f.get("tags", [])), None)

        # Key forms from the headword line (genitive, aspect partner, ...).
        head_forms = [
            {"form": wiktionary_text(f["form"]),
             "tags": [t for t in f.get("tags", []) if t not in NOISE_TAGS]}
            for f in forms
            if f.get("source") != "declension" and f.get("source") != "conjugation"
            and f is not canonical
            and not (set(f.get("tags", [])) & SKIP_FORM_TAGS)
            # "also dva": a Latin spelling, not another Ukrainian one
            and not ("alternative" in f.get("tags", []) and latin_only(f["form"]))
        ]

        if (page, e["pos"]) in headword_fixes:
            # The genitive beside a wrong headword is the wrong word's: целини́ beside цілина́
            table = [f for f in forms if f.get("source") in ("declension", "conjugation")]
            head_forms = fitting_head_forms(
                word, head_forms, {plain(f["form"]) for f in table} if is_own_table(word, table) else set())

        # Wiktionary files a participle under its verb's part of speech, but it
        # declines as an adjective (ство́рений, ство́рена, ство́реного), and the
        # table shown for it is chosen by part of speech.
        pos = e["pos"]
        if kept and pos == "verb" and any(f.get("source") == "declension" for f in forms):
            pos = "adj"

        sounds = e.get("sounds") or []
        headword = marked_by_ipa(headword, sounds)
        ipa, audio = own_sound(right_stress.get((word, pos, headword), headword), sounds)

        cur = db.execute(
            "INSERT INTO entries(word, headword, pos, tags, head_forms, roman, ipa,"
            " audio_url, etymology, source) VALUES (?,?,?,?,?,?,?,?,?,'wiktionary')",
            (word, headword, pos, json.dumps(tags, ensure_ascii=False),
             json.dumps(head_forms, ensure_ascii=False), roman, ipa, audio,
             e.get("etymology_text")))
        eid = cur.lastrowid
        stats["entries"] += 1
        stats["with_audio"] += bool(audio)

        keys = word_keys(word, roman)

        n = 0
        had_example = False
        related = []
        for s in e.get("senses") or []:
            names_a_word = "form_of" in s or "alt_of" in s
            if names_a_word and not kept:
                continue
            gloss = "; ".join(s.get("glosses") or [])
            if not gloss:
                continue
            for wrong, right in gloss_fixes.get((page, e["pos"]), ()):
                if wrong in gloss:
                    gloss = gloss.replace(wrong, right)
                    stats["glosses_corrected"] += 1
            gloss = mended_gloss(gloss)
            if not gloss:  # зі́лля's second meaning was "."
                continue
            n += 1
            indexed = gloss
            if names_a_word:
                gloss = without_roman(gloss)
                if n == 1:
                    kept_kinds[form_of_kind(gloss)] += 1
                # "comparative degree of великий" is a label, not a meaning: the
                # English query "comparative" should not list every such word.
                # What follows a colon or stands in quotation marks is a meaning:
                # "...of нема: there is no", "...of годи́на (“hour”)".
                indexed = gloss.partition(":")[2] + " " + " ".join(re.findall(r"“([^”]*)”", gloss))
                # The word the page points at is its closest kin.
                for row in related_words({"related": (s.get("form_of") or []) + (s.get("alt_of") or [])}, n):
                    related.append(row)
                    kept_links.append((eid, row[3]))
            gloss = respell_quoted(gloss)
            examples = [{"text": x.get("text"), "english": x.get("english") or x.get("translation")}
                        for x in s.get("examples") or [] if x.get("text")]
            had_example |= bool(examples)
            db.execute("INSERT INTO senses(entry_id, n, gloss, tags, examples) VALUES (?,?,?,?,?)",
                       (eid, n, gloss, json.dumps(sense_tags(s), ensure_ascii=False),
                        json.dumps(examples, ensure_ascii=False)))
            stats["senses"] += 1
            related += related_words(s, n, word)
            for w in set(re.findall(r"[a-z]+(?:[-'][a-z]+)*", indexed.lower())):
                if len(w) > 1:
                    keys.add((w, "english"))
        stats["with_examples"] += had_example

        # The other words this entry names. One named for a meaning is not
        # repeated for the whole entry, and the entry does not name itself.
        related += related_words(e, None, word)
        seen = set()
        for sense_n, kind, other, other_plain, other_tags in related:
            if other_plain == plain(word) or (sense_n, kind, other_plain) in seen:
                continue
            if sense_n is None and any((m, kind, other_plain) in seen for m in range(1, n + 1)):
                continue
            seen.add((sense_n, kind, other_plain))
            db.execute("INSERT INTO relations(entry_id, sense_n, kind, word, plain, tags) VALUES (?,?,?,?,?,?)",
                       (eid, sense_n, kind, other, other_plain, other_tags))

        table = own_rows(word, [f for f in forms if f.get("source") in ("declension", "conjugation")
                                and not (set(f.get("tags", [])) & SKIP_FORM_TAGS)])
        if table and not is_own_table(word, table):
            stats["other_words_table"] += 1
            table = []
        stats["with_table"] += bool(table)
        for f in table:
            form = unicodedata.normalize("NFC", f["form"])
            if not form or form == "-":
                continue
            ftags = [t for t in f.get("tags") or [] if t not in NOISE_TAGS]
            if form.startswith("impersonal: "):  # "impersonal: чи́тано"
                form = form[len("impersonal: "):]
                ftags = sorted(ftags + ["impersonal"])
            p = plain(form)
            db.execute("INSERT INTO forms(entry_id, form, plain, tags) VALUES (?,?,?,?)",
                       (eid, form, p, json.dumps(ftags, ensure_ascii=False)))
            stats["forms"] += 1
            if " " not in p:
                keys.add((p, "form"))
                # The same form as typed in Latin letters (knyhy), and by sound.
                lk = loose_latin(national_translit(p))
                if lk and (lk, "latin") not in keys:
                    keys.add((lk, "latin_form"))
                    if (sound_key(lk), "sound") not in keys:
                        keys.add((sound_key(lk), "sound_form"))

        db.executemany("INSERT INTO search_keys(key, entry_id, kind) VALUES (?,?,?)",
                       [(k, eid, kind) for k, kind in keys if k])

    db.executescript(INDEXES)
    stats["kept_kinds"] = dict(kept_kinds.most_common())
    if abbreviations:
        links, stats["abbreviations_added"] = add_abbreviations(db, abbreviations)
        stats["entries"] += stats["abbreviations_added"]
        stats["senses"] += stats["abbreviations_added"]
        kept_links += links
    # Before the translation tables, so a word written here gets this entry, not a thinner one made from them.
    if own_meanings:
        stats["own_meanings_added"], own_senses = add_own_meanings(db, own_meanings)
        stats["entries"] += stats["own_meanings_added"]
        stats["senses"] += own_senses
    turned_down = nonstandard()
    stats["nonstandard_words"] = add_nonstandard(db, turned_down)
    review = []
    if translations:
        found = add_translations(db, translations, {(word, pos) for word, pos, _ in turned_down}, review)
        stats.update(found)
        stats["entries"] += found["entries_from_translations"]
        stats["senses"] += found["senses_from_translations"]
    if ukwiktionary:
        # Imported here, not at the top: it imports from this module
        from import_ukwiktionary import add_ukwiktionary
        found = add_ukwiktionary(db, ukwiktionary, {word for word, _, _ in turned_down}, review)
        stats.update(found)
        stats["entries"] += found["ukwikt_entries"]
        stats["senses"] += found["ukwikt_senses"]
    if review:
        # Next to the input files, in data/raw/, which git ignores
        new_words.write_review(os.path.join(os.path.dirname(translations or ukwiktionary),
                                            "new-words-review.tsv"), review)
    stats["pos_corrected"], stats["pos_unmatched"] = correct_pos(db, pos_corrections())
    stats["glosses_corrected"] += correct_thin_glosses(db, gloss_fixes)
    stats["extra_meanings_added"], stats["extra_meanings_unmatched"] = add_meanings(db, extra_meanings())
    stats["senses"] += stats["extra_meanings_added"]
    stats["meaningless_dropped"] = drop_meaningless(db)
    stats["entries"] -= stats["meaningless_dropped"]
    stats["marked_offensive"], stats["offensive_unreviewed"] = mark_offensive(db, marked_offensive())
    stats["stresses_corrected"], stats["stresses_unmatched"] = correct_stress(db, stress_fixes)
    stats["stresses_stepped_back"] = step_stress_back(db)
    stats["forms_corrected"] = correct_forms(db)
    stats["stresses_added"], stats["stresses_added_unmatched"] = add_stress(db, missing_stresses())
    stats["kept_linked_back"] = link_kept_pages(db, kept_links)
    stats["head_keys"] = add_head_keys(db)
    stats.update(finish_relations(db))
    stats["unfit_synonyms_dropped"] = drop_unfit_synonyms(db, turned_down)
    stats["partners_and_examples_fixed"] = fix_partners_and_examples(db)
    stats["meanings_reordered"], stats["first_meanings_unmatched"] = order_meanings(db, first_entries(FIRST_MEANINGS))
    if freq or tatoeba:
        index = form_index(db, leading_entries(db, first_entries()))
        if freq:
            reference = ukrainian_counts(tatoeba) if tatoeba else None
            thin = {eid for (eid,) in db.execute("SELECT id FROM entries WHERE source IN (?, ?)", THIN_SOURCES)}
            stats.update(add_frequency(db, index, freq, reference, unranked=thin, rare=rare_words()))
            stats["first_entries_placed"], stats["first_entries_unmatched"] = put_first(db, first_entries())
            stats["phrase_links"] = add_phrase_links(db)
        if tatoeba:
            pairs = tatoeba_pairs(tatoeba)
            ratings = load_ratings()
            stats["rated_sentences"] = len(ratings)
            stats.update(add_tatoeba(db, index, pairs, ratings=ratings, fixes=load_fixes()))
            stats.update(add_picked(db, pairs))
            stats.update(add_cloze(db, index, pairs, ratings=ratings))
            stats.update(add_government(db, index, pairs, ratings=ratings))
            stats["cloze_points"].update(stats["government_points"])
    # After the ranks, which say which of two words is the commoner
    stats["recordings_unshared"] = share_recordings(db)
    db.execute("CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT)")
    db.executemany("INSERT INTO meta VALUES (?,?)", [
        ("source", "English Wiktionary via kaikki.org (wiktextract)"),
        ("license", "CC BY-SA 4.0"),
        ("frequency_source", "FrequencyWords (OpenSubtitles 2018), CC BY-SA 4.0" if freq else ""),
        ("examples_source", "Tatoeba, CC BY 2.0 FR" if tatoeba else ""),
        # How many sentences each grammar point has: /api/practice draws among them at random.
        ("cloze_points", json.dumps(stats.get("cloze_points", {}))),
        # Made-up words for the placement test; they need the frequency ranks
        ("placement_pseudo", json.dumps(pseudo_candidates(db), ensure_ascii=False) if freq else "[]"),
        ("stats", json.dumps(stats)),
    ])
    db.commit()
    db.execute("VACUUM")
    db.close()
    return stats


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="Build the Nebokrai dictionary database.")
    ap.add_argument("source")
    ap.add_argument("database")
    ap.add_argument("--freq")
    ap.add_argument("--tatoeba")
    ap.add_argument("--abbreviations", help="data/abbreviations.tsv: Nebokrai's own entries for abbreviations")
    ap.add_argument("--own-meanings", help="data/own-meanings.tsv: Nebokrai's own meanings for words "
                                           "Wiktionary has no page for")
    ap.add_argument("--translations",
                    help="data/raw/uk_translations.jsonl from extract_translations.py: entries for words "
                         "with no Wiktionary page of their own")
    ap.add_argument("--ukwiktionary",
                    help="data/raw/ukwiktionary.xml.bz2, the Wikimedia dump of Ukrainian Wiktionary: entries "
                         "from its translation tables for words the others lack (import_ukwiktionary.py)")
    args = ap.parse_args()
    for k, v in build(args.source, args.database, args.freq, args.tatoeba, args.abbreviations,
                      args.translations, args.own_meanings, args.ukwiktionary).items():
        print(f"{k:>16}: {v}")
