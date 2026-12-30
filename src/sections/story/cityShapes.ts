import { WIDE_TOWER, LENGTH, type Model } from './cityPlan'
import { SCALE } from './cityView'
import { sketch, type Dot, type Mark, type Pencil, type Shade } from './pencil'

/*
 * As peças da cidade, feitas de planos retos. Todas têm a origem no pé, em pixels do desenho. Preto
 * cheio só nas pontas: torres, rodas, troncos.
 */

/** Leva os pontos de uma figura para o tamanho dela. */
const scaled =
  (size: number) =>
  (...dots: Dot[]): Dot[] =>
    dots.map(([x, y]) => [x * size, y * size])

const wheel = (x: number): Dot[] =>
  Array.from({ length: 8 }, (_, index) => {
    const angle = index * (Math.PI / 4) + 0.3
    return [x + Math.cos(angle) * 8, -8 + Math.sin(angle) * 8]
  })

/* ---- Carros, virados para a esquerda ---- */

interface Cabin {
  /** Altura do teto e onde ele termina atrás, em cima e embaixo. */
  top: number
  roofEnd: number
  end: number
}

const cabins: Record<Exclude<Model, 'truck'>, Cabin> = {
  sedan: { top: -39, roofEnd: 12, end: 21 },
  hatch: { top: -40, roofEnd: 20, end: 29 },
  suv: { top: -44, roofEnd: 29, end: 33 },
  pickup: { top: -43, roofEnd: 7, end: 10 },
}

function drawCar(pencil: Pencil, model: Exclude<Model, 'truck'>, orange: boolean) {
  const at = scaled((LENGTH[model] * SCALE) / 70)
  const { top, roofEnd, end } = cabins[model]
  const body: [Shade, Shade, Shade] = orange ? [2, 3, 2] : [1, 0, 2]
  pencil.plane(at([-34, -9], [-33, -20], [-13, -25], [-5, -9]), body[0], { orange })
  pencil.plane(at([-13, -25], [end, -25], [13, -9], [-5, -9]), body[1], { orange })
  pencil.plane(at([end, -25], [35, -21], [36, -9], [13, -9]), body[2], { orange, angle: 0.5 })
  pencil.plane(at([-13, -25], [-3, top], [4, top], [3, -25]), 0)
  pencil.plane(at([4, top], [roofEnd, top + 1], [end, -25], [3, -25]), 3, { angle: 0.9 })
  for (const x of [-19, 20]) pencil.plane(at(...wheel(x)), 4)
}

/** Caminhão: cabine laranja e baú de papel, com uma lateral sombreada. */
function drawTruck(pencil: Pencil) {
  const orange = true
  pencil.plane(
    [
      [-62, -11],
      [-61, -34],
      [-50, -56],
      [-33, -56],
      [-33, -11],
    ],
    3,
    { orange },
  )
  pencil.plane(
    [
      [-56, -36],
      [-48, -52],
      [-39, -52],
      [-39, -36],
    ],
    2,
  )
  pencil.plane(
    [
      [-28, -14],
      [-28, -70],
      [22, -70],
      [8, -14],
    ],
    2,
    { orange },
  )
  pencil.plane(
    [
      [22, -70],
      [63, -69],
      [63, -14],
      [8, -14],
    ],
    1,
    { orange },
  )
  for (const x of [-46, 28, 48]) pencil.plane(wheel(x), 4)
}

export const carShapes = Object.fromEntries(
  (Object.keys(LENGTH) as Model[]).flatMap((model, index) =>
    [true, false]
      .filter((orange) => orange || model !== 'truck')
      .map((orange) => [
        `${orange ? 'queue' : 'free'}-${model}`,
        sketch(60 + index * 2 + Number(orange), (pencil) =>
          model === 'truck' ? drawTruck(pencil) : drawCar(pencil, model, orange),
        ),
      ]),
  ),
) as Record<string, Mark[]>

/** Lanterna traseira: um risco curto, que escurece quando o carro freia. */
export function brakeOf(model: Model): string {
  if (model === 'truck') return 'M61-24h4v9h-4z'
  const size = (LENGTH[model] * SCALE) / 70
  return `M${(32 * size).toFixed(1)} ${(-19 * size).toFixed(1)}h4v7h-4z`
}

