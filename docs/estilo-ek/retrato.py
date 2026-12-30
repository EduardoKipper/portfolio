"""
Prepara o retrato da capa a partir do desenho a grafite (quadro quadrado de 1080, exportado em 2x).
O desenho fica como está; só o corte reto do moletom, embaixo, vira riscos soltos, e o branco em
volta da figura sai, para ela ficar sobre o recorte de papel da capa.

Uso: python retrato.py <quadro.png> <pasta de saída>
Grava retrato.avif (o do site, com fundo transparente) e retrato.png (sem perda e com fundo branco,
para a imagem de compartilhamento).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SCALE = 2
source, out = Image.open(sys.argv[1]).convert("RGB"), Path(sys.argv[2])
size = source.width
rng = np.random.default_rng(2020)


def smooth(count, step):
    """Sorteio que muda devagar: riscos vizinhos param perto uns dos outros."""
    knots = rng.random(count // step + 3)
    at = np.arange(count) / step
    low = at.astype(int)
    part = at - low
    part = part * part * (3 - 2 * part)
    return knots[low] * (1 - part) + knots[low + 1] * part


# Máscara feita de riscos na direção da hachura do moletom, cada um com o seu fim.
mask = Image.new("L", source.size, 0)
draw = ImageDraw.Draw(mask)
draw.rectangle([0, 0, size, 900 * SCALE], fill=255)
slope = 1 / np.tan(np.radians(58))
gap = 3.1 * SCALE
count = int(size * (1 + slope) / gap) + 40
wave = smooth(count, 26) * 46 + smooth(count, 7) * 40 + rng.random(count) ** 2 * 46
top = 860 * SCALE
for index in range(count):
    x = -20 * SCALE + index * gap
    at = lambda y: x - slope * (y - size * 0.5)
    foot = (1078 - wave[index]) * SCALE
    # Nas beiras o desenho acaba antes, para não encostar nos lados do quadro.
    side = min(at(foot), size - at(foot)) / SCALE
    if side < 150:
        foot -= (150 - max(side, -40)) * 0.62 * SCALE
    if foot > top:
        width = int(round(gap * rng.uniform(0.95, 1.35)))
        draw.line([(at(top), top), (at(foot), foot)], fill=255, width=width)

pixels = np.asarray(source).astype(np.float32)
keep = np.asarray(mask).astype(np.float32) / 255
# Os cordões são cordas, e não hachura: descem inteiros até o fim do desenho.
rows, cols = np.mgrid[0:size, 0:size] / SCALE
dark = pixels.max(axis=2) < 78
for left, right, end in ((392, 440, 1052), (545, 600, 1066)):
    keep[(cols > left) & (cols < right) & (rows > 900) & (rows < end) & dark] = 1

keep = keep[..., None]
drawn = Image.fromarray((pixels * keep + 255 * (1 - keep)).astype(np.uint8))
ink = np.nonzero((np.asarray(drawn).min(axis=2) < 200).any(axis=1))[0]
drawn = drawn.crop((0, max(0, ink[0] - 8 * SCALE), size, min(size, ink[-1] + 4 * SCALE)))
drawn.save(out / "retrato.png")
small = drawn.resize((size // SCALE, round(drawn.height / SCALE)), Image.LANCZOS)


def silhouette(picture, seal=15):
    """Onde está a figura: o fundo é o branco que se alcança pelas bordas, sem passar pelas linhas."""
    lines = picture.convert("L").point(lambda tone: 255 if tone < 205 else 0)
    # Engrossa as linhas para fechar os vãos do contorno e, no fim, devolve a grossura.
    closed = lines.filter(ImageFilter.MaxFilter(seal))
    room = Image.new("L", (closed.width + 2, closed.height + 2), 0)
    room.paste(closed, (1, 1))
    ImageDraw.floodfill(room, (0, 0), 128)
    inside = room.crop((1, 1, room.width - 1, room.height - 1)).point(
        lambda tone: 0 if tone == 128 else 255
    )
    # O filtro de máximo é quadrado: desfocar e cortar no meio arredonda os degraus que ele deixa.
    figure = inside.filter(ImageFilter.MinFilter(seal + 2)).filter(ImageFilter.GaussianBlur(7))
    return figure.point(lambda tone: 255 if tone > 127 else 0).filter(ImageFilter.GaussianBlur(0.8))


# Dentro da figura o papel é branco; fora dela, só a tinta de cada risco solto, sem o branco em volta.
color = np.asarray(small).astype(np.float32)
body = np.asarray(silhouette(small)).astype(np.float32)[..., None] / 255
ink = 1 - color.min(axis=2, keepdims=True) / 255
alpha = np.maximum(body, ink)
clean = np.clip((color - 255 * (1 - alpha)) / np.maximum(alpha, 1 / 255), 0, 255)
cut = np.concatenate([clean, alpha * 255], axis=2).round().astype(np.uint8)
Image.fromarray(cut, "RGBA").save(out / "retrato.avif", quality=46, speed=5)
