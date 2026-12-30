import { randomFrom } from './cityGeometry'
import type { Dot } from './pencil'

/*
 * Planta da cena da noite: medidas do mundo, esconderijos, árvores, estrelas e capim. É tudo
 * determinístico: o pré-render e o navegador precisam desenhar exatamente a mesma paisagem.
 */

/** São 1600 unidades no meio da cena e 500 de sobra em cada lado, para as telas largas. */
export const WORLD = { left: -500, right: 2100, height: 700 } as const

const round = (value: number) => Math.round(value * 10) / 10

/** Contorno fechado, escrito a partir do ponto anterior para pesar menos. */
export function outline(dots: Dot[]): string {
  let [lastX, lastY] = [0, 0]
  const steps = dots.map(([x, y]) => {
    const [dx, dy] = [round(x - lastX), round(y - lastY)]
    lastX += dx
    lastY += dy
    return `${dx} ${dy}`
  })
  return `M${steps.join('l').replaceAll(' -', '-')}z`
}

/* ---- Colinas: a de trás sobe até a torre e passa por cima da cabeça do arqueiro ---- */

export const farHill: Dot[] = [
  [-500, 548],
  [-360, 536],
  [-210, 552],
  [-60, 547],
  [90, 543],
  [260, 562],
  [470, 572],
  [660, 567],
  [790, 551],
  [930, 523],
  [1070, 507],
  [1200, 500],
  [1310, 499],
  [1390, 511],
  [1500, 546],
  [1630, 554],
  [1860, 543],
  [2100, 552],
]

export const nearHill: Dot[] = [
  [-500, 612],
  [-240, 622],
  [60, 614],
  [330, 632],
  [620, 634],
  [860, 630],
  [1130, 637],
  [1380, 620],
  [1600, 616],
  [1850, 620],
  [2100, 616],
]

/* ---- Pinheiros ---- */

/** Altura e meia largura de cada modelo de pinheiro. */
export const pines: Dot[] = [
  [150, 30],
  [178, 33],
  [126, 27],
]

export interface Tree {
  x: number
  y: number
  scale: number
  /** Índice em `pines`. */
  model: number
}

interface Woods {
  from: number
  to: number
  base: number
  scale: number
  gap: number
  seed: number
}

/** Mata em grupos: algumas árvores juntas, uma clareira, mais um grupo. */
function woods({ from, to, base, scale, gap, seed }: Woods): Tree[] {
  const random = randomFrom(seed)
  const row: Tree[] = []
  let x = from
  while (x < to) {
    const group = 1 + Math.floor(random() * 3.4)
    for (let index = 0; index < group && x < to; index += 1) {
      row.push({
        x: Math.round(x),
        y: Math.round(base + random() * 9),
        scale: round(scale * (0.72 + random() * 0.5)),
        model: Math.floor(random() * pines.length),
      })
      x += gap * (0.6 + random() * 0.5)
    }
    x += gap * (0.7 + random() * 1.8)
  }
  return row
}

export const farTrees = [
  { from: WORLD.left, to: 330, base: 562, scale: 0.6, gap: 34, seed: 5 },
  { from: 420, to: 520, base: 574, scale: 0.46, gap: 27, seed: 8 },
  { from: 676, to: 800, base: 562, scale: 0.52, gap: 30, seed: 14 },
  { from: 1096, to: 1176, base: 508, scale: 0.42, gap: 26, seed: 33 },
  { from: 1400, to: 1500, base: 532, scale: 0.56, gap: 31, seed: 12 },
  { from: 1500, to: WORLD.right, base: 554, scale: 0.66, gap: 34, seed: 9 },
].flatMap(woods)

export const nearTrees = [
  { from: WORLD.left, to: 60, base: 642, scale: 1.4, gap: 62, seed: 3 },
  { from: 70, to: 216, base: 646, scale: 1.32, gap: 66, seed: 4 },
  { from: 1480, to: 1560, base: 642, scale: 1.05, gap: 58, seed: 41 },
  { from: 1590, to: WORLD.right, base: 642, scale: 1.4, gap: 62, seed: 6 },
].flatMap(woods)

/** Pinheiro que fica na frente do segundo esconderijo. */
export const coverTree: Tree = { x: 232, y: 684, scale: 1.3, model: 1 }

/* ---- Capim ---- */

/** Folha de três retas, que se dobra para o lado do vento. */
function blade(x: number, base: number, height: number, lean: number, width: number): string {
  const neck = 0.55 + (x % 0.13)
  return outline([
    [x, base],
    [x + lean * 0.22, base - height * neck],
    [x + lean, base - height],
    [x + lean * 0.22 + width * 0.8, base - height * neck * 0.96],
    [x + width, base],
  ])
}

interface Meadow {
  from: number
  to: number
  base: number
  height: number
  gap: number
  seed: number
  /** Altura relativa ao longo do trecho. */
  profile: number[]
}

