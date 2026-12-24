#!/usr/bin/env python3
"""Have a computer voice read the dialogues and replies, and the phrases and numbers nobody has recorded.

Usage:
    python3 -m venv voice && voice/bin/pip install piper-tts==1.9.2
    voice/bin/python data/spoken_lines.py nebokrai.db [--again TEXT ...]
    voice/bin/python data/spoken_lines.py --listening [--again TEXT ...]

A browser reads Ukrainian aloud only where the computer has a Ukrainian voice,
and many have none: there, no line of a dialogue could be heard. This script

1. asks Node for the lines (src/lib/dialogues.ts, moving.ts, phrases.ts and
   numbers/sets.ts) and the dictionary for the phrases and numbers a person has
   recorded, which are left alone,
2. has Piper (https://github.com/OHF-Voice/piper1-gpl) read each of the others
   into static/audio/spoken/, made equally loud with ffmpeg,
3. writes src/lib/spoken.ts, which says which file reads which text, and
   src/lib/numbers/spoken.ts for the numbers: they are three times as many, and
   only the pages at /numbers load their list.

With --listening it reads the sentences of "Listen and fill in" instead
(src/lib/listen/sentences.ts, made by listening_sentences.py, which also names
the files and shares them between the two voices) into static/audio/listening/, and
touches nothing else. They have a directory of their own because no page keeps
them for use without a connection, as the lines of the dialogues are kept.

A file is named after its voice and text, so a line that is reworded gets a new
file and its old one is deleted. The voice says a line a little differently each
time: a line that came out badly is read afresh with --again and its text.

The voice is `ukrainian_tts` from https://huggingface.co/rhasspy/piper-voices
(its model card: trained on recordings given as CC0), fetched into data/raw/voice/.
Two others were compared on 2026-12-22. It was chosen because it takes the stress
marks from the text as they stand. The larger Ukrainian voices get their stress
from eSpeak, which passes over our marks and put 94 of 236 words' stress on
another syllable. Voices taken from people who had not agreed to it were not
considered.

Needs Node, ffmpeg and piper-tts; the site needs none of them.
"""
import argparse
import hashlib
import json
import sqlite3
import subprocess
import unicodedata
import urllib.request
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "voice"
OUT = ROOT / "static" / "audio" / "spoken"
MODULE = ROOT / "src" / "lib" / "spoken.ts"
LISTENING = ROOT / "static" / "audio" / "listening"
NUMBERS_MODULE = ROOT / "src" / "lib" / "numbers" / "spoken.ts"
MODEL = "uk_UA-ukrainian_tts-medium.onnx"
SOURCE = "https://huggingface.co/rhasspy/piper-voices/resolve/main/uk/uk_UA/ukrainian_tts/medium/"

# The learner's lines are a man's and the other speaker's a woman's, so that the
# two are told apart by ear. Marta and Grandma are both the other speaker.
LEARNER, OTHER = "mykyta", "tetiana"
# The numbers are asked by ear, so they have the voice that speech recognition
# misheard least: 8 of 162 words, against 14 for the other (2026-12-22)
NUMBERS = "mykyta"
# A phrase only a man says
HIS = {"я украї́нець"}
# A little slower than the voice's own pace, for learners: a guess, not measured
SLOWER = 1.1
# A few lines began with up to 0.7 seconds of nothing, as if the button were slow
QUIET_CUT = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05"

LINES = """
import { DIALOGUES } from './src/lib/dialogues.ts';
import { REPLIES } from './src/lib/moving.ts';
import { NUMBER_SETS } from './src/lib/numbers/sets.ts';
import { PHRASES } from './src/lib/phrases.ts';
const replies = Object.values(REPLIES).flat().flatMap((each) => [
	{ ...each.question, mine: true }, ...each.replies.map((reply) => ({ ...reply, mine: false }))]);
console.log(JSON.stringify({
	lines: [...Object.values(DIALOGUES).flat(), ...replies],
	phrases: Object.values(PHRASES).flat(),
	numbers: Object.values(NUMBER_SETS).flatMap(({ parts, pool }) => [...parts.flatMap(({ items }) => items), ...pool])
}));
"""


