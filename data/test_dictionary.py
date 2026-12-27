#!/usr/bin/env python3
"""A small dictionary for the tests, cut from the whole one.

Usage:
    python3 data/test_dictionary.py cut nebokrai.db    # write tests/dictionary.sql.xz
    python3 data/test_dictionary.py unpack nebokrai.db # make a database of it
    python3 data/test_dictionary.py words              # the words tests ask VESUM for

nebokrai.db is 240 MB and not in the repository, so until 2026-12-22 GitHub
skipped the 87 of 635 tests that read it. tests/dictionary.sql.xz is a part of
that database, 7 MB, with every row as the whole one has it, ids and ranks
included, so search answers the same for the words it holds:

- the COMMON most common entries and every phrase (будь ласка), so that a new
  lesson seldom needs a word the file lacks, and those the word of the day falls
  back on;
- the answers in tests/search-cases.json, the entries its queries begin, and those
  with the words its misspelled English can be meant as;
- every entry with a practice sentence, and all the practice sentences;
- every entry with a sentence written for Nebokrai (data/own-examples.tsv), and
  the words data/chosen-examples.tsv picks sentences for;
- every entry spelled like a Ukrainian word in tests/ or src/, or with such
  a form.

A test that counts the whole dictionary asks `wholeDictionary` in
tests/local-db.ts and is skipped with this one. `meta.part` is what tells them
apart. A new test or lesson with words the file lacks fails on GitHub and passes
beside the whole database: cut the file again then, from a database with all
the optional parts (data/README.md), never from one built without them.

Nothing of VESUM's is in the file: its licence is non-commercial. `words` prints
the words to keep of it, for `import_vesum.py --only`, which CI runs on VESUM's
own download.
"""
import glob
import json
import lzma
import os
import re
import sqlite3
import sys

from import_wiktionary import loose_latin
from search import english_guesses

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, "tests", "dictionary.sql.xz")

COMMON = 5000
# The word of the day starts from a rank between 300 and 6000 and takes the next
# that will do (src/lib/word-of-day.ts), so there has to be one at the far end.
LAST_RANKS = (6000, 6050)
# Three times the 20 results a search gives, as `prefixed` takes
PREFIXED = 60
# Headwords the tests name that are not Ukrainian words by the pattern below
OTHERS = {"Z", "QR-код"}


def plain(word):
    return word.replace("\u0301", "").replace("’", "'").replace("ʼ", "'").lower()


def words_in(patterns):
    """Every Ukrainian word written in the files, plain. A word in 'quotes' or
    after a hyphen is taken with and without them: -ський is an entry too."""
    found = set()
    for pattern in patterns:
        for path in glob.glob(os.path.join(ROOT, pattern), recursive=True):
            with open(path, encoding="utf-8") as f:
                for word in re.findall(r"[а-яіїєґ'-]+", plain(f.read())):
                    found |= {word, word.strip("'"), word.strip("'-")}
    return found - {"", "'", "-"}


