#!/usr/bin/env python3
"""Have a computer voice read the tales of /read and the texts of /modern-texts.

Usage:
    voice/bin/python data/read_aloud.py nebokrai.db [--again PLACE ...]
    python3 data/read_aloud.py nebokrai.db --check

The stories from Storybooks are read by people. The tales of data/folk-tales/
and data/classics/ and the modern texts were read by nobody, and a learner had no way to hear them.
This script

1. takes each page of the tales in READ from the dictionary (and stops if it holds an older
   text than data/folk-tales/ or data/classics/, as the small one of the tests may) and each paragraph of a modern
   text from src/lib/modern-texts.ts,
2. puts the stress on the words the page leaves bare, and writes out figures and
   Latin letters, as data/read-aloud.tsv says,
3. has Piper read each into static/audio/read/, with the voice and settings of
   spoken_lines.py, whose comment says how to install it and why this voice, and
4. writes src/lib/read-aloud.ts, which names the files in the order of the text.

--check does the second step only, and stops at a word with no stress or a
character the voice does not know. The other uses do so first too.

A file's name begins with the text as shown, by which tests/read-aloud.test.ts
sees a reworded one, and ends with what is said, so a stress put right gives a
new file. --again reads a place (telesyk/8, two-summits/3) afresh.

The poems are not read: the voice has no feeling for a line of verse, and a poem
read flat teaches its rhythm wrongly.
"""
import argparse
import hashlib
import json
import re
import sqlite3
import subprocess
import unicodedata
import wave
from pathlib import Path

from import_stories import load_classics, load_tales
from spoken_lines import QUIET_CUT, RAW, ROOT, SLOWER, load_voice

OUT = ROOT / "static" / "audio" / "read"
MODULE = ROOT / "src" / "lib" / "read-aloud.ts"
READINGS = ROOT / "data" / "read-aloud.tsv"

# A text whose words say whether a man or a woman tells it has that voice; the
# others are shared out. "I live in a flat" and "I live in a house" are two people.
VOICES = {
    "frozen-thames": "mykyta", "a-letter-about-chernihiv": "tetiana", "life-in-a-flat": "tetiana",
    "life-in-a-house": "mykyta", "chinese-style-chicken": "tetiana", "the-day-i-felt-happy": "tetiana",
    "a-programmers-diary": "mykyta", "two-summits": "tetiana",
}
# Speech recognition misheard this one least: 21 of 239 words in nine pages, against
# 31 for the woman's voice above and 44 for the voice's third speaker (2026-12-24)
TALES = "mykyta"
# The tales it reads. One added later stays silent until its bare words have their
# stress in read-aloud.tsv and its slug is here
READ = ("chervona-kurochka", "vid-zaichyka", "zavziatyi-zaiets", "kutsa-lysytsia", "rukavychka",
        "pan-kotskyi", "koza-dereza", "solomianyi-bychok", "telesyk", "korzhyk", "tsap-ta-baran", "bidnyi-vovk",
        "pro-dvokh-tsapiv", "dvi-kizochky", "desiat-robitnykiv", "ivasyk-ta-tarasyk", "choho-zh-vony-zradily",
        "lysychka-i-rak", "lysychka-i-zhuravel", "vovk-viitom", "vorona-i-hadiuka", "try-mishky-khytroshchiv")
# Seconds of quiet after a sentence, and before another speaker: by judgement
PAUSE, TURN = 0.45, 0.65

STRESS = "\u0301"
VOWELS = "аеєиіїоуюя"
KNOWN = set("абвгґдеєжзиіїйклмнопрстуфхцчшщьюя' ,.!?:;-" + STRESS)

# "P. S." is one sentence with what it begins
SENTENCE_END = re.compile(r"(?<=[.!?…])(?<!\b[A-Z]\.)\s+(?![а-яіїєґ])")

Readings = list[tuple[str, str, str]]


