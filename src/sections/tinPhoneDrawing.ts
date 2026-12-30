import { sketch, type Dot, type Pencil, type Shade } from './story/pencil'

/*
 * Telefone de lata do contato: duas latas deitadas, em facetas, ligadas por um barbante. O desenho é
 * de lado, com a ponta mais próxima à mostra: numa lata é a boca, na outra é o fundo, com o furo.
 */

const RADIUS = 56
const LENGTH = 160
/** Quanto a roda da ponta aparece: 0 de lado, 1 de frente. */
const TURN = 0.38
/** Facetas de meia volta, do alto da lata até embaixo. */
const FACETS = 7
/** Primeira aresta na sombra. */
const SHADED = 4

interface Can {
  /** Centro da ponta mais próxima. */
  near: Dot
  /** Para onde a lata se afasta: 1 direita, -1 esquerda. */
  side: 1 | -1
}

/** Contorno da lata, da ponta próxima à distante: aros salientes nas pontas e três nervuras no meio. */
const PROFILE: Dot[] = [
  [0, 1],
  [0.06, 1],
  [0.075, 0.94],
  [0.34, 0.94],
  [0.38, 0.985],
  [0.42, 0.94],
  [0.47, 0.985],
  [0.52, 0.94],
  [0.57, 0.985],
  [0.61, 0.94],
  [0.925, 0.94],
  [0.94, 1],
  [1, 1],
]

function drawCan(pencil: Pencil, { near, side }: Can, end: 'mouth' | 'base') {
  /** Ponto da lata: distância da ponta, raio e ângulo a partir do alto. */
  const at = (along: number, size: number, angle: number): Dot => [
    near[0] + side * (along * LENGTH + Math.sin(angle) * RADIUS * TURN * size),
    near[1] + along * 7 - Math.cos(angle) * RADIUS * size,
  ]
  const facet = (index: number) => (index / FACETS) * Math.PI
  const arc = (along: number, size: number, from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, step) => at(along, size, facet(from + step)))
  const wheel = (along: number, size: number) => arc(along, size, 0, FACETS * 2 - 1)
  /** Roda pintada, com o contorno num traço só. */
  const disc = (dots: Dot[], shade: Shade, weight: number, angle?: number) => {
    pencil.plane(dots, shade, { edge: 0, angle })
    pencil.line([...dots, dots[0]], { weight, loose: false })
  }
  const edge = (index: number) => PROFILE.map(([along, size]) => at(along, size, facet(index)))

  // A tampa aberta fica presa ao alto da boca por um pedaço que o abridor não cortou.
  const lid = (size: number): Dot[] => {
    const hinge = at(end === 'mouth' ? 0 : 1, 1, 0)
    const out = end === 'mouth' ? -side : side
    return Array.from({ length: 14 }, (_, index) => {
      const angle = (index / 14) * Math.PI * 2 + 0.2
      const reach = 52 + Math.cos(angle) * 52 * size * (index % 2 ? 1 : 0.95)
      return [
        hinge[0] + out * reach * 0.66 + Math.sin(angle) * RADIUS * TURN * size * 0.95,
        hinge[1] - reach * 0.6 + Math.sin(angle) * 9 * size * out,
      ]
    })
  }
  const drawLid = () => {
    disc(lid(1), 1, 1)
    disc(lid(0.76), 2, 0.6)
  }

  if (end === 'base') drawLid()

  const wall = (from: number, to: number) => [
    ...edge(from),
    ...arc(1, 1, from, to),
    ...edge(to).reverse(),
    ...arc(0, 1, from, to).reverse(),
  ]
  pencil.plane(wall(0, SHADED), 0, { edge: 0 })
  pencil.plane(wall(SHADED, FACETS), 2, { edge: 0, angle: -0.8 })
  pencil.plane(wall(SHADED + 2, FACETS), 3, { edge: 0, angle: -0.8 })
  for (const [along, size] of PROFILE.slice(1, -1)) {
    const isRib = size > 0.94
    pencil.line(arc(along, size, 0, FACETS), { weight: isRib ? 0.75 : 0.5, faint: !isRib })
  }
  pencil.line(edge(0), { weight: 1.1 })
  pencil.line(edge(FACETS), { strong: true, weight: 0.8 })
  pencil.line(arc(1, 1, 0, FACETS), { weight: 1.1 })

  disc(wheel(0, 1), end === 'mouth' ? 0 : 1, 1.1)
  if (end === 'mouth') {
    disc(wheel(0, 0.88), 3, 0.8)
    // O fundo da boca é o canto mais escuro: a luz vem do alto, à esquerda.
    pencil.plane([...arc(0, 0.86, 0, FACETS), at(0.02, 0.62, Math.PI), at(0, 0.3, 0)], 4)
    drawLid()
  } else {
    disc(wheel(0, 0.86), 2, 0.7, 0.8)
    disc(wheel(0, 0.6), 1, 0.6)
    pencil.plane(wheel(0, 0.13), 4)
  }
}

