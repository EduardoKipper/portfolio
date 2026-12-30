import { sketch, type Dot, type Pencil } from '../sections/story/pencil'

/* Desenhos do cenário e dos golpes. Golpes que voam apontam para a direita, com a origem no ponto de saída ou de chegada. */

const turned = (dots: Dot[], degrees: number, by: Dot = [0, 0], scale = 1): Dot[] => {
  const angle = (degrees * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle) * scale, Math.sin(angle) * scale]
  return dots.map(([x, y]) => [by[0] + x * cos - y * sin, by[1] + x * sin + y * cos])
}

/* Cenário */

/** Caixa de papelão, a mesma da esteira da página inicial. */
export const parcel = sketch(301, (pencil) => {
  const orange = true
  pencil.plane(
    [
      [-34, 0],
      [-33, -47],
      [19, -46],
      [18, 2],
    ],
    2,
    { orange, edge: 1.1 },
  )
  pencil.plane(
    [
      [18, 2],
      [19, -46],
      [36, -54],
      [35, -6],
    ],
    3,
    { orange, angle: 0.9, edge: 1.1 },
  )
  pencil.plane(
    [
      [-33, -47],
      [-14, -55],
      [36, -54],
      [19, -46],
    ],
    1,
    { orange },
  )
  pencil.plane(
    [
      [-12, -47],
      [6, -55],
      [13, -55],
      [-3, -47],
      [-3, -34],
      [-12, -35],
    ],
    0,
    { edge: 0.7 },
  )
  pencil.plane(
    [
      [-28, -24],
      [-7, -24],
      [-7, -7],
      [-28, -8],
    ],
    0,
    { edge: 0.7 },
  )
  pencil.line(
    [
      [-25, -19],
      [-11, -19],
    ],
    { weight: 0.6 },
  )
  pencil.line(
    [
      [-25, -13],
      [-16, -13],
    ],
    { weight: 0.6 },
  )
})

/** Monte de terra que esconde o pé do que está enterrado. */
const bury = (pencil: Pencil, half: number) => {
  pencil.plane(
    [
      [-half, 5],
      [-half * 0.6, -9],
      [-half * 0.1, -5],
      [half * 0.4, -12],
      [half, 5],
    ],
    1,
    { edge: 0 },
  )
  pencil.line(
    [
      [-half, 4],
      [-half * 0.6, -9],
      [-half * 0.1, -5],
      [half * 0.4, -12],
      [half, 4],
    ],
    { weight: 0.8 },
  )
}

export const die = sketch(302, (pencil) => {
  const at = (dots: Dot[]) => turned(dots, -14, [0, -27])
  const [top, right, low, base, foot, left] = at([
    [0, -38],
    [33, -19],
    [33, 19],
    [0, 38],
    [-33, 19],
    [-33, -19],
  ])
  const [a, b, c] = at([
    [0, -21],
    [20, 13],
    [-20, 13],
  ])
  pencil.plane([top, a, left], 1)
  pencil.plane([top, right, a], 0)
  pencil.plane([left, a, c, foot], 2, { angle: 0.5 })
  pencil.plane([right, low, b, a], 1)
  pencil.plane([foot, c, b, low, base], 3)
  pencil.plane([a, b, c], 0, { edge: 1.2 })
  pencil.line(
    at([
      [-9, -1],
      [-5, -5],
      [-2, -1],
      [-9, 8],
      [-1, 8],
    ]),
    { weight: 0.8, loose: false },
  )
  pencil.line(
    at([
      [4, -5],
      [9, -4],
      [10, 4],
      [7, 9],
      [3, 7],
      [2, 0],
      [4, -5],
    ]),
    { weight: 0.7, loose: false },
  )
  bury(pencil, 44)
})

/** Tecla branca de piano, com o recorte da preta. */
export const pianoKey = sketch(303, (pencil) => {
  const at = (dots: Dot[]) => turned(dots, 24, [0, 0])
  pencil.plane(
    at([
      [13, 4],
      [13, -84],
      [20, -88],
      [20, 0],
    ]),
    3,
    { angle: 0.6 },
  )
  pencil.plane(
    at([
      [-13, 4],
      [-13, -84],
      [13, -84],
      [13, 4],
    ]),
    0,
    { edge: 1.1 },
  )
  pencil.plane(
    at([
      [-13, -84],
      [-6, -89],
      [20, -88],
      [13, -84],
    ]),
    1,
  )
  bury(pencil, 34)
})

