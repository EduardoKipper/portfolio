import { blob, round } from './lineStrokes'
import { BELT, BELT_STEP, LOFT, LOFT_FLOOR } from './lineView'
import { randomFrom } from './story/cityGeometry'
import { sketch, type Dot, type Mark, type Pencil } from './story/pencil'

/* Esteira, papéis, caixas, móveis e o pouco que há na parede. A origem é o pé de cada peça. */

/** Módulo da esteira. As emendas não têm contorno, para os módulos virarem uma faixa só. */
function drawBelt(pencil: Pencil, leg: number) {
  const end = BELT_STEP + 1
  pencil.plane(
    [
      [leg - 8, BELT + 22],
      [leg + 8, BELT + 22],
      [leg + 5, 2],
      [leg - 6, 0],
    ],
    2,
    { angle: 0.3 },
  )
  pencil.plane(
    [
      [leg - 15, 4],
      [leg - 13, -5],
      [leg + 14, -4],
      [leg + 16, 4],
    ],
    4,
  )
  pencil.plane(
    [
      [0, BELT - 6],
      [end, BELT - 6],
      [end, BELT + 2],
      [0, BELT + 2],
    ],
    1,
    { edge: 0 },
  )
  pencil.plane(
    [
      [0, BELT + 2],
      [end, BELT + 2],
      [end, BELT + 24],
      [0, BELT + 24],
    ],
    0,
    { edge: 0 },
  )
  pencil.line(
    [
      [0, BELT - 6],
      [end, BELT - 6],
    ],
    { weight: 0.6, loose: false },
  )
  for (const y of [BELT + 2, BELT + 24]) {
    pencil.line(
      [
        [0, y],
        [end, y],
      ],
      { weight: 1.2, loose: false },
    )
  }
  for (let x = 19; x < end; x += 38) blob(pencil, round(x, BELT + 13, 8, 8, x), 1, { edge: 0.9 })
}

/** Fim da esteira: o tapete dá a volta no último rolo, e dali as caixas caem. */
function drawBeltEnd(pencil: Pencil) {
  const middle = BELT + 9
  const turn = Array.from({ length: 7 }, (_, index): Dot => {
    const angle = -Math.PI / 2 + (index / 6) * Math.PI
    return [Math.cos(angle) * 16, middle + Math.sin(angle) * 15]
  })
  pencil.plane(turn, 0, { edge: 0 })
  pencil.line(turn, { weight: 1.3, loose: false })
  blob(pencil, round(0, middle, 9, 8), 2, { edge: 0.9 })
}

/** Folha solta: papel com linhas de texto. */
function drawSheet(pencil: Pencil, corners: [Dot, Dot, Dot, Dot], lines: number) {
  pencil.plane(corners, 0, { edge: 0.9 })
  const [a, b, c, d] = corners
  const at = (from: Dot, to: Dot, part: number): Dot => [
    from[0] + (to[0] - from[0]) * part,
    from[1] + (to[1] - from[1]) * part,
  ]
  for (let line = 1; line <= lines; line += 1) {
    const part = line / (lines + 1)
    const [left, right] = [at(a, d, part), at(b, c, part)]
    pencil.line([at(left, right, 0.16), at(left, right, line === lines ? 0.55 : 0.84)], {
      weight: 0.55,
    })
  }
}

