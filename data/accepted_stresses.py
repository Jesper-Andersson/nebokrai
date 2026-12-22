"""Write src/lib/stress/accepted.json: the words the stress practice (/stress)
must not mark by the headword alone.

    python3 data/accepted_stresses.py data/raw/uk.jsonl src/lib/stress/accepted.json

Wiktionary gives some words two accepted stresses (по́милка and поми́лка), as
two canonical forms of one entry. import_wiktionary.py keeps the first as the
headword, so the database does not know of the second, and a learner who tapped
it would be told they were wrong.

`both` has each such word with its accepted syllables, counted from 0.
`apart` has the spellings that are several words, stressed apart (за́мок a
castle, замо́к a lock; послу́хати and послуха́ти, both "to listen"): a card
shows one of them, so they are not asked by spelling. src/lib/stress/nouns.ts
asks the clearest of them with their meanings.
"""
import json
import sys

STRESS = "\u0301"
VOWELS = "аеєиіїоуюя"

# Second stresses Wiktionary does not give, found by comparing the 2,000
# commonest words with lang-uk's ukrainian-word-stress-dictionary, made from
# «Словники України» (2026-12-22). A learner who tapped one was told it was wrong.
BOTH_BY_HAND = {
    "дівчата": [0, 1],
    "залишитися": [1, 2],
    "людський": [0, 1],
    "військовий": [1, 2],
    # у́се and усе́ are two pages with one meaning, "all, everything", and the second only names a form
    "усе": [0, 1],
}
# Not asked: Wiktionary has бо́лячий, that dictionary only боля́чий.
APART_BY_HAND = ["болячий"]


def syllables(form):
    """How many syllables `form` has, and which of them are marked as stressed."""
    count, marked = 0, set()
    for ch in form.lower():
        if ch in VOWELS:
            count += 1
        elif ch == STRESS and count:
            marked.add(count - 1)
    return count, marked


def stresses_of(entry):
    """The stressed syllables of an entry's canonical forms; empty when there is nothing to choose between."""
    found = set()
    for form in entry.get("forms", []):
        if "canonical" not in form.get("tags", []):
            continue
        # A canonical form can carry a remark or be another spelling: only the word itself counts
        if form["form"].replace(STRESS, "").lower() != entry["word"].lower():
            continue
        count, marked = syllables(form["form"])
        if count > 1:
            found |= marked
    return found


def only_a_form(entry):
    """A page that only says "genitive singular of робот" (ро́бота) is no second word beside робо́та, work."""
    senses = entry.get("senses", [])
    return bool(senses) and all("form-of" in sense.get("tags", []) for sense in senses)


def accepted(lines):
    entries = {}
    for line in lines:
        entry = json.loads(line)
        found = set() if only_a_form(entry) else stresses_of(entry)
        if found:
            entries.setdefault(entry["word"], []).append(found)
    both, apart = {}, []
    for word, sets in sorted(entries.items()):
        if any(a.isdisjoint(b) for a in sets for b in sets):
            apart.append(word)
        elif len(set().union(*sets)) > 1:
            both[word] = sorted(set().union(*sets))
    both = dict(sorted({**both, **BOTH_BY_HAND}.items()))
    return {"both": both, "apart": sorted({*apart, *APART_BY_HAND} - BOTH_BY_HAND.keys())}


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as raw:
        result = accepted(raw)
    with open(sys.argv[2], "w", encoding="utf-8") as out:
        # One word to a line, so that a new extract shows as the words it changed
        out.write('{\n"both": {\n')
        out.write(",\n".join(f"{json.dumps(w, ensure_ascii=False)}: {json.dumps(s)}" for w, s in result["both"].items()))
        out.write('\n},\n"apart": [\n')
        out.write(",\n".join(json.dumps(w, ensure_ascii=False) for w in result["apart"]))
        out.write("\n]\n}\n")
    print(f"{len(result['both'])} words with two accepted stresses, {len(result['apart'])} spellings of several words")