/* ---- Bairro ---- */

function drawHouse(pencil: Pencil, wall: Shade, roof: Shade) {
  pencil.plane(
    [
      [-28, 2],
      [-28, -28],
      [4, -25],
      [4, 4],
    ],
    0,
  )
  pencil.plane(
    [
      [4, 4],
      [4, -25],
      [17, -52],
      [30, -27],
      [30, 2],
    ],
    wall,
    { angle: -1.2 },
  )
  pencil.plane(
    [
      [-31, -27],
      [-13, -56],
      [18, -53],
      [5, -23],
    ],
    roof,
    { angle: 0.4 },
  )
  pencil.plane(
    [
      [-18, 2],
      [-18, -15],
      [-9, -14],
      [-9, 3],
    ],
    3,
    { edge: 0.7 },
  )
}

function drawTree(pencil: Pencil) {
  pencil.plane(
    [
      [-3, 0],
      [-2, -34],
      [3, -34],
      [4, 0],
    ],
    4,
  )
  const foot: Dot = [1, -28]
  pencil.plane([[-22, -36], [-26, -62], [-8, -84], foot], 0)
  pencil.plane([[-8, -84], [6, -100], [12, -60], foot], 1)
  pencil.plane([[6, -100], [24, -74], [25, -48], foot, [12, -60]], 3, { angle: 1 })
}

/* ---- Centro ---- */

interface Tower {
  /** Meia-largura, onde fica a quina e a altura. */
  half: number
  fold: number
  height: number
  spire?: number
  front: Shade
  side: Shade
}

function drawTower(pencil: Pencil, { half, fold, height, spire, front, side }: Tower) {
  pencil.plane(
    [
      [-half, 0],
      [-half, -height],
      [fold, -height + 8],
      [fold, 0],
    ],
    front,
    { angle: -1.2 },
  )
  pencil.plane(
    [
      [fold, 0],
      [fold, -height + 8],
      [half, -height - 3],
      [half, 0],
    ],
    side,
    { angle: -0.6 },
  )
  if (!spire) return
  const peak: Dot = [-half * 0.15, -height - spire]
  pencil.plane([[-half - 6, -height - 1], peak, [fold + 2, -height + 13]], 4)
  pencil.plane([peak, [half + 6, -height - 4], [fold + 2, -height + 13]], 1)
}

const window = (x: number, y: number, slant: number): Dot[] => [
  [x, y],
  [x + 18, y + slant],
  [x + 18, y + 25 + slant],
  [x, y + 25],
]

