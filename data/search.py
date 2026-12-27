#!/usr/bin/env python3
"""Reference search over nebokrai.db. The web app's search should behave the same.

Usage:
    python3 search.py nebokrai.db kalyna
    python3 search.py nebokrai.db книги
    python3 search.py nebokrai.db "to read"
    python3 search.py nebokrai.db --vesum vesum.db соловейком

How a query is matched, best first:
    1. exact dictionary word          калина  -> калина
    2. an inflected form              книги   -> книга
       a word on another entry's head line      історично -> історичний
    3. Latin letters, spelled the standard way      kalyna -> калина
       and English meaning that is exactly the query  good -> добрий
    4. an inflected form in Latin letters           knyhy  -> книга
       and Latin letters, loosely spelled           kalina -> калина
    5. an adjective that is only "Minsk (attributive)"
    6. English meaning that mentions the query      good   -> добро ("good deed")
    7. prefix of a word (Cyrillic or Latin), for search-as-you-type; entries
       made from translation tables only when the others leave room
    8. a word found only through a vulgar or derogatory meaning (RUDE)

Within steps 3 and 4 commonness is weighed by how a word was found: a match
that is not the first part of an entry's first meaning counts as rarer
(LATER_SENSE, LATER_ITEM: "very" gives ду́же before же, "the same, very"), a
Latin form or a loose spelling too (FORM_COST, LOOSE_COST: dyakuyu gives
дя́кую before дя́кувати), and an exact Latin spelling much rarer than those
joins step 4 (EXACT_GAP: vino gives вино́ before ві́но). A one-word English
query that is no meaning of its own but a past or -ing form is looked up as
its verb (went, walked -> йти); "I" is я. A bare suffix goes after whole words
among equals (ja gives я before -ей), and lookup() offers guesses when every
result is a word only VESUM knows (імя -> ім'я).

Within each step, more common words come first. Step 3 is one step because a
Latin word can be both: "yes" spells ЄС and means так, "hurt" spells гурт and
is what болі́ти means, "dim" spells дім and means тьмя́ний. Neither reading is
always the one meant, so the commoner Ukrainian word goes first: так before
ЄС, дім before тьмяний. A verb found only by its "to" waits until after the
step when another meaning is the query itself and that word is not much rarer
(VERB_GAP): "train" gives по́їзд, then готува́ти, "to train (somebody)", but
"see" gives ба́чити before ич, "see!".

An exact English meaning is one meaning the query is, or one item of a list of
short ones: "yes, yeah, yay"; "to ache, to hurt", where "to hurt" is what
"hurt" asks for. A comma in a sentence makes no list: "a lake in Izmail Raion,
Odesa Oblast, Ukraine" only mentions Ukraine, so "Ukraine" gives Украї́на
before Кита́й, whose third meaning that is.

Among equals (the commonness count is of spellings, so homographs share it and
it cannot tell them apart):
  - an old word, one whose matched meanings are all archaic, obsolete or
    dated, comes after the modern ones: Украї́на before the dated укра́їна
    "borderland", however україна is typed;
  - then a word spelled with the capitals of a Ukrainian query: Наді́я the
    name for Надія, наді́я "hope" for надія;
  - a word found only in a meaning marked slang, derogatory and the like after
    the others: "Russia" gives Росі́я before Мо́рдор;
  - a headword in Latin letters (a dialect spelling, ja nazyvájusie) after the
    Ukrainian ones.
An old exact English meaning also goes after the English mentions: "swedish"
gives шве́дський and шведомо́вний before the obsolete све́йський. An old word
never leaves steps 1 to 3, since whoever types свейський or sveiskyi means
that word.

A word whose main meaning is vulgar, offensive, slang or a slur, one the site
marks highly offensive, or one of the few unlabelled words in NOT_OFFERED, is
never offered as a prefix or a guess: лол does not offer лоліко́н. Typed in full,
it is found like any other word.

An everyday English search whose answer commonness gets wrong is in a list
made by hand, src/lib/search/english.json, and the words listed go first: chair
стіле́ць, not голова́ "chairperson". The same file pairs British and American
spellings (colour, color). A meaning known only from a translation table, with
no meaning in the entry that has the word, counts as rarer (LATER_SENSE), and
with Latin letters word parts (-ам for "am") go after whole words.
`matched_glosses` says which meanings of an entry the English words are in.

A result found through an inflected form (steps 2 and 4) says which form in
`matched_forms`: "книги" is the genitive singular кни́ги and the nominative
plural кни́ги of книга.

A word with no entry of its own that another entry names on its head line is
found as that entry, and `through` says how: історично is the adverb that
істори́чний lists, упе́рше another spelling of впе́рше. Only when the query is
neither a dictionary word nor an inflected form.

VESUM fallback: if vesum.db is given (--vesum) and a Cyrillic query matches
nothing in steps 1 and 2, the form is looked up in VESUM to find its dictionary
word. When Wiktionary has that word, its entry is returned; when it does not,
a bare result is returned with `"vesum_only": True` and no meanings, so the
site can at least say "this is a form of X". VESUM is only ever read from its
own file (see import_vesum.py for the licence reason).

A bare result whose word is not standard Ukrainian (таможня, криша) has
`"kind": "distorted"` and `"use"`: the Ukrainian words to say instead, from
Nebokrai's own data/nonstandard.tsv first and VESUM's suggestions after. A word
in nonstandard.tsv gets such a result even without vesum.db.
"""
import json
import re
import sqlite3
import sys
from pathlib import Path

from import_wiktionary import (KEYBOARD, TYPO_MIN, deletes, edits_apart, from_russian_letters,
                               loose_latin, national_translit, plain, sound_key, strip_stress)

RANK = {"word": 0, "form": 1, "head": 2, "latin": 3, "english": 4, "latin_form": 5, "latin_loose": 6,
        "english_mention": 7, "prefix": 8}
KIND = {v: k for k, v in RANK.items()}

# Sense tags that make a meaning old, mildest first. Not "historical":
# хрестоно́сець (crusader) is the modern word for a thing of the past, and the
# right answer.
OLD = ["dated", "archaic", "obsolete"]


def old_label(senses):
    """How old a word is by the meanings that matched: each meaning's strongest
    tag, and of those the mildest, so the label never overstates. None when a
    meaning has no such tag. све́йський (archaic, obsolete) is "obsolete"."""
    strongest = [max((OLD.index(t) for t in tags if t in OLD), default=-1) for _, tags in senses]
    if not strongest or min(strongest) < 0:
        return None
    return OLD[min(strongest)]


# A meaning tagged like this goes after the plain ones among equals: the word
# of the day's NOT_FOR_THE_FRONT_PAGE tags (word-of-day.ts).
MARKED = frozenset(["vulgar", "offensive", "highly-offensive", "derogatory", "slang", "surzhyk"])
# Words offered as a prefix or a guess only when typed in full: the first
# meaning (as the word of the day's NOT_IN_USE_NOW reads it, so that пан, with
# a vulgar sense far down, is still offered) tagged one of UNFIT, an entry the
# site marks highly offensive (marked-offensive.tsv), or a word in NOT_OFFERED.
# Derogatory and surzhyk words are offered (дармої́д), slurs are not (москаль
# is tagged derogatory, ethnic, slur). NOT_OFFERED is for the sexual or vulgar
# words Wiktionary gives no such label: лоліко́н is glossed "lolicon" and
# nothing more, блять "fuck". Plain words for the body (пе́ніс) are not among them.
UNFIT = frozenset(["vulgar", "offensive", "highly-offensive", "slang", "slur"])
NOT_OFFERED = frozenset(["лолікон", "сьотакон", "хентай", "блять", "москалота", "москалька"])
# An entry found only through a meaning tagged like this, or one the site marks
# highly offensive, goes after every plain result: "Ukraine" gives Украї́на and
# its mentions before the derogatory Уркаї́на, "guy" хло́пець before хуй.
RUDE = frozenset(["vulgar", "offensive", "highly-offensive", "derogatory", "slur"])