def readings() -> Readings:
    rows = [line.split("\t") for line in READINGS.read_text(encoding="utf-8").splitlines() if line and line[0] != "#"]
    # The longest first, and of two alike the one for the narrower place
    return sorted(((where, written, said) for where, written, said in rows),
                  key=lambda row: (-len(row[1]), row[0] == "tales", -len(row[0])))


def said(sentence: str, places: list[str], rows: Readings) -> str:
    """The sentence as the voice is given it."""
    text = unicodedata.normalize("NFC", sentence).replace("’", "'").lower()
    for where, written, reading in rows:
        if where not in places:
            continue
        # A stress already in the text does not hide a word from its row
        pattern = "".join(re.escape(letter) + (STRESS + "?" if letter in VOWELS else "") for letter in written)
        text = re.sub(rf"(?<![\w{STRESS}'\x02-]){pattern}(?![\w{STRESS}'\x02-])", f"\x02{reading}\x02", text)
    text = text.replace("\x02", "")
    text = re.sub(r"^\s*—\s*", "", text)
    text = re.sub(r"[«»“”\"]", "", text)
    text = re.sub(r"\s*\(", ", ", text).replace(")", ",")
    text = re.sub(r"\s*[—–]\s*", ", ", text).replace("…", ".")
    # ", ," and "!," are left where a dash or bracket stood beside another mark
    text = re.sub(r"([,.!?:;])(\s*,)+", r"\1", text)
    text = re.sub(r",\s*([.!?:;])", r"\1", text)
    text = re.sub(r"\s+", " ", text).strip(" ,")
    return text if text[-1] in ".?!" else re.sub(r"[:;,]$", "", text) + "."


def faults(text: str) -> list[str]:
    """Characters the voice does not know, and words whose stress it would have to guess."""
    found = sorted({letter for letter in text if letter not in KNOWN})
    for word in re.findall(rf"[\w'{STRESS}-]+", text):
        for part in word.split("-") if STRESS in word else [word]:
            if STRESS not in part and sum(letter in VOWELS for letter in part) > 1:
                found.append(word)
    return found


def modern_texts() -> dict[str, list[str]]:
    return json.loads(subprocess.run(
        ["node", "--input-type=module", "-e",
         "import { TEXTS } from './src/lib/modern-texts.ts'; console.log(JSON.stringify(Object.fromEntries("
         "Object.entries(TEXTS).map(([id, text]) => [id, text.paragraphs.map((each) => each.text)]))))"],
        cwd=ROOT, check=True, capture_output=True, text=True).stdout)


class Part:
    """A page of a tale or a paragraph of a text: what is shown, and what is said, with the quiet before each."""

    def __init__(self, text: str, place: str, voice: str, sentences: list[tuple[str, str]], rows: Readings, kind: str):
        self.place, self.voice, self.shown = place, voice, " ".join(sentence for _, sentence in sentences)
        self.said = [(TURN if sentence.startswith("\n") else PAUSE, said(sentence, [own, text, kind], rows))
                     for own, sentence in sentences]
        # Without the stress marks: one put right on the page is not another text
        shown = hashlib.sha256(plain(self.shown).encode()).hexdigest()[:8]
        spoken = hashlib.sha256(f"{voice} {self.said}".encode()).hexdigest()[:4]
        self.name = f"{shown}{spoken}.mp3"


def plain(text: str) -> str:
    return " ".join(text.replace(STRESS, "").split())


