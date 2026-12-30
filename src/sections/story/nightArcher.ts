import { sketch, type Dot } from './pencil'

/*
 * O arqueiro furtivo, de joelho no chão e com o arco armado. Destro: o braço esquerdo segura o arco
 * e a mão direita puxa a corda até o queixo. O chão fica em y = 0; desenhado de trás para a frente.
 */

/** Mão que puxa a corda e inclinação do arco: a flecha segue essa linha. */
export const DRAW = { x: 21, y: -124, tilt: -9 } as const

const tilt = (DRAW.tilt * Math.PI) / 180
/** Do desenho do arco, com a flecha na horizontal, para o do arqueiro. */
const aimed = (dots: Dot[]) =>
  dots.map(([x, y]): Dot => [
    DRAW.x + x * Math.cos(tilt) - y * Math.sin(tilt),
    DRAW.y + x * Math.sin(tilt) + y * Math.cos(tilt),
  ])
const mirrored = (dots: Dot[]) => dots.map(([x, y]): Dot => [x, -y])

/** Lâmina de cima, da empunhadura à ponta; a de baixo é o espelho dela. */
const limb: Dot[] = [
  [82, -9],
  [80.5, -30],
  [73, -50],
  [62, -65],
  [61, -72],
  [69, -81],
  [66, -72],
  [68, -66],
  [79, -52],
  [87, -30],
  [88, -9],
]

