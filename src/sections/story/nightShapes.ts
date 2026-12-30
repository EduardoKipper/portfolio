import { randomFrom } from './cityGeometry'
import { WORLD, farHill, nearHill, pines } from './nightTerrain'
import { sketch, type Dot, type Pencil, type Shade } from './pencil'

/*
 * A paisagem da noite a lápis. Cada peça é desenhada uma vez, em planos: no escuro ela vira só
 * tons de grafite e, sob a tocha, papel com contorno e hachura. As cores estão em NightScene.css.
 */

/* ---- Serra: três montanhas em facetas, repetidas e espelhadas ---- */

/** Encosta do pico ao pé: ombro, degrau e pé, no lado dela. */
type Slope = readonly [high: Dot, low: Dot, foot: Dot]

interface Mountain {
  height: number
  shade: Slope
  light: Slope
  seed: number
  snow?: boolean
}

const between = (a: Dot, b: Dot, part: number, dx = 0, dy = 0): Dot => [
  a[0] + (b[0] - a[0]) * part + dx,
  a[1] + (b[1] - a[1]) * part + dy,
]

const angleOf = (a: Dot, b: Dot) => Math.atan2(b[1] - a[1], b[0] - a[0])

/** Pico em (0, -altura), com a face clara à direita e o pé em y = 0. */
function mountain({ height, shade, light, seed, snow: capped = true }: Mountain) {
  const random = randomFrom(seed)
  const wander = () => (random() - 0.5) * height * 0.07
  const apex: Dot = [0, -height]
  const spine: Dot[] = [
    apex,
    [height * 0.05, -height * 0.7],
    [-height * 0.03, -height * 0.4],
    [height * 0.09, 0],
  ]
  const snow: { corners: Dot[]; tone: Shade }[] = []

  const marks = sketch(
    seed,
    (pencil) => {
      const face = (side: 1 | -1, [high, low, foot]: Slope, tones: Shade[]) => {
        const rib = between(low, spine[2], 0.52, 0, height * 0.05)
        const heel = between(foot, spine[3], 0.45)
        const planes: [Dot[], number][] = [
          [[apex, high, spine[1]], angleOf(apex, spine[1])],
          [[high, low, rib], angleOf(high, low)],
          [[high, rib, spine[1]], angleOf(high, rib)],
          [[spine[1], rib, spine[2]], angleOf(spine[1], rib)],
          [[low, foot, heel, rib], angleOf(low, heel)],
          [[rib, heel, spine[3], spine[2]], angleOf(rib, spine[3])],
        ]
        planes.forEach(([corners, angle], index) =>
          pencil.plane(corners, tones[index], { angle, edge: 0 }),
        )
        // Cada aresta é riscada uma vez só, em traços que descem do pico
        for (const crease of [
          [apex, high, low, foot],
          [high, spine[1], rib],
          [low, rib, spine[2]],
          [high, rib, heel],
        ]) {
          pencil.line(crease, { weight: 0.5 })
        }
        // Neve: a língua desce mais nos sulcos.
        const cap = between(apex, high, 0.86)
        snow.push({
          corners: [
            apex,
            cap,
            between(cap, spine[1], 0.2, wander(), height * 0.06 + wander()),
            between(cap, spine[1], 0.4, 0, wander() * 0.6),
            between(cap, spine[1], 0.62, wander(), height * 0.12 + wander()),
            between(cap, spine[1], 0.8, 0, height * 0.02),
            between(apex, spine[1], 0.94),
          ],
          tone: side > 0 ? 0 : 1,
        })
      }
      face(-1, shade, [2, 3, 2, 3, 2, 2])
      face(1, light, [0, 1, 0, 2, 0, 1])
      pencil.line(spine, { weight: 0.6 })
    },
    3.9,
  )
  const caps = sketch(
    seed + 1,
    (pencil) => {
      for (const { corners, tone } of snow) pencil.plane(corners, tone, { edge: 0.6 })
      pencil.line([apex, [height * 0.02, -height * 0.86], spine[1]], { weight: 0.7, strong: true })
    },
    2.6,
  )
  return { marks, caps: capped ? caps : [] }
}