def rude_marks(senses, offensive):
    """What a result's card says before each meaning that is rude, one to a
    meaning and None for the plain ones; None when no meaning is. The word
    page said "(vulgar)" before су́ка's "bitch, fucker", and its search row
    said nothing. A word marked highly offensive says so before each."""
    marks = [("highly-offensive" if offensive else next((t for t in tags if t in RUDE), None))
             for _, tags in senses]
    return marks if any(marks) else None


# Said before a meaning that is not used everywhere, or is not standard, the
# most telling first. The word page said "(Southwestern)" before кобі́та's
# "woman", and its search card only "woman": whoever stopped there took it for
# the ordinary word (a review as someone who heard Ukrainian at home, 2026-12-22).
LOCAL = ("surzhyk", "Canadian", "Southwestern", "regional", "dialectal")


def local_marks(senses):
    """What a result's card says before each regional or Surzhyk meaning, as
    rude_marks() does; None when no meaning is one."""
    marks = [next((t for t in LOCAL if t in tags), None) for _, tags in senses]
    return marks if any(marks) else None


def heard_latin(text):
    """The loose key of a word written down by ear, or None where that is
    loose_latin()'s own.

    People who know a word from home and not from a page spell it as English
    does: oo for у (dyakooyu, slookhai) and ee for і or и (yeesty). Doubled
    letters are collapsed in a loose key, so dyakooyu was дякою. And they write
    the soft ьо they hear, which the standard spelling leaves out: tsyotsya is
    цьоця, whose key comes from "tsotsia" (2026-12-22)."""
    heard = loose_latin(text.lower().replace("oo", "u").replace("ee", "i"))
    heard = re.sub(r"([bcdfhklmnprstvz])io", r"\1o", heard)
    return heard if heard and heard != loose_latin(text) else None


EAR_MIN = 5  # letters in a heard key before it can be a form


def heard_kinds(text, heard):
    """Which keys a heard key is looked up among. A short one only among the
    dictionary forms, and only for oo: zoopa is зупа, but speek is "speak"
    misspelled and not спік or шпик."""
    if len(heard) >= EAR_MIN:
        return ["latin", "latin_form"]
    return ["latin"] if "oo" in text.lower() else []


def by_english_ear(text):
    return "oo" in text.lower() or "ee" in text.lower()


def unfit(word, senses, offensive):
    """True when a word is not to be offered unasked: its main meaning is
    tagged UNFIT, the site marks it highly offensive, or it is in NOT_OFFERED."""
    return bool(offensive) or plain(word) in NOT_OFFERED or bool(senses and UNFIT & set(senses[0][1]))


# Read from the queries: "train" (по́їзд 1.5 times rarer than готува́ти), "rest",
# "change" and "need" put the noun first; "sleep" (2.4), "help", "open", "call"
# and "work" (3.6) the verb, as commonness would.
VERB_GAP = 2

# A match that is not the first part of an entry's first meaning counts as
# rarer: "very" is ду́же (#158) before же (#63), whose second meaning is "the
# same, very", and "husband" still чолові́к (#165, its second meaning) before
# муж (#882). Chosen on a sweep of about 2,800 English queries and names: larger
# costs put more single words right but more phrases wrong.
LATER_SENSE = 4
LATER_ITEM = 2


def later(parts, sought):
    """How many times rarer a match counts: 1 for the first part of the first
    meaning, LATER_SENSE for the first part of a later meaning, LATER_ITEM for a
    later item of a list, both for a later item of a later meaning."""
    best = None
    for i, ps in enumerate(parts):
        for j, p in enumerate(ps):
            if p in sought:
                cost = (LATER_SENSE if i else 1) * (LATER_ITEM if j else 1)
                best = cost if best is None else min(best, cost)
    return best or 1
# A Latin-letter match counts as this many times rarer when it is only an
# inflected form, or only loosely spelled: dyakuyu is дя́кую (#132, loosely
# spelled) before a form of дя́кувати (#303), chay чай before a form of ча́яти.
FORM_COST = 8
LOOSE_COST = 1.5
# vino is вино́ (#1148, loosely spelled) before ві́но (#20401, "bride-price"),
# which it spells exactly: an exact Latin spelling this many times rarer than
# the best form or loose spelling joins them. Chosen on about 1,100 Latin
# queries, the national transliteration of the 1,000 commonest words among them.
EXACT_GAP = 8

# "of Kyiv", "in Poland": a meaning that says where something is
PLACING = re.compile(r"\b(?:of|in|from|near|on)\s+[A-Z]")


# How Wiktionary begins the meaning of бі́льший, before the English
DERIVED = re.compile(r"^(?:comparative degree|superlative degree) of [^:]*:[\s;]*")


def exact_parts(gloss):
    """The parts of a meaning a query can be exactly, lowercased: the meaning
    without its brackets and final dots, or each item of a list of short ones
    ("goodbye, see you, until we meet again"). A sentence with commas is no
    list, and only its first item counts: one with an item of more than four
    words, or one that places something ("a neighbourhood of Kyiv, Ukraine",
    "landowner in Poland, Ukraine, Belarus") is no meaning "Ukraine" is. Each
    part comes as (part, first), first being True for the first of its list;
    "male cat" comes as "cat" as well."""
    found = []
    # "Croatia (a country in Europe (capital Zagreb))": brackets inside brackets
    bare = None
    while bare != gloss:
        bare, gloss = gloss, re.sub(r"\([^()]*\)", "", gloss)
    # "comparative degree of вели́кий: bigger, larger" is "bigger"
    gloss = DERIVED.sub("", gloss)
    for segment in gloss.split(";"):
        items = [p.strip() for p in segment.split(",")]
        listed = not PLACING.search(segment) and all(len(p.removeprefix("to ").split()) <= 4 for p in items)
        for i, p in enumerate(items if listed else items[:1]):
            part = p.lower().rstrip(".…!?").strip()
            # "male cat, tomcat" is кіт and "female cat" кі́шка: Wiktionary says
            # which of a pair a word is, and whoever types "cat" means either.
            # Without this кіт was only a mention of "cat", fifth, behind
            # котя́чий and a form of ча́та. The plain word goes first, so that
            # it counts as the first of its list.
            sexless = re.sub(r"^(?:fe)?male\s+", "", part)
            if sexless != part:
                found.append((sexless, i == 0))
            found.append((part, i == 0))
    return found

# What a head-line word is to the entry that lists it, from Wiktionary's tags,
# the first that applies. A word tagged with none of these (a genitive the
# table lacks) is simply one of its forms.
HEAD_KINDS = ["alternative", "adverb", "adjective", "abstract-noun", "perfective", "imperfective",
              "feminine", "diminutive", "augmentative", "comparative", "superlative"]


def is_surname(glosses):
    """Whether a word is a surname and nothing else: "a surname", "a Ukrainian masculine surname"."""
    return bool(glosses) and all(re.match(r"(?:an? )?(?:[A-Za-z-]+ ){0,3}surname\b", g) for g in glosses)


def head_through(head_forms, key):
    """`through` for an entry found by a head-line word: the word as the head
    line writes it (with stress) and what it is to the entry."""
    for f in head_forms:
        if plain(f["form"]) == key:
            kind = next((k for k in HEAD_KINDS if k in f["tags"]), "form")
            return dict(word=f["form"], kind=kind)
    return None


