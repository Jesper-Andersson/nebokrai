"""Leave out of a web font what the site never asks it for.

Fixel comes with alternate letters, fractions, superiors and old-style
figures, which a page gets only by asking (`font-feature-settings`,
`font-variant`), and no page does. They were a quarter of each file, and a
visitor fetches three of the files before the page is in its own letters.

Every character stays: only glyphs that no character leads to are dropped.
Kept with them are the kerning, the stressed vowels (`ccmp`, put in by
add_stress_mark.py), the ligatures, and the tabular figures (`tnum`) that the
counters ask for with `font-variant-numeric: tabular-nums`. The hints stay
too: Windows uses them.

A new use of another feature needs it added to KEEP and the files built again,
from https://github.com/MacPaw/fixel, first with add_stress_mark.py:

    pip install fonttools brotli
    python scripts/trim_fonts.py src/lib/assets/fixel/*.woff2

Not for Zakon: the Ministry gives it for free use, and says nothing of
changing it. fontTools and Brotli are not part of this project.
"""

import glob
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

KEEP = ["ccmp", "locl", "liga", "clig", "rlig", "calt", "tnum", "kern", "mark", "mkmk"]


def trim(path):
    font = TTFont(path)
    characters = set(font.getBestCmap())
    options = subset.Options()
    options.layout_features = KEEP
    options.name_IDs = ["*"]  # the copyright and licence lines among them
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=characters)
    subsetter.subset(font)
    assert set(font.getBestCmap()) == characters
    before = os.path.getsize(path)
    font.flavor = "woff2"
    font.save(path)
    print(f"{path}: {before} -> {os.path.getsize(path)} bytes")


if __name__ == "__main__":
    for argument in sys.argv[1:]:
        for path in sorted(glob.glob(argument)):
            trim(path)