def wanted(db: Path) -> tuple[dict[str, str], dict[str, str]]:
    """Each text to be read, and by whom: of the dialogues and phrases, and of the numbers."""
    found = json.loads(subprocess.run(
        ["node", "--input-type=module", "-e", LINES], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    texts: dict[str, str] = {}
    for line in found["lines"]:
        voice = LEARNER if line["mine"] else OTHER
        if texts.setdefault(line["text"], voice) != voice:
            raise SystemExit(f"said by both speakers, and one file cannot be both: {line['text']}")
    connection = sqlite3.connect(db)

    def recorded(word: str) -> bool:
        return bool(connection.execute("SELECT 1 FROM entries WHERE word = ? AND audio_url > ''", (word,)).fetchone())

    for phrase in found["phrases"]:
        if not recorded(phrase["word"]):
            texts.setdefault(phrase["text"], LEARNER if phrase["text"] in HIS else OTHER)
    numbers = {line["text"]: NUMBERS for line in found["numbers"] if not recorded(line["word"])}
    return texts, numbers


def spoken_text(text: str) -> str:
    """As the voice wants it: small letters, the plain apostrophe, and an end to the sentence."""
    text = text.replace("…", "").replace("’", "'").strip().lower()
    # Beginning a line, "сто" lost its first sound: speech recognition heard 20
    # for 120 every time, and 120 every time once a comma stood before it
    if text.startswith("сто") or text == "п'я\u0301те":
        text = ", " + text
    return unicodedata.normalize("NFD", text if text[-1] in ".?!" else text + ".")


def name_of(text: str, voice: str) -> str:
    return hashlib.sha256(f"{voice} {text}".encode()).hexdigest()[:12] + ".mp3"


def rows(texts: dict[str, str]) -> str:
    return ",\n".join(f"\t{json.dumps(text, ensure_ascii=False)}: '/audio/spoken/{name_of(text, voice)}'"
                      for text, voice in texts.items())


def load_voice():
    """The voice, fetched the first time, and the number of each of its speakers."""
    from piper import PiperVoice

    RAW.mkdir(parents=True, exist_ok=True)
    for name in (MODEL, MODEL + ".json"):
        if not (RAW / name).exists():
            part = RAW / (name + ".part")
            urllib.request.urlretrieve(SOURCE + name, part)
            part.rename(RAW / name)
    return PiperVoice.load(RAW / MODEL), json.loads((RAW / (MODEL + ".json")).read_text())["speaker_id_map"]


def read_aloud(jobs: list[tuple[str, str]], into: Path, again: list[str]) -> int:
    """Has each text read by its voice into a file of `into`, and deletes the files of no text. Returns their size."""
    from piper import SynthesisConfig

    into.mkdir(parents=True, exist_ok=True)
    piper, speakers = load_voice()

    kept = {name_of(text, voice) for text, voice in jobs}
    wav = RAW / "line.wav"
    for text, voice in jobs:
        mp3 = into / name_of(text, voice)
        if mp3.exists() and text not in again:
            continue
        with wave.open(str(wav), "wb") as out:
            piper.synthesize_wav(spoken_text(text), out, syn_config=SynthesisConfig(
                speaker_id=speakers[voice], length_scale=SLOWER, noise_scale=0.5, noise_w_scale=0.5))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", QUIET_CUT + ",loudnorm=I=-18:TP=-2,aresample=22050",
                        "-ac", "1", "-b:a", "48k", "-map_metadata", "-1", mp3], check=True)
        print(voice, text)
    wav.unlink(missing_ok=True)
    for old in into.glob("*.mp3"):
        if old.name not in kept:
            old.unlink()
    return sum((into / name).stat().st_size for name in kept)


def listening_jobs() -> list[tuple[str, str]]:
    """The sentences of "Listen and fill in", each with the voice its file is named after."""
    sentences = json.loads(subprocess.run(
        ["node", "--input-type=module", "-e",
         "import { LISTENING_SENTENCES } from './src/lib/listen/sentences.ts'; console.log(JSON.stringify(LISTENING_SENTENCES))"],
        cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    return [(one["uk"], next(voice for voice in (LEARNER, OTHER) if name_of(one["uk"], voice) == one["sound"])) for one in sentences]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("db", type=Path, nargs="?", help="not needed with --listening")
    parser.add_argument("--listening", action="store_true", help='read the sentences of "Listen and fill in", and nothing else')
    parser.add_argument("--again", nargs="*", default=[], metavar="TEXT", help="read these afresh")
    args = parser.parse_args()
    if args.listening:
        jobs = listening_jobs()
        print(f"{len(jobs)} sentences, {read_aloud(jobs, LISTENING, args.again) // 1024} kB")
        return
    if not args.db or not args.db.is_file():
        raise SystemExit(f"no dictionary at {args.db}")

    texts, numbers = wanted(args.db)
    # The two lists may hold one text in two voices
    size = read_aloud([*texts.items(), *numbers.items()], OUT, args.again)

    MODULE.write_text(f"""// What a computer voice reads, by the text as it is shown, stress marks and
// all: the lines of the dialogues, the replies on the way to Ukraine (moving.ts),
// and the first phrases that no person has recorded. The voice is Piper's `ukrainian_tts` (CC0).
//
// Made by data/spoken_lines.py; do not edit by hand.

export const SPOKEN: Readonly<Record<string, string>> = {{
{rows(texts)}
}};
""", encoding="utf-8")
    NUMBERS_MODULE.write_text(f"""// The numbers, dates, times and prices that no person has recorded, read by the
// computer voice of ../spoken.ts: by the text as it is shown.
//
// Made by data/spoken_lines.py; do not edit by hand.

export const NUMBERS_SPOKEN: Readonly<Record<string, string>> = {{
{rows(numbers)}
}};
""", encoding="utf-8")
    print(f"{len(texts)} lines and {len(numbers)} numbers, {size // 1024} kB")


if __name__ == "__main__":
    main()