def matched_forms(db, eid, key, cyrillic):
    """The forms of entry `eid` that the query spells, in the order of its table.

    "руки" is руки́ (genitive singular) and also ру́ки (nominative, accusative
    and vocative plural), so there can be several, stressed differently. `key`
    is the query as search() looked it up: plain() of a Cyrillic query, or
    loose_latin() of a Latin one ("ruky"). The list is empty when the form came
    from VESUM, which knows the dictionary word but not which form it is.
    """
    found, seen = [], set()
    for form, spelling, tags in db.execute(
            "SELECT form, plain, tags FROM forms WHERE entry_id=? ORDER BY id", (eid,)):
        if (spelling if cyrillic else loose_latin(national_translit(spelling))) != key:
            continue
        if (form, tags) not in seen:
            seen.add((form, tags))
            found.append({"form": form, "tags": json.loads(tags)})
    return found


# What VESUM says a word is, the likeliest first: Іванович is a patronymic far
# more often than the surname it also is, and таракан, typed in lower case, is
# the Russian word for тарган before it is anybody's surname.
KINDS = ["distorted", "given-name", "patronymic", "surname", "abbreviation"]
REFLEXIVE = ("ся", "сь")
USE_MAX = 3  # Ukrainian words offered instead of a non-standard one


def rows_or_none(db, sql, args):
    """The rows of a query on a table an older database may not have yet."""
    try:
        return db.execute(sql, args).fetchall()
    except sqlite3.OperationalError as err:
        if "no such table" not in str(err):
            raise
        return []


def vesum_kind(vesum, lemma):
    """'surname' for шевченко, or None. A vesum.db built before kinds were
    stored has no such table, and then no word has a kind."""
    found = {kind for (kind,) in rows_or_none(vesum, "SELECT kind FROM vesum_kinds WHERE lemma=?", (lemma,))}
    return next((kind for kind in KINDS if kind in found), None)


def nonstandard(db, word):
    """Nebokrai's own note on a spelling that is not standard Ukrainian
    (data/nonstandard.tsv): its suggestions in order, [] when it lists none,
    or None when the spelling is not listed."""
    rows = rows_or_none(db, "SELECT n, use FROM nonstandard WHERE word=? ORDER BY n", (word,))
    return [use for n, use in rows if n > 0] if rows else None


def offered(db, word):
    """A Ukrainian word to offer, as {'word', 'has_entry'}: the stressed
    headword where one entry has the spelling, else the plain spelling."""
    heads = {h for (h,) in db.execute(
        "SELECT e.headword FROM search_keys k JOIN entries e ON e.id = k.entry_id"
        " WHERE k.key=? AND k.kind='word'", (word,))}
    return dict(word=next(iter(heads)) if len(heads) == 1 else word, has_entry=bool(heads))


def use_instead(db, vesum, lemma, ours):
    """What to say instead of a non-standard word: Nebokrai's own suggestions
    in their order, then VESUM's, those with an entry to link to before those
    without; USE_MAX at most. криша -> дах, приговор -> присуд, вирок, осуд.
    VESUM's order is kept otherwise: it is chosen, and the commonest word is
    not always the right one (суд, "court", is commoner than вирок)."""
    theirs = [u for (u,) in rows_or_none(
        vesum, "SELECT use FROM vesum_suggest WHERE lemma=? ORDER BY n", (lemma,))] if vesum is not None else []
    mine = [offered(db, w) for w in ours]
    others = [offered(db, w) for w in theirs if w not in ours]
    others.sort(key=lambda o: not o["has_entry"])  # stable: VESUM's order within each half
    found, seen = [], {lemma}
    for o in mine + others:
        if o["word"] not in seen:
            seen.add(o["word"])
            found.append(o)
    return found[:USE_MAX]


def instead(db, vesum, lemma, pos, ours):
    """What to answer a word with no entry: (entry id, use) when it is not
    standard Ukrainian and one of the words to say instead has an entry, so
    криша is answered with дах's own card (its most common entry, when the
    spelling has several); else (stub, None)."""
    stub = stub_for(db, vesum, lemma, pos, ours)
    first = next((u for u in stub.get("use", []) if u["has_entry"]), None)
    if first is None:
        return stub, None
    row = db.execute(
        "SELECT k.entry_id FROM search_keys k JOIN entries e ON e.id = k.entry_id WHERE k.key=? AND k.kind='word'"
        " ORDER BY e.freq_rank IS NULL, e.freq_rank, e.id LIMIT 1", (plain(first["word"]).removesuffix(" ..."),)).fetchone()  # мене́ зва́ти ... is keyed without its dots
    return row[0], stub["use"]


def stub_for(db, vesum, lemma, pos, ours):
    """A result for a word that has no entry: only VESUM knows it, or it is in
    Nebokrai's list of non-standard words (`ours` is not None)."""
    stub = dict(id=None, word=lemma, headword=lemma, pos=pos, tags=[], head_forms=[], glosses=[],
                freq_rank=None, match="form", vesum_only=True)
    kind = "distorted" if ours is not None else vesum_kind(vesum, lemma) if vesum is not None else None
    if kind:
        stub["kind"] = kind
    if kind == "distorted":
        stub["use"] = use_instead(db, vesum, lemma, ours or [])
    return stub


# Meanings are written in the singular ("sibling"), so an English query in the
# plural ("siblings") also looks for the words it may be the plural of.
IRREGULAR_PLURALS = {"men": "man", "women": "woman", "children": "child", "people": "person", "feet": "foot",
                     "teeth": "tooth", "mice": "mouse", "geese": "goose"}
# Words that end in -s but are no plural of a word without it: news is not
# more than one new
NOT_PLURALS = frozenset("news series species means thanks always perhaps sometimes besides towards afterwards "
                        "politics physics mathematics economics ethics athletics clothes scissors trousers "
                        "glasses jeans pyjamas measles diabetes".split())


def singulars(word):
    """The English words `word` may be the plural or the possessive of, in
    order: siblings -> sibling; boxes -> boxe, box; cities -> citie, city;
    knives -> knive, knif, knife; children -> child; mother's -> mother. Empty
    for a word that is no plural. A candidate that is no word finds nothing."""
    if word.endswith("'s"):
        return [word[:-2]]
    if word in IRREGULAR_PLURALS:
        return [IRREGULAR_PLURALS[word]]
    if word.endswith("men") and len(word) > 4:
        return [word[:-3] + "man"]  # policemen -> policeman
    if len(word) < 4 or not word.endswith("s") or word in NOT_PLURALS or word.endswith(("ss", "us", "is")):
        return []
    found = [word[:-1]]
    if word.endswith("es"):
        found.append(word[:-2])
    if word.endswith("ies"):
        found.append(word[:-3] + "y")
    if word.endswith("ves"):
        found += [word[:-3] + "f", word[:-3] + "fe"]
    return found


