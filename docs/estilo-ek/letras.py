"""
Letras a lápis do site: redesenha a Mona Sans com as regras medidas nos desenhos do Eduardo
(regras.json): curvas feitas de retas, quinas de 16 a 40 graus, largura que varia 28%, três em cada
dez pontas soltas e hachura paralela de passo 1,7 vez o contorno.

Uso: python letras.py <mona-sans-latin-wdth-normal.woff2> <pasta de saída>
Precisa de fonttools e brotli. A Mona Sans é OFL e reserva o nome "Mona": as derivadas têm outro.
"""
import math
import random
import sys
from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

VARIATION = 0.28 * math.sqrt(12)
TIP = 1.1
LOOSE = 0.29
HATCH_GAP = 1.7
CORNER = (18, 38)

TEXT = (
    " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_abcdefghijklmnopqrstuvwxyz|~"
    "ÀÁÂÃÇÉÊÍÓÔÕÚÜàáâãçéêíóôõúüñÑªº°·–—‘’“”…→"
)


def direction(a, b):
    return math.atan2(b[1] - a[1], b[0] - a[0])


def turn(a, b):
    return (b - a + math.pi) % (2 * math.pi) - math.pi


def flatten(glyph_set, name):
    """Contornos do glifo como listas de pontos, com a marca de quina viva em cada um."""
    pen = DecomposingRecordingPen(glyph_set)
    glyph_set[name].draw(pen)
    contours, dots = [], []
    for step, args in pen.value:
        if step == "moveTo":
            dots = [args[0]]
        elif step == "lineTo":
            dots.append(args[0])
        elif step == "qCurveTo":
            offs = list(args[:-1])
            end = args[-1]
            if end is None:  # contorno só com pontos de controle
                start = ((offs[-1][0] + offs[0][0]) / 2, (offs[-1][1] + offs[0][1]) / 2)
                dots, end = [start], start
            start = dots[-1]
            for i, off in enumerate(offs):
                last = i == len(offs) - 1
                to = end if last else ((off[0] + offs[i + 1][0]) / 2, (off[1] + offs[i + 1][1]) / 2)
                for k in range(1, 9):
                    t = k / 8
                    dots.append(
                        (
                            (1 - t) ** 2 * start[0] + 2 * t * (1 - t) * off[0] + t * t * to[0],
                            (1 - t) ** 2 * start[1] + 2 * t * (1 - t) * off[1] + t * t * to[1],
                        )
                    )
                start = to
        elif step in ("closePath", "endPath"):
            clean = []
            for dot in dots:
                if not clean or math.dist(dot, clean[-1]) > 0.8:
                    clean.append(dot)
            if len(clean) > 1 and math.dist(clean[0], clean[-1]) <= 0.8:
                clean.pop()
            if len(clean) > 2:
                contours.append(clean)
            dots = []
    return contours


def runs(contour, rng, shortest):
    """Divide o contorno em traços da mão: de quina viva a quina viva, com as curvas em retas."""
    n = len(contour)
    # Pingos, vírgulas e til são pequenos: a reta mais curta encolhe com eles.
    around = sum(math.dist(a, b) for a, b in zip(contour, contour[1:] + contour[:1]))
    shortest = min(shortest, around / 9)
    head = [direction(contour[i], contour[(i + 1) % n]) for i in range(n)]
    bend = [turn(head[i - 1], head[i]) for i in range(n)]
    hard = [i for i in range(n) if abs(bend[i]) > math.radians(28)]
    closed = not hard
    if closed:
        hard = [max(range(n), key=lambda i: contour[i][1] - contour[i][0] * 0.4)]
    out = []
    for index, start in enumerate(hard):
        stop = hard[(index + 1) % len(hard)]
        count = (stop - start) % n or n
        path, total = [contour[start]], 0
        limit = math.radians(rng.uniform(*CORNER))
        for k in range(1, count):
            i = (start + k) % n
            total += bend[i]
            far = math.dist(path[-1], contour[i]) >= shortest
            left = math.dist(contour[i], contour[stop]) >= shortest * 0.7
            if abs(total) >= limit and far and left:
                path.append(contour[i])
                total, limit = 0, math.radians(rng.uniform(*CORNER))
        path.append(contour[stop])
        out.append(path)
    return out, closed


def along(a, b, part):
    return (a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part)