/** Capim em dois tons, de alturas desiguais: folhas claras e folhas em sombra. */
function meadow({ from, to, base, height, gap, seed, profile }: Meadow): [string, string] {
  const random = randomFrom(seed)
  const tones: [string, string] = ['', '']
  for (let x = from; x < to; x += gap * (0.5 + random())) {
    const at = ((x - from) / (to - from)) * (profile.length - 1)
    const index = Math.min(Math.floor(at), profile.length - 2)
    const wave = profile[index] + (profile[index + 1] - profile[index]) * (at - index)
    const tall = height * wave * (0.5 + random() * 0.8)
    const lean = (random() - 0.4) * tall * 0.62
    tones[random() < 0.62 ? 0 : 1] += blade(x, base, tall, lean, 3.4 + random() * 3.4)
  }
  return tones
}

/** O capim é um trecho só, repetido de ponta a ponta do mundo. */
export const TURF = 650
export const turfs = [0, 1, 2, 3].map((index) => WORLD.left + index * TURF)

/** As pontas do trecho têm a mesma altura, para a emenda não aparecer. */
const waves = [0.7, 0.95, 0.6, 1.05, 0.8, 0.55, 1, 0.7]
const turf = { from: 0, to: TURF, base: 706, profile: waves }

export const backGrass = meadow({ ...turf, height: 100, gap: 13, seed: 17 })
export const frontGrass = meadow({ ...turf, height: 62, gap: 10, seed: 29 })

/** Moita alta em volta do arqueiro: no escuro, é ela que o esconde. */
export const thicket = meadow({
  from: 820,
  to: 1096,
  base: 706,
  height: 178,
  gap: 5.6,
  seed: 7,
  profile: [0.3, 0.62, 0.95, 1, 1, 0.9, 0.62, 0.34],
})

/** Folhas da moita que passam na frente dele, baixas no meio para não esconder o desenho. */
export const cover = meadow({
  from: 838,
  to: 1080,
  base: 706,
  height: 104,
  gap: 8.5,
  seed: 21,
  profile: [0.9, 1.1, 0.6, 0.42, 0.44, 0.5, 1, 0.9],
})

/* ---- Esconderijos do arqueiro ---- */

export interface Hideout {
  /** Pé do arqueiro no chão. */
  x: number
  y: number
  scale: number
}

/**
 * Na ordem em que ele foge das flechas: no capim alto, atrás do pinheiro e atrás do muro caído. De
 * um para o outro há mais de duas vezes o raio da tocha.
 */
export const hideouts: Hideout[] = [
  { x: 948, y: 686, scale: 0.95 },
  { x: 275, y: 672, scale: 0.85 },
  { x: 1330, y: 676, scale: 0.8 },
]

/* ---- Céu ---- */

export interface Star {
  x: number
  y: number
  /** Raio da estrela, em unidades do desenho. */
  r: number
}

const starSeed = randomFrom(64)

/** Poucas estrelas, e nenhuma por trás do texto do movimento, que ocupa as duas pontas do céu. */
export const stars: Star[] = Array.from({ length: 70 }, () => ({
  x: Math.round(WORLD.left + starSeed() * (WORLD.right - WORLD.left)),
  y: Math.round(16 + starSeed() * 330),
  r: round(1.6 + starSeed() * starSeed() * 3.2),
})).filter(({ x, y }) => x < 60 || x > 1540 || (x < 750 && (y > 296 || (x > 630 && y > 40))))

/** Nas telas estreitas o texto cobre quase todo o céu: sobram as estrelas logo acima da serra. */
export const lowStars: Star[] = [
  { x: 842, y: 318, r: 2 },
  { x: 896, y: 276, r: 4 },
  { x: 958, y: 330, r: 2 },
  { x: 1016, y: 292, r: 2.6 },
  { x: 1198, y: 338, r: 2.2 },
  { x: 1244, y: 268, r: 4 },
  { x: 1322, y: 312, r: 2 },
  { x: 1352, y: 262, r: 2.6 },
]

/**
 * Estrelas do alto do céu, na faixa acima do texto. As posições são em % da faixa, para valer em
 * qualquer largura; no celular bastam as cinco primeiras.
 */
export const highStars: Star[] = [
  { x: 11, y: 46, r: 3 },
  { x: 33, y: 28, r: 2 },
  { x: 58, y: 62, r: 4 },
  { x: 77, y: 36, r: 2 },
  { x: 93, y: 70, r: 3 },
  { x: 5, y: 80, r: 2 },
  { x: 19, y: 86, r: 2 },
  { x: 27, y: 56, r: 4 },
  { x: 44, y: 76, r: 2 },
  { x: 51, y: 34, r: 3 },
  { x: 68, y: 84, r: 2 },
  { x: 85, y: 54, r: 4 },
]
