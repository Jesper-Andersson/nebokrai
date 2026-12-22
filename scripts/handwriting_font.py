"""Draw the font of the handwritten letters on /alphabet.

The shapes are those Ukrainian schools teach and copybooks print, written with
a pen of one width, and joined where a pen joins them. They are drawn for
Nebokrai, each letter as the line the pen follows. On 2026-12-22 no free font
was found that has them: Marck Script and Russkopis are calligraphy ("too
fancy", said the owner of the first), Caveat and Bad Script print some of the
letters ("too simple").

    apt install fontforge-nox        (FontForge brings its own Python module)
    fontforge -lang=py -script scripts/handwriting_font.py
"""

import math
import os

import fontforge

OUT = "src/lib/assets/hand/NebokraiHand.woff2"
PEN = 52  # thinner, and the words under the letters are hard to make out
SLANT = 0.42  # sideways for each unit up: about 23 degrees
WIDER = 1.14
BACK = 80  # all of it this far to the left, or the slant puts a letter right of the middle of its tile

# The lines are given upright, in units of a thousandth of the font size; the
# slant comes after. The baseline is 0, a small letter 350 high, a capital 740,
# and a tail goes 330 below. A small letter begins at 0, where the one before
# it ended.


def stem(x, top=350):
    """Down, round the foot, and up to where the next letter begins."""
    return [(x, top), (x, top * 0.6), (x, 110), (x + 14, 28), (x + 55, 0), (x + 100, 45), (x + 140, 200)]


def foot(x, to):
    """Down, round the foot, and up to the top of the next stem."""
    return [
        (x, 350), (x, 210), (x, 110), (x + 14, 28), (x + 55, 0), (x + (to - x) * 0.62, 75), (to - 22, 220), (to, 350)
    ]


def arch(x, to):
    """Up out of a stem's foot, over, and down as a stem."""
    return [(x, 0), (x + 22, 140), (x + 70, 290), (to - 45, 350), (to - 6, 315), (to, 235)] + stem(to)[2:]


def hook(x):
    """The little hook a letter like л begins with, on the baseline."""
    return [(x - 15, 45), (x + 12, 0), (x + 50, 25)]


def oval(cx, rx=88, cy=175, ry=175):
    turns = [math.pi * (0.3 + i / 6) for i in range(12)]
    points = [(cx + rx * math.cos(a), cy + ry * math.sin(a)) for a in turns]
    return points + points[:1]


def tail(x):
    """Down below the line, round, and up through itself: у, д."""
    return [
        (x, 350), (x, 100), (x, -150), (x - 18, -290), (x - 62, -330), (x - 100, -280), (x - 80, -180), (x, -50),
        (x + 105, 200)
    ]


def little_tail(x):
    """The loop under ц and щ."""
    return [(x, 40), (x, -60), (x - 14, -120), (x - 42, -130), (x - 52, -90), (x - 15, -15), (x + 75, 160)]


def dot(x, y):
    return [(x, y)]


def breve(x, y):
    return [(x - 55, y + 45), (x - 25, y + 5), (x + 20, y + 5), (x + 60, y + 50)]


def leg(x):
    """A capital's stem with its foot turned to the left."""
    return [(x, 740), (x, 450), (x, 200), (x - 18, 60), (x - 70, 0), (x - 130, 20), (x - 150, 85)]


def tall(x):
    """A capital's stem with its foot turned to the right."""
    return [(x, 740), (x, 440), (x, 110), (x + 14, 28), (x + 55, 0), (x + 105, 40), (x + 150, 150)]