/** Maço de folhas ou pasta, visto de frente com a lateral à direita. */
function drawBundle(pencil: Pencil, kind: 'sheets' | 'folder' | 'loose') {
  const tall = 18
  if (kind === 'folder') {
    pencil.plane(
      [
        [-54, -tall + 1],
        [-34, -tall - 10],
        [74, -tall - 9],
        [54, -tall + 1],
      ],
      1,
    )
    pencil.plane(
      [
        [-54, 0],
        [-54, -tall],
        [54, -tall + 1],
        [53, 1],
      ],
      2,
      { angle: 0.15 },
    )
    pencil.plane(
      [
        [-40, -3],
        [-40, -tall + 5],
        [-12, -tall + 5],
        [-12, -3],
      ],
      0,
      { edge: 0.7 },
    )
    pencil.plane(
      [
        [53, 1],
        [54, -tall + 1],
        [74, -tall - 9],
        [73, -8],
      ],
      3,
    )
    return
  }
  const slip = kind === 'loose' ? 5 : 0
  pencil.plane(
    [
      [-50, -tall],
      [-30, -tall - 11],
      [70 + slip, -tall - 10],
      [50, -tall],
    ],
    0,
    { edge: 0.9 },
  )
  pencil.plane(
    [
      [-50 - slip, 0],
      [-50, -tall],
      [50, -tall],
      [50 + slip, 0],
    ],
    0,
  )
  pencil.plane(
    [
      [50 + slip, 0],
      [50, -tall],
      [70 + slip, -tall - 10],
      [70 + slip, -9],
    ],
    2,
    { angle: 0.05 },
  )
  for (const y of [-5, -9, -13]) {
    pencil.line(
      [
        [-47 + ((y * 7) % 12), y],
        [48, y + 0.5],
      ],
      { weight: 0.5 },
    )
  }
  if (kind === 'loose') {
    pencil.plane(
      [
        [-62, -7],
        [-60, -11],
        [-20, -12],
        [-18, -7],
      ],
      0,
      { edge: 0.8 },
    )
    return
  }
  // Barbante
  pencil.line(
    [
      [-18, 1],
      [-17, -tall],
      [3, -tall - 11],
    ],
    { strong: true, loose: false },
  )
  pencil.line(
    [
      [-17, -tall],
      [-26, -tall - 7],
      [-12, -tall - 6],
      [-17, -tall],
      [-8, -tall + 6],
    ],
    { loose: false },
  )
}