# Meanings are written with the verb's plain form ("to go"), so a past or -ing
# form with no meaning of its own also looks for the verb: went, going -> go.
# The same table is in search.ts, and a test reads both.
IRREGULAR_VERBS = {
    "was": "be", "were": "be", "been": "be", "had": "have", "did": "do", "done": "do", "went": "go",
    "gone": "go", "said": "say", "made": "make", "knew": "know", "known": "know", "thought": "think",
    "took": "take", "taken": "take", "saw": "see", "seen": "see", "came": "come", "gave": "give",
    "given": "give", "told": "tell", "felt": "feel", "ate": "eat", "eaten": "eat", "drank": "drink",
    "drunk": "drink", "slept": "sleep", "bought": "buy", "wrote": "write", "written": "write",
    "spoke": "speak", "spoken": "speak", "ran": "run", "swam": "swim", "flew": "fly", "flown": "fly",
    "sang": "sing", "sung": "sing", "taught": "teach", "brought": "bring", "began": "begin",
    "begun": "begin", "forgot": "forget", "forgotten": "forget", "understood": "understand", "sat": "sit",
    "stood": "stand", "paid": "pay", "heard": "hear", "got": "get", "gotten": "get", "found": "find",
    "left": "leave", "met": "meet", "lost": "lose", "sent": "send", "built": "build", "spent": "spend",
    "kept": "keep", "held": "hold", "broke": "break", "broken": "break", "chose": "choose",
    "chosen": "choose", "drove": "drive", "driven": "drive", "fell": "fall", "fallen": "fall",
    "wore": "wear", "worn": "wear", "won": "win", "threw": "throw", "thrown": "throw", "grew": "grow",
    "grown": "grow", "drew": "draw", "drawn": "draw", "caught": "catch", "fought": "fight", "sold": "sell",
    "hid": "hide", "hidden": "hide", "rode": "ride", "ridden": "ride", "rose": "rise", "risen": "rise",
    "shook": "shake", "stole": "steal", "stolen": "steal", "woke": "wake", "woken": "wake", "led": "lead",
    "fed": "feed", "dying": "die", "lying": "lie", "tying": "tie", "became": "become",
    "bit": "bite", "bitten": "bite", "blew": "blow", "blown": "blow", "dug": "dig", "forgave": "forgive",
    "froze": "freeze", "frozen": "freeze", "hung": "hang", "laid": "lay", "lent": "lend", "meant": "mean",
    "sank": "sink", "shot": "shoot", "shut": "shut", "slid": "slide", "smelt": "smell", "spun": "spin",
    "struck": "strike", "swore": "swear", "swept": "sweep", "tore": "tear",
    "torn": "tear", "wept": "weep",
    "learnt": "learn", "burnt": "burn", "dreamt": "dream", "spelt": "spell", "spoilt": "spoil",
    "leapt": "leap", "leant": "lean", "fled": "flee", "dealt": "deal", "knelt": "kneel", "bent": "bend",
    "bred": "breed", "clung": "cling", "crept": "creep", "flung": "fling", "swung": "swing",
    "sprang": "spring", "shone": "shine", "spat": "spit", "shown": "show", "rang": "ring",
    "rung": "ring", "sought": "seek", "shaken": "shake", "shrank": "shrink", "shrunk": "shrink",
    "sworn": "swear", "woven": "weave", "misunderstood": "misunderstand", "overheard": "overhear",
    "overslept": "oversleep", "withdrew": "withdraw", "lit": "light",
}


def verb_bases(word):
    """The verbs an English past or -ing form may be: went -> go; walked ->
    walk, walke; loved -> love; studied -> study; stopped -> stop; making ->
    mak, make; running -> run. A candidate that is no word finds nothing."""
    if word in IRREGULAR_VERBS:
        return [IRREGULAR_VERBS[word]]
    found = []
    if word.endswith("ing") and len(word) >= 5:
        stem = word[:-3]
        found = [stem, stem + "e"]
    elif word.endswith("ed") and len(word) >= 4:
        stem = word[:-2]
        found = [stem, word[:-1]]
        if word.endswith("ied"):
            found.append(word[:-3] + "y")
    else:
        return []
    if len(stem) >= 3 and stem[-1] == stem[-2] and stem[-1] not in "aeiouyls":
        found.append(stem[:-1])  # running -> run, stopped -> stop; not called -> cal
    return found


def degree_bases(word):
    """The adjectives an English comparative or superlative may be of: safer ->
    saf, safe; happiest -> happi, happie, happy; bigger -> bigg, bigge, big.
    Asked only of adjectives and adverbs, as "speaker" is not "speak". Until
    2026-12-24 "happier" was taken for a misspelled "happen"."""
    for end in ("est", "er"):
        if word.endswith(end) and len(word) >= len(end) + 3:
            stem = word[:-len(end)]
            found = [stem, stem + "e"]
            if stem.endswith("i"):
                found.append(stem[:-1] + "y")
            if stem[-1] == stem[-2]:
                found.append(stem[:-1])
            return found
    return []


# "I" is я. The English key list leaves one-letter words out, so it is looked
# up as the Ukrainian word; a lowercase i is the Latin і.
PRONOUNS = {"I": "я"}


# Which words answer an everyday English search, best first, where commonness
# alone gives another: "chair" gave голова́ (chairperson) before стіле́ць, and
# "phone" never gave телефо́н, whose meaning says "telephone". search.ts reads
# the same file. An item is `word`, `word/pos` where several entries have the
# spelling, or `word/pos/form` where the English word is one form of it: "me"
# is я, and the result says мене́. An item with no entry is passed over.
# "spellings" are pairs that are one word, British and American mostly: the
# meanings say "color", and "colour" found only the verb "to colour".
_LISTS = json.loads((Path(__file__).parent.parent / "src/lib/search/english.json").read_text(encoding="utf-8"))
ENGLISH_FIRST = {q: [(item.split("/") + ["", ""])[:3] for item in items] for q, items in _LISTS["first"].items()}
SPELLINGS = {}
for _a, _b in _LISTS["spellings"]:
    SPELLINGS.setdefault(_a, []).append(_b)
    SPELLINGS.setdefault(_b, []).append(_a)

ENGLISH_WORD = re.compile(r"[a-z]+(?:[-'][a-z]+)*")


def readings(word):
    """An English word as typed, in the singular, and each in its other
    spelling: colours -> colours, colour, color."""
    found = [word, *singulars(word)]
    return found + [other for w in found for other in SPELLINGS.get(w, [])]


# The `source` of the entries made from translation tables and from Ukrainian
# Wiktionary (THIN_SOURCES in import_wiktionary.py): no forms, no frequency rank.
THIN = ("wiktionary-translations", "ukwiktionary")


def prefixed(db, kind, low, high, limit, hits):
    """The entries a word starting with the query may be, for search-as-you-type.

    The window is the first limit * 3 keys in alphabetical order; the common
    words among them are sorted first afterwards. The thin entries (from
    translation tables or Ukrainian Wiktionary) would crowd it (кал has more
    than a hundred words), and they sort last anyway, so the window is filled
    from the others, and from those only while the results are still short:
    шер finds шериф."""
    sql = ("SELECT k.entry_id, k.kind FROM search_keys k JOIN entries e ON e.id = k.entry_id"
           f" WHERE k.kind=? AND k.key >= ? AND k.key < ? AND e.source {{}} (?, ?) ORDER BY k.key LIMIT ?")
    rows = db.execute(sql.format("NOT IN"), (kind, low, high, *THIN, limit * 3)).fetchall()
    if len({eid for eid, _ in rows} | set(hits)) < limit:
        rows += db.execute(sql.format("IN"), (kind, low, high, *THIN, limit * 3)).fetchall()
    return rows


# What may end a sentence or a sign, and is no part of its last word
ENDING = re.compile(r"[\s.,…!?]+$")