# Each letter's width and the lines it is drawn with
GLYPHS = {
    'а': (325, [oval(95), stem(185)]),
    'б': (265, [oval(98), [(10, 170), (8, 350), (40, 520), (100, 625), (170, 645), (225, 640), (262, 690)]]),
    'в': (275, [
        [(12, 170), (75, 330), (135, 540), (140, 680), (100, 735), (55, 690), (25, 520), (12, 300), (14, 110), (45, 15), (100, 0), (160, 50), (185, 150), (165, 245)],
        [(165, 245), (205, 205), (260, 230)],
    ]),
    'г': (235, [
        [(0, 235), (28, 315), (75, 350), (112, 318), (108, 235), (88, 130), (92, 35), (130, 0), (180, 50), (222, 200)],
    ]),
    'ґ': (250, [
        [(-10, 50), (15, 2), (55, 25), (80, 150), (98, 280), (135, 345), (185, 335), (222, 355), (235, 430)],
    ]),
    'д': (290, [oval(95), tail(185)]),
    'е': (240, [
        [(8, 150), (80, 170), (150, 235), (158, 305), (115, 350), (55, 325), (12, 230), (8, 110), (45, 20), (105, 0), (170, 45), (225, 180)],
    ]),
    'є': (235, [
        [(158, 280), (120, 345), (60, 330), (14, 230), (10, 110), (50, 15), (110, 0), (170, 45), (205, 130)],
        [(12, 180), (60, 192), (120, 185)],
    ]),
    'ж': (440, [
        [(0, 275), (35, 345), (85, 325), (112, 230), (108, 110), (75, 15), (25, 0), (-12, 55)],
        [(178, 350), (178, 0)],
        [(352, 280), (318, 345), (265, 325), (238, 230), (240, 110), (275, 12), (325, 0), (375, 50), (410, 180)],
        [(112, 185), (238, 185)],
    ]),
    'з': (260, [
        [(5, 280), (45, 345), (105, 330), (118, 250), (85, 190), (45, 178)],
        [(45, 178), (105, 165), (140, 90), (138, -60), (115, -220), (70, -320), (20, -310), (8, -230), (60, -120), (145, -20), (235, 180)],
    ]),
    'и': (330, [foot(0, 190), stem(190)]),
    'і': (140, [stem(0), dot(5, 500)]),
    'ї': (160, [stem(0), dot(-55, 500), dot(55, 500)]),
    'й': (330, [foot(0, 190), stem(190), breve(95, 440)]),
    'к': (275, [
        [(0, 350), (0, 0)],
        [(165, 310), (135, 345), (85, 280), (45, 205), (0, 165)],
        [(0, 165), (60, 185), (95, 130), (112, 40), (150, 0), (195, 35), (240, 190)],
    ]),
    'л': (285, [hook(-5)+[(95, 170), (145, 350)], stem(145)]),
    'м': (405, [
        hook(-5)+[(80, 170), (120, 350)],
        [(120, 350), (125, 0)],
        [(125, 0), (195, 160), (265, 350)],
        stem(265),
    ]),
    'н': (315, [[(0, 350), (0, 0)], [(0, 150), (55, 185), (120, 185), (175, 180)], stem(175)]),
    'о': (245, [oval(95)]),
    'п': (320, [[(0, 350), (0, 0)], arch(0, 180)]),
    'р': (320, [[(0, 350), (0, -330)], arch(0, 180)]),
    'с': (240, [
        [(158, 280), (120, 345), (60, 330), (14, 230), (10, 110), (50, 15), (110, 0), (170, 45), (220, 180)],
    ]),
    'т': (480, [[(0, 350), (0, 0)], arch(0, 165)[:7]+[(165, 0)], arch(165, 335)]),
    'у': (290, [foot(0, 185), tail(185)]),
    'ф': (385, [
        oval(90, 86),
        [(180, 390), (180, -330)],
        [(180, 60), (195, 220), (235, 320), (290, 350), (340, 290), (352, 175), (325, 50), (265, 0), (210, 20), (180, 60)],
    ]),
    'х': (280, [
        [(0, 275), (35, 345), (85, 325), (115, 230), (110, 110), (75, 15), (25, 0), (-12, 55)],
        [(232, 280), (198, 345), (148, 325), (116, 230), (120, 110), (152, 12), (200, 0), (248, 50), (275, 170)],
    ]),
    'ц': (290, [foot(0, 190), [(190, 350), (190, 210), (190, 40)], little_tail(190)]),
    'ч': (310, [[(0, 350), (-4, 260), (15, 185), (65, 165), (120, 215), (170, 350)], stem(170)]),
    'ш': (510, [foot(0, 185), foot(185, 370), stem(370)]),
    'щ': (470, [foot(0, 185), foot(185, 370), [(370, 350), (370, 210), (370, 40)], little_tail(370)]),
    'ь': (215, [
        [(0, 350), (0, 210), (0, 90), (25, 10), (80, 0), (135, 60), (135, 155), (80, 205), (20, 170), (0, 110)],
    ]),
    'ю': (400, [[(0, 350), (0, 0)], [(0, 175), (60, 190), (115, 180)], oval(205)]),
    'я': (330, [
        hook(-5)+[(90, 110), (130, 170)],
        [(190, 335), (130, 350), (75, 315), (62, 240), (95, 180), (190, 170)],
        stem(190),
    ]),

    'А': (520, [
        hook(0) + [(120, 170), (235, 470), (340, 740)],
        tall(340),
        [(110, 215), (80, 270), (130, 300), (230, 270), (400, 290)],
    ]),
    'Б': (470, [
        leg(170),
        [(40, 610), (50, 700), (120, 738), (260, 740), (420, 745)],
        [(170, 390), (250, 440), (330, 400), (355, 270), (330, 110), (250, 15), (150, 0), (70, 20)],
    ]),
    'В': (470, [
        leg(170),
        [(20, 560), (40, 680), (130, 745), (260, 745), (325, 660), (300, 520), (230, 430), (170, 410)],
        [(170, 410), (270, 420), (345, 330), (345, 160), (280, 30), (190, 0), (110, 10)],
    ]),
    'Г': (440, [leg(190), [(40, 600), (55, 700), (130, 738), (280, 738), (440, 745)]]),
    'Ґ': (440, [leg(190), [(190, 740), (260, 765), (340, 735), (400, 740), (435, 800)]]),
    'Д': (500, [
        [(170, 730), (170, 400), (150, 130), (100, 10), (45, 15), (40, 75), (100, 85), (190, 20), (280, 0), (390, 90), (440, 300), (425, 540), (330, 700), (190, 745), (80, 700), (45, 600)],
    ]),
    'Е': (420, [
        [(330, 630), (285, 725), (195, 745), (110, 690), (100, 560), (150, 460), (235, 425)],
        [(235, 425), (110, 400), (35, 270), (45, 100), (130, 5), (240, 10), (330, 90), (370, 190)],
    ]),
    'Є': (430, [
        [(370, 610), (330, 710), (240, 745), (130, 680), (50, 500), (30, 290), (70, 100), (170, 0), (280, 25), (360, 130)],
        [(35, 380), (130, 400), (260, 385)],
    ]),
    'Ж': (800, [
        [(20, 600), (60, 720), (140, 735), (215, 630), (235, 420), (210, 180), (140, 30), (50, 0), (-15, 60)],
        [(385, 740), (385, 0)],
        [(760, 640), (710, 740), (620, 720), (550, 610), (525, 420), (550, 180), (610, 25), (695, 0), (770, 60), (810, 160)],
        [(235, 385), (525, 385)],
    ]),
    'З': (400, [
        [(50, 620), (100, 720), (200, 745), (290, 670), (280, 520), (200, 420), (120, 400)],
        [(120, 400), (240, 390), (320, 280), (310, 110), (220, 10), (110, 0), (20, 60), (0, 150)],
    ]),
    'И': (530, [
        [(-20, 590), (10, 700), (65, 740), (100, 680), (100, 400), (100, 120), (125, 20), (185, 0), (265, 90), (325, 330), (350, 740)],
        tall(350),
    ]),
    'І': (330, [leg(190), [(50, 600), (110, 650), (190, 740)]]),
    'Ї': (330, [leg(190), [(50, 600), (110, 650), (190, 740)], dot(110, 880), dot(235, 880)]),
    'Й': (530, [
        [(-20, 590), (10, 700), (65, 740), (100, 680), (100, 400), (100, 120), (125, 20), (185, 0), (265, 90), (325, 330), (350, 740)],
        tall(350),
        breve(225, 840),
    ]),
    'К': (490, [
        leg(170),
        [(30, 590), (60, 700), (170, 740)],
        [(400, 690), (360, 740), (300, 660), (240, 470), (170, 380)],
        [(170, 380), (255, 400), (305, 280), (330, 90), (385, 0), (440, 40), (490, 150)],
    ]),
    'Л': (490, [hook(0) + [(130, 200), (240, 500), (315, 740)], tall(315)]),
    'М': (690, [
        hook(0) + [(110, 200), (190, 500), (240, 740)],
        [(240, 740), (255, 0)],
        [(255, 0), (400, 400), (510, 740)],
        tall(510),
    ]),
    'Н': (580, [
        leg(170),
        [(30, 590), (60, 700), (170, 740)],
        [(170, 360), (240, 410), (330, 370), (400, 375)],
        tall(400),
    ]),
    'О': (460, [oval(210, 200, 370, 372)]),
    'П': (590, [leg(170), tall(400), [(30, 600), (45, 700), (120, 738), (300, 738), (520, 745)]]),
    'Р': (450, [
        leg(180),
        [(20, 560), (40, 680), (150, 745), (300, 740), (375, 630), (360, 470), (280, 370), (180, 370)],
    ]),
    'С': (430, [
        [(370, 610), (330, 710), (240, 745), (130, 680), (50, 500), (30, 290), (70, 100), (170, 0), (280, 25), (360, 130)],
    ]),
    'Т': (760, [
        leg(170),
        [(370, 738), (370, 0)],
        tall(570),
        [(30, 600), (45, 700), (120, 738), (400, 738), (700, 745)],
    ]),
    'У': (440, [
        [(-10, 590), (20, 700), (75, 740), (105, 670), (100, 500), (130, 390), (200, 370), (285, 470), (350, 740)],
        [(350, 740), (350, 440), (335, 180), (280, 40), (190, 0), (100, 40), (75, 110)],
    ]),
    'Ф': (600, [
        leg(290),
        oval(155, 120, 540, 165),
        [(290, 420), (310, 590), (375, 690), (450, 700), (520, 630), (530, 510), (470, 400), (370, 385), (290, 430)],
    ]),
    'Х': (500, [
        [(20, 600), (60, 720), (140, 735), (210, 640), (235, 400), (205, 150), (140, 20), (50, 0), (-15, 60)],
        [(450, 650), (400, 740), (320, 720), (260, 620), (235, 400), (265, 150), (330, 20), (410, 0), (470, 60), (505, 160)],
    ]),
    'Ц': (500, [
        [(-20, 590), (10, 700), (65, 740), (100, 680), (100, 400), (100, 120), (125, 20), (185, 0), (265, 90), (325, 330), (350, 740)],
        [(350, 740), (350, 300), (350, 40)],
        little_tail(350),
    ]),
    'Ч': (500, [
        [(-10, 590), (20, 700), (75, 740), (105, 670), (100, 500), (130, 390), (200, 370), (285, 470), (340, 740)],
        tall(340),
    ]),
    'Ш': (760, [
        [(-20, 590), (10, 700), (65, 740), (100, 680), (100, 400), (100, 120), (125, 20), (180, 0), (250, 90), (310, 330), (335, 740)],
        [(335, 740), (335, 400), (335, 120), (360, 20), (410, 0), (485, 90), (545, 330), (570, 740)],
        tall(570),
    ]),
    'Щ': (730, [
        [(-20, 590), (10, 700), (65, 740), (100, 680), (100, 400), (100, 120), (125, 20), (180, 0), (250, 90), (310, 330), (335, 740)],
        [(335, 740), (335, 400), (335, 120), (360, 20), (410, 0), (485, 90), (545, 330), (570, 740)],
        [(570, 740), (570, 300), (570, 40)],
        little_tail(570),
    ]),
    'Ю': (650, [
        leg(170),
        [(30, 590), (60, 700), (170, 740)],
        [(170, 370), (230, 400), (290, 370)],
        oval(445, 165, 370, 372),
    ]),
    'Я': (520, [
        hook(0) + [(120, 130), (200, 300), (255, 385)],
        [(370, 740), (230, 745), (140, 680), (125, 530), (190, 410), (300, 385), (370, 390)],
        tall(370),
    ]),
    "’": (130, [[(50, 740), (60, 680), (20, 600)]]),
    "'": (130, [[(50, 740), (60, 680), (20, 600)]]),
}


