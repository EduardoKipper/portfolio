/* Peças da pista desenhadas a lápis (pencil.ts). O carro tem o bico para a direita, em 200 × 73. */
import { sketch, type Dot, type Pencil } from './pencil'

/** Desenha os dois lados de uma peça simétrica: 1 é a direita do carro. */
const bothSides = (draw: (side: number) => void) => [1, -1].forEach(draw)
const flip = (dots: Dot[], side: number) => dots.map(([x, y]): Dot => [x, y * side])
/** Contorno inteiro a partir da metade de cima, do bico para a traseira. */
const mirrored = (half: Dot[]): Dot[] => [...half, ...flip(half, -1).reverse()]

/** Polígono em volta de um centro, com a borda irregular de uma copa ou de um capacete. */
const ring = ([cx, cy]: Dot, radii: number[]): Dot[] =>
  radii.map((radius, index) => {
    const angle = (index * 2 * Math.PI) / radii.length
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]
  })

/**
 * Monoposto de Fórmula 1 visto de cima, nas medidas de verdade: 5,5 m por 2 m, com os pneus de trás
 * mais largos que os da frente e a asa traseira mais estreita que o carro.
 */
export const car = sketch(
  7,
  (pencil) => {
    bothSides((side) => {
      // Braços da suspensão
      for (const [from, to] of [
        [48, 60],
        [68, 64],
        [-46, -58],
        [-74, -66],
      ])
        pencil.line(
          flip(
            [
              [from, 6],
              [to, 27],
            ],
            side,
          ),
          { weight: 0.7, loose: false },
        )
    })
    // Assoalho, que aparece em volta das laterais
    pencil.plane(
      mirrored([
        [30, 15],
        [24, 29],
        [-42, 29],
        [-50, 16],
        [-82, 10],
      ]),
      4,
    )
    // Asa dianteira, com as pontas recuadas
    pencil.plane(
      mirrored([
        [99, 5],
        [90, 36],
        [79, 36],
        [84, 5],
      ]),
      3,
      { orange: true, angle: 1.2 },
    )
    // Asa traseira
    pencil.plane(
      mirrored([
        [-84, 21],
        [-100, 21],
      ]),
      3,
      { orange: true, angle: 1.2 },
    )
    // Bico, laterais e a traseira que se afina, em "garrafa de Coca-Cola"
    pencil.plane(
      mirrored([
        [97, 4],
        [66, 7],
        [30, 11],
        [22, 25],
        [-12, 25],
        [-42, 15],
        [-84, 5],
      ]),
      3,
      { orange: true, angle: -0.5 },
    )
    bothSides((side) => {
      // Tomada de ar da lateral e a dobra até a traseira
      pencil.line(
        flip(
          [
            [23, 13],
            [19, 24],
          ],
          side,
        ),
        { strong: true, weight: 1.1, loose: false },
      )
      pencil.line(
        flip(
          [
            [8, 13],
            [-34, 10],
          ],
          side,
        ),
        { weight: 0.7 },
      )
    })
    // Cockpit, capacete com a viseira para a frente e o halo em volta
    pencil.plane(
      mirrored([
        [34, 3],
        [26, 8.5],
        [0, 10],
        [-6, 6],
      ]),
      4,
    )
    pencil.plane(ring([9, 0], [9, 8.5, 9, 8.5, 9, 8.5, 9, 8.5]), 0, { edge: 0 })
    pencil.plane(
      mirrored([
        [19, 3],
        [15, 7],
        [13, 5.5],
        [15, 2],
      ]),
      4,
    )
    pencil.line(
      mirrored([
        [2, 11],
        [26, 9.5],
        [36, 3],
      ]).slice(0, 6),
      { weight: 0.8, loose: false },
    )
    // Haste do halo, no meio da visão do piloto
    pencil.line(
      [
        [37, 0],
        [23, 0],
      ],
      { orange: true, weight: 0.6, loose: false },
    )
    // Barbatana na tampa do motor
    pencil.line(
      [
        [-12, 0],
        [-82, 0],
      ],
      { strong: true, weight: 0.7 },
    )
    // Pneus
    bothSides((side) => {
      for (const [axle, inner] of [
        [63, 25],
        [-63, 21],
      ])
        pencil.plane(
          flip(
            [
              [axle + 11, inner],
              [axle + 13.5, inner + 3],
              [axle + 13.5, 33.5],
              [axle + 11, 36.5],
              [axle - 11, 36.5],
              [axle - 13.5, 33.5],
              [axle - 13.5, inner + 3],
              [axle - 11, inner],
            ],
            side,
          ),
          4,
        )
    })
  },
  4.6,
)