def search(db, query, limit=20, vesum=None):
    q = query.strip()
    if not q:
        return []
    cyrillic = bool(re.search(r"[Ѐ-ӿ]", q))
    if not cyrillic:
        q = q.replace("’", "'")  # a phone types don’t, and the keys say don't
    lower = q.lower().rstrip(".…!?").strip()
    hits = {}  # entry_id -> best rank

    def add(rows, rank=None):
        for eid, kind in rows:
            r = RANK[kind] if rank is None else rank
            if eid not in hits or r < hits[eid]:
                hits[eid] = r

    stubs = []  # words only VESUM knows
    english = set()  # entries whose meanings have every word of the query
    by_degree = False  # `bases` are the adjectives a comparative may be of
    bases, by_base = [], set()  # the verbs a past or -ing form may be, and the entries only they find
    through = {}  # entry id -> the word that led to it, which is not one of its forms
    use_of = {}  # entry id -> the Ukrainian words offered, when it answers a non-standard word
    first = []  # the words ENGLISH_FIRST puts first for this query
    keys = {}  # each English word of the query -> the keys that answer it

    def answer(lemma, pos, ours, entry_only=False):
        """A word with no entry: the Ukrainian word's entry, or a bare result (none with `entry_only`)."""
        found, use = instead(db, vesum, lemma, pos, ours)
        if use is None:
            if not entry_only:
                stubs.append(found)
            return
        add([(found, "form")])
        through.setdefault(found, dict(word=lemma, kind="nonstandard"))
        use_of.setdefault(found, use)
    if cyrillic:
        key = plain(q)
        # A head-line word has a key only where no entry or form of Wiktionary's
        # own has the spelling, so it adds to the others only beside an entry
        # made from translation tables: походити is one, and ходити names it.
        add(db.execute("SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('word','form','head')",
                       (key,)))
        # A sign or an order carries its mark: Стій! is стій. Only when nothing
        # is spelled with it, as the abbreviation вул. is.
        bare = ENDING.sub("", key)
        if not hits and bare and bare != key:
            key, q = bare, ENDING.sub("", q)
            add(db.execute("SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('word','form','head')",
                           (key,)))
        # Nebokrai's own answer comes before VESUM's forms: меня is a form of the
        # surname Мень there, and парень of a rare noun парня, but whoever types
        # them means мене and хлопець.
        own = None if hits else nonstandard(db, key)
        if own:
            answer(key, "", own, entry_only=True)
        if not hits and vesum is not None:
            for lemma, pos in vesum.execute(
                    "SELECT DISTINCT lemma, pos FROM vesum_forms WHERE form=? ORDER BY lemma, pos", (key,)):
                found = db.execute("SELECT entry_id, 'form' FROM search_keys WHERE key=? AND kind='word'",
                                   (lemma,)).fetchall()
                if found:
                    add(found)
                    continue
                # мінеральних is a form of мінеральний, which мінера́л lists on its head line
                found = db.execute("SELECT entry_id, 'form' FROM search_keys WHERE key=? AND kind='head'",
                                   (lemma,)).fetchall()
                if found:
                    add(found)
                    for eid, _ in found:
                        through.setdefault(eid, dict(word=lemma, kind="head"))
                    continue
                # утворюватися has no entry, утворювати has: the reflexive verb
                # leads to the verb it is made from, and the result says so.
                if pos == "verb" and lemma.endswith(REFLEXIVE):
                    found = db.execute(
                        "SELECT k.entry_id, 'form' FROM search_keys k JOIN entries e ON e.id = k.entry_id"
                        " WHERE k.key=? AND k.kind='word' AND e.pos='verb'", (lemma[:-2],)).fetchall()
                    if found:
                        add(found)
                        for eid, _ in found:
                            through.setdefault(eid, dict(word=lemma, kind="reflexive"))
                        continue
                answer(lemma, pos, nonstandard(db, lemma))
        # криша without vesum.db, or бебісіттер, which VESUM does not know:
        # Nebokrai's own list still says what to write instead.
        if not hits and not stubs:
            if own is not None:
                answer(key, "", own)
        if len(hits) < limit:
            add(prefixed(db, "word", key, key + "￿", limit, hits), RANK["prefix"])
    else:
        words = ENGLISH_WORD.findall(q.lower())
        key = loose_latin(q)
        latin = []
        if key and " " not in q:
            latin = db.execute("SELECT entry_id, kind FROM search_keys WHERE key=? AND kind IN ('latin','latin_form')",
                               (key,)).fetchall()
            add(latin)
        # English: every word of the query must appear in the entry's meanings,
        # as typed or, for a plural, in the singular (siblings, sibling).
        # One-letter words have no key, so "I love you" asks for love and you.
        content = [w for w in words if w not in ("to", "a", "an", "the")] or words
        content = [w for w in content if len(w) > 1] or content
        keys = {w: readings(w) for w in content}
        bare = re.sub(r"^(?:an?|the) ", "", lower)
        first = next((ENGLISH_FIRST[w] for w in readings(bare) if w in ENGLISH_FIRST), [])
        listed = {word for word, _, _ in first}
        if len(content) == 1:
            bases = verb_bases(content[0])
            if not bases:
                bases = degree_bases(content[0])
                by_degree = bool(bases)
        if q in PRONOUNS:
            keys[content[0]].append(PRONOUNS[q])
        # One query for every key: the words, their singulars and their verbs
        rows = db.execute(
            "SELECT entry_id, key, kind FROM search_keys WHERE key IN (SELECT value FROM json_each(?))"
            " AND kind IN ('english', 'word')", (json.dumps([k for ks in keys.values() for k in ks] + bases + sorted(listed)),)
        ).fetchall()
        add(((eid, "english") for eid, k, kind in rows if kind == "word" and k in listed))
        rows = [(eid, k) for eid, k, kind in rows if kind == "english" or k in PRONOUNS.values()]
        sets = [{eid for eid, k in rows if k in ks} for ks in keys.values()]
        if sets:
            english = set.intersection(*sets)
            add(((eid, "english") for eid in english))
            by_base = {eid for eid, k in rows if k in bases} - set(hits)
            add(((eid, "english") for eid in by_base))
        # Only where the query is no English word: "look" is not to be лук
        heard = None
        if " " not in q and not english and not by_base and (by_english_ear(q) or not latin):
            heard = heard_latin(q)
        if heard:
            by_ear = db.execute("SELECT entry_id, kind FROM search_keys WHERE key=?"
                                " AND kind IN (SELECT value FROM json_each(?))",
                                (heard, json.dumps(heard_kinds(q, heard)))).fetchall()
            if by_ear or not latin and len(heard) >= EAR_MIN:
                for eid, _ in latin:
                    hits.pop(eid, None)
                add(by_ear)
                key = heard
        if len(hits) < limit and key and " " not in q and len(key) >= 3:
            add(prefixed(db, "latin", key, key + "{", limit, hits), RANK["prefix"])

    # A meaning that is exactly the query, or the query with its last word in
    # the singular: "sibling" is exactly what "siblings" asks for. A verb's
    # meaning is written "to hurt", and that is what "hurt" asks for too.
    *before, last = lower.split(" ")
    wanted = {lower} | {" ".join([*before, s]) for s in singulars(last)}
    wanted |= {" ".join([*words[:i], other, *words[i + 1:]]) for words in [w.split(" ") for w in wanted]
               for i, w in enumerate(words) for other in SPELLINGS.get(w, [])}
    as_verb = {"to " + w for w in wanted if not w.startswith("to ")}
    defining = 10**9  # the commonest ranked word whose meaning is the query itself, or starts its list
    # Ukrainian letters ask for the words spelled with their capitals, or without
    typed = strip_stress(q)

    loaded = {eid: (db.execute(
        "SELECT word, headword, pos, tags, head_forms, freq_rank, offensive FROM entries WHERE id=?",
        (eid,)).fetchone(), [(g, json.loads(t)) for g, t in db.execute(
            "SELECT gloss, tags FROM senses WHERE entry_id=? ORDER BY n", (eid,))]) for eid in hits}
    # The entry each listed word is: the commonest of those with its spelling and part of speech
    put_first = {}  # entry id -> (its place in the list, the form to say)
    for i, (word, pos, form) in enumerate(first):
        same = [(e[5] if e[5] is not None else 10**9, is_surname([g for g, _ in senses]), eid)
                for eid, (e, senses) in loaded.items() if plain(e[0]) == word and (not pos or e[2] == pos)]
        if same:
            put_first.setdefault(min(same)[-1], (i, form))
    # "went" means nothing of its own, so it is "go"; "thought" is ду́мка
    if by_base:
        own = any((wanted | as_verb) & {p for g, _ in loaded[eid][1] for p, _ in exact_parts(g)}
                  for eid in english)
        if own:
            by_base = set()
        else:
            if by_degree:  # "safer" is безпечний, and "speaker" is no "speak"
                by_base = {eid for eid in by_base if loaded[eid][0][2] in ("adj", "adv")}
            wanted |= set(bases)
            as_verb |= set() if by_degree else {"to " + b for b in bases}
            english |= by_base

    results = []
    for eid, rank in hits.items():
        if eid in put_first:
            rank = RANK["english"]
        elif eid not in english and rank == RANK["english"]:
            continue  # found only by a verb the query is not, or a namesake of a listed word
        (word, headword, pos, tags, head_forms, freq_rank, offensive), senses = loaded[eid]
        glosses = [g for g, _ in senses]
        # Within one kind of match, common words come first. For English queries,
        # a word whose meaning *is* the query ("mother") beats one that merely
        # mentions it ("mother-in-law"). Case is ignored: "English" is the
        # meaning of англійський, and the query arrives lowercased.
        if rank == RANK["prefix"] and unfit(word, senses, offensive):
            continue  # лол is not to offer лоліко́н
        common = freq_rank if freq_rank is not None else 10**9
        score = common  # commonness, weighed by how the word was found
        matched = senses
        loose = rank == RANK["latin"] and national_translit(word) != q.lower()
        if loose:
            # "good" loosely matches год ("hod"), but the user most likely means
            # English; "my" loosely spells мій, which may mean "my" (below).
            rank = RANK["english"] if eid in english else RANK["latin_loose"]
        verb = False  # found only as "to hurt"
        if rank == RANK["english"]:
            parts = [(g, t, exact_parts(g)) for g, t in senses]
            matched = [(g, t) for g, t, ps in parts if (wanted | as_verb) & {p for p, _ in ps}]
            verb = not any(wanted & {p for p, _ in ps} for _, _, ps in parts)
            if freq_rank is not None and any(first and p in wanted for _, _, ps in parts for p, first in ps):
                defining = min(defining, freq_rank)
            if not matched and eid in by_base and eid not in put_first:
                continue  # "went" asks for "to go", not for every meaning that mentions going
            if not matched and eid in put_first:
                matched = senses[:1]
            elif not matched:
                matched = senses
                rank = RANK["latin_loose"] if loose else RANK["english_mention"]
            else:
                # A later meaning, or a later item of a list, counts as rarer
                score = common * later([[p for p, _ in ps] for _, _, ps in parts], wanted | as_verb)
        # Which meanings the English words are in, for the card to show: "camera"
        # is the fourth of ка́мера's. Every word of the query, or any of them
        # where no one meaning has them all.
        meant = []
        if rank == RANK["english"]:
            meant = [i for i, (g, t) in enumerate(senses) if (wanted | as_verb) & {p for p, _ in exact_parts(g)}]
        if rank in (RANK["english"], RANK["english_mention"]) and not meant:
            said = [set(ENGLISH_WORD.findall(g.lower())) for g in glosses]
            asked = [*keys.values(), bases]
            hit = [[any(k in words for k in ks) for ks in asked] for words in said]
            meant = ([i for i, h in enumerate(hit) if all(h[:-1])]
                     or [i for i, h in enumerate(hit) if any(h)])
        # An old word goes after the modern ones. The commonness count is of
        # spellings, so an old homograph borrows its rank: світ "light" (archaic)
        # has the count of світ "world", ум (dated) that of the Russian word.
        # In steps 1 to 3 it stays in its step, last: whoever types свейський
        # means that word, and whoever types україна most likely the country.
        label = old_label(matched)
        old = label is not None and rank > RANK["latin"]
        place = rank
        if rank == RANK["english"]:
            # An exact English meaning and an exact Latin spelling are one step
            place = RANK["english_mention"] if old else RANK["latin"]
            # "Minsk (attributive)" is мі́нський: the place comes first
            if all("attributive" in g for g, _ in matched):
                place = RANK["latin_loose"]
            if eid in put_first:
                place = RANK["head"] + (1 + put_first[eid][0]) / 100
        elif rank == RANK["english_mention"] and not meant:
            # Known only from a translation table, and no meaning shown says why, as
            # те́мний "dark" for "blue": counts as rarer. Not after all the others,
            # where хло́пець would be lost for "guy" and ма́ма for "mother"
            score = common * LATER_SENSE
        elif rank in (RANK["latin_form"], RANK["latin_loose"]):
            # A form and a loose spelling are one step, the commoner first
            place = RANK["latin_form"]
            score = common * (FORM_COST if rank == RANK["latin_form"] else LOOSE_COST)
        # A meaning marked slang, derogatory and so on goes after the plain
        # ones: Мо́рдор is "Russia" too, but only in its derogatory meaning.
        # Not slang where the word itself was typed: чувак is "dude" before the shoe
        # of the Crimean mountains, by how common each is (2026-12-25)
        after = MARKED - {"slang"} if rank == RANK["word"] else MARKED
        marked = bool(matched) and all(after & set(t) for _, t in matched)
        # (not one ENGLISH_FIRST names: лайно́ is what "shit" asks for)
        if eid not in put_first and rank >= RANK["english"] and rank != RANK["latin_form"] and (
                offensive or (matched and all(RUDE & set(t) for _, t in matched))):
            place = RANK["prefix"] + 1
        # ja is я before the suffixes -ей, -ь and -ій, whose forms it spells
        affix = word.startswith("-") or word.endswith("-")
        # "am" and "is" gave suffixes first: with Latin letters a word part goes
        # after every whole word, unless its hyphen was typed
        if affix and not cyrillic and "-" not in (q[0], q[-1]):
            place = max(place, RANK["prefix"])
        tie = (label is not None, cyrillic and word != typed, affix, marked, not re.search(r"[Ѐ-ӿ]", word), score)
        result = dict(id=eid, word=word, headword=headword, pos=pos,
                      tags=json.loads(tags), head_forms=json.loads(head_forms),
                      glosses=glosses, freq_rank=freq_rank, match=KIND[rank])
        if label:
            result["old"] = label
        rude = rude_marks(senses, offensive)
        if rude:
            result["rude"] = rude
        local = local_marks(senses)
        if local:
            result["local"] = local
        if rank in (RANK["form"], RANK["latin_form"]):
            result["matched_forms"] = matched_forms(db, eid, key, cyrillic)
        if meant:
            result["matched_glosses"] = meant
        if eid in put_first and put_first[eid][1]:
            result["matched_forms"] = matched_forms(db, eid, put_first[eid][1], True)
        if eid in through and rank == RANK["form"]:
            result["through"] = through[eid]
            if through[eid]["kind"] == "head":
                result["through"] = head_through(result["head_forms"], through[eid]["word"])
            if eid in use_of:
                result["use"] = use_of[eid]
        if rank == RANK["head"]:
            result["through"] = head_through(result["head_forms"], key)
        results.append((place, tie, result, verb, common))
    # "train" is по́їзд (#1718) before it is готува́ти (#1133), "to train
    # (somebody)": the verbs found only by their "to" come after the step when
    # a word whose meaning is the query itself, or starts its list, is at most
    # VERB_GAP times rarer than the commonest of them. Otherwise commonness
    # decides: "see" gives ба́чити (#75) before ич (#5137, "see!"), "sleep"
    # спа́ти (#251) before сон (#609), and "hurt", which no meaning is, болі́ти.
    verbs = [common for place, _, _, verb, common in results if verb and place == RANK["latin"]]
    if verbs and defining <= VERB_GAP * min(verbs):
        results = [(RANK["english"] if verb and place == RANK["latin"] else place, tie, result, verb, common)
                   for place, tie, result, verb, common in results]
    # vino is вино́, loosely spelled, before the rare ві́но "bride-price" spelled
    # exactly: a Latin spelling rarer than the best form or loose one joins them
    other = [tie[-1] for _, tie, result, *_ in results if result["match"] in ("latin_form", "latin_loose")]
    if other:
        results = [(RANK["latin_form"] if place == RANK["latin"] and result["match"] == "latin"
                    and tie[-1] > EXACT_GAP * min(other) else place, tie, result, *rest)
                   for place, tie, result, *rest in results]
    # Хмельницький was "a surname" before it was the city: of entries spelled
    # alike and equally common, the surname goes last
    results.sort(key=lambda r: (r[0], r[1], r[2]["word"], is_surname(r[2]["glosses"]), r[2]["id"]))
    exact = [r[2] for r in results if r[0] <= RANK["head"]]
    rest = [r[2] for r in results if r[0] > RANK["head"]]
    return (exact + stubs + rest)[:limit]


