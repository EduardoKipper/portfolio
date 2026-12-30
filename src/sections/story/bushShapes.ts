import { randomFrom } from './cityGeometry'
import { sketch, type Dot, type Pencil, type Shade } from './pencil'

/*
 * Moita a lápis: uma massa de grafite no fundo, folhas em duas facetas apontando para fora e um vão
 * escuro no meio. São poucos desenhos de folha, repetidos com posição e tamanho sorteados.
 */

export const BUSH = { w: 600, h: 420 } as const
const GROUND = 388
/** Pé dos galhos, de onde as folhas se abrem. */
const ROOT: Dot = [300, 380]

/* ---- Folhas ---- */

/** Folha apontada para cima, com o cabo na origem: a nervura separa a metade clara da escura. */
function drawLeaf(pencil: Pencil, wide: number, bend: number, light: Shade, dark: Shade) {
  const tip: Dot = [bend, -72]
  const fold: Dot = [bend * 0.2 - 1, -38]
  const thin = { edge: 0.75 }
  pencil.plane([[0, -6], [-wide * 0.8, -24], [-wide, -44], tip, fold], light, thin)
  pencil.plane([[0, -6], fold, tip, [wide, -42], [wide * 0.7, -20]], dark, { ...thin, angle: 0.5 })
  pencil.line(
    [
      [0, 6],
      [0, -8],
    ],
    { weight: 1.2, loose: false },
  )
}

export const leaves = [
  sketch(41, (pencil) => drawLeaf(pencil, 17, 5, 0, 2), 2),
  sketch(42, (pencil) => drawLeaf(pencil, 14, -7, 0, 3), 2),
  sketch(43, (pencil) => drawLeaf(pencil, 19, 3, 1, 3), 2),
  sketch(44, (pencil) => drawLeaf(pencil, 16, -4, 2, 4), 2),
]

export interface Leaf {
  shape: number
  transform: string
}

const random = randomFrom(207)
const sway = (size: number) => (random() - 0.5) * size
const round = (value: number) => Math.round(value * 100) / 100

const leafAt = ([x, y]: Dot, angle: number, size: number, shape: number): Leaf => ({
  shape,
  transform: `translate(${Math.round(x)} ${Math.round(y)}) rotate(${Math.round(angle)}) scale(${round(size)})`,
})

/** Lugar na cúpula: 0 graus é o alto, e `reach` vai do pé (0) à borda (1). */
const onDome = (degrees: number, reach: number): Dot => {
  const angle = (degrees * Math.PI) / 180
  return [ROOT[0] + Math.sin(angle) * 226 * reach, ROOT[1] - Math.cos(angle) * 262 * reach]
}

/** Uma fileira de folhas, da esquerda para a direita e com as do alto por baixo das outras. */
function row(count: number, reach: number, size: number, shapes: number[], spread = 88): Leaf[] {
  return Array.from({ length: count }, (_, index) => {
    const degrees = -spread + (2 * spread * (index + 0.5)) / count + sway(8)
    const shape = shapes[Math.floor(random() * shapes.length)]
    const spot = onDome(degrees, reach + sway(0.1))
    return leafAt(spot, degrees * 0.9 + sway(34), size * (0.85 + 0.3 * random()), shape)
  }).sort(() => random() - 0.5)
}

/** Atrás do vão: a borda da moita. */
export const backLeaves = [
  ...row(17, 0.92, 1, [3, 2, 3]),
  ...row(19, 0.8, 1, [0, 1, 2]),
  ...row(13, 0.62, 0.95, [1, 3, 2], 92),
]

const fringe = (spots: [x: number, y: number, shape: number][], turn: number, size: number) =>
  spots.map(([x, y, shape]) =>
    leafAt([x + sway(12), y + sway(12)], (x - 300) * turn + sway(30), size, shape),
  )

/** Na frente do vão: a beirada dele e as fileiras que fecham a moita até o chão. */
export const frontLeaves = [
  leafAt([172, 236], 52, 0.9, 1),
  leafAt([436, 240], -50, 0.95, 2),
  leafAt([204, 152], 128, 0.8, 0),
  leafAt([262, 124], 168, 0.6, 3),
  leafAt([344, 126], 196, 0.66, 1),
  leafAt([410, 160], 236, 0.8, 2),
  ...fringe(
    [
      [188, 284, 1],
      [226, 298, 0],
      [262, 292, 2],
      [298, 304, 1],
      [336, 290, 0],
      [374, 300, 1],
      [414, 286, 2],
    ],
    0.3,
    0.86,
  ),
  ...fringe(
    [
      [122, 326, 2],
      [164, 336, 0],
      [206, 340, 1],
      [246, 344, 3],
      [290, 342, 0],
      [332, 346, 2],
      [376, 342, 1],
      [424, 336, 0],
      [474, 328, 2],
    ],
    0.3,
    1,
  ),
  // O miolo, com as folhas mais abertas para cobrir o fundo
  ...fringe(
    [
      [196, 372, 2],
      [232, 326, 1],
      [240, 376, 0],
      [272, 330, 2],
      [280, 372, 3],
      [314, 326, 1],
      [320, 376, 2],
      [356, 330, 3],
      [364, 372, 0],
      [404, 376, 1],
    ],
    0.62,
    0.92,
  ),
  ...fringe(
    [
      [84, 384, 3],
      [128, 388, 1],
      [172, 392, 0],
      [212, 388, 2],
      [250, 394, 1],
      [290, 390, 0],
      [328, 394, 3],
      [368, 390, 1],
      [408, 392, 0],
      [446, 388, 2],
      [488, 390, 0],
      [524, 384, 1],
    ],
    0.32,
    0.96,
  ),
]