def cut(source):
    db = sqlite3.connect(":memory:")
    db.execute("ATTACH ? AS whole", (source,))
    if db.execute("SELECT 1 FROM whole.meta WHERE key = 'part'").fetchone():
        sys.exit(f"{source} is itself a part. Cut from the whole dictionary.")
    words = words_in(["tests/*.ts", "tests/*.json", "tests/*.tsv", "src/**/*.ts", "src/**/*.json",
                      "src/**/*.svelte", "data/first-entries.tsv"])
    # ін. is found without its full stop
    db.create_function("known", 1, lambda word: plain(word).rstrip(".") in words)
    db.execute("CREATE TEMP TABLE wanted (word TEXT PRIMARY KEY)")
    db.executemany("INSERT INTO wanted VALUES (?)", [(w,) for w in sorted(words)])
    with open(os.path.join(ROOT, "data", "chosen-examples.tsv"), encoding="utf-8") as f:
        chosen = {(line.split("\t")[0],) for line in f if not line.startswith("#")}
    db.execute("CREATE TEMP TABLE chosen (word TEXT PRIMARY KEY)")
    db.executemany("INSERT INTO chosen VALUES (?)", sorted(chosen))
    db.execute("CREATE TEMP TABLE kept (id INTEGER PRIMARY KEY)")
    for ids in (
        f"SELECT id FROM whole.entries WHERE freq_rank <= {COMMON}",
        "SELECT id FROM whole.entries WHERE freq_rank BETWEEN {} AND {}".format(*LAST_RANKS),
        "SELECT entry_id FROM whole.cloze",
        "SELECT entry_id FROM whole.examples WHERE tatoeba_id = 0",
        "SELECT id FROM whole.entries WHERE word IN (SELECT word FROM chosen)",
        "SELECT id FROM whole.entries WHERE word LIKE '% %'",
        "SELECT id FROM whole.entries WHERE known(word)",
        "SELECT entry_id FROM whole.forms WHERE plain IN (SELECT word FROM wanted)",
        "SELECT id FROM whole.entries WHERE word IN ({})".format(",".join(f"'{w}'" for w in sorted(OTHERS))),
    ):
        db.execute(f"INSERT OR IGNORE INTO kept {ids}")
    # Search offers the words a query begins, and takes the first of them by the
    # alphabet before it sorts by rank (`prefixed` in src/lib/search/search.ts):
    # those have to be here, or a rarer word further on would stand in for them.
    with open(os.path.join(ROOT, "tests", "search-cases.json"), encoding="utf-8") as f:
        cases = json.load(f)
    answers = {(row[0],) for case in cases for row in case["expect"] + case["suggest"] if row[0]}
    db.executemany("INSERT OR IGNORE INTO kept VALUES (?)", answers)
    queries = {plain(case["query"].strip()) for case in cases}
    for query in queries:
        for kind, key in ("word", query), ("latin", loose_latin(query)):
            for thin in "IN", "NOT IN":
                db.execute(f"INSERT OR IGNORE INTO kept SELECT id FROM (SELECT e.id FROM whole.search_keys k"
                           f" JOIN whole.entries e ON e.id = k.entry_id WHERE k.kind = ? AND k.key >= ? AND k.key < ?"
                           f" AND e.source {thin} ('wiktionary-translations', 'ukwiktionary') ORDER BY k.key LIMIT {PREFIXED})",
                           (kind, key, key + "\uffff"))

    # Misspelled English is put right by how many entries use each word it can be
    # meant as (english_guesses in search.py), so all of those entries count.
    with open(os.path.join(ROOT, "tests", "english-searches.test.ts"), encoding="utf-8") as f:
        quoted = re.findall(r"'([a-z ]+)'", f.read())
    typed = {word for text in (*quoted, *queries) for word in re.findall(r"[a-z]{4,}", text)}
    whole = sqlite3.connect(source)
    english = "SELECT entry_id FROM whole.search_keys WHERE kind = 'english' AND key = ?"
    for word in typed:
        if not db.execute(english, (word,)).fetchone():
            db.executemany(f"INSERT OR IGNORE INTO kept {english}", [(key,) for key, _ in english_guesses(whole, word)])
    whole.close()

    schema = db.execute("SELECT type, name, sql FROM whole.sqlite_master WHERE sql IS NOT NULL"
                        " AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, rowid").fetchall()
    for kind, name, sql in schema:
        if kind != "table":
            continue
        db.execute(sql)
        columns = [row[1] for row in db.execute(f"PRAGMA whole.table_info({name})")]
        of = "id" if name == "entries" else "entry_id" if "entry_id" in columns else None
        db.execute(f"INSERT INTO main.{name} SELECT * FROM whole.{name}"
                   + (f" WHERE {of} IN (SELECT id FROM kept)" if of else ""))
        print(f"{name:>15}: {db.execute(f'SELECT count(*) FROM main.{name}').fetchone()[0]}")
    db.execute("INSERT INTO main.meta VALUES ('part', 'a part for the tests, from data/test_dictionary.py')")
    for kind, name, sql in schema:
        if kind == "index":
            db.execute(sql)
    db.commit()
    db.execute("DETACH whole")
    text = "\n".join(db.iterdump())
    with lzma.open(FILE, "wb", preset=9) as f:
        f.write(text.encode())
    print(f"{os.path.relpath(FILE, ROOT)}: {os.path.getsize(FILE) / 1e6:.1f} MB")


def unpack(target):
    if os.path.exists(target):
        sys.exit(f"{target} is there already, and may be the whole dictionary. Move it away first.")
    with lzma.open(FILE, "rt", encoding="utf-8") as f:
        text = f.read()
    db = sqlite3.connect(target)
    db.executescript(text)
    db.close()


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["cut", source]:
            cut(source)
        case ["unpack", target]:
            unpack(target)
        case ["words"]:
            print("\n".join(sorted(words_in(["tests/*.ts", "tests/*.json"]))))
        case _:
            sys.exit(__doc__)