def pushed(end, inner, amount):
    """Leva a ponta para fora (positivo) ou para dentro (negativo) da linha."""
    size = math.dist(end, inner) or 1
    return (end[0] + (end[0] - inner[0]) / size * amount, end[1] + (end[1] - inner[1]) / size * amount)


def stroke(path, width, rng, closed=False, over=(6, 26), step=170):
    """Traço com largura que respira, devolvido como polígono."""
    path = [(x + rng.uniform(-0.3, 0.3) * width, y + rng.uniform(-0.3, 0.3) * width) for x, y in path]
    if closed:
        path[-1] = pushed(path[-1], path[-2], rng.uniform(10, 40))
        path[0] = pushed(path[0], path[1], rng.uniform(-6, 14))
    else:
        for end, inner in ((0, 1), (-1, -2)):
            size = math.dist(path[end], path[inner])
            if rng.random() < LOOSE:
                path[end] = pushed(path[end], path[inner], -min(size * 0.16, rng.uniform(8, 26)))
            else:
                path[end] = pushed(path[end], path[inner], min(size * 0.4, rng.uniform(*over)))
    spine = []
    for a, b in zip(path, path[1:]):
        parts = max(1, round(math.dist(a, b) / step))
        spine += [along(a, b, k / parts) for k in range(parts)]
    spine.append(path[-1])
    left, right = [], []
    for i, dot in enumerate(spine):
        before, after = spine[max(i - 1, 0)], spine[min(i + 1, len(spine) - 1)]
        size = math.dist(before, after) or 1
        tip = TIP if i in (0, len(spine) - 1) else 1
        half = width / 2 * (1 + rng.uniform(-0.5, 0.5) * VARIATION) * tip
        nx, ny = -(after[1] - before[1]) / size * half, (after[0] - before[0]) / size * half
        left.append((dot[0] + nx, dot[1] + ny))
        right.append((dot[0] - nx, dot[1] - ny))
    return left + right[::-1]


def hatch(polygons, angle, gap, width, rng, inset=0.0):
    """Riscos paralelos dentro do glifo, com pontas que param antes ou depois do contorno."""
    cos, sin = math.cos(angle), math.sin(angle)
    turned = [[(x * cos + y * sin, -x * sin + y * cos) for x, y in polygon] for polygon in polygons]
    heights = [y for polygon in turned for _, y in polygon]
    level, out = min(heights) + gap * rng.uniform(0.2, 0.7), []
    while level < max(heights):
        crossings = []
        for polygon in turned:
            for a, b in zip(polygon, polygon[1:] + polygon[:1]):
                if (a[1] > level) != (b[1] > level):
                    x = a[0] + (level - a[1]) / (b[1] - a[1]) * (b[0] - a[0])
                    crossings.append((x, 1 if b[1] > a[1] else -1))
        crossings.sort()
        winding = 0
        for (x, sign), after in zip(crossings, crossings[1:]):
            winding += sign
            if winding == 0:
                continue
            start = x + inset + rng.uniform(-0.2, 0.9) * width
            stop = after[0] - inset - rng.uniform(-0.2, 1.4) * width
            if stop - start < width * 1.6:
                continue
            tilt = rng.uniform(-0.05, 0.05) * gap
            w0, w1 = (width * (1 + rng.uniform(-0.35, 0.35)) / 2 for _ in range(2))
            box = [(start, level - w0), (stop, level + tilt - w1), (stop, level + tilt + w1), (start, level + w0)]
            out.append([(x * cos - y * sin, x * sin + y * cos) for x, y in box])
        level += gap * rng.uniform(0.75, 1.25)
    return out


def area(polygon):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(polygon, polygon[1:] + polygon[:1])) / 2


def put(pen, polygon, clockwise=True):
    """Todos os riscos no mesmo sentido: assim eles se somam onde se cruzam."""
    dots = [(round(x), round(y)) for x, y in polygon]
    dots = [dot for i, dot in enumerate(dots) if dot != dots[i - 1]]
    if len(dots) < 3 or area(dots) == 0:
        return
    if (area(dots) > 0) == clockwise:
        dots.reverse()
    pen.moveTo(dots[0])
    for dot in dots[1:]:
        pen.lineTo(dot)
    pen.closePath()