/** Boca da caverna, na caixa do dragão: o vão é o papel, e só as pedras da borda levam traço. */
export const CAVE = '196,502 214,300 262,140 352,28 470,-22 588,24 648,150 664,330 658,502'

export const cave = sketch(304, (pencil) => {
  pencil.line(
    [
      [196, 500],
      [190, 408],
      [214, 300],
    ],
    { weight: 1.1 },
  )
  pencil.line(
    [
      [236, 214],
      [262, 140],
      [306, 92],
      [352, 28],
      [410, 12],
      [470, -22],
    ],
    { weight: 1.1 },
  )
  pencil.line(
    [
      [470, -22],
      [536, -8],
      [588, 24],
      [612, 92],
      [648, 150],
    ],
    { weight: 1.2 },
  )
  pencil.line(
    [
      [650, 206],
      [664, 330],
      [652, 410],
      [658, 500],
    ],
    { weight: 1.2 },
  )
  pencil.plane(
    [
      [588, 24],
      [612, 92],
      [648, 150],
      [660, 92],
      [632, 40],
    ],
    2,
    { edge: 0.8 },
  )
  pencil.plane(
    [
      [352, 28],
      [410, 12],
      [470, -22],
      [424, -30],
      [366, -4],
    ],
    2,
    { edge: 0.8 },
  )
})

/** Chão da cena, de ponta a ponta, com pedrinhas e capim ralo; o meio fica limpo para o herói. */
export const drawGround = (width: number, y: number) =>
  sketch(305, (pencil) => {
    const at = (part: number) => part * width
    pencil.line(
      [
        [at(0.01), y + 3],
        [at(0.17), y],
        [at(0.31), y + 3],
      ],
      { weight: 1.2 },
    )
    pencil.line(
      [
        [at(0.33), y + 2],
        [at(0.62), y + 4],
        [at(0.99), y + 1],
      ],
      { weight: 1.2 },
    )
    pencil.line(
      [
        [at(0.08), y + 17],
        [at(0.2), y + 19],
      ],
      { faint: true },
    )
    pencil.line(
      [
        [at(0.44), y + 18],
        [at(0.7), y + 21],
      ],
      { faint: true },
    )
    for (const [part, size] of [
      [0.045, 9],
      [0.36, 7],
      [0.4, 11],
    ]) {
      const x = at(part)
      pencil.plane(
        [
          [x - size, y + 9],
          [x - size * 0.6, y],
          [x + size * 0.5, y - 2],
          [x + size, y + 9],
        ],
        1,
        { edge: 0.8 },
      )
    }
    for (const part of [0.015, 0.325, 0.985]) {
      const x = at(part)
      pencil.line(
        [
          [x, y + 2],
          [x - 5, y - 13],
        ],
        { weight: 0.8 },
      )
      pencil.line(
        [
          [x + 3, y + 2],
          [x + 4, y - 19],
        ],
        { weight: 0.8 },
      )
      pencil.line(
        [
          [x + 6, y + 2],
          [x + 13, y - 10],
        ],
        { weight: 0.8 },
      )
    }
  })

/* Golpes do dragão */

/** Comprimento da labareda no desenho. */
export const FIRE = 300

export const fire = sketch(311, (pencil) => {
  const orange = true
  pencil.plane(
    [
      [0, -5],
      [60, -30],
      [112, -34],
      [98, -52],
      [168, -52],
      [226, -78],
      [212, -48],
      [282, -62],
      [262, -30],
      [334, -22],
      [290, 2],
      [340, 28],
      [268, 30],
      [276, 60],
      [206, 44],
      [196, 72],
      [140, 44],
      [66, 28],
      [0, 6],
    ],
    3,
    { orange, angle: 0.12, edge: 0.9 },
  )
  pencil.plane(
    [
      [14, -2],
      [84, -18],
      [150, -30],
      [214, -34],
      [202, -16],
      [276, -10],
      [242, 6],
      [270, 26],
      [200, 22],
      [150, 28],
      [80, 15],
    ],
    2,
    { orange, angle: -0.1, edge: 0 },
  )
  pencil.plane(
    [
      [26, 0],
      [96, -8],
      [164, -14],
      [208, -4],
      [178, 4],
      [206, 14],
      [120, 12],
    ],
    0,
    { edge: 0.6 },
  )
})

