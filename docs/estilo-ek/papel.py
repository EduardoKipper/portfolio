"""Papel dos recortes: um ladrilho pequeno com o grão de um bloco de desenho, que se repete sem emenda.

Uso: python papel.py <arquivo de saída .webp>
"""

import sys

import numpy as np
from PIL import Image

SIZE = 320
TONE = 231  # cinza claro e neutro: aparece na página branca sem brigar com o grafite
SEED = 22


def band(noise, short, long):
    """Só as ondas entre `short` e `long` pixels. Pela transformada, o resultado já se repete."""
    fy, fx = np.meshgrid(np.fft.fftfreq(SIZE), np.fft.fftfreq(SIZE), indexing="ij")
    radius = np.hypot(fx, fy)
    keep = np.exp(-((radius * short) ** 2)) * (1 - np.exp(-((radius * long) ** 2)))
    result = np.fft.ifft2(np.fft.fft2(noise) * keep).real
    return result / result.std()


def fibres(random, amount):
    """Fibras curtas da massa do papel, que dão a volta nas bordas do ladrilho."""
    sheet = np.zeros((SIZE, SIZE))
    for _ in range(amount):
        x, y, angle = random.uniform(0, SIZE), random.uniform(0, SIZE), random.uniform(0, np.pi)
        bend, tone = random.uniform(-0.05, 0.05), random.choice([-1.0, 0.7])
        for _ in range(int(random.uniform(9, 26))):
            sheet[int(y) % SIZE, int(x) % SIZE] = tone
            x, y, angle = x + np.cos(angle), y + np.sin(angle), angle + bend
    return sheet


random = np.random.default_rng(SEED)
relief = band(random.normal(size=(SIZE, SIZE)), 2.6, 9)
# A luz vem de cima, à esquerda: um lado de cada grão clareia e o outro escurece.
light = np.roll(relief, (1, 1), (0, 1)) - np.roll(relief, (-1, -1), (0, 1))
cloud = band(random.normal(size=(SIZE, SIZE)), 14, 60)
paper = TONE + 8.5 * light / light.std() + 2 * cloud + 24 * fibres(random, 70)
image = Image.fromarray(np.clip(paper, 0, 255).astype("uint8"), "L")
image.save(sys.argv[1], quality=int(sys.argv[2]) if len(sys.argv) > 2 else 60, method=6)