def handle(before, at, after):
    """The control point beside `at` on the way to `after`: a centripetal Catmull-Rom curve, which does not overshoot."""
    a = max(1e-3, math.dist(before, at) ** 0.5)
    b = max(1e-3, math.dist(at, after) ** 0.5)
    return tuple(
        (a * a * after[k] - b * b * before[k] + (2 * a * a + 3 * a * b + b * b) * at[k]) / (3 * a * (a + b))
        for k in (0, 1))


def middle(p, q):
    return ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)


def follow(pen, points):
    """One line of the pen, smooth through every point."""
    pen.moveTo(points[0])
    if len(points) == 2:
        pen.lineTo(points[1])
        pen.endPath()
        return
    ring = points[0] == points[-1]
    for i in range(len(points) - 1):
        at, to = points[i], points[i + 1]
        before = points[i - 1] if i else points[-2] if ring else None
        after = points[i + 2] if i + 2 < len(points) else points[1] if ring else None
        leaving = handle(before, at, to) if before else None
        arriving = handle(after, to, at) if after else None
        pen.curveTo(leaving or middle(at, arriving), arriving or middle(to, leaving), to)
    pen.endPath()


def blot(pen, x, y, r):
    """A dot, larger than the pen's own, or it is lost at the size of a tile."""
    k = 0.5523 * r
    pen.moveTo((x + r, y))
    pen.curveTo((x + r, y - k), (x + k, y - r), (x, y - r))
    pen.curveTo((x - k, y - r), (x - r, y - k), (x - r, y))
    pen.curveTo((x - r, y + k), (x - k, y + r), (x, y + r))
    pen.curveTo((x + k, y + r), (x + r, y + k), (x + r, y))
    pen.closePath()