export const mountains = [
  mountain({
    height: 332,
    shade: [
      [-72, -226],
      [-126, -152],
      [-214, 0],
    ],
    light: [
      [42, -272],
      [124, -128],
      [226, 0],
    ],
    seed: 4,
  }),
  mountain({
    height: 212,
    shade: [
      [-32, -178],
      [-96, -74],
      [-156, 0],
    ],
    light: [
      [54, -134],
      [82, -98],
      [150, 0],
    ],
    seed: 9,
  }),
  mountain({
    height: 176,
    shade: [
      [-56, -104],
      [-84, -76],
      [-132, 0],
    ],
    light: [
      [24, -146],
      [96, -58],
      [160, 0],
    ],
    seed: 16,
  }),
  mountain({
    height: 122,
    shade: [
      [-58, -98],
      [-116, -46],
      [-178, 0],
    ],
    light: [
      [52, -84],
      [112, -56],
      [186, 0],
    ],
    seed: 27,
    snow: false,
  }),
]

export interface Peak {
  x: number
  model: number
  /** Negativo vira a face clara para a esquerda: ela sempre olha para a lua. */
  scale: number
}

/** Pé da serra, já atrás das colinas. */
export const FOOT = 590

export const peaks: Peak[] = [
  { x: -400, model: 3, scale: 1.2 },
  { x: -60, model: 3, scale: 1.3 },
  { x: -250, model: 1, scale: 1.18 },
  { x: 60, model: 2, scale: 0.98 },
  { x: 540, model: 3, scale: 1.24 },
  { x: 352, model: 0, scale: 1 },
  { x: 652, model: 1, scale: 0.96 },
  { x: 940, model: 3, scale: -1.08 },
  { x: 818, model: 2, scale: -0.94 },
  { x: 1180, model: 3, scale: -0.9 },
  { x: 1060, model: 1, scale: -0.78 },
  { x: 1560, model: 3, scale: -1.3 },
  { x: 1420, model: 2, scale: -1.06 },
  { x: 1690, model: 1, scale: -1.14 },
  { x: 1860, model: 3, scale: -1.4 },
  { x: 2010, model: 2, scale: -1.3 },
]

/* ---- Colinas ---- */

const ground: Dot[] = [
  [WORLD.right, 710],
  [WORLD.left, 710],
]

export const hills = {
  far: sketch(41, (pencil) => {
    pencil.plane([...farHill, ...ground], 0, { edge: 0 })
    // Encosta da torre, do lado contrário ao da lua.
    pencil.plane(
      [
        [1310, 499],
        [1390, 511],
        [1500, 546],
        [1470, 640],
        [1330, 640],
        [1362, 560],
      ],
      2,
      { angle: 0.5, edge: 0 },
    )
    pencil.plane(
      [
        [790, 551],
        [930, 523],
        [905, 580],
        [760, 640],
        [640, 640],
      ],
      1,
      { edge: 0 },
    )
    pencil.line(farHill, { weight: 1.1 })
    pencil.line(
      [
        [930, 523],
        [905, 580],
        [850, 612],
      ],
      { weight: 0.7, faint: true },
    )
    pencil.line(
      [
        [1310, 499],
        [1362, 560],
        [1336, 622],
      ],
      { weight: 0.7 },
    )
  }),
  near: sketch(43, (pencil) => {
    pencil.plane([...nearHill, ...ground], 1, { edge: 0 })
    pencil.line(nearHill)
  }),
}

/* ---- Pinheiros ---- */

