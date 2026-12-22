"""Make the font of the handwritten letters on /alphabet.

Caveat (The Caveat Project Authors, SIL Open Font License 1.1), a plain
everyday hand and the one the logo is written in, cut down to the Ukrainian
letters, the apostrophe and the space, and called Nebokrai Hand because three
of its letters are changed.

Caveat writes в, и, п and т as people do (т like a Latin m), but prints г, д
and Д. Samples of adults' handwriting from the RUKOPYS dataset (2026) have a д
like a g and a г like an s turned round, so those are made of Caveat's own g, s
and D: the same pen, the same weight.

Marck Script came first, whose letters are those of school copybooks; its
looped capitals were too fancy beside how anyone writes a note.

    pip install fonttools brotli
    curl -o Caveat.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/caveat/Caveat%5Bwght%5D.ttf"
    python scripts/handwriting_font.py Caveat.ttf

fontTools and Brotli are not part of this project.
"""

import os
import sys

from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.reverseContourPen import ReverseContourPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

LETTERS = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"
OUT = "src/lib/assets/hand/NebokraiHand.woff2"
NAME = "Nebokrai Hand"
WEIGHT = 500
# Turned round, the s leans back; this much sideways for each unit up makes it lean forward again
LEAN = 0.6


def draw(font, letter, source, mirrored=False):
    """Give `letter` the outline and the width of the Latin `source`."""
    names = font.getBestCmap()
    glyphs = font.getGlyphSet()
    width = font["hmtx"][names[ord(source)]][0]
    outline = DecomposingRecordingPen(glyphs)
    glyphs[names[ord(source)]].draw(outline)
    pen = TTGlyphPen(None)
    if mirrored:
        # A mirrored outline runs the wrong way round, and would be drawn as a hole
        outline.replay(ReverseContourPen(TransformPen(pen, (-1, 0, LEAN, 1, width - 5, 0))))
    else:
        outline.replay(pen)
    glyph = pen.glyph()
    glyph.recalcBounds(font["glyf"])
    font["glyf"][names[ord(letter)]] = glyph
    font["hmtx"][names[ord(letter)]] = (width, glyph.xMin)


def main(path):
    font = instantiateVariableFont(TTFont(path), {"wght": WEIGHT})
    draw(font, "д", "g")
    draw(font, "Д", "D")
    draw(font, "г", "s", mirrored=True)
    options = subset.Options()
    # Nor the kerning, which was made for the г and д that were there, nor the
    # alternates that make each letter a little different every time
    options.layout_features = ["ccmp", "mark"]
    options.name_IDs = ["*"]  # the copyright and licence lines among them
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(text=LETTERS + LETTERS.upper() + "'’ ")
    subsetter.subset(font)
    missing = [ch for ch in LETTERS + LETTERS.upper() if ord(ch) not in font.getBestCmap()]
    assert not missing, missing
    names = {1: NAME, 3: f"{NAME}: from Caveat", 4: NAME, 6: "NebokraiHand-Regular", 16: NAME}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID]
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{OUT}: {os.path.getsize(OUT)} bytes")


if __name__ == "__main__":
    main(sys.argv[1])