/** Curva que passa pelos pontos, feita de retas curtas. */
function through(stops: Dot[]): Dot[] {
  const dots: Dot[] = []
  for (let index = 0; index + 1 < stops.length; index += 1) {
    const [before, from, to, after] = [index - 1, index, index + 1, index + 2].map(
      (at) => stops[Math.min(Math.max(at, 0), stops.length - 1)],
    )
    const steps = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 13))
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps
      const along = (axis: 0 | 1) =>
        0.5 *
        (2 * from[axis] +
          (to[axis] - before[axis]) * t +
          (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t ** 2 +
          (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t ** 3)
      dots.push([along(0), along(1)])
    }
  }
  return [...dots, stops[stops.length - 1]]
}

const drawString = (seed: number, stops: Dot[]) => {
  const path = through(stops)
  return {
    marks: sketch(seed, (pencil) =>
      pencil.line(path, { orange: true, weight: 1.15, loose: false }),
    ),
    /** O mesmo caminho em linha, para o barbante aparecer de uma ponta à outra. */
    guide: `M${path.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L')}`,
  }
}

/** Lata que ouve o título: a boca fica à mostra. */
export const speakingCan = sketch(41, (pencil) =>
  drawCan(pencil, { near: [82, 118], side: 1 }, 'mouth'),
)

/** Lata virada para os botões: o fundo fica à mostra, com o furo em (240, 304). */
export const listeningCan = sketch(42, (pencil) =>
  drawCan(pencil, { near: [240, 304], side: -1 }, 'base'),
)

const shadow = (x: number, y: number): Dot[] => [
  [x, y - 7],
  [x + 168, y - 5],
  [x + 196, y + 1],
  [x + 12, y + 2],
]

/** A lata de cima fica depois da última letra da primeira linha do título. */
export const SHELF = 92

/** Ao lado do título: uma lata na prateleira, a outra no chão, e o barbante cai de uma à outra. */
export const tall = {
  ground: sketch(43, (pencil) => {
    pencil.plane(shadow(SHELF + 86, 180), 3, { edge: 0 })
    pencil.plane(
      [
        [136, 182],
        [424, 182],
        [424, 195],
        [136, 194],
      ],
      2,
      { edge: 0.7 },
    )
    pencil.line(
      [
        [126, 181],
        [270, 180],
        [430, 182],
      ],
      { strong: true },
    )
    pencil.plane(shadow(76, 367), 3, { edge: 0 })
    pencil.line([
      [30, 368],
      [250, 367],
      [505, 369],
    ])
  }),
  string: drawString(44, [
    [SHELF + 240, 125],
    [366, 138],
    [394, 168],
    [426, 177],
    [443, 210],
    [446, 276],
    [438, 334],
    [462, 358],
    [496, 350],
    [490, 332],
    [440, 336],
    [374, 356],
    [304, 342],
    [241, 305],
  ]),
}

/** Em telas estreitas: as duas latas deitadas na régua dos dados, uma de costas para a outra. */
export const flat = {
  ground: sketch(45, (pencil) => {
    pencil.plane(shadow(86, 180), 3, { edge: 0 })
    pencil.plane(shadow(560, 180), 3, { edge: 0 })
  }),
  string: drawString(46, [
    [240, 125],
    [288, 140],
    [336, 174],
    [410, 178],
    [476, 170],
    [520, 142],
    [560, 117],
  ]),
}