/** A mesma labareda quando bate no escudo: para nele e se abre para cima e para baixo. */
export const fireBlocked = sketch(312, (pencil) => {
  const orange = true
  pencil.plane(
    [
      [0, -5],
      [70, -26],
      [140, -28],
      [128, -44],
      [206, -42],
      [226, -78],
      [212, -104],
      [246, -94],
      [258, -140],
      [276, -92],
      [290, -44],
      [284, 0],
      [288, 40],
      [270, 78],
      [246, 102],
      [244, 74],
      [214, 82],
      [220, 48],
      [196, 34],
      [120, 40],
      [60, 22],
      [0, 6],
    ],
    3,
    { orange, angle: 0.12, edge: 0.9 },
  )
  pencil.plane(
    [
      [14, -2],
      [120, -18],
      [222, -26],
      [246, -66],
      [256, -96],
      [266, -40],
      [262, 0],
      [264, 36],
      [250, 68],
      [226, 26],
      [100, 15],
    ],
    2,
    { orange, angle: -0.1, edge: 0 },
  )
  pencil.plane(
    [
      [26, 0],
      [120, -8],
      [226, -12],
      [246, -34],
      [250, 0],
      [244, 24],
      [226, 10],
      [110, 9],
    ],
    0,
    { edge: 0.6 },
  )
})

/** Riscos de garra, com o herói no centro. */
export const claws = [-34, 0, 34].map((x, index) =>
  sketch(320 + index, (pencil) => {
    const reach = index === 1 ? 92 : 78
    const cut = (half: number): Dot[] => [
      [x + 34, -reach],
      [x + 12 + half, -reach * 0.3],
      [x - 6 + half, reach * 0.3],
      [x - 36, reach],
      [x - 6 - half, reach * 0.24],
      [x + 10 - half, -reach * 0.34],
    ]
    pencil.plane(cut(10), 0, { edge: 0 })
    pencil.plane(cut(5), 4)
  }),
)

/* Golpes das classes */

const arc = (radius: number, from: number, to: number): Dot[] =>
  Array.from({ length: 9 }, (_, index) => {
    const angle = ((from + ((to - from) * index) / 8) * Math.PI) / 180
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  })

/** Meia-lua que afina até sumir nas duas pontas. */
const crescent = (radius: number, reach: number, thick: number): Dot[] => {
  const outer = arc(radius, -reach, reach)
  const inner = outer.map(([x, y], index): Dot => [x - Math.sin((index / 8) * Math.PI) * thick, y])
  return [...outer, ...inner.slice(1, -1).reverse()]
}

export const slash = sketch(330, (pencil) => {
  pencil.plane(crescent(134, 80, 52), 0, { edge: 0 })
  pencil.plane(crescent(130, 78, 40), 3, { orange: true, angle: 0.3 })
  pencil.plane(crescent(126, 50, 14), 0, { edge: 0 })
  pencil.line(arc(74, -50, 34), { weight: 0.9 })
  for (const degrees of [-46, -8, 32]) {
    pencil.line(
      turned(
        [
          [142, 0],
          [172, 3],
        ],
        degrees,
      ),
      { strong: true },
    )
  }
})

/** Flecha com a ponta um pouco além da origem, já dentro da escama. */
export const arrow = sketch(340, (pencil) => {
  pencil.plane(
    [
      [-104, -2.5],
      [-104, 2.5],
      [-4, 2.5],
      [-4, -2.5],
    ],
    0,
  )
  pencil.plane(
    [
      [-8, -10],
      [15, 0],
      [-8, 10],
      [-3, 0],
    ],
    4,
  )
  pencil.plane(
    [
      [-112, -13],
      [-88, -12],
      [-74, -2],
      [-104, -2],
    ],
    3,
    { orange: true },
  )
  pencil.plane(
    [
      [-112, 13],
      [-88, 12],
      [-74, 2],
      [-104, 2],
    ],
    2,
    { orange: true },
  )
})