/** Corpo, da capa ao capuz, sem o arco nem o braço que puxa a corda. */
export const body = sketch(
  101,
  (pencil) => {
    // Capa: cai das costas e se espalha no chão
    pencil.plane(
      [
        [-18, -124],
        [-40, -108],
        [-52, -78],
        [-70, -40],
        [-104, -9],
        [-74, -5],
        [-44, -44],
        [-30, -84],
      ],
      2,
      { angle: 2.1 },
    )
    pencil.plane(
      [
        [-18, -124],
        [-30, -84],
        [-44, -44],
        [-74, -5],
        [-38, -2],
        [-20, -40],
        [-8, -90],
      ],
      3,
      { angle: 1.75 },
    )
    pencil.line(
      [
        [-104, -9],
        [-120, -8],
        [-90, -4],
      ],
      { weight: 0.8 },
    )

    // Perna de trás: joelho no chão, canela deitada e ponta da bota apoiada
    pencil.plane(
      [
        [-14, -16],
        [-46, -17],
        [-64, -15],
        [-66, -2],
        [-20, 0],
      ],
      2,
      { angle: 0.1 },
    )
    pencil.plane(
      [
        [-62, -17],
        [-72, -21],
        [-80, -14],
        [-76, 0],
        [-64, -1],
      ],
      4,
    )
    pencil.plane(
      [
        [-28, -60],
        [-4, -56],
        [0, -24],
        [-4, -2],
        [-20, 0],
        [-28, -10],
      ],
      1,
      { angle: 1.3 },
    )

    // Perna da frente: coxa quase deitada, canela em pé
    pencil.plane(
      [
        [26, -52],
        [46, -54],
        [45, -36],
        [42, -13],
        [28, -13],
        [28, -34],
      ],
      0,
    )
    pencil.plane(
      [
        [26, -36],
        [47, -38],
        [43, -12],
        [27, -12],
      ],
      2,
      { angle: 1.4 },
    )
    pencil.line(
      [
        [27, -28],
        [44, -30],
      ],
      { weight: 0.7 },
    )
    pencil.line(
      [
        [27, -20],
        [43, -22],
      ],
      { weight: 0.7 },
    )
    pencil.plane(
      [
        [26, -13],
        [43, -13],
        [50, -8],
        [64, -4],
        [65, 0],
        [26, 0],
      ],
      4,
    )
    pencil.plane(
      [
        [-14, -66],
        [12, -72],
        [38, -70],
        [49, -62],
        [46, -50],
        [20, -46],
        [-12, -42],
      ],
      0,
    )
    pencil.plane(
      [
        [-12, -42],
        [20, -46],
        [46, -50],
        [24, -54],
        [-4, -56],
      ],
      2,
      { angle: 0.15, edge: 0.5 },
    )

    // Túnica, em três planos, e a barra cortada em pontas
    pencil.plane(
      [
        [-24, -114],
        [-6, -116],
        [-8, -88],
        [-10, -64],
        [-32, -66],
        [-30, -90],
      ],
      2,
      { angle: 1.2 },
    )
    pencil.plane(
      [
        [-6, -116],
        [20, -114],
        [26, -104],
        [16, -84],
        [5, -62],
        [-10, -64],
        [-8, -88],
      ],
      0,
    )
    pencil.plane(
      [
        [-33, -66],
        [-12, -63],
        [-14, -38],
        [-22, -30],
        [-30, -38],
        [-38, -32],
      ],
      3,
      { angle: 1.3 },
    )
    pencil.plane(
      [
        [-12, -63],
        [6, -61],
        [30, -55],
        [22, -46],
        [12, -42],
        [4, -32],
        [-4, -40],
        [-14, -36],
      ],
      1,
      { angle: 1.3 },
    )
    pencil.line(
      [
        [4, -108],
        [2, -90],
        [-2, -72],
      ],
      { weight: 0.6 },
    )
    pencil.line(
      [
        [2, -58],
        [6, -46],
      ],
      { weight: 0.6 },
    )
    // Cinto, fivela e bolsa
    pencil.plane(
      [
        [-34, -72],
        [8, -68],
        [6, -61],
        [-34, -65],
      ],
      4,
    )
    pencil.plane(
      [
        [-5, -72],
        [3, -71],
        [2, -61],
        [-6, -62],
      ],
      0,
      { edge: 0.7 },
    )
    pencil.plane(
      [
        [-26, -64],
        [-12, -63],
        [-11, -50],
        [-19, -46],
        [-27, -51],
      ],
      0,
      { edge: 0.8 },
    )
    pencil.line(
      [
        [-27, -57],
        [-19, -54],
        [-11, -56],
      ],
      { weight: 0.7 },
    )

    // Aljava nas costas, com a tira cruzando o peito
    for (const [x, y] of [
      [-60, -167],
      [-52, -172],
      [-45, -168],
    ] as Dot[]) {
      pencil.line(
        [
          [x + 12, y + 32],
          [x + 2, y + 6],
        ],
        { weight: 0.7, strong: true },
      )
      pencil.plane(
        [
          [x + 4.4, y + 14],
          [x - 3, y + 9],
          [x - 5, y - 3],
          [x, y],
          [x + 1.6, y + 6],
        ],
        3,
        { orange: true, edge: 0.45 },
      )
      pencil.plane(
        [
          [x + 4.4, y + 14],
          [x + 1.6, y + 6],
          [x, y],
          [x + 5, y - 3],
          [x + 8, y + 7],
        ],
        1,
        { orange: true, edge: 0.45 },
      )
    }
    pencil.plane(
      [
        [-55, -137],
        [-43, -141],
        [-18, -84],
        [-31, -78],
      ],
      3,
      { angle: 1.15 },
    )
    pencil.plane(
      [
        [-43, -141],
        [-36, -143],
        [-12, -87],
        [-18, -84],
      ],
      1,
    )
    pencil.plane(
      [
        [-57, -137],
        [-36, -145],
        [-33, -138],
        [-54, -130],
      ],
      0,
      { edge: 0.8 },
    )
    pencil.line(
      [
        [-29, -85],
        [-16, -91],
      ],
      { weight: 0.8 },
    )
    pencil.plane(
      [
        [-26, -118],
        [-21, -121],
        [8, -78],
        [5, -73],
      ],
      4,
    )

    // Braço que segura o arco: manga, braçadeira e mão
    pencil.plane(
      [
        [14, -122],
        [36, -124],
        [60, -130],
        [63, -122],
        [38, -113],
        [20, -108],
      ],
      0,
    )
    pencil.plane(
      [
        [20, -108],
        [38, -113],
        [63, -122],
        [61, -115],
        [40, -103],
        [24, -99],
      ],
      2,
      { angle: -0.35 },
    )
    pencil.plane(
      [
        [58, -131],
        [94, -138],
        [97, -128],
        [62, -114],
      ],
      2,
      { angle: 1.2 },
    )
    pencil.line(
      [
        [67, -133],
        [72, -118],
      ],
      { weight: 0.8, strong: true },
    )
    pencil.line(
      [
        [79, -135],
        [84, -123],
      ],
      { weight: 0.8, strong: true },
    )

    // Manto dos ombros
    pencil.plane(
      [
        [-22, -128],
        [0, -126],
        [2, -100],
        [-16, -98],
        [-36, -101],
        [-34, -114],
      ],
      2,
      { angle: 0.7 },
    )
    pencil.plane(
      [
        [0, -126],
        [22, -128],
        [33, -118],
        [36, -106],
        [18, -100],
        [8, -92],
        [2, -100],
      ],
      0,
    )
    pencil.line(
      [
        [16, -124],
        [18, -112],
        [14, -100],
      ],
      { weight: 0.6 },
    )

    // Capuz: a ponta cai para trás e a aba faz sombra nos olhos; o nariz e o queixo pegam a luz
    pencil.plane(
      [
        [13, -146],
        [32, -150],
        [38, -143],
        [33, -140],
        [34, -135],
        [28, -128],
        [12, -126],
      ],
      0,
      { edge: 0.9 },
    )
    pencil.line(
      [
        [27, -138],
        [34, -138.6],
      ],
      { weight: 0.6, strong: true },
    )
    pencil.plane(
      [
        [27, -168],
        [36, -162],
        [36, -153],
        [32, -148],
        [12, -146],
        [15, -160],
      ],
      4,
    )
    pencil.plane(
      [
        [6, -181],
        [-14, -177],
        [-30, -163],
        [-44, -146],
        [-27, -150],
        [-28, -130],
        [-2, -123],
        [-6, -152],
      ],
      3,
      { angle: 0.95 },
    )
    pencil.plane(
      [
        [6, -181],
        [24, -177],
        [38, -161],
        [29, -166],
        [16, -158],
        [12, -144],
        [15, -124],
        [-2, -123],
        [-6, -152],
      ],
      0,
    )
    pencil.line(
      [
        [3, -168],
        [2, -150],
        [6, -134],
      ],
      { weight: 0.6 },
    )
    pencil.line(
      [
        [6, -181],
        [24, -177],
        [38, -161],
      ],
      { strong: true },
    )
    pencil.line(
      [
        [6, -181],
        [-14, -177],
        [-30, -163],
        [-44, -146],
      ],
      { strong: true, weight: 0.8 },
    )
  },
  1.9,
)