/** Galhos em degraus: metade na luz, metade em sombra, com a base em (0, 0). */
function pine([height, half]: Dot, seed: number) {
  const random = randomFrom(seed)
  const tiers = Math.round(height / 17)
  const side = (direction: 1 | -1) => {
    const dots: Dot[] = []
    for (let tier = 1; tier <= tiers; tier += 1) {
      const at = tier / tiers
      const y = -height * (1 - at * 0.9)
      const reach = direction * half * (0.14 + 0.86 * at) * (0.72 + random() * 0.4)
      dots.push([reach, y + 3 + random() * 5])
      if (tier < tiers) dots.push([reach * (0.36 + random() * 0.16), y - 1 - random() * 3])
    }
    return dots
  }
  return sketch(
    seed,
    (pencil) => {
      pencil.plane(
        [
          [-3, 3],
          [-2.4, -height * 0.16],
          [2.4, -height * 0.16],
          [3, 3],
        ],
        4,
      )
      const heart: Dot[] = [
        [2, -height * 0.09],
        [-1, -height * 0.4],
        [1, -height * 0.7],
      ]
      const top: Dot = [0, -height - 4]
      pencil.plane([top, ...side(-1), ...heart], 1, { edge: 0.62 })
      pencil.plane([top, ...side(1), ...heart], 3, { angle: 0.95, edge: 0.62 })
    },
    2,
  )
}

export const pineShapes = pines.map((size, index) => pine(size, 23 + index))

/* ---- Torre em ruína ---- */

/** Fiadas de pedra: riscos curtos, que não chegam a fechar a parede. */
function courses(pencil: Pencil, rows: readonly (readonly [Dot, Dot])[]) {
  for (const row of rows) pencil.line([...row], { weight: 0.5 })
}

/** O pé da torre fica em (0, 0); o alto da direita desabou. */
export const tower = sketch(
  61,
  (pencil) => {
    // Muro que caiu para a esquerda
    pencil.plane(
      [
        [-29, 5],
        [-30, -50],
        [-43, -48],
        [-45, -38],
        [-58, -37],
        [-60, -25],
        [-74, -23],
        [-77, -11],
        [-94, -8],
        [-104, 6],
      ],
      1,
    )
    courses(pencil, [
      [
        [-43, -35],
        [-31, -36],
      ],
      [
        [-58, -23],
        [-32, -24],
      ],
      [
        [-74, -10],
        [-34, -11],
      ],
      [
        [-40, -47],
        [-40, -36],
      ],
      [
        [-50, -36],
        [-51, -25],
      ],
      [
        [-38, -23],
        [-38, -12],
      ],
      [
        [-62, -22],
        [-63, -11],
      ],
      [
        [-52, -10],
        [-53, 2],
      ],
      [
        [-80, -9],
        [-82, 3],
      ],
    ])
    // Lado de dentro, à mostra
    pencil.plane(
      [
        [2, -108],
        [8, -126],
        [16, -122],
        [25, -120],
        [28, -84],
        [14, -78],
      ],
      3,
      { angle: 0.3 },
    )
    pencil.plane(
      [
        [-32, 5],
        [-30, -132],
        [-22, -134],
        [-21, -122],
        [-10, -123],
        [-8, 5],
      ],
      0,
    )
    pencil.plane(
      [
        [-8, 5],
        [-10, -123],
        [-9, -137],
        [0, -138],
        [1, -125],
        [8, -124],
        [12, -112],
        [15, -100],
        [17, 5],
      ],
      1,
    )
    pencil.plane(
      [
        [17, 5],
        [15, -100],
        [22, -89],
        [27, -84],
        [32, 5],
      ],
      3,
      { angle: 1.1 },
    )
    courses(pencil, [
      [
        [-30, -108],
        [-12, -107],
      ],
      [
        [-10, -106],
        [10, -107],
      ],
      [
        [-31, -91],
        [-16, -90],
      ],
      [
        [-9, -92],
        [14, -91],
      ],
      [
        [-30, -73],
        [-10, -72],
      ],
      [
        [-31, -55],
        [-18, -54],
      ],
      [
        [-8, -53],
        [15, -54],
      ],
      [
        [-32, -37],
        [-10, -36],
      ],
      [
        [-6, -38],
        [14, -39],
      ],
      [
        [-32, -18],
        [-14, -17],
      ],
      [
        [-20, -107],
        [-20, -92],
      ],
      [
        [-14, -90],
        [-15, -74],
      ],
      [
        [2, -106],
        [3, -93],
      ],
      [
        [-22, -72],
        [-22, -56],
      ],
      [
        [-16, -53],
        [-16, -38],
      ],
      [
        [-24, -36],
        [-25, -19],
      ],
      [
        [8, -53],
        [8, -40],
      ],
      [
        [-12, -16],
        [-13, 0],
      ],
    ])
    // Porta
    pencil.plane(
      [
        [1, 5],
        [0, -18],
        [5, -28],
        [12, -28],
        [17, -18],
        [18, 5],
      ],
      4,
    )
    pencil.line(
      [
        [-2, 5],
        [-3, -19],
        [4, -32],
        [13, -32],
        [20, -19],
        [21, 5],
      ],
      { weight: 0.8, strong: true },
    )
    // Pedras soltas
    pencil.plane(
      [
        [-124, 8],
        [-122, -1],
        [-112, -3],
        [-108, 7],
      ],
      2,
      { edge: 0.7 },
    )
    pencil.plane(
      [
        [78, 8],
        [80, -2],
        [90, -3],
        [95, 9],
      ],
      2,
      { edge: 0.7 },
    )
    pencil.plane(
      [
        [96, 10],
        [99, 3],
        [106, 4],
        [108, 11],
      ],
      1,
      { edge: 0.7 },
    )
    // Lenha da fogueira
    pencil.line(
      [
        [-78, 15],
        [-48, 7],
      ],
      { weight: 1.9, strong: true },
    )
    pencil.line(
      [
        [-76, 6],
        [-46, 15],
      ],
      { weight: 1.9, strong: true },
    )
  },
  1.9,
)