def parts(db: Path) -> dict[str, list[Part]]:
    rows = readings()
    out: dict[str, list[Part]] = {}
    connection = sqlite3.connect(db)
    written = {plain(tale["title"]): [plain(re.sub(r" [/~] ", " ", page["uk"])) for page in tale["pages"][1:]] for tale in [*load_tales(), *load_classics()]}
    for text_id, slug, title in connection.execute(
            "SELECT id, slug, title FROM texts ORDER BY id").fetchall():
        if slug not in READ:
            continue
        pages: dict[int, list[tuple[str, str]]] = {}
        # Page 1 is the title, which the page shows as its heading
        for page, n, uk in connection.execute(
                "SELECT page, n, uk FROM text_sentences WHERE text_id = ? AND page > 1 ORDER BY page, n", (text_id,)):
            pages.setdefault(page, []).append((f"{slug}/{page}.{n}", uk))
        if [plain(" ".join(uk for _, uk in sentences)) for sentences in pages.values()] != written[plain(title)]:
            raise SystemExit(f"{db} has another text of {slug} than data/folk-tales/ and data/classics/: use a dictionary as it is on the site")
        out[slug] = [Part(slug, f"{slug}/{page}", TALES, sentences, rows, "tales") for page, sentences in pages.items()]
    if missing := [slug for slug in READ if slug not in out]:
        raise SystemExit(f"{db} has no {', '.join(missing)}")
    for text, paragraphs in modern_texts().items():
        out[text] = [Part(text, f"{text}/{i}", VOICES[text],
                          [("", sentence) for sentence in SENTENCE_END.split(paragraph)],
                          rows, "modern") for i, paragraph in enumerate(paragraphs, 1)]
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("db", type=Path)
    parser.add_argument("--check", action="store_true", help="print what is said, and read nothing")
    parser.add_argument("--again", nargs="*", default=[], metavar="PLACE", help="read these afresh")
    args = parser.parse_args()
    if not args.db.is_file():
        raise SystemExit(f"no dictionary at {args.db}")
    texts = parts(args.db)
    every = [part for each in texts.values() for part in each]
    wrong = [f"{part.place}: {' '.join(found)}   {text}" for part in every for _, text in part.said if (found := faults(text))]
    if args.check:
        for part in every:
            print(part.place, " / ".join(text for _, text in part.said))
    if wrong:
        raise SystemExit("\n".join([*wrong, f"{len(wrong)} sentences to settle in {READINGS.name}"]))
    if args.check:
        return

    from piper import SynthesisConfig

    OUT.mkdir(parents=True, exist_ok=True)
    piper, speakers = load_voice()
    wav = RAW / "part.wav"
    for part in every:
        mp3 = OUT / part.name
        if mp3.exists() and part.place not in args.again:
            continue
        config = SynthesisConfig(speaker_id=speakers[part.voice], length_scale=SLOWER, noise_scale=0.5, noise_w_scale=0.5)
        rate = piper.config.sample_rate
        sound = b""
        for i, (quiet, text) in enumerate(part.said):
            if i:
                sound += bytes(2 * int(rate * quiet))
            for chunk in piper.synthesize(unicodedata.normalize("NFD", text), config):
                sound += chunk.audio_int16_bytes
        with wave.open(str(wav), "wb") as out:
            out.setnchannels(1)
            out.setsampwidth(2)
            out.setframerate(rate)
            out.writeframes(sound)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", QUIET_CUT + ",loudnorm=I=-18:TP=-2,aresample=22050",
                        "-ac", "1", "-b:a", "48k", "-map_metadata", "-1", mp3], check=True)
        print(part.voice, part.place, flush=True)
    wav.unlink(missing_ok=True)
    kept = {part.name for part in every}
    for old in OUT.glob("*.mp3"):
        if old.name not in kept:
            old.unlink()

    rows = "\n".join(f"\t'{text}': '{' '.join(part.name[:-4] for part in each)}'," for text, each in texts.items())
    MODULE.write_text(f"""// What a computer voice reads at /read and /modern-texts: for each tale and
// each modern text, its sound files in the order of its pages or paragraphs. A
// tale's first file is its page 2, as page 1 is the title. The voice is Piper's
// `ukrainian_tts` (CC0).
//
// Made by data/read_aloud.py; do not edit by hand.

const FILES: Readonly<Record<string, string>> = {{
{rows.rstrip(',')}
}};

/** The sound of each page or paragraph of a text, in order; none for a text the voice does not read. */
export const readAloud = (text: string): string[] =>
	Object.hasOwn(FILES, text) ? FILES[text].split(' ').map((name) => `/audio/read/${{name}}.mp3`) : [];
""", encoding="utf-8")
    print(f"{len(every)} files, {sum((OUT / name).stat().st_size for name in kept) // 1024} kB")


if __name__ == "__main__":
    main()