export const bolt = sketch(350, (pencil) => {
  pencil.line(
    [
      [-86, -5],
      [-18, -5],
      [-22, -15],
      [10, 0],
      [-22, 15],
      [-18, 5],
      [-86, 5],
    ],
    { orange: true, weight: 0.9, loose: false },
  )
  pencil.line(
    [
      [-86, -5],
      [-104, -15],
      [-96, 0],
      [-104, 15],
      [-86, 5],
    ],
    { orange: true, weight: 0.9, loose: false },
  )
})

/** Runas: o mesmo losango, com um sinal diferente dentro. */
const SIGNS: Dot[][] = [
  [
    [-4, 9],
    [-4, -9],
    [6, -3],
    [-4, 2],
  ],
  [
    [-6, -8],
    [5, -2],
    [-5, 3],
    [6, 9],
  ],
  [
    [0, 10],
    [0, -9],
    [-7, -1],
    [0, 2],
    [7, -3],
  ],
]
export const runes = SIGNS.map((sign, index) =>
  sketch(360 + index, (pencil) => {
    pencil.plane(
      [
        [0, -22],
        [17, -6],
        [13, 15],
        [-3, 22],
        [-17, 7],
        [-14, -13],
      ],
      1,
      { orange: true, edge: 0 },
    )
    pencil.line(
      [
        [0, -22],
        [17, -6],
        [13, 15],
        [-3, 22],
        [-17, 7],
        [-14, -13],
        [0, -22],
      ],
      { orange: true, weight: 0.7 },
    )
    pencil.line(sign, { strong: true, weight: 0.8, loose: false })
  }),
)

const noteHead = (x: number): Dot[] => [
  [x - 10, 1],
  [x - 4, -7],
  [x + 7, -7],
  [x + 10, -1],
  [x + 4, 7],
  [x - 7, 7],
]

/** Colcheia e par de colcheias. */
export const notes = [
  sketch(370, (pencil) => {
    pencil.plane(noteHead(0), 3, { orange: true })
    pencil.line(
      [
        [9, -2],
        [9, -46],
      ],
      { strong: true, loose: false },
    )
    pencil.plane(
      [
        [9, -47],
        [22, -32],
        [21, -16],
        [16, -27],
        [9, -33],
      ],
      4,
    )
  }),
  sketch(371, (pencil) => {
    pencil.plane(noteHead(-16), 4)
    pencil.plane(noteHead(18), 4)
    pencil.line(
      [
        [-7, -2],
        [-7, -44],
      ],
      { strong: true, loose: false },
    )
    pencil.line(
      [
        [27, -2],
        [27, -50],
      ],
      { strong: true, loose: false },
    )
    pencil.plane(
      [
        [-8, -46],
        [28, -52],
        [28, -42],
        [-8, -36],
      ],
      3,
      { orange: true },
    )
  }),
]

/* Estados */

/** Fio de fumaça do herói que virou carvão, a partir do alto dele. */
export const smoke = sketch(380, (pencil) => {
  // Curvas de verdade: são muitas retas curtas
  const wisp = (x: number, height: number, sway: number): Dot[] =>
    Array.from({ length: 15 }, (_, index) => {
      const part = index / 14
      return [x + Math.sin(part * 9) * sway * (0.4 + part), -part * height]
    })
  pencil.line(wisp(0, 88, 7), { weight: 1.2, loose: false })
  pencil.line(wisp(11, 54, -5), { weight: 0.8, loose: false })
})

export const snores = [16, 23, 32].map((size, index) =>
  sketch(390 + index, (pencil) => {
    pencil.line(
      [
        [-size / 2, -size / 2],
        [size / 2, -size / 2 - 2],
        [-size / 2, size / 2],
        [size / 2 + 2, size / 2 - 1],
      ],
      { strong: true, loose: false },
    )
  }),
)