/** O que há no telhado do prédio largo: caixa d'água, varal, casa de máquinas e antena. */
function drawRooftop(pencil: Pencil) {
  const thin = { edge: 0.7 }
  // Caixa d'água, em pé sobre quatro pernas
  for (const [x, foot] of [
    [-106, -285],
    [-88, -281],
    [-62, -286],
  ]) {
    pencil.line(
      [
        [x, foot],
        [x + (x < -80 ? 1 : -1), -312],
      ],
      { weight: 0.9, loose: false },
    )
  }
  pencil.line(
    [
      [-105, -288],
      [-65, -306],
    ],
    { weight: 0.6 },
  )
  pencil.plane(
    [
      [-112, -344],
      [-86, -341],
      [-86, -308],
      [-111, -312],
    ],
    0,
    thin,
  )
  pencil.plane(
    [
      [-86, -341],
      [-56, -345],
      [-57, -312],
      [-86, -308],
    ],
    2,
    { angle: -1.1, edge: 0.7 },
  )
  pencil.plane(
    [
      [-115, -344],
      [-86, -360],
      [-53, -345],
      [-86, -340],
    ],
    3,
    { angle: 0.3, edge: 0.7 },
  )
  // Casa de máquinas, com a porta da escada
  pencil.plane(
    [
      [22, -290],
      [22, -334],
      [58, -330],
      [58, -285],
    ],
    0,
    thin,
  )
  pencil.plane(
    [
      [58, -285],
      [58, -330],
      [112, -335],
      [112, -290],
    ],
    2,
    { angle: -0.45, edge: 0.7 },
  )
  pencil.plane(
    [
      [17, -335],
      [58, -329],
      [117, -336],
      [74, -341],
    ],
    1,
    thin,
  )
  pencil.plane(
    [
      [31, -289],
      [31, -317],
      [46, -315],
      [46, -287],
    ],
    3,
    { angle: 0.5, edge: 0.7 },
  )
  // Varal, da caixa d'água até a casa de máquinas
  pencil.line(
    [
      [-57, -318],
      [-18, -313],
      [22, -320],
    ],
    { weight: 0.5, loose: false },
  )
  const clothes: [x: number, y: number, w: number, h: number, shade: Shade][] = [
    [-47, -316, 13, 18, 0],
    [-28, -314, 11, 14, 2],
    [-10, -314, 17, 20, 0],
  ]
  for (const [x, y, w, h, shade] of clothes) {
    pencil.plane(
      [
        [x, y],
        [x + w, y - 0.5],
        [x + w + 2, y + h],
        [x + 1, y + h - 2],
      ],
      shade,
      thin,
    )
  }
  // Antena de TV
  pencil.line(
    [
      [90, -338],
      [91, -392],
    ],
    { weight: 0.8, loose: false },
  )
  pencil.line(
    [
      [70, -380],
      [114, -386],
    ],
    { weight: 0.7 },
  )
  for (const [x, half] of [
    [75, 9],
    [86, 7],
    [99, 6],
    [110, 4],
  ]) {
    const y = -380.7 - (x - 75) * 0.14
    pencil.line(
      [
        [x - 2, y - half],
        [x + 2, y + half],
      ],
      { weight: 0.6 },
    )
  }
}

/** O prédio largo, alto o bastante para esconder a ponte que passa atrás dele. */
function drawWide(pencil: Pencil) {
  const top = -288
  pencil.plane(
    [
      [-WIDE_TOWER.left, 0],
      [-WIDE_TOWER.left, top],
      [-30, top + 16],
      [-30, 0],
    ],
    0,
    { edge: 1.2 },
  )
  pencil.plane(
    [
      [-30, 0],
      [-30, top + 16],
      [166, top - 2],
      [166, 0],
    ],
    2,
    { angle: -0.45, edge: 1.2 },
  )
  pencil.plane(
    [
      [-WIDE_TOWER.left, top],
      [-30, top + 16],
      [166, top - 2],
      [44, top - 14],
    ],
    0,
  )
  pencil.plane(
    [
      [-30, -72],
      [166, -128],
      [166, 0],
      [-30, 0],
    ],
    3,
    { angle: 0.7, edge: 0.8 },
  )
  const panes: [x: number, y: number, slant: number, shade: Shade][] = [
    [-144, -230, 2, 3],
    [-106, -225, 2, 0],
    [-68, -220, 2, 3],
    [-144, -178, 2, 0],
    [-106, -174, 2, 2],
    [-68, -170, 2, 0],
    [-144, -126, 2, 2],
    [-106, -122, 2, 3],
    [-68, -118, 2, 0],
    [-144, -74, 2, 0],
    [-106, -71, 2, 3],
    [-6, -186, -2, 0],
    [36, -191, -2, 3],
    [78, -196, -2, 0],
  ]
  for (const [x, y, slant, shade] of panes) {
    pencil.plane(window(x, y, slant), shade, { edge: 0.7, angle: 0.5 })
  }
  drawRooftop(pencil)
}

export const propShapes: Record<string, Mark[]> = {
  'house-1': sketch(11, (pencil) => drawHouse(pencil, 2, 3)),
  'house-2': sketch(12, (pencil) => drawHouse(pencil, 1, 4)),
  'house-3': sketch(13, (pencil) => drawHouse(pencil, 3, 2)),
  tree: sketch(14, drawTree),
  'tower-left': sketch(17, (pencil) =>
    drawTower(pencil, { half: 38, fold: 12, height: 150, spire: 70, front: 0, side: 2 }),
  ),
  'tower-low': sketch(18, (pencil) =>
    drawTower(pencil, { half: 40, fold: -4, height: 176, front: 1, side: 2 }),
  ),
  'tower-right': sketch(19, (pencil) =>
    drawTower(pencil, { half: 46, fold: -14, height: 214, spire: 74, front: 0, side: 3 }),
  ),
  'tower-wide': sketch(20, drawWide),
}