/** O que se apaga quando ele chega à torre: a janela, a fogueira e o clarão dela na pedra. */
export const fire = sketch(
  67,
  (pencil) => {
    pencil.plane(
      [
        [-4, -62],
        [-5, -76],
        [0, -83],
        [6, -76],
        [6, -62],
      ],
      3,
      { orange: true, edge: 0.7 },
    )
    // Clarão na pedra e no chão
    pencil.plane(
      [
        [-31, 4],
        [-31, -44],
        [-25, -30],
        [-23, 4],
      ],
      2,
      { orange: true, angle: 1.1, edge: 0 },
    )
    pencil.plane(
      [
        [-96, 13],
        [-84, 6],
        [-40, 6],
        [-26, 13],
        [-44, 19],
        [-82, 19],
      ],
      1,
      { orange: true, edge: 0 },
    )
    pencil.plane(
      [
        [-76, 9],
        [-80, -6],
        [-73, -18],
        [-74, -33],
        [-65, -23],
        [-60, -46],
        [-54, -24],
        [-47, -31],
        [-45, -10],
        [-50, 9],
      ],
      3,
      { orange: true, angle: 1.4, edge: 0.6 },
    )
    pencil.plane(
      [
        [-70, 9],
        [-72, -4],
        [-63, -17],
        [-56, -6],
        [-57, 9],
      ],
      1,
      { orange: true, edge: 0 },
    )
    const rays: [Dot, Dot][] = [
      [
        [-90, -28],
        [-99, -37],
      ],
      [
        [-80, -46],
        [-85, -58],
      ],
      [
        [-61, -56],
        [-61, -70],
      ],
      [
        [-44, -46],
        [-39, -57],
      ],
      [
        [-93, -8],
        [-104, -10],
      ],
    ]
    for (const ray of rays) pencil.line(ray, { orange: true, weight: 0.7 })
  },
  1.9,
)