def wander(rng, size, reach):
    """Desvio que muda devagar com o lugar: os dois lados de uma haste andam juntos, como na mão."""
    grid = {}

    def corner(i, j, axis):
        if (i, j, axis) not in grid:
            grid[i, j, axis] = rng.uniform(-1, 1)
        return grid[i, j, axis]

    def at(x, y):
        u, v = x / size, y / size
        i, j = math.floor(u), math.floor(v)
        a, b = (part * part * (3 - 2 * part) for part in (u - i, v - j))
        return tuple(
            reach
            * (
                (corner(i, j, axis) * (1 - a) + corner(i + 1, j, axis) * a) * (1 - b)
                + (corner(i, j + 1, axis) * (1 - a) + corner(i + 1, j + 1, axis) * a) * b
            )
            for axis in (0, 1)
        )

    return at


def handmade(contours, rng, look):
    """Cada letra sai um pouco torta e fora da linha, e o traço dela não é uma régua."""
    drift = wander(rng, 230, look["wander"])
    tilt = math.radians(rng.uniform(-1, 1) * look["tilt"])
    lift = rng.uniform(-1, 1) * look["lift"]
    cos, sin = math.cos(tilt), math.sin(tilt)
    xs = [x for contour in contours for x, _ in contour]
    middle = (min(xs) + max(xs)) / 2
    out = []
    for contour in contours:
        moved = []
        for x, y in contour:
            dx, dy = drift(x, y)
            x, y = x - middle, y - 300
            moved.append((x * cos - y * sin + middle + dx, x * sin + y * cos + 300 + lift + dy))
        out.append(moved)
    return out


def block(contours, pen, rng, look):
    """Letra de forma: contorno a lápis e hachura por dentro."""
    faceted = []
    for contour in contours:
        parts, closed = runs(contour, rng, look["shortest"])
        faceted.append([dot for part in parts for dot in part[:-1]])
        for part in parts:
            put(pen, stroke(part, look["line"], rng, closed, look["over"]))
    if look.get("hatch"):
        for box in hatch(faceted, look["angle"], look["gap"], look["hatch"], rng, look.get("inset", 0)):
            put(pen, box)


def solid(contours, pen, rng, look):
    """Letra cheia: o contorno em retas, um pouco tremido, sem mudar o desenho."""
    for contour in contours:
        parts, _ = runs(contour, rng, look["shortest"])
        dots = []
        for part in parts:
            for a, b in zip(part, part[1:]):
                pieces = max(1, round(math.dist(a, b) / look["step"]))
                dots += [along(a, b, k / pieces) for k in range(pieces)]
        shake = look["shake"]
        dots = [(x + rng.uniform(-shake, shake), y + rng.uniform(-shake, shake)) for x, y in dots]
        put(pen, dots, clockwise=area(contour) < 0)


def drawing(contours, draw, rng, look):
    pen = TTGlyphPen(None)
    if contours:
        draw(handmade(contours, rng, look), pen, rng, look)
    return pen.glyph()


def glyph_set_twins(font, drawn_from, draw, look, seed):
    """Segundo desenho das letras mais comuns, para uma repetida não sair igual à anterior."""
    names = [font.getBestCmap()[ord(letter)] for letter in look["twins"]]
    return {
        name: drawing(drawn_from[name], draw, random.Random(seed * 7000 + index), look)
        for index, name in enumerate(names)
    }


def add_twins(font, twins):
    order = font.getGlyphOrder()
    for name, shape in twins.items():
        twin = f"{name}.alt"
        order.append(twin)
        font["glyf"].glyphs[twin] = shape
        shape.recalcBounds(font["glyf"])
        shape.flags[0] |= 0x40
        font["hmtx"][twin] = (font["hmtx"][name][0], shape.xMin)
    font.setGlyphOrder(order)
    font["glyf"].glyphOrder = order
    copy_kerning(font["GPOS"].table, set(twins))
    letters = " ".join(sorted(set(font.getBestCmap().values())))
    rules = "".join(
        f"  sub {name} {name}' by {name}.alt;\n  sub {name} @any {name}' by {name}.alt;\n" for name in twins
    )
    addOpenTypeFeaturesFromString(
        font, f"@any = [{letters}];\nfeature calt {{\n{rules}}} calt;\n", tables=["GSUB"]
    )


