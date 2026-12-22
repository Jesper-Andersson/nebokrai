"""Make the font of the handwritten letters on /alphabet.

Marck Script (Denis Masharov and Marck Fogel, SIL Open Font License 1.1) cut
down to the Ukrainian letters, the apostrophe and the space: 84 KB to 8.
Its licence reserves the name for the unchanged font, so the cut one is called
Nebokrai Hand.

Of the free fonts with all 33 letters it is the one whose letters are those of
Ukrainian school copybooks: т like a Latin m, д like g, г a short bend,
ґ like r. Bad Script and Caveat print the т or the д, Great Vibes and
Russkopis are calligraphy, with hairlines that vanish at the size of a tile.

    pip install fonttools brotli
    curl -O https://raw.githubusercontent.com/google/fonts/main/ofl/marckscript/MarckScript-Regular.ttf
    python scripts/handwriting_font.py MarckScript-Regular.ttf

fontTools and Brotli are not part of this project.
"""

import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

LETTERS = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
OUT = "src/lib/assets/hand/NebokraiHand.woff2"
NAME = "Nebokrai Hand"


def main(path):
    font = TTFont(path)
    options = subset.Options()
    options.name_IDs = ["*"]  # the copyright and licence lines among them
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=LETTERS + LETTERS.upper() + "'’ ")
    subsetter.subset(font)
    missing = [ch for ch in LETTERS + LETTERS.upper() if ord(ch) not in font.getBestCmap()]
    assert not missing, missing
    names = {1: NAME, 3: f"{NAME}: from Marck Script 1.002", 4: NAME, 6: "NebokraiHand-Regular"}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID]
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{OUT}: {os.path.getsize(OUT)} bytes")


if __name__ == "__main__":
    main(sys.argv[1])