/** Olhos na sombra do capuz: é só o que às vezes se vê no escuro. */
export const EYES = 'M18.4-156.4l6.6 1.8l-.9 2.8l-5.4-1.2zM29-154.6l5.4-1.8l-.7 3.8l-4 .6z'

/** Arco, corda e flecha. */
export const bow = sketch(
  107,
  (pencil) => {
    const nock: Dot[] = [
      [64, -72],
      [0, 0],
      [64, 72],
    ]
    pencil.line(aimed(nock), { weight: 0.5, strong: true, loose: false })
    pencil.line(
      aimed([
        [2, 0],
        [110, 0],
      ]),
      { weight: 0.85, strong: true, loose: false },
    )
    pencil.plane(
      aimed([
        [108, -3.6],
        [122, 0],
        [108, 3.6],
        [111, 0],
      ]),
      4,
    )
    pencil.plane(
      aimed([
        [4, -0.6],
        [9, -5.4],
        [21, -5],
        [25, -0.6],
      ]),
      3,
      { orange: true, edge: 0.4 },
    )
    pencil.plane(
      aimed([
        [4, 0.6],
        [9, 5.4],
        [21, 5],
        [25, 0.6],
      ]),
      2,
      { orange: true, edge: 0.4 },
    )
    pencil.plane(aimed(limb), 3, { orange: true, angle: 0.4, edge: 0.6 })
    pencil.plane(aimed(mirrored(limb)), 3, { orange: true, angle: 0.4, edge: 0.6 })
    pencil.plane(
      aimed([
        [81, -11],
        [89, -11],
        [89.5, 11],
        [81, 11],
      ]),
      4,
    )
  },
  1.9,
)

/** Mão no arco e braço que puxa a corda, por cima de tudo. */
export const arms = sketch(
  109,
  (pencil) => {
    pencil.plane(
      [
        [96, -140],
        [106, -143],
        [112, -139],
        [111, -125],
        [101, -123],
        [95, -128],
      ],
      0,
      { edge: 0.9 },
    )
    pencil.line(
      [
        [103, -138],
        [112, -138.5],
      ],
      { weight: 0.6 },
    )
    pencil.line(
      [
        [102, -133.5],
        [112, -134],
      ],
      { weight: 0.6 },
    )
    pencil.line(
      [
        [102, -129],
        [111, -129.5],
      ],
      { weight: 0.6 },
    )
    pencil.plane(
      [
        [-16, -124],
        [-30, -132],
        [-44, -135],
        [-48, -126],
        [-38, -113],
        [-18, -103],
        [-10, -112],
      ],
      1,
      { angle: 0.6 },
    )
    pencil.plane(
      [
        [-44, -136],
        [-16, -138],
        [10, -133],
        [10, -128],
        [-18, -128],
        [-48, -127],
      ],
      0,
    )
    pencil.plane(
      [
        [-48, -127],
        [-18, -128],
        [10, -128],
        [10, -123],
        [-18, -119],
        [-38, -116],
      ],
      2,
      { angle: 0.1 },
    )
    for (const x of [-12, -4, 4])
      pencil.line(
        [
          [x, -137 + (x + 12) * 0.2],
          [x + 1, -120 - (x + 12) * 0.15],
        ],
        { weight: 0.7, strong: true },
      )
    pencil.plane(
      [
        [9, -134],
        [18, -135],
        [24, -131],
        [24, -124],
        [14, -121],
        [9, -123],
      ],
      0,
      { edge: 0.9 },
    )
    pencil.line(
      [
        [17, -130],
        [24, -129.5],
      ],
      { weight: 0.6 },
    )
    pencil.line(
      [
        [17, -126.5],
        [24, -126],
      ],
      { weight: 0.6 },
    )
  },
  1.9,
)

/** Riscos que saltam do arco conjurado quando alguém encontra o arqueiro. */
export const flames = sketch(
  113,
  (pencil) => {
    const rays: Dot[][] = [
      [
        [70, -90],
        [68, -104],
        [73, -116],
      ],
      [
        [84, -66],
        [94, -78],
        [96, -90],
      ],
      [
        [93, -44],
        [106, -52],
        [109, -64],
      ],
      [
        [96, -22],
        [110, -26],
      ],
      [
        [96, 22],
        [110, 26],
      ],
      [
        [93, 44],
        [106, 50],
      ],
      [
        [84, 66],
        [94, 78],
      ],
    ]
    for (const ray of rays) pencil.line(aimed(ray), { orange: true, weight: 0.7 })
  },
  1.9,
)