def copy_kerning(gpos, names):
    """A segunda versão de cada letra usa os mesmos ajustes de espaço da primeira."""
    from copy import deepcopy

    for lookup in gpos.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType != 2:
                continue
            covered = list(table.Coverage.glyphs)
            if table.Format == 2:
                for name in names:
                    twin = f"{name}.alt"
                    if name in covered:
                        table.Coverage.glyphs.append(twin)
                        if name in table.ClassDef1.classDefs:
                            table.ClassDef1.classDefs[twin] = table.ClassDef1.classDefs[name]
                    if name in table.ClassDef2.classDefs:
                        table.ClassDef2.classDefs[twin] = table.ClassDef2.classDefs[name]
            else:
                for pairs in table.PairSet:
                    for record in list(pairs.PairValueRecord):
                        if record.SecondGlyph in names:
                            twin = deepcopy(record)
                            twin.SecondGlyph += ".alt"
                            pairs.PairValueRecord.append(twin)
                    pairs.PairValueCount = len(pairs.PairValueRecord)
                for name in names & set(covered):
                    table.Coverage.glyphs.append(f"{name}.alt")
                    table.PairSet.append(deepcopy(table.PairSet[covered.index(name)]))
                table.PairSetCount = len(table.PairSet)


def build(source, target, name, wght, wdth, draw, look, seed):
    font = instancer.instantiateVariableFont(TTFont(source), {"wght": wght, "wdth": wdth})
    options = Options()
    options.layout_features = ["kern", "mark", "ccmp"]
    options.name_IDs = []
    options.notdef_outline = True
    options.hinting = False
    options.drop_tables += ["prep", "gasp", "STAT", "MVAR", "HVAR", "GDEF"]
    subsetter = Subsetter(options)
    subsetter.populate(text=TEXT)
    subsetter.subset(font)

    glyph_set, glyf = font.getGlyphSet(), font["glyf"]
    drawn, drawn_from = {}, {}
    for index, glyph in enumerate(font.getGlyphOrder()):
        drawn_from[glyph] = contours = flatten(glyph_set, glyph)
        drawn[glyph] = drawing(contours, draw, random.Random(seed * 1000 + index), look)
    for glyph, shape in drawn.items():
        glyf[glyph] = shape
        shape.recalcBounds(glyf)
        if shape.numberOfContours > 0:
            shape.flags[0] |= 0x40  # contornos sobrepostos
        font["hmtx"][glyph] = (font["hmtx"][glyph][0], getattr(shape, "xMin", 0) or 0)

    if look.get("twins"):
        add_twins(font, glyph_set_twins(font, drawn_from, draw, look, seed))

    records = font["name"]
    records.names = []
    for key, value in ((0, "Derived from Mona Sans (OFL 1.1)"), (1, name), (2, "Regular"), (4, name), (6, name.replace(" ", ""))):
        records.setName(value, key, 3, 1, 0x409)
    font.flavor = "woff2"
    font.save(target)
    return Path(target).stat().st_size


COMMON = "aeiourntspdmlc"
LOOKS = {
    "ek-bloco": (
        "EK Bloco",
        700,
        118,
        block,
        dict(line=27, over=(4, 24), shortest=46, hatch=13, gap=27 * HATCH_GAP * 0.86, angle=0.8, inset=4)
        | dict(wander=5, tilt=1.1, lift=6, twins=COMMON),
    ),
    "ek-linha": (
        "EK Linha",
        290,
        108,
        solid,
        dict(shortest=64, step=150, shake=2.6, wander=9, tilt=0.9, lift=5, twins=COMMON),
    ),
    "ek-letra": (
        "EK Letra",
        610,
        106,
        solid,
        dict(shortest=58, step=230, shake=6, wander=13, tilt=1.9, lift=13, twins=COMMON),
    ),
}

if __name__ == "__main__":
    source, out = sys.argv[1], Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for seed, (file, (name, wght, wdth, draw, look)) in enumerate(LOOKS.items(), 1):
        print(file, build(source, out / f"{file}.woff2", name, wght, wdth, draw, look, seed), "bytes")
    # O PDFKit não recorta WOFF2: o currículo usa esta cópia (src/resume/ek-bloco.woff).
    resume = TTFont(out / "ek-bloco.woff2")
    resume.flavor = "woff"
    resume.save(out / "ek-bloco.woff")