GUESS = ["layout", "respelled", "sound", "typo"]


def suggest(db, query, limit=5, exclude=(), typos=True):
    """Guesses for a query that found nothing: "did you mean ...?".

    Tried in this order, most certain first:
        layout     typed on the wrong keyboard layout   ghbdsn  -> привіт
        respelled  same word, another spelling habit    привит  -> привіт
                   (also spaces: "dobra nich", and Russian letters: книгы)
        sound      letters that sound alike             превіт  -> привіт
        typo       one letter wrong, missing or extra   привфт  -> привіт
    Within one kind, more common words come first. Typo guesses cover dictionary
    words only; the other kinds also recognise inflected forms (кнегу -> книга).
    """
    q = query.strip()
    if not q:
        return []
    found = {}  # entry_id -> index into GUESS
    heard = None  # the key of a word written down by ear

    def add(ids, kind):
        for eid in ids:
            if eid not in exclude and eid not in found:
                found[eid] = kind

    def keyed(key, kind):
        return [r[0] for r in db.execute("SELECT entry_id FROM search_keys WHERE key=? AND kind=?", (key, kind))]

    def exact(key):
        return [r[0] for r in db.execute(
            "SELECT entry_id FROM search_keys WHERE key=? AND kind IN ('word','form')", (key,))]

    if re.search(r"[Ѐ-ӿ]", q):
        key = plain(q)
        fixed = from_russian_letters(key)
        if fixed != key:
            add(exact(fixed), 1)
        latin = loose_latin(national_translit(fixed))
    else:
        add(exact(plain(q.lower().translate(KEYBOARD))), 0)
        latin = loose_latin(q)
        heard = heard_latin(q)
    if latin:
        add(keyed(latin, "latin") + keyed(latin, "latin_form"), 1)
        for kind in heard_kinds(q, heard) if heard else []:
            add(keyed(heard, kind), 1)
        sk = sound_key(heard if heard and by_english_ear(q) else latin)
        add(keyed(sk, "sound") + keyed(sk, "sound_form"), 2)
        if typos and len(sk) >= TYPO_MIN:
            variants = json.dumps(sorted(deletes(sk) | {sk}), ensure_ascii=False)
            near = {r[0] for r in db.execute(
                "SELECT entry_id FROM search_keys WHERE kind IN ('sound','typo')"
                " AND key IN (SELECT value FROM json_each(?))", (variants,))}
            near |= set(keyed(sk, "typo"))
            near -= set(found)
            if near:
                ids = json.dumps(sorted(near))
                close = {eid for eid, k in db.execute(
                    "SELECT entry_id, key FROM search_keys WHERE kind='sound'"
                    " AND entry_id IN (SELECT value FROM json_each(?))", (ids,)) if edits_apart(sk, k)}
                add(sorted(close), 3)

    results = []
    for eid, kind in found.items():
        word, headword, pos, tags, head_forms, freq_rank, offensive = db.execute(
            "SELECT word, headword, pos, tags, head_forms, freq_rank, offensive FROM entries WHERE id=?",
            (eid,)).fetchone()
        senses = [(g, json.loads(t)) for g, t in db.execute(
            "SELECT gloss, tags FROM senses WHERE entry_id=? ORDER BY n", (eid,))]
        if unfit(word, senses, offensive):
            continue  # not guessed: a guess is never the word typed in full
        glosses = [g for g, _ in senses]
        results.append((kind, freq_rank if freq_rank is not None else 10**9, word, eid,
                        dict(id=eid, word=word, headword=headword, pos=pos, tags=json.loads(tags),
                             head_forms=json.loads(head_forms), glosses=glosses, freq_rank=freq_rank,
                             match=GUESS[kind])))
    results.sort(key=lambda r: r[:4])
    return [r[4] for r in results[:limit]]