/** Folhas soltas de quando alguém revirou a moita: umas no chão, outras ainda no ar. */
export const looseLeaves = [
  leafAt([34, 402], 78, 0.8, 0),
  leafAt([128, 414], 262, 0.7, 1),
  leafAt([300, 416], 96, 0.75, 2),
  leafAt([420, 412], 280, 0.7, 0),
  leafAt([176, 74], 48, 0.62, 1),
  leafAt([352, 40], -62, 0.66, 2),
  leafAt([432, 108], 112, 0.6, 0),
]

/* ---- Massa, vão e galhos ---- */

/** Grafite do fundo, para o papel não aparecer entre as folhas. */
export const mass = sketch(
  51,
  (pencil) => {
    const top: Dot[] = [
      [86, 386],
      [76, 300],
      [100, 222],
      [160, 158],
      [236, 122],
      [320, 116],
    ]
    const right: Dot[] = [
      [402, 140],
      [468, 196],
      [512, 262],
      [518, 386],
    ]
    pencil.plane([...top, ...right, [420, 390], [300, 386], [180, 390]], 3, {
      edge: 0,
      angle: -0.9,
    })
  },
  3,
)

/** Vão escuro de onde os olhos espiam. */
export const hollow = sketch(
  52,
  (pencil) => {
    const top: Dot[] = [
      [160, 214],
      [196, 172],
      [262, 150],
      [346, 146],
      [408, 172],
      [446, 214],
    ]
    pencil.plane([...top, [424, 262], [340, 282], [250, 280], [184, 258]], 4, { angle: -0.5 })
  },
  2.6,
)

/** Galhos que escapam da copa. O galhinho nasce do galho: as pontas dele não ficam soltas. */
export const twigs = sketch(53, (pencil) => {
  const bold = { weight: 1.3, strong: true }
  const joined = { loose: false }
  pencil.line(
    [
      [132, 190],
      [104, 150],
      [98, 104],
      [80, 78],
    ],
    bold,
  )
  pencil.line(
    [
      [98, 114],
      [120, 86],
    ],
    joined,
  )
  pencil.line(
    [
      [250, 130],
      [246, 84],
      [262, 48],
    ],
    bold,
  )
  pencil.line(
    [
      [246, 90],
      [226, 66],
    ],
    joined,
  )
  pencil.line(
    [
      [500, 250],
      [540, 214],
      [574, 208],
    ],
    bold,
  )
  pencil.line(
    [
      [539, 216],
      [552, 186],
    ],
    joined,
  )
})

/** Chão, com uns tufos de capim e a sombra esfregada. */
export const ground = sketch(54, (pencil) => {
  pencil.plane(
    [
      [96, GROUND - 4],
      [520, GROUND - 6],
      [566, GROUND + 12],
      [150, GROUND + 14],
    ],
    2,
    {
      edge: 0,
      angle: 0.06,
    },
  )
  pencil.line([
    [8, GROUND + 2],
    [140, GROUND - 1],
  ])
  pencil.line([
    [158, GROUND + 1],
    [470, GROUND + 3],
    [592, GROUND],
  ])
  for (const x of [48, 566]) {
    pencil.line(
      [
        [x, GROUND],
        [x - 9, GROUND - 22],
      ],
      { weight: 0.8 },
    )
    pencil.line(
      [
        [x + 4, GROUND],
        [x + 3, GROUND - 30],
      ],
      { weight: 0.8 },
    )
    pencil.line(
      [
        [x + 8, GROUND],
        [x + 18, GROUND - 20],
      ],
      { weight: 0.8 },
    )
  }
})

/** O chão continua até as patas da raposa da página 404. */
export const farGround = sketch(56, (pencil) => {
  pencil.line([
    [604, GROUND + 1],
    [688, GROUND - 1],
  ])
})

/**
 * Ponta de cima do arco, com a corda presa no entalhe: ele aponta para a direita, então a lâmina se
 * curva para lá e a corda fica do lado de quem atira. O resto está dentro da moita.
 */
export const bow = sketch(55, (pencil) => {
  /** Contorno de uma vez só: aresta por aresta, a curva ficaria desmontada. */
  const blade = (corners: Dot[], shade: Shade) => {
    pencil.plane(corners, shade, { angle: 0.5, edge: 0 })
    pencil.line([...corners, corners[0]], { weight: 1.1, loose: false })
  }
  pencil.line(
    [
      [444, 38],
      [434, 236],
    ],
    { weight: 0.7, loose: false },
  )
  blade(
    [
      [508, 244],
      [512, 186],
      [498, 122],
      [470, 74],
      [444, 46],
      [440, 32],
      [434, 38],
      [437, 52],
      [462, 82],
      [488, 126],
      [500, 186],
      [496, 244],
    ],
    3,
  )
  blade(
    [
      [518, 244],
      [522, 184],
      [507, 118],
      [477, 68],
      [450, 42],
      [454, 20],
      [462, 12],
      [456, 6],
      [444, 16],
      [440, 32],
      [444, 46],
      [470, 74],
      [498, 122],
      [512, 186],
      [508, 244],
    ],
    0,
  )
  // Amarração do cabo da lâmina
  pencil.plane(
    [
      [492, 142],
      [514, 136],
      [519, 154],
      [496, 160],
    ],
    4,
  )
})

/**
 * Olhos do arqueiro, em facetas: a pálpebra de cima cai para o meio, de quem está mirando. São
 * formas cheias, e a pupila é um furo, para o olho inteiro abrir e fechar.
 */
export const eyes = [
  'M284 230l-14-17-28-10-20 8 13 20 26 8zM252 207l-11 0 3 23 11 4z',
  'M326 230l14-17 28-10 20 8-13 20-26 8zM358 207l11 0-3 23-11 4z',
]