/* ---- Chão ---- */

const HILL = { top: 322, foot: 598 } as const

/** Por onde os carros andam, na tela: as ruas são desenhadas com estes pontos e o teste os usa. */
export const streets = {
  /** Rua da frente do bairro, no alto do morro. */
  hilltop: [
    [-10, HILL.top + 4],
    [190, HILL.top - 2],
    [404, HILL.top + 4],
    [270, 356],
    [182, 356],
    [-10, 356],
  ],
  /** Única rua que sai do bairro. */
  slope: [
    [182, 356],
    [270, 356],
    [574, HILL.foot],
    [482, HILL.foot],
  ],
  /** Tabuleiro da ponte. */
  deck: [
    [352, 341],
    [1210, 341],
    [1210, 355],
    [366, 355],
  ],
} satisfies Record<string, Dot[]>

/** Altura do chão em cada faixa da rodovia. */
export const laneLines = { exit: 634, fast: 682, backFast: 769, back: 816 } as const
/** Canteiro central, entre os dois sentidos. */
export const MEDIAN = 718

/** Serra ao longe e o morro do bairro, com a rua que desce. */
export const ground = sketch(31, (pencil) => {
  const { top, foot } = HILL
  pencil.line(
    [
      [424, 300],
      [498, 236],
      [548, 262],
      [628, 182],
      [690, 236],
      [742, 204],
    ],
    { faint: true },
  )
  pencil.line(
    [
      [628, 182],
      [646, 236],
      [634, 284],
    ],
    { faint: true },
  )
  pencil.plane(
    [
      [-10, top + 4],
      [190, top - 2],
      [404, top + 4],
      [270, 356],
      [182, 356],
      [300, 452],
      [120, 482],
      [-10, 446],
    ],
    0,
  )
  pencil.plane(
    [
      [-10, 446],
      [120, 482],
      [62, foot],
      [-10, foot],
    ],
    2,
    { angle: 0.25 },
  )
  pencil.plane(
    [
      [120, 482],
      [300, 452],
      [482, foot],
      [62, foot],
    ],
    1,
  )
  pencil.plane(
    [
      [270, 356],
      [404, top + 4],
      [662, foot],
      [574, foot],
    ],
    3,
    { angle: 0.55 },
  )
})

/** Rua do bairro e rodovia: quase só a linha do chão, falhada. */
export const roads = sketch(33, (pencil) => {
  pencil.plane(streets.slope, 0, { edge: 1.1 })
  pencil.line(
    [
      [-6, 341],
      [180, 340],
    ],
    { weight: 0.8 },
  )
  const broken = (y: number, weight: number, long: number) => {
    let x = -10
    let index = 0
    while (x < 1210) {
      const end = Math.min(1210, x + long * (0.7 + ((index * 37) % 10) / 14))
      pencil.line(
        [
          [x, y],
          [end, y],
        ],
        { weight, loose: false },
      )
      x = end + 8 + ((index * 53) % 13)
      index += 1
    }
  }
  pencil.line(
    [
      [662, HILL.foot - 36],
      [1210, HILL.foot - 38],
    ],
    { loose: false },
  )
  for (const y of Object.values(laneLines)) broken(y, 1, 230)
  broken(MEDIAN, 0.6, 70)
})

/** Tabuleiro da ponte e pilares, até a encosta ou o chão. */
export const bridge = sketch(37, (pencil) => {
  for (const [x, y] of [
    [462, 382],
    [560, 486],
    [648, 562],
  ]) {
    pencil.plane(
      [
        [x - 7, 352],
        [x + 7, 352],
        [x + 9, y + 4],
        [x - 9, y - 6],
      ],
      2,
      { angle: -1.2 },
    )
  }
  pencil.plane(streets.deck, 0, { edge: 1.3 })
})

/** Risco laranja que marca onde a ponte vai passar. */
export const bridgePlan = sketch(38, (pencil) =>
  pencil.line(
    [
      [360, 348],
      [700, 349],
      [1210, 348],
    ],
    { orange: true, loose: false },
  ),
)