PHRASE_TYPO_MIN = 8  # letters in the loose key of several Latin words before a typo is guessed at

LETTERS = "abcdefghijklmnopqrstuvwxyz"
CORRECT_MIN = 4     # shorter words are one letter from too many others
FAR_MIN = 6         # two letters wrong only from here: wensday, restaraunt
OTHERS_MAX = 3
COMMON_MIN = 3      # a word this many entries use is likely meant; pryvt is no "pryst"
TYPING_MAX = 6      # up to here a word may still be being typed: hosp is hospital before host


def one_edit(word):
    """Every spelling one letter from `word`: one wrong, missing, extra, or two swapped."""
    cuts = [(word[:i], word[i:]) for i in range(len(word) + 1)]
    found = {a + b[1:] for a, b in cuts if b}
    found |= {a + b[1] + b[0] + b[2:] for a, b in cuts if len(b) > 1}
    found |= {a + c + b[1:] for a, b in cuts if b for c in LETTERS}
    found |= {a + c + b for a, b in cuts for c in LETTERS}
    return found - {word}


def distance(a, b):
    """Letters wrong, missing, extra or swapped with the next between two words."""
    before, row = [], list(range(len(b) + 1))
    for i in range(1, len(a) + 1):
        older, before, row = before, row, [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            row[j] = min(before[j] + 1, row[j - 1] + 1, before[j - 1] + (a[i - 1] != b[j - 1]))
            if i > 1 and j > 1 and a[i - 1] == b[j - 2] and a[i - 2] == b[j - 1]:
                row[j] = min(row[j], older[j - 2] + 1)
    return row[-1]


def english_guesses(db, word):
    """The English words `word` may be meant as, likeliest first, each with the
    number of entries that use it. They are the words of the dictionary's own
    meanings, so whatever is offered finds something. One with the same letters
    in another order comes first (freind, thristy), then the more used: of 91
    misspellings tried (2026-12-22) that put the right one first more often than
    going by the commonest entry. A short word still being typed is offered
    whole before any of them (tomor -> tomorrow, not tumor)."""
    if len(word) < CORRECT_MIN:
        return []

    def starting(low):
        return [(k, n) for k, n in db.execute(
            "SELECT key, COUNT(*) FROM search_keys WHERE key >= ? AND key < ? AND kind='english' GROUP BY key",
            (low, low + "{")) if not k.endswith("'s")]

    def likeliest(rows):
        return sorted(set(rows), key=lambda r: (
            sorted(r[0]) != sorted(word) or r[1] < COMMON_MIN, -r[1], r[0]))
    whole = starting(word)
    near = db.execute(
        "SELECT key, COUNT(*) FROM search_keys WHERE key IN (SELECT value FROM json_each(?))"
        " AND kind='english' GROUP BY key", (json.dumps(sorted(one_edit(word))),)).fetchall()
    typing = [r for r in whole if r[1] >= COMMON_MIN] if len(word) <= TYPING_MAX else []
    found = likeliest(typing) + [r for r in likeliest(near + whole) if r not in typing]
    # Two letters wrong: only among the words that start alike, or the whole list would be read
    for start in (3, 2):
        if not found and len(word) >= FAR_MIN:
            found = likeliest([(k, n) for k, n in starting(word[:start])
                               if abs(len(k) - len(word)) <= 2 and distance(word, k) <= 2])
    return found


def corrected(db, query):
    """(the query with its unknown English words put right, other readings,
    whether the words put in are common), or None: tomorow -> tomorrow, "good
    mornig" -> "good morning". Other readings are given for a single word only."""
    q = query.strip().lower().replace("’", "'")
    if not re.fullmatch(r"[a-z' -]+[.!?]*", q):
        return None
    words = ENGLISH_WORD.findall(q)
    asked = {w: readings(w) + verb_bases(w) for w in words if len(w) > 1}
    known = {k for k, in db.execute(
        "SELECT DISTINCT key FROM search_keys WHERE key IN (SELECT value FROM json_each(?)) AND kind='english'",
        (json.dumps([k for ks in asked.values() for k in ks]),))}
    unknown = [w for w, ks in asked.items() if not known & set(ks)]
    if not unknown or len(unknown) > 2:
        return None
    guesses = {w: english_guesses(db, w) for w in unknown}
    if not all(guesses.values()):
        return None
    others = [k for k, n in guesses[words[0]][1:] if n >= COMMON_MIN] if len(words) == 1 else []
    return (" ".join(guesses[w][0][0] if w in guesses else w for w in words), others[:OTHERS_MAX],
            all(g[0][1] >= COMMON_MIN for g in guesses.values()))


def not_far(db, vesum, query, guesses):
    """The guesses without the typo ones that have nothing to do with a query of
    several words, all of them Ukrainian. «Від себе» ("push", on a door) is no
    slip for відшити "to send packing", which one wrong letter made of it; як
    справа may still be як справи, which shares a word with it."""
    words = set(re.findall(r"[^\W\d_]+(?:['-][^\W\d_]+)*", plain(query)))
    if len(words) < 2 or not re.search(r"[Ѐ-ӿ]", query) or not any(g["match"] == "typo" for g in guesses):
        return guesses
    asked = json.dumps(sorted(words))
    known = {r[0] for r in db.execute(
        "SELECT DISTINCT key FROM search_keys WHERE key IN (SELECT value FROM json_each(?))"
        " AND kind IN ('word','form','head')", (asked,))}
    if vesum is not None and known != words:
        known |= {r[0] for r in vesum.execute(
            "SELECT DISTINCT form FROM vesum_forms WHERE form IN (SELECT value FROM json_each(?))", (asked,))}
    if known != words:
        return guesses
    return [g for g in guesses if g["match"] != "typo" or words & set(plain(g["word"]).split(" "))]


def lookup(db, query, limit=20, vesum=None, suggestions=5):
    """What the site's search endpoint returns: results, plus guesses when no
    result is a sure match. `corrected` is there when the query looks like
    misspelled English: the words meant, and their results where there is
    nothing better to show. A test of six learners' dictionaries found that
    they seldom put the word meant first (Lew and Mitton)."""
    results = search(db, query, limit=limit, vesum=vesum)
    # A word only VESUM knows is no sure match: імя is a VESUM spelling, and
    # ім'я the guess the reader wants
    kinds = {r["match"] for r in results if not r.get("vesum_only")}
    answer = {"query": query, "results": results, "suggestions": []}
    if kinds & {"word", "form", "head", "latin", "english", "latin_form", "latin_loose"}:
        return answer  # a sure match: no second-guessing
    # Nothing, or only loose matches ("kiev" is mentioned in a few meanings
    # but the user wants Київ). Typo guesses are the least certain, so they
    # are offered only when there is nothing better to show.
    # A typo guess for several short Latin words would mostly be noise for
    # English; in a longer phrase one letter is seldom all that differs from a
    # Ukrainian one by chance ("bood lasko", "dobrey dehn").
    only_prefix = not kinds - {"prefix"}
    typos = only_prefix and (" " not in query.strip() or bool(re.search(r"[Ѐ-ӿ]", query))
                             or len(loose_latin(query)) >= PHRASE_TYPO_MIN)
    answer["suggestions"] = suggest(db, query, limit=suggestions, exclude={r["id"] for r in results}, typos=typos)
    answer["suggestions"] = not_far(db, vesum, query, answer["suggestions"])
    # "dobry den" is добрий день whatever English is near it
    if only_prefix and not any(g["match"] in ("layout", "respelled") for g in answer["suggestions"]):
        meant = corrected(db, query)
        # Beside Ukrainian words that fit, only a common English one is worth showing
        if meant and (meant[2] or not (results or answer["suggestions"])):
            found = [] if results else search(db, meant[0], limit=limit, vesum=vesum)
            if results or found:
                answer["corrected"] = {"query": meant[0], "others": meant[1], "results": found}
    return answer


if __name__ == "__main__":
    import argparse
    import signal
    if hasattr(signal, "SIGPIPE"):  # not on Windows
        signal.signal(signal.SIGPIPE, signal.SIG_DFL)  # allow piping into head
    import sys
    sys.stdout.reconfigure(encoding="utf-8")  # Windows defaults to cp1252 when piped
    ap = argparse.ArgumentParser(description="Search the Nebokrai dictionary.")
    ap.add_argument("database")
    ap.add_argument("--vesum", help="path to vesum.db for the form-lookup fallback")
    ap.add_argument("query", nargs="+")
    args = ap.parse_args()
    db = sqlite3.connect(args.database)
    vesum = sqlite3.connect(args.vesum) if args.vesum else None
    answer = lookup(db, " ".join(args.query), limit=8, vesum=vesum)
    if answer.get("corrected"):
        print(f"no matches; did you mean {answer['corrected']['query']}?")
        answer["results"] = answer["results"] or answer["corrected"]["results"]
    for r in answer["suggestions"]:
        print(f"did you mean {r['headword']}?  [{r['pos']}; {r['match']}]  {'; '.join(r['glosses'][:2])[:60]}")
    for r in answer["results"]:
        if r.get("vesum_only"):
            if r.get("kind") == "distorted":
                use = ", ".join(u["word"] + ("" if u["has_entry"] else " (no entry)") for u in r["use"])
                print(f"{r['headword']}  [{r['pos']}]  not standard Ukrainian; in Ukrainian: {use or '-'}")
                continue
            what = f"a {r['kind'].replace('-', ' ')}" if r.get("kind") else "known to VESUM only"
            print(f"{r['headword']}  [{r['pos']}]  {what}, no definition yet")
            continue
        extra = ", ".join(f"{'/'.join(f['tags'])} {f['form']}" for f in r["head_forms"][:2])
        rank = f"#{r['freq_rank']}" if r["freq_rank"] else "unranked"
        print(f"{r['headword']}  [{r['pos']}; {' '.join(r['tags'])}]  {rank}  {extra}")
        for f in r.get("matched_forms", []):
            print(f"    = {f['form']}  ({' '.join(f['tags'])})")
        if r.get("through"):
            kind = r["through"]["kind"]
            if kind == "nonstandard":
                also = [u["word"] for u in r.get("use", []) if plain(u["word"]) != r["word"]]
                print(f"    instead of {r['through']['word']}, not standard Ukrainian"
                      + (f"; also {', '.join(also)}" if also else ""))
            else:
                what = "another spelling" if kind == "alternative" else f"its {kind}"
                print(f"    = {r['through']['word']}  ({what})")
        for g in r["glosses"][:3]:
            print(f"    - {g}")
        for uk, en in db.execute("SELECT uk, en FROM examples WHERE entry_id=? LIMIT 1", (r["id"],)):
            print(f"    e.g. {uk} / {en}")