/** Caixa de papelão pronta, com fita e etiqueta. */
function drawParcel(pencil: Pencil) {
  const orange = true
  pencil.plane(
    [
      [-34, 0],
      [-33, -47],
      [19, -46],
      [18, 2],
    ],
    2,
    { orange, angle: -0.8, edge: 1.1 },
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
  // Fita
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
  for (const [y, end] of [
    [-19, -11],
    [-13, -16],
  ]) {
    pencil.line(
      [
        [-25, y],
        [end, y],
      ],
      { weight: 0.6 },
    )
  }
}

/** Mesa com o monitor apagado: a tela fica virada para quem está à esquerda. */
function drawDesk(pencil: Pencil) {
  pencil.plane(
    [
      [82, -47],
      [88, -48],
      [88, -3],
      [83, -2],
    ],
    1,
    { edge: 0.8 },
  )
  pencil.plane(
    [
      [50, -48],
      [80, -47],
      [80, 1],
      [51, 1],
    ],
    1,
    { edge: 0.9 },
  )
  for (const y of [-33, -17]) {
    pencil.line(
      [
        [52, y],
        [79, y + 1],
      ],
      { weight: 0.8 },
    )
  }
  pencil.plane(
    [
      [30, -47],
      [40, -56],
      [94, -57],
      [90, -47],
    ],
    0,
    { edge: 0.9 },
  )
  pencil.plane(
    [
      [30, -47],
      [90, -47],
      [90, -42],
      [30, -42],
    ],
    3,
    { edge: 0.8 },
  )
  // Monitor
  pencil.plane(
    [
      [62, -52],
      [67, -68],
      [73, -68],
      [80, -52],
    ],
    4,
  )
  pencil.plane(
    [
      [79, -112],
      [85, -110],
      [84, -68],
      [79, -65],
    ],
    4,
  )
  pencil.plane(screenOf(3), 1, { edge: 1.1 })
  pencil.plane(
    [
      [40, -53],
      [44, -56],
      [58, -56],
      [55, -53],
    ],
    2,
    { edge: 0.7 },
  )
}

/** Tela do monitor; `bezel` aumenta para os lados. */
const screenOf = (bezel: number): Dot[] => [
  [55 - bezel, -103 - bezel],
  [77 + bezel * 0.7, -109 - bezel],
  [77 + bezel * 0.7, -69 + bezel],
  [55 - bezel, -65 + bezel],
]

function drawPlant(pencil: Pencil) {
  const foot: Dot = [0, -38]
  pencil.plane([foot, [-30, -62], [-37, -92], [-14, -72]], 1)
  pencil.plane([foot, [-14, -72], [-13, -112], [4, -90]], 0)
  pencil.plane([foot, [4, -90], [22, -116], [20, -76]], 3, { angle: 1.1 })
  pencil.plane([foot, [20, -76], [42, -84], [30, -56]], 2, { angle: 0.2 })
  pencil.plane(
    [
      [-19, -40],
      [6, -38],
      [4, 4],
      [-13, 2],
    ],
    0,
    { edge: 1.1 },
  )
  pencil.plane(
    [
      [6, -38],
      [20, -42],
      [15, 0],
      [4, 4],
    ],
    3,
    { angle: 0.6, edge: 1.1 },
  )
}

/** Relógio de parede, às dez e dez. */
function drawClock(pencil: Pencil) {
  blob(pencil, round(4, 3, 34, 11), 3, { angle: 0.6 })
  blob(pencil, round(0, 0, 34, 11), 0, { edge: 1.3 })
  for (let hour = 0; hour < 12; hour += 1) {
    const angle = (hour / 12) * Math.PI * 2
    const size = hour % 3 === 0 ? 21 : 25
    pencil.line(
      [
        [Math.cos(angle) * size, Math.sin(angle) * size],
        [Math.cos(angle) * 28, Math.sin(angle) * 28],
      ],
      { weight: 0.7, loose: false },
    )
  }
  pencil.line(
    [
      [0, 0],
      [-12, -7],
    ],
    { strong: true, loose: false },
  )
  pencil.line(
    [
      [0, 0],
      [18, -10],
    ],
    { strong: true, weight: 0.7, loose: false },
  )
}

/** Quadro de avisos, com papéis presos de qualquer jeito. */
function drawBoard(pencil: Pencil) {
  pencil.plane(
    [
      [-76, -52],
      [74, -56],
      [77, 46],
      [-74, 50],
    ],
    1,
    { edge: 1.4 },
  )
  const sheets: [Dot, Dot, Dot, Dot][] = [
    [
      [-62, -40],
      [-28, -43],
      [-25, 2],
      [-60, 4],
    ],
    [
      [-14, -36],
      [22, -32],
      [18, -4],
      [-17, -8],
    ],
    [
      [36, -44],
      [62, -42],
      [60, -8],
      [34, -10],
    ],
    [
      [-6, 6],
      [40, 4],
      [42, 34],
      [-4, 37],
    ],
  ]
  sheets.forEach((corners, index) => drawSheet(pencil, corners, [4, 2, 3, 2][index]))
  for (const [x, y] of [
    [-45, -39],
    [5, -31],
    [48, -40],
    [18, 9],
  ])
    blob(pencil, round(x, y, 3, 5), 4)
}

/** Bandeja inclinada que recebe a pilha e a deixa cair na esteira. */
function drawChute(pencil: Pencil) {
  pencil.plane(
    [
      [22, -52],
      [48, -62],
      [30, 0],
      [12, 10],
    ],
    3,
    { angle: 1 },
  )
  pencil.plane(
    [
      [-44, -56],
      [22, -52],
      [12, 10],
      [-22, 8],
    ],
    0,
    { edge: 1.2 },
  )
  pencil.line(
    [
      [-46, -49],
      [21, -45],
      [46, -55],
    ],
    { strong: true },
  )
}

const paperHeaps: [Dot, Dot, Dot, Dot][][] = [
  [
    [
      [-40, -2],
      [-24, -13],
      [26, -10],
      [12, 1],
    ],
    [
      [-22, -34],
      [18, -44],
      [30, -8],
      [-10, -1],
    ],
  ],
  [
    [
      [-26, -8],
      [-10, -20],
      [36, -12],
      [22, 0],
    ],
    [
      [-34, -30],
      [-4, -42],
      [10, -10],
      [-20, 0],
    ],
  ],
  [
    [
      [-38, -1],
      [-18, -10],
      [34, -12],
      [18, 0],
    ],
    [
      [-32, -10],
      [-20, -20],
      [30, -17],
      [20, -7],
    ],
  ],
]

export const propShapes: Record<string, Mark[]> = {
  'belt-1': sketch(131, (pencil) => drawBelt(pencil, 62)),
  'belt-2': sketch(132, (pencil) => drawBelt(pencil, 118)),
  'belt-end': sketch(130, drawBeltEnd),
  ...Object.fromEntries(
    paperHeaps.map((heap, index) => [
      `paper-${index + 1}`,
      sketch(
        133 + index,
        (pencil) => heap.forEach((corners, order) => drawSheet(pencil, corners, order * 3)),
        1.9,
      ),
    ]),
  ),
  parcel: sketch(136, drawParcel, 2),
  'bundle-1': sketch(137, (pencil) => drawBundle(pencil, 'sheets'), 1.8),
  'bundle-2': sketch(138, (pencil) => drawBundle(pencil, 'folder'), 1.8),
  'bundle-3': sketch(139, (pencil) => drawBundle(pencil, 'loose'), 1.8),
  desk: sketch(140, drawDesk, 1.8),
  screen: sketch(
    141,
    (pencil) => {
      pencil.plane(screenOf(0), 3, { orange: true, edge: 0.6 })
      for (const [y, end] of [
        [-96, 72],
        [-87, 66],
        [-78, 71],
      ]) {
        pencil.line(
          [
            [59, y],
            [end, y - 2],
          ],
          { weight: 0.8, strong: true },
        )
      }
    },
    1.8,
  ),
  chute: sketch(142, drawChute),
  plant: sketch(143, drawPlant),
  clock: sketch(144, drawClock),
  board: sketch(145, drawBoard),
}

/** Passarela sobre a esteira, com pilares, escada e um ou dois andares. */
export function loft(width: number, floors: number): Mark[] {
  return sketch(150 + floors, (pencil) => {
    const half = width / 2
    const top = LOFT - (floors - 1) * LOFT_FLOOR
    for (const x of [-half + 16, half - 16]) {
      pencil.plane(
        [
          [x - 7, top],
          [x + 6, top],
          [x + 8, 2],
          [x - 8, 0],
        ],
        2,
        { angle: 0.25 },
      )
    }
    // Escada de mão, encostada do lado direito
    const [foot, head] = [half + 50, half + 10]
    for (const dx of [0, 24]) {
      pencil.line(
        [
          [foot + dx, 2],
          [head + dx, top - 26],
        ],
        { weight: 1.3, loose: false },
      )
    }
    const rungs = Math.round(-top / 30)
    for (let rung = 1; rung <= rungs; rung += 1) {
      const part = rung / (rungs + 0.8)
      const [x, y] = [foot + (head - foot) * part, (top - 26) * part]
      pencil.line(
        [
          [x - 1, y],
          [x + 25, y - 1],
        ],
        { loose: false },
      )
    }
    for (let floor = 0; floor < floors; floor += 1) {
      const y = LOFT - floor * LOFT_FLOOR
      pencil.plane(
        [
          [-half, y],
          [-half + 14, y - 9],
          [half + 14, y - 10],
          [half, y],
        ],
        1,
        { edge: 0.9 },
      )
      pencil.plane(
        [
          [-half, y],
          [half, y],
          [half, y + 10],
          [-half, y + 11],
        ],
        0,
        { edge: 1.2 },
      )
      pencil.plane(
        [
          [half, y],
          [half + 14, y - 10],
          [half + 14, y],
          [half, y + 10],
        ],
        3,
      )
    }
  })
}

/** Linha do chão, falhada como na cidade. */
export function groundLine(from: number, to: number): Mark[] {
  const random = randomFrom(160)
  return sketch(160, (pencil) => {
    let x = from
    while (x < to) {
      const end = Math.min(to, x + 170 + random() * 260)
      pencil.line(
        [
          [x, 4],
          [end, 4],
        ],
        { loose: false },
      )
      x = end + 10 + random() * 26
    }
  })
}