/** Árvore vista de cima: a copa em gomos, os galhos a partir do tronco e o lado da sombra. */
const crown = ring([0, 0], [24, 18, 23, 17, 24, 19, 22, 17, 24, 18, 25, 19, 22, 18])
export const tree = sketch(
  12,
  (pencil) => {
    pencil.plane(crown, 0, { edge: 0 })
    pencil.plane([...crown.slice(0, 7), [-9, 6], [2, 3], [11, -5]], 2, { edge: 0 })
    pencil.line([...crown, crown[0]], { strong: true, weight: 0.6, loose: false })
    for (const tip of [2, 5, 8, 10, 13]) {
      const [x, y] = crown[tip]
      pencil.line(
        [
          [x * 0.12, y * 0.12],
          [x * 0.62, y * 0.68],
        ],
        { weight: 0.55 },
      )
    }
  },
  2.2,
)

/** Algarismos em traços, num quadro de 6 × 10. */
const digits: Record<string, Dot[]> = {
  '0': [
    [1, 0],
    [5, 0],
    [6, 5],
    [5, 10],
    [1, 10],
    [0, 5],
    [1, 0],
  ],
  '1': [
    [1, 2],
    [3.5, 0],
    [3.5, 10],
  ],
  '5': [
    [5.5, 0],
    [0.5, 0],
    [0.5, 4],
    [4.5, 4],
    [6, 7],
    [4, 10],
    [0, 10],
  ],
}

/** Placa de frenagem, de frente e em pé sobre o ponto de origem. */
const board = (distance: string, seed: number) =>
  sketch(
    seed,
    (pencil) => {
      const half = 6 + distance.length * 5
      for (const x of [-half + 6, half - 6])
        pencil.line(
          [
            [x, 0],
            [x, -12],
          ],
          { strong: true, loose: false },
        )
      pencil.plane(
        [
          [-half, -33],
          [half, -34],
          [half, -11],
          [-half, -10],
        ],
        0,
        { edge: 1.1 },
      )
      ;[...distance].forEach((digit, index) => {
        const left = index * 10 - distance.length * 5 + 2
        pencil.line(
          digits[digit].map(([x, y]): Dot => [left + x, y * 1.2 - 28]),
          { strong: true, weight: 0.8, loose: false },
        )
      })
    },
    1.9,
  )

export const boards = [
  { name: '150', marks: board('150', 21) },
  { name: '100', marks: board('100', 22) },
  { name: '50', marks: board('50', 23) },
]

/** Riscos da hachura do asfalto, num ladrilho que se repete sem emenda à vista. */
export const HATCH_ANGLE = -0.73
export const HATCH = { width: 170, height: 72 }
export const hatch = [3, 8, 14, 18, 24, 29, 35, 39, 45, 51, 55, 61, 66, 70]
  .map((y, index) => {
    const start = (index * 67) % 110
    return `M${start} ${y}l${64 + ((index * 23) % 42)} ${index % 3 ? 1 : -1}`
  })
  .join('')

/** Pedrinhas espalhadas num ladrilho, sempre iguais: a sequência não se repete nem se amontoa. */
export const GRAVEL = 58
export const pebbles = (count: number, first: number) =>
  Array.from({ length: count }, (_, index) => {
    const at = (step: number) => Math.round((((index + first) * step) % 1) * GRAVEL)
    return `M${at(0.7548777)} ${at(0.5698403)}h.1`
  }).join('')

/** Linha comprida em várias passadas de lápis, porque a mão não alcança a volta inteira. */
export function longLine(
  pencil: Pencil,
  dots: Dot[],
  look: Parameters<Pencil['line']>[1],
  reach = 240,
) {
  let [stroke, run] = [[dots[0]], 0]
  dots.slice(1).forEach((dot, index) => {
    run += Math.hypot(dot[0] - dots[index][0], dot[1] - dots[index][1])
    stroke.push(dot)
    if (run < reach && index < dots.length - 2) return
    pencil.line(stroke, look)
    ;[stroke, run] = [[dot], 0]
  })
}

/** Tira os pontos que quase não desviam da reta entre os vizinhos que ficam. */
export function simplify(dots: Dot[], slack: number): Dot[] {
  const [first, last] = [dots[0], dots[dots.length - 1]]
  const long = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1
  let [far, at] = [0, 0]
  dots.forEach(([x, y], index) => {
    const away =
      Math.abs((last[0] - first[0]) * (first[1] - y) - (first[0] - x) * (last[1] - first[1])) / long
    if (away > far) [far, at] = [away, index]
  })
  if (far <= slack) return [first, last]
  return [
    ...simplify(dots.slice(0, at + 1), slack).slice(0, -1),
    ...simplify(dots.slice(at), slack),
  ]
}
