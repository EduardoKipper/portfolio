import { randomFrom } from './cityGeometry'
import { outline } from './nightTerrain'
import type { Dot } from './pencil'

/*
 * O papel coberto de grafite: os riscos do painel, a borda em que eles não chegaram e a janela
 * que a tocha abre. Tudo na mesma direção, em diagonal, como quem não tira a mão do lugar.
 */

const round = (value: number) => Math.round(value * 10) / 10

/* ---- Riscos do painel, num ladrilho que se repete ---- */

export const TILE = { width: 720, height: 236 } as const

/** Riscos compridos na horizontal; o ladrilho é girado no desenho. */
function scribble(seed: number, step: number, from: number, to: number): string {
  const random = randomFrom(seed)
  let d = ''
  for (let y = 1; y < TILE.height - 2; y += step * (0.5 + random())) {
    const x = Math.round(random() * TILE.width)
    const long = Math.round(from + random() * (to - from))
    const risk = `h${Math.round(long / 2)}l${long - Math.round(long / 2)} ${round(random() * 2 - 1)}`
    d += `M${x} ${round(y)}${risk}`
    // O que passa da direita continua na esquerda do ladrilho.
    if (x + long > TILE.width) d += `M${x - TILE.width} ${round(y)}${risk}`
  }
  return d
}

export const passes = {
  dark: scribble(3, 5, 180, 640),
  light: scribble(8, 9, 60, 420),
  bare: scribble(12, 30, 30, 150),
}

/* ---- Borda: papel que os riscos não cobriram ---- */

export const EDGE = { long: 640, deep: 26 } as const

function buildEdge() {
  const random = randomFrom(31)
  const teeth: Dot[] = []
  let shore = 7
  for (let x = 0; x < EDGE.long - 6;) {
    const wide = 1.6 + random() * 3.8
    shore = Math.min(Math.max(shore + (random() - 0.5) * 5, 3), 12)
    const chance = random()
    // De vez em quando sobra uma fresta funda, ou um risco vai até o fim do papel.
    const deep = chance < 0.09 ? shore + 4 + random() * 7 : chance > 0.88 ? 1 : shore
    teeth.push([x - deep, deep], [x + wide - deep, deep + (random() - 0.5) * 2])
    x += wide
  }
  // As duas pontas têm a mesma altura e ficam fora do ladrilho.
  return outline([
    [EDGE.long + 30, -1],
    [-30, -1],
    [-40, 7],
    ...teeth,
    [EDGE.long - 7, 7],
    [EDGE.long + 30, 7],
  ])
}

export const edge = buildEdge()

/* ---- Janela da tocha ---- */

/** Contorno em facetas da luz, em volta de (0, 0) e com raio de até 1. */
const facets: Dot[] = [
  [-0.12, -0.93],
  [0.36, -0.86],
  [0.74, -0.56],
  [0.92, -0.1],
  [0.82, 0.4],
  [0.5, 0.78],
  [0.04, 0.92],
  [-0.44, 0.8],
  [-0.8, 0.5],
  [-0.93, 0.02],
  [-0.8, -0.46],
  [-0.5, -0.78],
]

const short = (value: number) => String(Math.round(value * 1000) / 1000).replace(/^(-?)0\./, '$1.')

/** Apaga o grafite com riscos na diagonal: cada um passa um pouco da borda ou para antes dela. */
function buildWindow(rows: number) {
  const random = randomFrom(77)
  const turn = Math.SQRT1_2
  const turned = facets.map(([x, y]): Dot => [(x - y) * turn, (x + y) * turn])
  const [starts, ends]: [Dot[], Dot[]] = [[], []]
  const [top, bottom] = [
    Math.min(...turned.map(([, y]) => y)),
    Math.max(...turned.map(([, y]) => y)),
  ]
  const tall = (bottom - top) / rows
  for (let row = 0; row < rows; row += 1) {
    const y = top + tall * row
    const level = y + tall / 2
    const crossings = turned
      .flatMap((a, index) => {
        const b = turned[(index + 1) % turned.length]
        if (a[1] > level === b[1] > level) return []
        return [a[0] + ((level - a[1]) / (b[1] - a[1])) * (b[0] - a[0])]
      })
      .sort((a, b) => a - b)
    const reach = () => (random() < 0.3 ? -0.11 : 0.075) * random()
    const [left, right] = [crossings[0] - reach(), crossings[1] + reach()]
    starts.push([left, y], [left + 0.012, y + tall * 0.92])
    ends.push([right, y], [right - 0.012, y + tall * 0.92])
  }
  // De volta à direção da página e para a caixa de 0 a 1 do clipPath.
  const back = ([x, y]: Dot) =>
    `${short(0.5 + ((x + y) * turn) / 2)} ${short(0.5 + ((y - x) * turn) / 2)}`
  return `M${[...starts, ...ends.toReversed()].map(back).join('L')}Z`
}

export const torchWindow = buildWindow(46)