def main():
    font = fontforge.font()
    font.encoding = "UnicodeFull"
    font.em = 1000
    font.familyname = font.fullname = "Nebokrai Hand"
    font.fontname = "NebokraiHand-Regular"
    font.copyright = "Drawn for Nebokrai, nebokrai.app"
    for letter, (width, lines) in GLYPHS.items():
        glyph = font.createChar(ord(letter))
        room = 20 if letter.isupper() else 0  # a small letter begins where the last one ended
        slanted = [[(x * WIDER + SLANT * y + room - BACK, y) for x, y in line] for line in lines]
        pen = glyph.glyphPen()
        for line in slanted:
            if len(line) > 1:
                follow(pen, line)
        pen = None
        glyph.stroke("circular", PEN, "round", "round")
        pen = glyph.glyphPen(replace=False)
        for line in slanted:
            if len(line) == 1:
                blot(pen, *line[0], PEN * 0.72)
        pen = None
        glyph.removeOverlap()
        glyph.simplify(1.5)
        glyph.round()
        glyph.correctDirection()
        glyph.width = round(width * WIDER) + room
    font.createChar(32).width = 260
    font.createChar(0x2009).width = 140  # between a capital and its small letter (letters.ts)
    # Room for the breve on Й above and the tail of у below, whatever measure a browser reads
    for name in ("hhea_ascent", "os2_typoascent", "os2_winascent"):
        setattr(font, name + "_add", False)
        setattr(font, name, 950)
    for name in ("hhea_descent", "os2_typodescent", "os2_windescent"):
        setattr(font, name + "_add", False)
        setattr(font, name, 350 if name == "os2_windescent" else -350)
    font.hhea_linegap = font.os2_typolinegap = 0
    font.generate(OUT)
    print(f"{OUT}: {os.path.getsize(OUT)} bytes")


main()
