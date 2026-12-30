import { sketch, type Dot } from './story/pencil'

/** Tamanho do desenho; a última linha é o tampo da mesa, que é a régua do primeiro cargo. */
export const DESK = { width: 640, height: 300 } as const

const FLOOR = 298

/** Canto oposto de um retângulo de frente. */
const front = (left: number, top: number, right: number, bottom: number): Dot[] => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
]

/** Plano lateral, à direita da frente, em perspectiva solta. */
const side = (right: number, top: number, bottom: number, depth = 26): Dot[] => [
  [right, top],
  [right + depth, top - depth / 2],
  [right + depth, bottom - depth / 2],
  [right, bottom],
]

/*
 * A mesa conta a mudança de função: à esquerda, pastas e a máquina de somar com a fita de papel; à
 * direita, o notebook com código. O laranja fica na linha que está sendo escrita e num lápis.
 */
export const deskMarks = sketch(41, (pencil) => {
  // Pastas empilhadas
  const folders = [
    [14, 266, 206, FLOOR],
    [26, 240, 196, 266],
    [18, 212, 202, 240],
  ] as const
  folders.forEach(([left, top, right, bottom], index) => {
    pencil.plane(front(left, top, right, bottom), index === 1 ? 1 : 0, { angle: 0.2 })
    pencil.plane(side(right, top, bottom), index === 1 ? 3 : 2)
    pencil.plane(front(left + 18, top + 8, left + 62, bottom - 8), 0, { edge: 0.7 })
  })
  pencil.plane(
    [
      [18, 212],
      [44, 199],
      [228, 199],
      [202, 212],
    ],
    1,
  )

  // Fita de papel com as somas
  pencil.plane(
    [
      [82, 150],
      [76, 74],
      [88, 44],
      [132, 40],
      [122, 72],
      [128, 150],
    ],
    0,
  )
  for (const [y, end] of [
    [62, 112],
    [78, 104],
    [94, 114],
    [110, 100],
    [126, 115],
  ]) {
    pencil.line(
      [
        [88, y],
        [end, y - 1],
      ],
      { weight: 0.7, faint: true },
    )
  }

  // Máquina de somar
  pencil.plane(
    [
      [64, 140],
      [146, 140],
      [156, 206],
      [54, 206],
    ],
    0,
  )
  pencil.plane(
    [
      [146, 140],
      [166, 130],
      [178, 195],
      [156, 206],
    ],
    3,
  )
  pencil.line(
    [
      [64, 140],
      [146, 140],
      [156, 206],
    ],
    { loose: false },
  )
  pencil.plane(front(74, 147, 136, 160), 4)
  for (const row of [0, 1, 2]) {
    for (const column of [0, 1, 2, 3]) {
      const spread = 1 + row * 0.09
      const x = 105 + (column - 1.95) * 17 * spread
      const y = 168 + row * 12
      pencil.plane(front(x, y, x + 11 * spread, y + 7.5), column === 3 ? 3 : 0, { edge: 0.55 })
    }
  }

  // Notebook: tampa, tela, teclado e a borda da frente
  pencil.plane(
    [
      [512, 78],
      [520, 74],
      [530, 258],
      [522, 264],
    ],
    3,
  )
  pencil.plane(
    [
      [290, 82],
      [512, 78],
      [522, 264],
      [284, 264],
    ],
    2,
    { angle: 0.75 },
  )
  pencil.plane(
    [
      [302, 94],
      [501, 90],
      [509, 250],
      [297, 251],
    ],
    0,
    { edge: 0.8 },
  )
  pencil.plane(
    [
      [284, 264],
      [522, 264],
      [546, 288],
      [262, 288],
    ],
    1,
  )
  pencil.plane(front(262, 288, 546, FLOOR), 3, { angle: 0.1 })
  for (const [y, inset] of [
    [269.5, 14],
    [275, 9],
    [280.5, 4],
  ]) {
    pencil.line(
      [
        [284 + inset, y],
        [522 - inset, y],
      ],
      { weight: 0.9 },
    )
  }

  // Código, com recuos; a linha em laranja é a que está sendo escrita
  const code: [indent: number, y: number, ...words: number[]][] = [
    [0, 112, 34, 58],
    [1, 130, 52, 30],
    [2, 148, 26, 66],
    [2, 166, 74],
    [1, 202, 40, 24],
    [0, 220, 22],
  ]
  const word = (x: number, y: number, long: number, orange = false) =>
    pencil.line(
      [
        [x, y],
        [x + long, y - 1],
      ],
      { weight: orange ? 2 : 1.7, orange, loose: false },
    )
  for (const [indent, y, ...words] of code) {
    let x = 318 + indent * 20
    for (const long of words) {
      word(x, y, long)
      x += long + 11
    }
  }
  word(358, 184, 44, true)
  word(413, 183, 52, true)
  pencil.line(
    [
      [475, 173],
      [475.5, 192],
    ],
    { orange: true, weight: 0.9 },
  )

  // Lápis no pote
  const pencils = [
    { from: 581, to: 568, top: 166, orange: false },
    { from: 594, to: 597, top: 146, orange: true },
    { from: 606, to: 622, top: 172, orange: false },
  ]
  for (const { from, to, top, orange } of pencils) {
    pencil.plane(
      [
        [from - 5, 236],
        [to - 5, top + 16],
        [to + 5, top + 16],
        [from + 5, 236],
      ],
      orange ? 3 : 1,
      { orange, edge: 0.7 },
    )
    pencil.plane(
      [
        [to - 5, top + 16],
        [to + (to - from) * 0.16, top],
        [to + 5, top + 16],
      ],
      0,
      { edge: 0.7 },
    )
  }
  pencil.plane(
    [
      [568, 228],
      [600, 230],
      [598, FLOOR],
      [572, FLOOR],
    ],
    0,
  )
  pencil.plane(
    [
      [600, 230],
      [620, 226],
      [617, FLOOR],
      [598, FLOOR],
    ],
    3,
  )
})