/** Pedaço do muro do castelo, já em primeiro plano: o terceiro esconderijo. */
export const ruin = sketch(71, (pencil) => {
  pencil.plane(
    [
      [1277, 708],
      [1280, 622],
      [1291, 604],
      [1303, 598],
      [1306, 708],
    ],
    3,
    { angle: 1.2 },
  )
  pencil.plane(
    [
      [1306, 708],
      [1303, 598],
      [1320, 604],
      [1323, 617],
      [1340, 615],
      [1344, 628],
      [1361, 626],
      [1366, 641],
      [1386, 640],
      [1391, 655],
      [1412, 657],
      [1418, 675],
      [1430, 680],
      [1434, 708],
    ],
    1,
  )
  courses(pencil, [
    [
      [1306, 622],
      [1340, 623],
    ],
    [
      [1307, 642],
      [1364, 643],
    ],
    [
      [1307, 661],
      [1350, 660],
    ],
    [
      [1362, 661],
      [1410, 662],
    ],
    [
      [1308, 680],
      [1416, 680],
    ],
    [
      [1322, 623],
      [1322, 641],
    ],
    [
      [1345, 630],
      [1345, 642],
    ],
    [
      [1334, 643],
      [1333, 660],
    ],
    [
      [1372, 643],
      [1372, 660],
    ],
    [
      [1318, 662],
      [1318, 679],
    ],
    [
      [1353, 662],
      [1353, 679],
    ],
    [
      [1392, 663],
      [1392, 679],
    ],
  ])
})

/* ---- Luas ---- */

/** Disco em facetas: a mão não faz círculo. */
const disc = (radius: number, sides: number, seed: number): Dot[] => {
  const random = randomFrom(seed)
  return Array.from({ length: sides }, (_, index) => {
    const angle = ((index + random() * 0.4) / sides) * Math.PI * 2
    const reach = radius * (0.97 + random() * 0.06)
    return [Math.cos(angle) * reach, Math.sin(angle) * reach]
  })
}

export const moons = {
  big: sketch(81, (pencil) => {
    pencil.plane(disc(46, 15, 5), 0, { edge: 0 })
    // Lado escuro
    pencil.plane(
      [
        [-18, -42],
        [-37, -27],
        [-46, -4],
        [-42, 20],
        [-27, 38],
        [-8, 45],
        [-22, 24],
        [-28, 0],
        [-25, -22],
      ],
      3,
      { edge: 0 },
    )
    pencil.plane(
      [
        [-8, -31],
        [6, -35],
        [17, -26],
        [12, -13],
        [0, -11],
        [-10, -19],
      ],
      2,
      { edge: 0.6 },
    )
    pencil.plane(
      [
        [8, 6],
        [20, 1],
        [30, 9],
        [27, 22],
        [14, 27],
        [4, 19],
      ],
      2,
      { angle: 0.2, edge: 0.6 },
    )
    pencil.plane(
      [
        [-18, 3],
        [-9, -2],
        [-4, 7],
        [-10, 16],
        [-18, 13],
      ],
      1,
      { edge: 0.6 },
    )
    pencil.plane(
      [
        [-10, 28],
        [-1, 25],
        [4, 33],
        [-4, 38],
      ],
      1,
      { edge: 0.6 },
    )
    pencil.plane(
      [
        [27, -16],
        [34, -18],
        [37, -8],
        [30, -5],
      ],
      1,
      { edge: 0.6 },
    )
    const rim = disc(46, 15, 5)
    pencil.line([...rim, rim[0]], { loose: false })
  }),
  small: sketch(
    83,
    (pencil) => {
      const rim = disc(17, 10, 8)
      pencil.plane(rim, 0, { edge: 0 })
      pencil.plane(
        [
          [-6, -16],
          [-15, -9],
          [-17, 3],
          [-10, 14],
          [-2, 17],
          [-8, 5],
          [-9, -7],
        ],
        3,
        { edge: 0 },
      )
      pencil.plane(
        [
          [0, -9],
          [7, -8],
          [6, -2],
          [0, -2],
        ],
        1,
        { edge: 0.5 },
      )
      pencil.plane(
        [
          [2, 4],
          [9, 4],
          [8, 10],
          [2, 9],
        ],
        1,
        { edge: 0.5 },
      )
      pencil.line([...rim, rim[0]], { loose: false })
    },
    1.9,
  ),
}

/** Estrela: dois riscos cruzados, de raio 1. */
export const star = 'M0-1.3l.22 1.06l1.04.24l-1.04.22l-.22 1.08l-.22-1.08l-1.04-.22l1.04-.24z'
